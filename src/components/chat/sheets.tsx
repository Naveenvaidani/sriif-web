"use client";

// Composer pop-ups: poll, meeting invite, checklist, group settings and forward.
import { AlertTriangle, X } from "lucide-react";
import { useState } from "react";
import { bookable } from "@/lib/facilities";
import { today, useStore } from "@/lib/store";
import type { Channel, DB, MeetingInfo, MsgExtra } from "@/lib/types";
import { Button, cx, Field, Modal } from "../ui";
import type { Target } from "./model";

export function PollSheet({ open, onClose, onSend }: { open: boolean; onClose: () => void; onSend: (p: NonNullable<MsgExtra["poll"]>) => void }) {
  const blank = { q: "", opts: ["", ""], multi: false, anonymous: false, allowAdd: false, deadline: "" };
  const [f, setF] = useState(blank);
  const ok = f.q.trim() && f.opts.filter((o) => o.trim()).length >= 2;
  return (
    <Modal open={open} onClose={onClose} title="Create a poll">
      <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (!ok) return; onSend({ q: f.q.trim(), options: f.opts.filter((o) => o.trim()).map((t) => ({ text: t.trim(), votes: [] })), multi: f.multi, anonymous: f.anonymous, allowAdd: f.allowAdd, ...(f.deadline ? { deadline: f.deadline } : {}) }); setF(blank); }}>
        <Field label="Question"><input className="field" maxLength={200} required value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /></Field>
        {f.opts.map((o, i) => <div key={i} className="flex gap-2"><input className="field flex-1" maxLength={100} placeholder={`Option ${i + 1}`} value={o} onChange={(e) => setF({ ...f, opts: f.opts.map((x, j) => (j === i ? e.target.value : x)) })} />{f.opts.length > 2 && <button type="button" aria-label="Remove option" onClick={() => setF({ ...f, opts: f.opts.filter((_, j) => j !== i) })} className="flex size-11 items-center justify-center rounded-lg hover:bg-slate-100"><X size={16} aria-hidden /></button>}</div>)}
        {f.opts.length < 12 && <Button type="button" variant="outline" size="sm" className="justify-self-start" onClick={() => setF({ ...f, opts: [...f.opts, ""] })}>+ Add option</Button>}
        <div className="grid gap-2 rounded-xl bg-slate-50 p-3 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.multi} onChange={(e) => setF({ ...f, multi: e.target.checked })} />Allow more than one answer</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.anonymous} onChange={(e) => setF({ ...f, anonymous: e.target.checked })} />Anonymous (only counts are shown)</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.allowAdd} onChange={(e) => setF({ ...f, allowAdd: e.target.checked })} />Members can add options</label>
          <Field label="Voting closes after (optional)"><input className="field" type="date" min={today()} value={f.deadline} onChange={(e) => setF({ ...f, deadline: e.target.value })} /></Field>
        </div>
        <Button type="submit" disabled={!ok}>Send poll</Button>
      </form>
    </Modal>
  );
}

const range = (slot: string): [string, string] | null => {
  if (slot === "Full day") return ["00:00", "23:59"];
  const t = slot.match(/(\d{1,2}[:.]\d{2})\D+(\d{1,2}[:.]\d{2})/);
  return t ? [t[1].replace(".", ":").padStart(5, "0"), t[2].replace(".", ":").padStart(5, "0")] : null;
};
/** Bookings and blocks of a room that overlap a time window (only what this user can see). */
export function roomBusy(db: DB, room: string, date: string, from: string, to: string) {
  const hit = (slot: string) => { const r = range(slot); return !r || (r[0] < to && from < r[1]); };
  return [
    ...db.blocks.filter((b) => b.facility === room && b.date === date && hit(b.slot)).map((b) => `${b.kind} (${b.slot})`),
    ...db.startups.flatMap((s) => s.bookings.filter((b) => b.facility === room && b.date === date && (b.status === "Approved" || b.status === "Pending") && hit(b.slot)).map((b) => `${s.name} ${b.status.toLowerCase()} (${b.slot})`)),
  ];
}

export const blankMeeting = (): MeetingInfo => ({ title: "", agenda: "", date: "", time: "11:00", end: "11:30", repeat: "none", mode: "In person", room: "", link: "", attendees: [], capacity: 0, rsvp: {}, status: "Scheduled", seq: 0 });

