// Chat rules shared by the browser and the server: cleaning new rich messages (polls, meetings, checklists, files,
// voice notes, mentions), merging only a user's own votes/RSVPs/ticks/reactions/seen marks, author-only edits,
// and calendar files for meeting invites.
import type { Channel, DB, FileRef, MeetingInfo, Message, MsgExtra } from "./types";

export const REACTIONS = ["👍", "❤️", "😂", "🎉", "🙏", "✅", "👀", "🔥"];
/** Authors can edit or delete their own message for this long. */
export const EDIT_WINDOW_MIN = 15;

const s = (v: unknown, max: number) => String(v ?? "").slice(0, max);
const DATE = /^\d{4}-\d{2}-\d{2}$/, TIME = /^\d{2}:\d{2}$/;
const httpsLink = (v: unknown) => { const t = s(v, 300).trim(); return /^https:\/\/[^\s<>"']+$/i.test(t) ? t : ""; };
const stamp = (at: string) => Date.parse(at.length > 10 ? at.replace(" ", "T") : `${at}T00:00`);

/** Minutes between two "YYYY-MM-DD HH:MM" stamps. */
export const minutesBetween = (a: string, b: string) => (stamp(b) - stamp(a)) / 60000;
export const canEditOwn = (m: Message, name: string, now: string) => m.by === name && !m.extra?.deleted && minutesBetween(m.at, now) <= EDIT_WINDOW_MIN;

/** Well-formed meeting (used for a new invite and for an author's reschedule). */
export function cleanMeeting(x: unknown, keepRsvp?: MeetingInfo["rsvp"]): MeetingInfo | undefined {
  if (!x || typeof x !== "object") return undefined;
  const m = x as Partial<MeetingInfo>;
  if (!DATE.test(String(m.date)) || !TIME.test(String(m.time)) || !s(m.title, 120).trim()) return undefined;
  const end = TIME.test(String(m.end)) && String(m.end) > String(m.time) ? String(m.end) : addMinutes(String(m.time), Number(m.mins) || 30);
  return {
    title: s(m.title, 120).trim(), agenda: s(m.agenda, 1500), date: String(m.date), time: String(m.time), end,
    repeat: m.repeat === "weekly" || m.repeat === "monthly" ? m.repeat : "none",
    mode: m.mode === "Online" || m.mode === "Hybrid" ? m.mode : "In person",
    room: s(m.room ?? m.place, 120), link: httpsLink(m.link),
    attendees: Array.isArray(m.attendees) ? m.attendees.slice(0, 200).map((a) => s(a, 40)) : [],
    capacity: Math.max(0, Math.min(1000, Math.round(Number(m.capacity) || 0))),
    rsvp: keepRsvp ?? {}, status: m.status === "Cancelled" ? "Cancelled" : "Scheduled", seq: Math.max(0, Math.round(Number(m.seq) || 0)),
    notes: m.notes ? s(m.notes, 3000) : undefined,
  };
}
const addMinutes = (t: string, n: number) => { const [h, mi] = t.split(":").map(Number); const x = Math.min(23 * 60 + 59, h * 60 + mi + n); return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`; };

/** Well-formed extra for a NEW message; votes, RSVPs, ticks and reactions start empty. */
export function cleanExtra(x: unknown, keepFile: (f: FileRef) => FileRef | undefined): MsgExtra | undefined {
  if (!x || typeof x !== "object") return undefined;
  const e = x as MsgExtra, out: MsgExtra = {};
  if (typeof e.replyTo === "string") out.replyTo = s(e.replyTo, 40);
  if (e.forwarded) out.forwarded = true;
  for (const k of ["file", "voice"] as const) {
    const f = e[k];
    if (f && typeof f === "object") { const kept = keepFile({ name: s(f.name, 200), fileId: f.fileId }); if (kept) out[k] = kept; }
  }
  if (e.poll && Array.isArray(e.poll.options)) {
    const options = e.poll.options.slice(0, 12).map((o) => ({ text: s(o?.text, 100).trim(), votes: [] as string[] })).filter((o) => o.text);
    if (s(e.poll.q, 200).trim() && options.length >= 2) {
      out.poll = { q: s(e.poll.q, 200).trim(), options, multi: !!e.poll.multi, anonymous: !!e.poll.anonymous, allowAdd: !!e.poll.allowAdd, ...(DATE.test(String(e.poll.deadline)) ? { deadline: String(e.poll.deadline) } : {}) };
    }
  }
  const mt = cleanMeeting(e.meeting);
  if (mt) out.meeting = { ...mt, status: "Scheduled", seq: 0, notes: undefined };
  if (e.checklist && Array.isArray(e.checklist.items)) {
    const items = e.checklist.items.slice(0, 30).map((i) => ({ text: s(i?.text, 160).trim(), done: [] as string[] })).filter((i) => i.text);
    if (items.length) out.checklist = { title: s(e.checklist.title, 120).trim() || "Checklist", items };
  }
  if (Array.isArray(e.mentions)) out.mentions = Array.from(new Set(e.mentions.slice(0, 20).map((m) => s(m, 80)).filter(Boolean)));
  return Object.keys(out).length ? out : undefined;
}

/** Toggle `name` in a list to match `want`. */
const setIn = (list: string[], name: string, want: boolean) => (want ? [...list.filter((v) => v !== name), name] : list.filter((v) => v !== name));

/**
 * Apply only `name`'s own changes from before→after onto the stored message: poll votes (and a new option when the
 * poll allows it), RSVP, checklist ticks, reactions and the seen mark. The author may also close their poll,
 * reschedule/cancel their meeting and add notes.
 */
export function mergeOwn(cur: Message, before: Message, after: Message, name: string, isAuthor: boolean, now = "") {
  const b = before.extra ?? {}, a = after.extra ?? {};
  const e: MsgExtra = structuredClone(cur.extra ?? {});
  if (e.poll && a.poll) {
    const open = !e.poll.closed && !(e.poll.deadline && now && now.slice(0, 10) > e.poll.deadline);
    if (open && e.poll.allowAdd && a.poll.options.length > e.poll.options.length && e.poll.options.length < 12) {
      const t = s(a.poll.options[e.poll.options.length]?.text, 100).trim();
      if (t && !e.poll.options.some((o) => o.text === t)) e.poll.options.push({ text: t, votes: [] });
    }
    if (open) {
      let mine = e.poll.options.map((_, i) => !!a.poll!.options[i]?.votes?.includes(name));
      if (!e.poll.multi && mine.filter(Boolean).length > 1) mine = mine.map(() => false);
      const changed = e.poll.options.some((_, i) => !!b.poll?.options[i]?.votes?.includes(name) !== mine[i]);
      if (changed) e.poll.options.forEach((o, i) => { o.votes = setIn(o.votes, name, mine[i]); });
    }
    if (isAuthor && a.poll.closed) e.poll.closed = true;
  }
  if (e.meeting && a.meeting) {
    const r = a.meeting.rsvp?.[name];
    if (r !== b.meeting?.rsvp?.[name] && e.meeting.status !== "Cancelled") {
      const yes = Object.entries(e.meeting.rsvp).filter(([k, v]) => v === "Yes" && k !== name).length;
      if (r === "Yes" && e.meeting.capacity && yes >= e.meeting.capacity) { /* full: ignore */ }
      else if (r === "Yes" || r === "Maybe" || r === "No") e.meeting.rsvp[name] = r;
      else delete e.meeting.rsvp[name];
    }
    if (isAuthor && JSON.stringify({ ...a.meeting, rsvp: 0 }) !== JSON.stringify({ ...b.meeting, rsvp: 0 })) {
      const next = cleanMeeting(a.meeting, e.meeting.rsvp);
      if (next) e.meeting = { ...next, seq: e.meeting.seq + 1 };
    }
  }
  if (e.checklist && a.checklist) {
    e.checklist.items.forEach((it, i) => {
      const had = !!b.checklist?.items[i]?.done?.includes(name), has = !!a.checklist!.items[i]?.done?.includes(name);
      if (had !== has) it.done = setIn(it.done, name, has);
    });
  }
  for (const emo of REACTIONS) {
    const had = !!b.reactions?.[emo]?.includes(name), has = !!a.reactions?.[emo]?.includes(name);
    if (had === has) continue;
    const list = setIn((e.reactions ??= {})[emo] ?? [], name, has);
    if (list.length) e.reactions[emo] = list; else delete e.reactions[emo];
  }
  if (a.seenBy?.[name] && !e.seenBy?.[name] && cur.by !== name) (e.seenBy ??= {})[name] = now || s(a.seenBy[name], 16);
  cur.extra = Object.keys(e).length ? e : undefined;
}

/** Author's own edit or delete within the edit window. Returns true if applied. */
export function applyAuthorEdit(cur: Message, after: Message, name: string, now: string) {
  if (!canEditOwn(cur, name, now)) return false;
  if (after.extra?.deleted) { cur.text = ""; cur.extra = { deleted: true }; return true; }
  const t = s(after.text, 4000);
  if (t !== cur.text && t.trim()) { cur.text = t; cur.extra = { ...cur.extra, edited: now }; return true; }
  return false;
}

/** Others' names in anonymous polls are hidden from non-admins (own vote stays visible so it can be changed). */
export function hideAnonymous(m: Message, viewer: string): Message {
  if (!m.extra?.poll?.anonymous) return m;
  return { ...m, extra: { ...m.extra, poll: { ...m.extra.poll, options: m.extra.poll.options.map((o) => ({ ...o, votes: o.votes.map((v, i) => (v === viewer ? v : `anonymous-${i}`)) })) } } };
}

/** Channels a startup belongs to. */
export const channelsOf = (db: Pick<DB, "channels">, sid: string): Channel[] => (db.channels ?? []).filter((c) => c.members.includes(sid));

/** Start of a meeting as a Date (India time). */
export const meetingStart = (m: MeetingInfo) => new Date(`${m.date}T${m.time}:00+05:30`);
const icsTime = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (t: string) => t.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");

/** iCalendar file for an invite; a cancelled meeting produces a CANCEL so calendars remove it. */
export function icsFor(m: MeetingInfo, uid: string) {
  const start = meetingStart(m), end = new Date(`${m.date}T${m.end || m.time}:00+05:30`);
  const where = [m.room, m.link].filter(Boolean).join(" · ");
  const rule = m.repeat === "weekly" ? "RRULE:FREQ=WEEKLY;COUNT=12" : m.repeat === "monthly" ? "RRULE:FREQ=MONTHLY;COUNT=12" : "";
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SRIIF//Portal//EN", `METHOD:${m.status === "Cancelled" ? "CANCEL" : "PUBLISH"}`, "BEGIN:VEVENT",
    `UID:${uid}@sriif`, `SEQUENCE:${m.seq ?? 0}`, `DTSTAMP:${icsTime(new Date())}`, `DTSTART:${icsTime(start)}`, `DTEND:${icsTime(end > start ? end : new Date(start.getTime() + 30 * 60000))}`,
    ...(rule ? [rule] : []), `SUMMARY:${esc(m.title)}`, `DESCRIPTION:${esc(m.agenda || "")}`, `LOCATION:${esc(where)}`,
    `STATUS:${m.status === "Cancelled" ? "CANCELLED" : "CONFIRMED"}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}

/** Google Calendar "add event" link. */
export function googleCalUrl(m: MeetingInfo) {
  const start = meetingStart(m), end = new Date(`${m.date}T${m.end || m.time}:00+05:30`);
  const q = new URLSearchParams({ action: "TEMPLATE", text: m.title, dates: `${icsTime(start)}/${icsTime(end)}`, details: m.agenda || "", location: [m.room, m.link].filter(Boolean).join(" · ") });
  return `https://calendar.google.com/calendar/render?${q}`;
}
