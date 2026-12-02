"use client";

// Rich message cards: poll, meeting invite, checklist, voice note and file/image.
import { BarChart3, CalendarClock, CalendarX2, Check, CheckSquare, Download, ExternalLink, FileText, Lock, MapPin, Pencil, Repeat, Users, Video } from "lucide-react";
import { useState } from "react";
import { googleCalUrl, icsFor, meetingStart } from "@/lib/chat";
import type { MeetingInfo, Message } from "@/lib/types";
import { FileActions, fileUrl } from "../files";
import { cx } from "../ui";

const muted = (mine: boolean) => (mine ? "text-white/70" : "text-slate-500");

export function PollCard({ m, me, mine, now, onVote, onClose, onAdd, canClose }: { m: Message; me: string; mine: boolean; now: string; onVote: (i: number) => void; onClose: () => void; onAdd: (t: string) => void; canClose: boolean }) {
  const p = m.extra!.poll!;
  const [add, setAdd] = useState("");
  const [voters, setVoters] = useState(false);
  const expired = !!p.deadline && now.slice(0, 10) > p.deadline;
  const closed = p.closed || expired;
  const total = new Set(p.options.flatMap((o) => o.votes)).size;
  return (
    <div className="mb-1 min-w-60">
      <p className="mb-1 flex items-center gap-1.5 font-semibold"><BarChart3 size={15} aria-hidden />{p.q}</p>
      <p className={cx("mb-2 flex flex-wrap gap-x-2 text-[11px]", muted(mine))}>
        <span>{p.multi ? "Select one or more" : "Select one"}</span>
        {p.anonymous && <span className="inline-flex items-center gap-0.5"><Lock size={10} aria-hidden />Anonymous</span>}
        {p.deadline && <span>{expired ? "Ended" : "Ends"} {p.deadline}</span>}
        {p.closed && <span className="font-semibold">Closed</span>}
      </p>
      <ul className="grid gap-1.5">{p.options.map((o, i) => {
        const pct = total ? Math.round((o.votes.length / total) * 100) : 0, on = o.votes.includes(me);
        return <li key={i}><button disabled={closed} onClick={() => onVote(i)} className={cx("relative w-full overflow-hidden rounded-lg px-2 py-1.5 text-left text-xs ring-1 disabled:cursor-default", mine ? "ring-white/40" : "ring-slate-200", on && "font-semibold")}>
          <span className={cx("absolute inset-y-0 left-0 transition-all", mine ? "bg-white/25" : "bg-brand/15")} style={{ width: `${pct}%` }} aria-hidden />
          <span className="relative flex items-center gap-2">{on ? <Check size={13} aria-hidden /> : <span className="size-3 rounded-full ring-1 ring-current" aria-hidden />}<span className="flex-1">{o.text}</span>{o.votes.length} · {pct}%</span>
        </button>{voters && !p.anonymous && o.votes.length > 0 && <p className={cx("mt-0.5 pl-6 text-[11px]", muted(mine))}>{o.votes.join(", ")}</p>}</li>;
      })}</ul>
      {p.allowAdd && !closed && p.options.length < 12 && <form className="mt-1.5 flex gap-1" onSubmit={(e) => { e.preventDefault(); if (add.trim()) { onAdd(add.trim()); setAdd(""); } }}>
        <input className={cx("min-h-8 flex-1 rounded-lg px-2 text-xs", mine ? "bg-white/15 placeholder:text-white/60" : "bg-slate-50 ring-1 ring-slate-200")} maxLength={100} placeholder="Add an option" value={add} onChange={(e) => setAdd(e.target.value)} />
        <button className={cx("rounded-lg px-2 text-xs font-semibold", mine ? "bg-white text-brand" : "bg-brand text-white")}>Add</button>
      </form>}
      <p className={cx("mt-1.5 flex flex-wrap items-center gap-3 text-[11px]", muted(mine))}>
        <span>{total} voted</span>
        {!p.anonymous && total > 0 && <button className="underline" onClick={() => setVoters(!voters)}>{voters ? "Hide votes" : "View votes"}</button>}
        {canClose && !p.closed && <button className="underline" onClick={onClose}>Close poll</button>}
      </p>
    </div>
  );
}