export function MeetingSheet({ open, initial, target, onClose, onSend }: { open: boolean; initial?: MeetingInfo; target: Target; onClose: () => void; onSend: (m: MeetingInfo) => void }) {
  const { db } = useStore();
  const [f, setF] = useState<MeetingInfo>(initial ?? blankMeeting());
  const rooms = bookable(db.cms).map((x) => x.name);
  const busy = f.room && f.date && f.mode !== "Online" ? roomBusy(db, f.room, f.date, f.time, f.end) : [];
  const members = target.kind === "channel" ? target.channel.members.map((id) => db.startups.find((s) => s.id === id)).filter((s): s is NonNullable<typeof s> => !!s) : [];
  const linkBad = !!f.link && !/^https:\/\/\S+$/i.test(f.link);
  const timeBad = f.end <= f.time;
  const set = (p: Partial<MeetingInfo>) => setF({ ...f, ...p });
  return (
    <Modal wide open={open} onClose={onClose} title={initial ? "Reschedule meeting" : "Schedule a meeting"}>
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (linkBad || timeBad) return; onSend({ ...f, title: f.title.trim() }); if (!initial) setF(blankMeeting()); }}>
        <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
          <Field label="Title"><input className="field" required maxLength={120} placeholder="e.g. Monthly review" value={f.title} onChange={(e) => set({ title: e.target.value })} /></Field>
          <Field label="Repeats"><select className="field" value={f.repeat} onChange={(e) => set({ repeat: e.target.value as MeetingInfo["repeat"] })}><option value="none">Does not repeat</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></Field>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Date"><input className="field" type="date" required min={today()} value={f.date} onChange={(e) => set({ date: e.target.value })} /></Field>
          <Field label="Starts"><input className="field" type="time" required value={f.time} onChange={(e) => set({ time: e.target.value })} /></Field>
          <Field label="Ends" error={timeBad ? "Must be after the start" : undefined}><input className="field" type="time" required value={f.end} onChange={(e) => set({ end: e.target.value })} /></Field>
        </div>
        <div>
          <p className="mb-1 text-sm font-medium text-slate-700">Where</p>
          <div className="mb-2 flex gap-1 rounded-lg bg-slate-100 p-1 text-sm">{(["In person", "Online", "Hybrid"] as const).map((x) => <button type="button" key={x} onClick={() => set({ mode: x })} className={cx("min-h-9 flex-1 rounded-md", f.mode === x && "bg-white font-semibold shadow-sm")}>{x}</button>)}</div>
          <div className="grid gap-3 sm:grid-cols-2">
            {f.mode !== "Online" && <Field label="Room at SRIIF"><select className="field" value={f.room} onChange={(e) => set({ room: e.target.value })}><option value="">SRIIF office (no room)</option>{rooms.map((r) => <option key={r}>{r}</option>)}</select></Field>}
            {f.mode !== "In person" && <Field label="Meeting link" hint="Google Meet, Zoom, Teams or Jitsi link" error={linkBad ? "Use a full https:// link" : undefined}><input className="field" type="url" maxLength={300} placeholder="https://meet.google.com/…" value={f.link} onChange={(e) => set({ link: e.target.value.trim() })} /></Field>}
          </div>
          {busy.length > 0 && <p className="mt-2 flex items-start gap-2 rounded-lg bg-amber-50 p-2 text-sm text-amber-900" role="alert"><AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden />{f.room} is busy then: {busy.join("; ")}. Pick another time or room, or book it in Facility control.</p>}
        </div>
        <Field label="Agenda (optional)"><textarea className="field min-h-20" maxLength={1500} value={f.agenda} onChange={(e) => set({ agenda: e.target.value })} /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          {members.length > 0 && <div>
            <p className="mb-1 text-sm font-medium text-slate-700">Who is invited</p>
            <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">
              <button type="button" onClick={() => set({ attendees: [] })} className={cx("min-h-9 rounded-full px-3 text-xs ring-1", !f.attendees.length ? "bg-brand text-white ring-brand" : "ring-slate-200")}>Everyone in the group</button>
              {members.map((s) => { const on = f.attendees.includes(s.id); return <button type="button" key={s.id} onClick={() => set({ attendees: on ? f.attendees.filter((x) => x !== s.id) : [...f.attendees, s.id] })} className={cx("min-h-9 rounded-full px-3 text-xs ring-1", on ? "bg-brand text-white ring-brand" : "ring-slate-200")}>{s.name}</button>; })}
            </div>
          </div>}
          <Field label="Seats (0 = no limit)"><input className="field" type="number" min={0} max={1000} value={f.capacity} onChange={(e) => set({ capacity: Number(e.target.value) })} /></Field>
        </div>
        <Button type="submit" disabled={linkBad || timeBad}>{initial ? "Save changes" : "Send invite"}</Button>
        <p className="text-xs text-slate-500">Invitees reply Yes / Maybe / No and add it to Google Calendar or any calendar app. Changes and cancellations update the invite for everyone.</p>
      </form>
    </Modal>
  );
}

