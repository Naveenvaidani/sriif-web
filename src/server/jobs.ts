import "server-only";
// Scheduled and automatic posts for forms/events: chat groups, direct chats with startups, dashboard announcements.
// Runs every minute from instrumentation.ts, and also opportunistically when the portal loads. Each job posts once
// (its id is recorded in form.sent before anything else can pick it up, under the shared write queue).
import { randomUUID } from "node:crypto";
import { autoJobs, hasTargets, localIso, type FormDef, type Schedule } from "@/lib/forms";
import { nowStamp } from "@/lib/store-utils";
import { loadDb, persist } from "./data";
import { listForms, patchForm } from "./forms";
import { cacheAfterWrite } from "./redis";
import { serialWrite } from "./write-queue";

const when = (iso?: string) => (iso ? new Date(iso).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : undefined);

export function dueJobs(f: FormDef, now: string): Schedule[] {
  if (f.status === "Draft") return [];
  const jobs = [...f.schedules, ...autoJobs(f)].filter((j) => !f.sent[j.id] && hasTargets(j.targets) && j.at <= now);
  // Reminders and last calls only while registrations are open.
  return jobs.filter((j) => f.status === "Open" || !j.id.startsWith("auto-"));
}

let running = false;
export async function runDueJobs() {
  if (running) return 0;
  running = true;
  try {
    const now = localIso(new Date());
    let posted = 0;
    for (const f of await listForms()) {
      const jobs = dueJobs(f, now);
      if (!jobs.length) continue;
      await serialWrite(async () => {
        // Mark first, so a crash or a second process never posts twice.
        const fresh = await patchForm(f.id, (d) => { jobs.forEach((j) => { if (!d.sent[j.id]) d.sent[j.id] = now; }); });
        if (!fresh) return;
        const cur = await loadDb(), next = structuredClone(cur);
        const card = { title: f.title, url: `/e?s=${f.slug}`, kind: f.kind, when: when(f.event?.start), place: f.event ? (f.event.mode === "Online" ? "Online" : f.event.venue) : undefined };
        for (const j of jobs) {
          const text = (j.text || `${f.kind === "event" ? "Event" : "Form"}: ${f.title}`).slice(0, 2000);
          const at = nowStamp();
          const groups = j.targets.groups.filter((g) => next.channels.some((c) => c.id === g && !c.archived));
          const startups = j.targets.allStartups ? next.startups.map((s) => s.id) : j.targets.startups.filter((id) => next.startups.some((s) => s.id === id));
          groups.forEach((g) => next.messages.push({ id: randomUUID(), channelId: g, by: "SRIIF", role: "admin", text, at, read: false, extra: { share: card } }));
          startups.forEach((sid) => next.messages.push({ id: randomUUID(), startupId: sid, by: "SRIIF", role: "admin", text, at, read: false, extra: { share: card } }));
          if (j.targets.notice) next.notices.unshift({ id: randomUUID(), title: f.title, body: `${text} Register: /e?s=${f.slug}`, date: at.slice(0, 10) });
          next.audit.unshift({ at, by: "Scheduler", action: `Posted "${j.label}" for ${f.title} to ${groups.length} group(s), ${startups.length} startup(s)${j.targets.notice ? ", dashboards" : ""}` });
          posted++;
        }
        await persist(cur, next);
        await cacheAfterWrite(JSON.stringify(await loadDb()));
      });
    }
    return posted;
  } catch (e) {
    console.error("[jobs] failed", e);
    return 0;
  } finally { running = false; }
}
