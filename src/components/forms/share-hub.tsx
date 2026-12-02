"use client";

// One place to share a form or event.
// Inside SRIIF: chat groups, chosen startups, dashboard announcement, website Events page — now, later, or automatically.
// Outside: short link (with per-channel click counts), WhatsApp, LinkedIn, X, Facebook, Telegram, email, phone share
// sheet, QR and embed.
import { Bell, CalendarClock, Check, Clock, Copy, Download, Globe, Link2, Mail, Megaphone, MessagesSquare, Send, Share2, Trash2, Users, Zap } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useMemo, useState } from "react";
import { autoJobs, hasTargets, localIso, NO_TARGETS, syncSiteEvent, type FormDef, type Targets } from "@/lib/forms";
import { inr, nowStamp, today, uid, useStore } from "@/lib/store";
import type { MsgExtra } from "@/lib/types";
import { Button, cx, Field, Modal } from "../ui";
import { call } from "./api";

const when = (iso?: string) => (iso ? new Date(iso).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "");

export function shareText(d: FormDef, url: string) {
  const e = d.event;
  const price = d.tickets.length ? Math.min(...d.tickets.map((t) => t.price)) : 0;
  return [d.kind === "event" ? `📅 ${d.title}` : `📝 ${d.title}`, e?.start ? `🗓 ${when(e.start)}` : "", e ? `📍 ${e.mode === "Online" ? "Online" : e.venue}` : "", d.kind === "event" ? (price ? `🎟 From ${inr(price)}` : "🎟 Free entry") : "", d.rules.deadline ? `⏳ Closes ${d.rules.deadline}` : "", d.desc ? `\n${d.desc.slice(0, 200)}` : "", `\n👉 ${url}`].filter(Boolean).join("\n");
}

/** Pick where to post inside SRIIF. */
function TargetPicker({ t, onChange, eventOnSite }: { t: Targets; onChange: (t: Targets) => void; eventOnSite?: string }) {
  const { db } = useStore();
  const chip = (on: boolean) => cx("min-h-9 rounded-full px-3 text-xs ring-1 transition", on ? "bg-brand text-white ring-brand" : "bg-white text-slate-700 ring-slate-200 hover:ring-brand");
  const tog = (k: "groups" | "startups", id: string) => onChange({ ...t, [k]: t[k].includes(id) ? t[k].filter((x) => x !== id) : [...t[k], id] });
  const groups = (db.channels ?? []).filter((c) => !c.archived);
  return (
    <div className="grid gap-3">
      {groups.length > 0 && <div><p className="mb-1.5 flex items-center gap-1 text-sm text-slate-600"><MessagesSquare size={14} aria-hidden />Chat groups</p><div className="flex flex-wrap gap-1.5">{groups.map((c) => <button key={c.id} type="button" onClick={() => tog("groups", c.id)} className={chip(t.groups.includes(c.id))}>{c.name}</button>)}</div></div>}
      <div><p className="mb-1.5 flex items-center gap-1 text-sm text-slate-600"><Users size={14} aria-hidden />Startups (direct chat)</p><div className="flex flex-wrap gap-1.5">
        <button type="button" onClick={() => onChange({ ...t, allStartups: !t.allStartups, startups: [] })} className={chip(t.allStartups)}>All startups</button>
        {!t.allStartups && db.startups.map((s) => <button key={s.id} type="button" onClick={() => tog("startups", s.id)} className={chip(t.startups.includes(s.id))}>{s.name}</button>)}
      </div></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={t.notice} onChange={(e) => onChange({ ...t, notice: e.target.checked })} /><Megaphone size={14} aria-hidden />Announcement on every startup dashboard</label>
      {eventOnSite && <p className="flex items-center gap-2 text-sm text-slate-600"><Globe size={14} aria-hidden />Website Events page: {eventOnSite}</p>}
    </div>
  );
}