const fmtWhen = (mt: MeetingInfo) => {
  const d = meetingStart(mt);
  return `${d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}, ${mt.time}–${mt.end || mt.time}`;
};

export function MeetingCard({ m, me, mine, nowMs, attendeeNames, canManage, onRsvp, onEdit, onCancel, onNotes }: {
  m: Message; me: string; mine: boolean; nowMs: number; attendeeNames: string[]; canManage: boolean;
  onRsvp: (r: "Yes" | "Maybe" | "No") => void; onEdit: () => void; onCancel: () => void; onNotes: (t: string) => void;
}) {
  const raw = m.extra!.meeting!;
  // Older invites had fewer fields.
  const mt = { ...raw, end: raw.end || raw.time, attendees: raw.attendees ?? [], rsvp: raw.rsvp ?? {}, capacity: raw.capacity ?? 0, room: raw.room ?? raw.place ?? "", link: raw.link ?? "", mode: raw.mode ?? "In person", status: raw.status ?? "Scheduled", seq: raw.seq ?? 0 };
  const start = meetingStart(mt), end = new Date(`${mt.date}T${mt.end || mt.time}:00+05:30`);
  const cancelled = mt.status === "Cancelled", past = nowMs > end.getTime();
  const joinable = !!mt.link && !cancelled && nowMs >= start.getTime() - 10 * 60000 && nowMs <= end.getTime();
  const ics = `data:text/calendar;charset=utf-8,${encodeURIComponent(icsFor(mt, m.id))}`;
  const yes = Object.entries(mt.rsvp).filter(([, v]) => v === "Yes").map(([k]) => k);
  const count = (r: string) => Object.values(mt.rsvp).filter((x) => x === r).length;
  const full = !!mt.capacity && yes.length >= mt.capacity && mt.rsvp[me] !== "Yes";
  const [showList, setShowList] = useState(false);
  const [notes, setNotes] = useState(mt.notes ?? "");
  const [editNotes, setEditNotes] = useState(false);
  const chip = mine ? "ring-white/50" : "bg-white ring-slate-200";
  return (
    <div className={cx("mb-1 min-w-64 max-w-sm rounded-xl p-2.5", cancelled ? (mine ? "bg-white/10" : "bg-slate-100") : mine ? "bg-white/15" : "bg-emerald-50")}>
      <div className="flex gap-2.5">
        <span className={cx("flex w-12 shrink-0 flex-col items-center rounded-lg bg-white py-1 text-center", cancelled ? "text-slate-400" : mine ? "text-brand" : "text-emerald-700 ring-1 ring-emerald-200")}>
          <span className="text-[10px] font-bold uppercase">{start.toLocaleDateString("en-IN", { month: "short", timeZone: "Asia/Kolkata" })}</span>
          <span className="text-lg font-bold leading-none">{start.toLocaleDateString("en-IN", { day: "numeric", timeZone: "Asia/Kolkata" })}</span>
        </span>
        <div className="min-w-0 flex-1 text-xs">
          <p className={cx("text-sm font-semibold", cancelled && "line-through")}>{mt.title}</p>
          <p className="flex items-center gap-1"><CalendarClock size={12} aria-hidden />{fmtWhen(mt)}{mt.repeat && mt.repeat !== "none" && <span className="inline-flex items-center gap-0.5"><Repeat size={11} aria-hidden />{mt.repeat}</span>}</p>
          {(mt.room || mt.mode !== "Online") && <p className="flex items-center gap-1"><MapPin size={12} aria-hidden />{mt.room || "SRIIF office"}{mt.mode === "Hybrid" && " · hybrid"}</p>}
          {mt.link && <p className="flex items-center gap-1"><Video size={12} aria-hidden />Online meeting</p>}
          {attendeeNames.length > 0 && <p className="flex items-center gap-1"><Users size={12} aria-hidden /><span className="truncate">{attendeeNames.join(", ")}</span></p>}
          {cancelled && <p className="mt-1 font-semibold text-red-600">Cancelled</p>}
          {mt.seq > 0 && !cancelled && <p className={cx("mt-0.5 text-[11px]", muted(mine))}>Updated</p>}
        </div>
      </div>
      {mt.agenda && <p className="mt-2 whitespace-pre-wrap rounded-lg bg-white/60 p-2 text-xs text-slate-700">{mt.agenda}</p>}
      {!cancelled && <div className="mt-2 flex flex-wrap gap-1">
        {!past && (["Yes", "Maybe", "No"] as const).map((r) => <button key={r} disabled={r === "Yes" && full} onClick={() => onRsvp(r)} className={cx("min-h-8 rounded-full px-2.5 text-[11px] font-semibold ring-1 disabled:opacity-40", mt.rsvp[me] === r ? (mine ? "bg-white text-brand ring-white" : "bg-emerald-600 text-white ring-emerald-600") : chip)}>{r} {count(r) || ""}</button>)}
        {joinable && <a href={mt.link} target="_blank" rel="noreferrer" className="inline-flex min-h-8 items-center gap-1 rounded-full bg-emerald-600 px-3 text-[11px] font-semibold text-white"><Video size={12} aria-hidden />Join now</a>}
        <a href={ics} download={`${mt.title.replace(/[^\w]+/g, "-").slice(0, 40) || "meeting"}.ics`} className={cx("inline-flex min-h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold ring-1", chip)}><Download size={12} aria-hidden />.ics</a>
        <a href={googleCalUrl(mt)} target="_blank" rel="noreferrer" className={cx("inline-flex min-h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold ring-1", chip)}><ExternalLink size={12} aria-hidden />Google Calendar</a>
      </div>}
      <p className={cx("mt-1.5 flex flex-wrap gap-3 text-[11px]", muted(mine))}>
        {mt.capacity > 0 && <span>{yes.length}/{mt.capacity} seats</span>}
        {Object.keys(mt.rsvp).length > 0 && <button className="underline" onClick={() => setShowList(!showList)}>{showList ? "Hide replies" : "See who's coming"}</button>}
        {canManage && !cancelled && !past && <><button className="inline-flex items-center gap-0.5 underline" onClick={onEdit}><Pencil size={10} aria-hidden />Reschedule</button><button className="inline-flex items-center gap-0.5 underline" onClick={onCancel}><CalendarX2 size={10} aria-hidden />Cancel</button></>}
        {canManage && past && !editNotes && <button className="underline" onClick={() => setEditNotes(true)}>{mt.notes ? "Edit notes" : "Add notes & action items"}</button>}
      </p>
      {showList && <ul className="mt-1 grid gap-0.5 text-[11px]">{(["Yes", "Maybe", "No"] as const).map((r) => { const l = Object.entries(mt.rsvp).filter(([, v]) => v === r).map(([k]) => k); return l.length ? <li key={r}><b>{r}:</b> {l.join(", ")}</li> : null; })}</ul>}
      {mt.notes && !editNotes && <div className="mt-2 rounded-lg bg-white/70 p-2 text-xs text-slate-700"><b>Notes</b><p className="whitespace-pre-wrap">{mt.notes}</p></div>}
      {editNotes && <form className="mt-2 grid gap-1" onSubmit={(e) => { e.preventDefault(); onNotes(notes); setEditNotes(false); }}>
        <textarea className="field min-h-20 text-xs text-slate-800" maxLength={3000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Decisions and action items" />
        <span className="flex gap-1"><button className="rounded-lg bg-brand px-3 py-1 text-xs font-semibold text-white">Save notes</button><button type="button" className="text-xs underline" onClick={() => setEditNotes(false)}>Cancel</button></span>
      </form>}
    </div>
  );
}

export function ChecklistCard({ m, me, mine, onTick }: { m: Message; me: string; mine: boolean; onTick: (i: number) => void }) {
  const c = m.extra!.checklist!;
  const done = c.items.filter((i) => i.done.length > 0).length;
  return (
    <div className="mb-1 min-w-56">
      <p className="mb-1 flex items-center gap-1.5 font-semibold"><CheckSquare size={15} aria-hidden />{c.title}</p>
      <p className={cx("mb-1.5 text-[11px]", muted(mine))}>{done}/{c.items.length} done</p>
      <ul className="grid gap-1">{c.items.map((it, i) => {
        const on = it.done.includes(me);
        return <li key={i}><button onClick={() => onTick(i)} className="flex w-full items-start gap-2 text-left text-xs" title={it.done.join(", ") || "Not done"}>
          <span className={cx("mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border", on ? (mine ? "border-white bg-white text-brand" : "border-brand bg-brand text-white") : "border-current")}>{on && <Check size={11} aria-hidden />}</span>
          <span className={cx("flex-1", it.done.length > 0 && "line-through opacity-75")}>{it.text}{it.done.length > 0 && <span className={cx("ml-1 text-[10px] no-underline", muted(mine))}>({it.done.join(", ")})</span>}</span>
        </button></li>;
      })}</ul>
    </div>
  );
}

const isImage = (n: string) => /\.(png|jpe?g|webp)$/i.test(n);

export function FileCard({ m, mine }: { m: Message; mine: boolean }) {
  const f = m.extra!.file!;
  const url = fileUrl(f);
  if (url && isImage(f.name)) {
    return <a href={url} target="_blank" rel="noreferrer" className="mb-1 block overflow-hidden rounded-lg">
      {/* eslint-disable-next-line @next/next/no-img-element -- private file served by the API */}
      <img src={url} alt={f.name} className="max-h-64 w-full object-cover" loading="lazy" />
    </a>;
  }
  return <div className={cx("mb-1 flex items-center gap-2 rounded-lg p-2", mine ? "bg-white/15" : "bg-slate-50")}><FileText size={22} aria-hidden /><span className="min-w-0 flex-1 truncate text-xs font-medium">{f.name}</span>{f.fileId && <span className={mine ? "[&_a]:text-white [&_button]:text-white" : ""}><FileActions file={f} compact /></span>}</div>;
}

export function VoiceCard({ m }: { m: Message }) {
  const url = fileUrl(m.extra!.voice!);
  return url ? <audio controls preload="none" src={url} className="mb-1 h-10 w-60 max-w-full" aria-label="Voice note" /> : <p className="text-xs">Voice note</p>;
}

/** Event / form shared by SRIIF: a card with a Register / Open button. */
export function ShareCard({ m, mine }: { m: Message; mine: boolean }) {
  const c = m.extra!.share!;
  return (
    <a href={c.url} target="_blank" rel="noreferrer" className={cx("mb-1 block min-w-60 overflow-hidden rounded-xl ring-1", mine ? "bg-white/10 ring-white/30" : "bg-white ring-slate-200")}>
      <span className={cx("block px-3 py-1 text-[10px] font-bold uppercase tracking-wider", mine ? "bg-white/20" : "bg-brand-50 text-brand")}>{c.kind === "event" ? "Event" : "Form"}</span>
      <span className="block px-3 pt-2 font-semibold">{c.title}</span>
      <span className={cx("block px-3 text-xs", muted(mine))}>{[c.when, c.place, c.price].filter(Boolean).join(" · ")}</span>
      <span className={cx("m-3 mt-2 flex min-h-9 items-center justify-center rounded-lg text-sm font-bold", mine ? "bg-white text-brand" : "bg-brand text-white")}>{c.kind === "event" ? "Register" : "Open form"}</span>
    </a>
  );
}
