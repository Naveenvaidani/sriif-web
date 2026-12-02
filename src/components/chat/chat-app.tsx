"use client";

// Full-screen chat: chat list (direct + groups), the open conversation and a group info panel.
import { Archive, ArchiveRestore, BarChart3, CalendarDays, FileText, Megaphone, MessageSquarePlus, Pin, Search, Settings, Trash2, Users, X } from "lucide-react";
import { useState } from "react";
import { nowStamp, today, uid, useStore } from "@/lib/store";
import type { Channel } from "@/lib/types";
import { Button, cx, Field, Modal } from "../ui";
import { Conversation } from "./conversation";
import { channelKey, type Mode, messagesFor, preview, type Target, targetsFor, unreadIn } from "./model";
import { GroupSheet } from "./sheets";

type Filter = "All" | "Unread" | "Groups" | "Direct";
const archived = (t: Target) => (t.kind === "channel" && t.channel.archived ? 1 : 0);

export function ChatApp({ mode, compact, initial }: { mode: Mode; compact?: boolean; initial?: string }) {
  const { db, user, update } = useStore();
  const [sel, setSel] = useState<string | null>(initial ?? null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("All");
  const [info, setInfo] = useState(false);
  const [group, setGroup] = useState<"" | "new" | "edit">("");
  const [broadcast, setBroadcast] = useState(false);
  if (!user) return null;
  const targets = targetsFor(db, user, mode);
  const rows = targets.map((t) => { const ms = messagesFor(db, t); return { t, last: ms.at(-1), unread: unreadIn(db, t, user, mode) }; })
    .filter(({ t, unread }) => (filter === "All" || (filter === "Unread" ? unread > 0 : filter === "Groups" ? t.kind === "channel" : t.kind === "direct")))
    .filter(({ t, last }) => { const n = q.trim().toLowerCase(); return !n || t.name.toLowerCase().includes(n) || (last && preview(last).toLowerCase().includes(n)); })
    .sort((a, b) => archived(a.t) - archived(b.t) || (b.last?.at ?? "").localeCompare(a.last?.at ?? "") || a.t.name.localeCompare(b.t.name));
  const hits = q.trim().length >= 2 ? db.messages.filter((m) => !m.extra?.deleted && preview(m).toLowerCase().includes(q.trim().toLowerCase())).slice(-8).reverse() : [];
  const target = targets.find((t) => t.key === sel) ?? (compact || typeof window === "undefined" || window.innerWidth < 768 ? null : targets[0] ?? null);
  const ch = target?.kind === "channel" ? db.channels.find((c) => c.id === target.channel.id) ?? null : null;

  const saveGroup = (v: Pick<Channel, "name" | "desc" | "kind" | "members">) => {
    if (group === "new") { const id = uid(); update((d) => { (d.channels ??= []).push({ id, ...v, createdBy: user.name, createdAt: today(), pinned: [] }); }, `Created group ${v.name}`); setSel(channelKey(id)); }
    else if (ch) update((d) => { const c = d.channels.find((x) => x.id === ch.id); if (c) Object.assign(c, v); }, `Updated group ${v.name}`);
    setGroup("");
  };

  const list = (
    <div className={cx("flex h-full min-h-0 w-full flex-col border-r border-slate-200 bg-white", !compact && "md:w-80 lg:w-96", target && (compact ? "hidden" : "hidden md:flex"))}>
      <div className="flex items-center gap-2 px-4 pb-2 pt-3">
        <h2 className="flex-1 text-lg font-bold text-slate-900">Chats</h2>
        {mode === "admin" && <>
          <button onClick={() => setBroadcast(true)} title="Announcement to every startup dashboard" aria-label="Broadcast announcement" className="flex size-10 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"><Megaphone size={18} aria-hidden /></button>
          <button onClick={() => setGroup("new")} title="New group" aria-label="New group" className="flex size-10 items-center justify-center rounded-full bg-brand text-white hover:bg-brand-dark"><MessageSquarePlus size={18} aria-hidden /></button>
        </>}
      </div>
      <div className="px-3"><label className="relative block"><span className="sr-only">Search chats and messages</span><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden /><input className="field rounded-full bg-slate-50 pl-9" placeholder="Search chats and messages" value={q} onChange={(e) => setQ(e.target.value)} /></label></div>
      <div className="flex gap-1.5 overflow-x-auto px-3 py-2">{(["All", "Unread", "Groups", "Direct"] as Filter[]).map((f) => <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f} className={cx("min-h-8 shrink-0 rounded-full px-3 text-xs font-medium", filter === f ? "bg-brand text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200")}>{f}</button>)}</div>
      <ul className="min-h-0 flex-1 overflow-y-auto" aria-label="Chats">
        {rows.length === 0 && <li className="p-6 text-center text-sm text-slate-500">{mode === "admin" && !db.channels?.length ? "No groups yet. Create one with the + button." : "No chats match."}</li>}
        {rows.map(({ t, last, unread }) => {
          const c = t.kind === "channel" ? t.channel : null;
          return (
            <li key={t.key}>
              <button onClick={() => { setSel(t.key); setInfo(false); }} aria-current={target?.key === t.key} className={cx("flex w-full items-center gap-3 px-4 py-2.5 text-left transition", target?.key === t.key ? "bg-brand-50" : "hover:bg-slate-50", c?.archived && "opacity-60")}>
                <span className={cx("flex size-11 shrink-0 items-center justify-center rounded-full font-bold text-white", c?.kind === "announcement" ? "bg-amber-500" : c ? "bg-violet-600" : "bg-brand")} aria-hidden>{c?.kind === "announcement" ? <Megaphone size={18} /> : c ? <Users size={18} /> : t.name[0]}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2"><b className="min-w-0 flex-1 truncate text-sm text-slate-900">{t.name}</b><span className={cx("shrink-0 text-[11px]", unread ? "font-semibold text-emerald-600" : "text-slate-400")}>{last ? (last.at.slice(0, 10) === today() ? last.at.slice(11, 16) : last.at.slice(5, 10)) : ""}</span></span>
                  <span className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate text-xs text-slate-500">{last ? `${last.by === user.name ? "You" : last.by.split(" ")[0]}: ${preview(last)}` : c ? `${c.members.length} startups` : "No messages yet"}</span>{unread > 0 && <span className="min-w-5 rounded-full bg-emerald-500 px-1.5 text-center text-[11px] font-bold leading-5 text-white">{unread}</span>}</span>
                </span>
              </button>
            </li>
          );
        })}
        {hits.length > 0 && <li className="border-t border-slate-100 px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Messages</li>}
        {hits.map((m) => { const t = targets.find((x) => (m.channelId ? x.kind === "channel" && x.channel.id === m.channelId : x.kind === "direct" && x.startupId === m.startupId)); return t ? <li key={m.id}><button onClick={() => { setSel(t.key); setQ(""); }} className="block w-full px-4 py-2 text-left hover:bg-slate-50"><span className="block truncate text-xs font-semibold text-slate-700">{t.name} · {m.by}</span><span className="block truncate text-xs text-slate-500">{preview(m)}</span></button></li> : null; })}
      </ul>
    </div>
  );

  return (
    <div className={cx("flex min-h-0 overflow-hidden bg-white", compact ? "h-full" : "h-full")}>
      {list}
      {target ? <div className="relative flex min-h-0 min-w-0 flex-1">
        <Conversation key={target.key} target={target} mode={mode} targets={targets} compact={compact} onBack={() => setSel(null)} onInfo={ch ? () => setInfo(!info) : undefined} />
        {info && ch && !compact && <GroupInfo ch={ch} mode={mode} onClose={() => setInfo(false)} onEdit={() => setGroup("edit")} />}
      </div> : <div className="hidden flex-1 items-center justify-center bg-[#eef1f7] text-sm text-slate-500 md:flex">Select a chat</div>}
      {group && <GroupSheet open initial={group === "edit" ? ch ?? undefined : undefined} onClose={() => setGroup("")} onSave={saveGroup} />}
      <Broadcast open={broadcast} onClose={() => setBroadcast(false)} />
    </div>
  );
}

function GroupInfo({ ch, mode, onClose, onEdit }: { ch: Channel; mode: Mode; onClose: () => void; onEdit: () => void }) {
  const { db, update } = useStore();
  const [tab, setTab] = useState<"Members" | "Pinned" | "Files" | "Polls" | "Meetings">("Members");
  const msgs = db.messages.filter((m) => m.channelId === ch.id && !m.extra?.deleted);
  const members = ch.members.map((id) => db.startups.find((s) => s.id === id)).filter((s): s is NonNullable<typeof s> => !!s);
  const item = (icon: React.ReactNode, title: string, sub: string, key: string) => <li key={key} className="flex gap-2 rounded-lg bg-slate-50 p-2 text-xs">{icon}<span className="min-w-0"><b className="block truncate">{title}</b><span className="text-slate-500">{sub}</span></span></li>;
  return (
    <aside className="absolute inset-0 z-30 flex w-full flex-col border-l border-slate-200 bg-white lg:static lg:w-80">
      <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3"><b className="flex-1">Group info</b><button onClick={onClose} aria-label="Close" className="flex size-9 items-center justify-center rounded-full hover:bg-slate-100"><X size={16} aria-hidden /></button></div>
      <div className="overflow-y-auto p-4">
        <div className="text-center">
          <span className={cx("mx-auto flex size-20 items-center justify-center rounded-full text-white", ch.kind === "announcement" ? "bg-amber-500" : "bg-violet-600")} aria-hidden>{ch.kind === "announcement" ? <Megaphone size={32} /> : <Users size={32} />}</span>
          <p className="mt-2 text-lg font-bold">{ch.name}</p>
          <p className="text-xs text-slate-500">{ch.kind === "announcement" ? "Announcement group" : "Group"} · {members.length} startups · created by {ch.createdBy}</p>
          {ch.desc && <p className="mt-2 text-sm text-slate-700">{ch.desc}</p>}
        </div>
        {mode === "admin" && <div className="mt-3 flex flex-wrap justify-center gap-2">
          <Button size="sm" variant="outline" onClick={onEdit}><Settings size={14} aria-hidden />Edit</Button>
          <Button size="sm" variant="outline" onClick={() => update((d) => { const c = d.channels.find((x) => x.id === ch.id); if (c) c.archived = !c.archived; }, `${ch.archived ? "Restored" : "Archived"} group ${ch.name}`)}>{ch.archived ? <ArchiveRestore size={14} aria-hidden /> : <Archive size={14} aria-hidden />}{ch.archived ? "Restore" : "Archive"}</Button>
          <Button size="sm" variant="danger" onClick={() => { if (window.confirm(`Delete "${ch.name}" and all its messages? This cannot be undone.`)) { update((d) => { d.channels = d.channels.filter((x) => x.id !== ch.id); d.messages = d.messages.filter((m) => m.channelId !== ch.id); }, `Deleted group ${ch.name}`); onClose(); } }}><Trash2 size={14} aria-hidden />Delete</Button>
        </div>}
        <div className="mt-4 flex gap-1 overflow-x-auto border-b border-slate-200">{(["Members", "Pinned", "Files", "Polls", "Meetings"] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={cx("min-h-9 shrink-0 border-b-2 px-2 text-xs", tab === t ? "border-brand font-semibold text-brand" : "border-transparent text-slate-500")}>{t}</button>)}</div>
        <ul className="mt-3 grid gap-1.5">
          {tab === "Members" && <>{item(<span className="flex size-8 items-center justify-center rounded-full bg-brand font-bold text-white">S</span>, "SRIIF team", "Admins", "sriif")}{members.map((s) => item(<span className="flex size-8 items-center justify-center rounded-full bg-violet-600 font-bold text-white">{s.name[0]}</span>, s.name, `${s.program} · ${s.cohort}`, s.id))}</>}
          {tab === "Pinned" && (ch.pinned.length ? ch.pinned.map((id) => msgs.find((m) => m.id === id)).filter((m): m is NonNullable<typeof m> => !!m).map((m) => item(<Pin size={14} className="mt-0.5 text-amber-600" />, preview(m), `${m.by} · ${m.at.slice(0, 10)}`, m.id)) : <p className="text-xs text-slate-500">Nothing pinned.</p>)}
          {tab === "Files" && (msgs.filter((m) => m.extra?.file || m.extra?.voice).map((m) => item(<FileText size={14} className="mt-0.5 text-violet-600" />, m.extra?.file?.name ?? "Voice note", `${m.by} · ${m.at.slice(0, 10)}`, m.id)))}
          {tab === "Polls" && msgs.filter((m) => m.extra?.poll).map((m) => item(<BarChart3 size={14} className="mt-0.5 text-amber-600" />, m.extra!.poll!.q, `${new Set(m.extra!.poll!.options.flatMap((o) => o.votes)).size} voted${m.extra!.poll!.closed ? " · closed" : ""}`, m.id))}
          {tab === "Meetings" && msgs.filter((m) => m.extra?.meeting).map((m) => item(<CalendarDays size={14} className="mt-0.5 text-emerald-600" />, m.extra!.meeting!.title, `${m.extra!.meeting!.date} ${m.extra!.meeting!.time} · ${m.extra!.meeting!.status}`, m.id))}
        </ul>
      </div>
    </aside>
  );
}

/** Admin: announcement shown on every startup dashboard (kept from the old console). */
function Broadcast({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { update } = useStore();
  const [b, setB] = useState({ title: "", body: "" });
  return (
    <Modal open={open} onClose={onClose} title="Announcement to every startup">
      <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); update((d) => { d.notices.unshift({ id: uid(), title: b.title.trim(), body: b.body.trim(), date: nowStamp().slice(0, 10) }); }, `Broadcast announcement: ${b.title.trim()}`); setB({ title: "", body: "" }); onClose(); }}>
        <Field label="Title"><input className="field" required maxLength={120} value={b.title} onChange={(e) => setB({ ...b, title: e.target.value })} /></Field>
        <Field label="Announcement"><textarea className="field min-h-28" required maxLength={2000} value={b.body} onChange={(e) => setB({ ...b, body: e.target.value })} /></Field>
        <Button type="submit">Send to every startup dashboard</Button>
      </form>
    </Modal>
  );
}