export function ShareHub({ d, onChange }: { d: FormDef; onChange?: (d: FormDef) => void }) {
  const { user, update } = useStore();
  const [def, setDef] = useState(d);
  useEffect(() => { setDef(d); }, [d]); // eslint-disable-line react-hooks/set-state-in-effect
  const [origin, setOrigin] = useState("");
  useEffect(() => { setOrigin(location.origin); }, []); // eslint-disable-line react-hooks/set-state-in-effect
  const short = `${origin}/r/${def.short}`;
  const link = (via: string) => `${short}?via=${via}`;
  const [text, setText] = useState("");
  const msg = (via: string) => text ? `${text}\n👉 ${link(via)}` : shareText(def, link(via));
  const [qr, setQr] = useState("");
  useEffect(() => { if (origin) QRCode.toDataURL(link("qr"), { margin: 1, width: 300 }).then(setQr).catch(() => setQr("")); }, [origin, def.short]); // eslint-disable-line react-hooks/exhaustive-deps
  const [mode, setMode] = useState<"Now" | "Later" | "Automatic">("Now");
  const [t, setT] = useState<Targets>(NO_TARGETS);
  const [at, setAt] = useState("");
  const [auto, setAuto] = useState(def.auto);
  const [done, setDone] = useState("");
  const [copied, setCopied] = useState("");
  const live = def.status === "Open";
  const onSite = def.kind === "event" ? (def.onSite && def.audience === "public" ? "shown" : "not shown (turn on in Details)") : undefined;
  const card: MsgExtra["share"] = useMemo(() => ({ title: def.title, url: `/e?s=${def.slug}`, kind: def.kind, when: def.event?.start ? when(def.event.start) : undefined, place: def.event ? (def.event.mode === "Online" ? "Online" : def.event.venue) : undefined, price: def.kind === "event" ? (def.tickets.some((x) => x.price) ? `From ${inr(Math.min(...def.tickets.map((x) => x.price)))}` : "Free") : undefined }), [def]);
  const copy = (s: string, k: string) => { void navigator.clipboard?.writeText(s); setCopied(k); setTimeout(() => setCopied(""), 1500); };
  const flash = (s: string) => { setDone(s); setTimeout(() => setDone(""), 3000); };
  const save = async (p: Partial<FormDef>, ok: string) => {
    const r = await call<{ def: FormDef }>("", { body: { def: { ...def, ...p } } });
    if (r.error) return flash(r.error);
    setDef(r.def); onChange?.(r.def); flash(ok);
  };

  const postNow = () => {
    if (!user) return;
    const body = (text || `${def.kind === "event" ? "New event" : "Please fill this form"}: ${def.title}`).slice(0, 2000);
    update((x) => {
      const startups = t.allStartups ? x.startups.map((s) => s.id) : t.startups;
      t.groups.forEach((g) => x.messages.push({ id: uid(), channelId: g, by: user.name, role: "admin", text: body, at: nowStamp(), read: false, extra: { share: card } }));
      startups.forEach((s) => x.messages.push({ id: uid(), startupId: s, by: user.name, role: "admin", text: body, at: nowStamp(), read: false, extra: { share: card } }));
      if (t.notice) x.notices.unshift({ id: uid(), title: def.title, body: `${def.desc.slice(0, 300)}${def.desc ? " " : ""}Register: /e?s=${def.slug}`, date: today() });
      if (def.kind === "event") syncSiteEvent(x.cms.events, def);
    }, `Shared ${def.title}`);
    setT(NO_TARGETS); flash("Shared.");
  };
  const enc = encodeURIComponent;
  const ext: [string, string, string][] = [
    ["WhatsApp", `https://wa.me/?text=${enc(msg("wa"))}`, "bg-[#25D366]"],
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${enc(link("li"))}`, "bg-[#0A66C2]"],
    ["X", `https://twitter.com/intent/tweet?text=${enc(def.title)}&url=${enc(link("x"))}`, "bg-black"],
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${enc(link("fb"))}`, "bg-[#1877F2]"],
    ["Telegram", `https://t.me/share/url?url=${enc(link("tg"))}&text=${enc(def.title)}`, "bg-[#229ED9]"],
  ];
  const embed = `<iframe src="${origin}/e?s=${def.slug}" width="100%" height="900" style="border:0" title="${def.title.replace(/"/g, "")}"></iframe>`;
  const pending = def.schedules.filter((j) => !def.sent[j.id]).sort((a, b) => a.at.localeCompare(b.at));
  const autoList = autoJobs({ ...def, auto });

  return (
    <div className="grid gap-5">
      {!live && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Not published yet: people can open it only after you publish. Scheduled and automatic posts wait until then.</p>}

      <section className="rounded-2xl border border-slate-200 p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2"><h3 className="flex flex-1 items-center gap-2 font-semibold"><Users size={18} className="text-brand" aria-hidden />Inside SRIIF</h3>
          <div className="flex rounded-lg bg-slate-100 p-1 text-sm" role="tablist">{([["Now", Send], ["Later", Clock], ["Automatic", Zap]] as const).map(([m, I]) => <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={cx("flex min-h-9 items-center gap-1 rounded-md px-3", mode === m && "bg-white font-semibold shadow-sm")}><I size={14} aria-hidden />{m}</button>)}</div></div>

        {mode !== "Automatic" && <div className="grid gap-3">
          <TargetPicker t={t} onChange={setT} eventOnSite={onSite} />
          <Field label="Message (optional)"><textarea className="field min-h-16 text-sm" maxLength={2000} placeholder={`${def.kind === "event" ? "New event" : "Please fill this form"}: ${def.title}`} value={text} onChange={(e) => setText(e.target.value)} /></Field>
          {mode === "Now" ? <div className="flex items-center gap-3"><Button disabled={!hasTargets(t)} onClick={postNow}><Send size={15} aria-hidden />Share now</Button>{done && <span className="flex items-center gap-1 text-sm text-emerald-700" role="status"><Check size={14} aria-hidden />{done}</span>}</div>
            : <div className="flex flex-wrap items-end gap-2">
              <Field label="Post on"><input className="field" type="datetime-local" min={localIso(new Date())} value={at} onChange={(e) => setAt(e.target.value)} /></Field>
              <div className="flex gap-1">{[["Tomorrow 9 am", 1, 9], ["In 3 days", 3, 10], ["Next Monday", -1, 9]].map(([l, dd, h]) => <button key={l as string} type="button" onClick={() => { const x = new Date(); if (dd === -1) x.setDate(x.getDate() + ((8 - x.getDay()) % 7 || 7)); else x.setDate(x.getDate() + (dd as number)); x.setHours(h as number, 0, 0, 0); setAt(localIso(x)); }} className="min-h-11 rounded-lg bg-slate-100 px-2 text-xs hover:bg-slate-200">{l}</button>)}</div>
              <Button disabled={!hasTargets(t) || !at} onClick={() => { void save({ schedules: [...def.schedules, { id: `job-${uid().slice(0, 8)}`, at, text, targets: t, label: "Scheduled post" }] }, `Scheduled for ${when(at)}.`); setT(NO_TARGETS); setAt(""); setText(""); }}><CalendarClock size={15} aria-hidden />Schedule</Button>
              {done && <span className="text-sm text-emerald-700" role="status">{done}</span>}
            </div>}
          {mode === "Later" && pending.length > 0 && <ul className="mt-1 grid gap-1.5">{pending.map((j) => <li key={j.id} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm"><Clock size={14} className="text-brand" aria-hidden /><b>{when(j.at)}</b><span className="min-w-0 flex-1 truncate text-slate-600">{[j.targets.groups.length && `${j.targets.groups.length} group(s)`, j.targets.allStartups ? "all startups" : j.targets.startups.length && `${j.targets.startups.length} startup(s)`, j.targets.notice && "dashboards"].filter(Boolean).join(", ")}{j.text && ` · ${j.text}`}</span><button aria-label="Cancel scheduled post" onClick={() => save({ schedules: def.schedules.filter((x) => x.id !== j.id) }, "Cancelled.")} className="flex size-8 items-center justify-center rounded hover:bg-red-50 hover:text-red-700"><Trash2 size={14} aria-hidden /></button></li>)}</ul>}
          {mode === "Later" && Object.keys(def.sent).length > 0 && <p className="text-xs text-slate-500">{Object.keys(def.sent).length} post(s) already sent.</p>}
        </div>}

        {mode === "Automatic" && <div className="grid gap-4">
          <div className="grid gap-2 rounded-xl bg-slate-50 p-3 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={auto.onPublish} onChange={(e) => setAuto({ ...auto, onPublish: e.target.checked })} /><Send size={14} aria-hidden />Post as soon as it is published</label>
            {def.kind === "event" && <label className="flex flex-wrap items-center gap-2"><Bell size={14} aria-hidden />Reminder<select className="field w-40" value={auto.reminderHours} onChange={(e) => setAuto({ ...auto, reminderHours: Number(e.target.value) })}><option value={0}>Off</option><option value={1}>1 hour before</option><option value={3}>3 hours before</option><option value={24}>1 day before</option><option value={48}>2 days before</option><option value={168}>1 week before</option></select></label>}
            <label className="flex items-center gap-2"><input type="checkbox" checked={auto.lastCall} disabled={!def.rules.deadline} onChange={(e) => setAuto({ ...auto, lastCall: e.target.checked })} /><Megaphone size={14} aria-hidden />&quot;Last day to register&quot; on the closing day {!def.rules.deadline && <span className="text-xs text-slate-500">(set a closing date in Details)</span>}</label>
          </div>
          <div><p className="mb-2 text-sm font-medium">Post these to</p><TargetPicker t={auto.targets} onChange={(x) => setAuto({ ...auto, targets: x })} /></div>
          {autoList.length > 0 && <ul className="grid gap-1 text-xs text-slate-600">{autoList.map((j) => <li key={j.id} className="flex items-center gap-2"><Zap size={12} className="text-amber-500" aria-hidden />{j.label}{j.at && ` · ${when(j.at)}`}{def.sent[j.id] && <span className="text-emerald-700">· sent</span>}</li>)}</ul>}
          <div className="flex items-center gap-3"><Button onClick={() => save({ auto }, "Automatic posts saved.")} disabled={JSON.stringify(auto) === JSON.stringify(def.auto)}><Zap size={15} aria-hidden />Save automatic posts</Button>{done && <span className="text-sm text-emerald-700" role="status">{done}</span>}</div>
        </div>}
      </section>

      <section className="rounded-2xl border border-slate-200 p-4">
        <h3 className="mb-3 flex items-center gap-2 font-semibold"><Share2 size={18} className="text-brand" aria-hidden />Outside</h3>
        <div className="mb-1 flex gap-2"><input className="field font-mono text-sm" readOnly value={short} aria-label="Short link" /><Button variant="outline" onClick={() => copy(link("copy"), "l")}>{copied === "l" ? <Check size={14} aria-hidden /> : <Link2 size={14} aria-hidden />}{copied === "l" ? "Copied" : "Copy"}</Button></div>
        <p className="mb-3 text-xs text-slate-500">Short link. Clicks from each app are counted in Analytics.</p>
        <div className="flex flex-wrap gap-2">
          {ext.map(([n, href, bg]) => <a key={n} href={href} target="_blank" rel="noreferrer" className={cx("inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-semibold text-white", bg)}>{n}</a>)}
          <a href={`mailto:?subject=${enc(def.title)}&body=${enc(msg("email"))}`} className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-slate-300 px-3 text-sm font-semibold"><Mail size={14} aria-hidden />Email</a>
          <button type="button" onClick={() => copy(msg("copy"), "t")} className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-slate-300 px-3 text-sm font-semibold"><Copy size={14} aria-hidden />{copied === "t" ? "Copied" : "Copy message"}</button>
          <button type="button" onClick={() => { if (navigator.share) void navigator.share({ title: def.title, text: msg("web"), url: link("web") }).catch(() => undefined); else copy(msg("copy"), "t"); }} className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-slate-300 px-3 text-sm font-semibold"><Share2 size={14} aria-hidden />More apps</button>
        </div>
        <div className="mt-4 grid items-start gap-4 sm:grid-cols-[auto_1fr]">
          {/* eslint-disable-next-line @next/next/no-img-element -- generated QR */}
          {qr && <div className="text-center"><img src={qr} alt="QR code for the link" width={140} height={140} className="rounded-lg border border-slate-200" /><a href={qr} download={`${def.slug}-qr.png`} className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-brand underline"><Download size={12} aria-hidden />QR for posters</a></div>}
          <Field label="Embed on another website"><div className="flex gap-2"><textarea className="field min-h-20 font-mono text-[11px]" readOnly value={embed} /><Button variant="outline" onClick={() => copy(embed, "e")}>{copied === "e" ? "Copied" : "Copy"}</Button></div></Field>
        </div>
      </section>
    </div>
  );
}

/** "Share" button that opens the hub in a pop-up. */
export function ShareButton({ d, size = "sm", onChange }: { d: FormDef; size?: "sm" | "md"; onChange?: (d: FormDef) => void }) {
  const [open, setOpen] = useState(false);
  return <>
    <Button size={size} variant="outline" onClick={() => setOpen(true)}><Share2 size={14} aria-hidden />Share</Button>
    <Modal wide open={open} onClose={() => setOpen(false)} title={`Share: ${d.title}`}><ShareHub d={d} onChange={onChange} /></Modal>
  </>;
}