export function ChecklistSheet({ open, onClose, onSend }: { open: boolean; onClose: () => void; onSend: (c: NonNullable<MsgExtra["checklist"]>) => void }) {
  const [title, setTitle] = useState("");
  const [items, setItems] = useState(["", ""]);
  const ok = items.some((i) => i.trim());
  return (
    <Modal open={open} onClose={onClose} title="Create a checklist">
      <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (!ok) return; onSend({ title: title.trim() || "Checklist", items: items.filter((i) => i.trim()).map((t) => ({ text: t.trim(), done: [] })) }); setTitle(""); setItems(["", ""]); }}>
        <Field label="Title"><input className="field" maxLength={120} placeholder="e.g. Demo Day prep" value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        {items.map((o, i) => <input key={i} className="field" maxLength={160} placeholder={`Item ${i + 1}`} value={o} onChange={(e) => setItems(items.map((x, j) => (j === i ? e.target.value : x)))} />)}
        {items.length < 30 && <Button type="button" variant="outline" size="sm" className="justify-self-start" onClick={() => setItems([...items, ""])}>+ Add item</Button>}
        <Button type="submit" disabled={!ok}>Send checklist</Button>
      </form>
    </Modal>
  );
}

/** Admin: create or edit a group (name, description, type, members). */
export function GroupSheet({ open, initial, onClose, onSave }: { open: boolean; initial?: Channel; onClose: () => void; onSave: (c: Pick<Channel, "name" | "desc" | "kind" | "members">) => void }) {
  const { db } = useStore();
  const [f, setF] = useState({ name: initial?.name ?? "", desc: initial?.desc ?? "", kind: initial?.kind ?? ("group" as Channel["kind"]), members: initial?.members ?? [] });
  const [q, setQ] = useState("");
  const list = db.startups.filter((s) => s.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Modal wide open={open} onClose={onClose} title={initial ? "Group settings" : "New group"}>
      <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (!f.name.trim()) return; onSave({ ...f, name: f.name.trim().slice(0, 80), desc: f.desc.trim().slice(0, 300) }); }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Group name"><input className="field" required maxLength={80} placeholder="e.g. HealthTech founders" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Who can post"><select className="field" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as Channel["kind"] })}><option value="group">Everyone in the group</option><option value="announcement">Only SRIIF (announcements)</option></select></Field>
        </div>
        <Field label="Description (optional)"><input className="field" maxLength={300} value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} /></Field>
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <p className="flex-1 text-sm font-medium text-slate-700">Startups in this group ({f.members.length})</p>
            <input className="field max-w-48" placeholder="Search startups" value={q} onChange={(e) => setQ(e.target.value)} />
            <Button type="button" size="sm" variant="outline" onClick={() => setF({ ...f, members: db.startups.map((s) => s.id) })}>All</Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setF({ ...f, members: [] })}>None</Button>
          </div>
          <ul className="grid max-h-64 gap-1 overflow-y-auto rounded-xl border border-slate-200 p-2 sm:grid-cols-2">
            {list.map((s) => { const on = f.members.includes(s.id); return <li key={s.id}><label className={cx("flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm", on ? "bg-brand-50" : "hover:bg-slate-50")}><input type="checkbox" checked={on} onChange={() => setF({ ...f, members: on ? f.members.filter((x) => x !== s.id) : [...f.members, s.id] })} /><span className="flex size-7 items-center justify-center rounded-full bg-brand text-xs font-bold text-white" aria-hidden>{s.name[0]}</span><span className="min-w-0 flex-1 truncate">{s.name}</span><span className="text-xs text-slate-400">{s.cohort}</span></label></li>; })}
          </ul>
        </div>
        <Button type="submit" disabled={!f.name.trim()}>{initial ? "Save group" : "Create group"}</Button>
        <p className="text-xs text-slate-500">All SRIIF admins can see and post in every group. Each member startup&apos;s whole team gets access.</p>
      </form>
    </Modal>
  );
}

export function ForwardSheet({ open, targets, onClose, onPick }: { open: boolean; targets: Target[]; onClose: () => void; onPick: (t: Target) => void }) {
  const [q, setQ] = useState("");
  return (
    <Modal open={open} onClose={onClose} title="Forward to">
      <input className="field mb-3" placeholder="Search chats" value={q} onChange={(e) => setQ(e.target.value)} />
      <ul className="grid max-h-80 gap-1 overflow-y-auto">{targets.filter((t) => t.name.toLowerCase().includes(q.trim().toLowerCase())).map((t) => <li key={t.key}><button onClick={() => onPick(t)} className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-left text-sm hover:bg-slate-50"><span className="flex size-8 items-center justify-center rounded-full bg-brand text-xs font-bold text-white" aria-hidden>{t.name[0]}</span>{t.name}<span className="ml-auto text-xs text-slate-400">{t.kind === "channel" ? "Group" : "Direct"}</span></button></li>)}</ul>
    </Modal>
  );
}
