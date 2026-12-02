"use client";

// One open chat: header, messages (with cards, replies, reactions, edit/delete, pin, star, forward) and the composer.
import { ArrowLeft, BarChart3, CalendarPlus, Check, CheckCheck, CheckSquare, Copy, Forward, Info, Megaphone, Mic, MoreHorizontal, Paperclip, Pencil, Pin, Plus, Reply, Search, Send, Smile, Square, Star, Trash2, X } from "lucide-react";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { canEditOwn, REACTIONS } from "@/lib/chat";
import { nowStamp, today, uid, useStore } from "@/lib/store";
import type { MeetingInfo, Message, MsgExtra } from "@/lib/types";
import { DOC_ACCEPT, uploadFile } from "../files";
import { cx, Empty } from "../ui";
import { ChecklistCard, FileCard, MeetingCard, PollCard, ShareCard, VoiceCard } from "./cards";
import { mentionables, type Mode, messagesFor, preview, readStars, type Target, toggleStar } from "./model";
import { ChecklistSheet, ForwardSheet, MeetingSheet, PollSheet } from "./sheets";

const MAX = 2000;
const EMOJI = ["😀", "😊", "😂", "🙂", "😍", "🤔", "😅", "😢", "👍", "👏", "🙏", "💪", "🎉", "🔥", "✅", "❌", "📌", "📎", "📅", "💡", "🚀", "☕", "⏰", "📞", "👀", "💯", "🤝", "🙌", "📈", "🏆", "⭐", "❤️"];
const dayOf = (at: string) => at.slice(0, 10);
const dayLabel = (d: string) => (d === today() ? "Today" : new Date(d + "T00:00:00Z").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }));

/** Text with @mentions highlighted. */
function Rich({ text, names, mine }: { text: string; names: string[]; mine: boolean }) {
  if (!names.length || !text.includes("@")) return <>{text}</>;
  const re = new RegExp(`(@(?:${names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")}))`, "g");
  return <>{text.split(re).map((p, i) => (re.test(p) && p.startsWith("@") ? <b key={i} className={mine ? "text-white underline" : "text-brand"}>{p}</b> : <Fragment key={i}>{p}</Fragment>))}</>;
}

export function Conversation({ target, mode, onBack, onInfo, targets, compact }: { target: Target; mode: Mode; onBack?: () => void; onInfo?: () => void; targets: Target[]; compact?: boolean }) {
  const { db, user, update } = useStore();
  const me = user?.name ?? "";
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [searching, setSearching] = useState(false);
  const [reply, setReply] = useState<Message | null>(null);
  const [editing, setEditing] = useState<Message | null>(null);
  const [menu, setMenu] = useState<"" | "attach" | "emoji">("");
  const [sheet, setSheet] = useState<"" | "poll" | "meeting" | "checklist">("");
  const [resched, setResched] = useState<Message | null>(null);
  const [fwd, setFwd] = useState<Message | null>(null);
  const [actions, setActions] = useState<string | null>(null);
  const [stars, setStars] = useState<string[]>([]);
  const [onlyStars, setOnlyStars] = useState(false);
  const [busy, setBusy] = useState(false);
  const [rec, setRec] = useState<{ r: MediaRecorder; started: number } | null>(null);
  const [err, setErr] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const [focusTick, setFocusTick] = useState(0);
  const end = useRef<HTMLDivElement>(null);
  const fileIn = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { setStars(readStars()); const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, []); // eslint-disable-line react-hooks/set-state-in-effect

  const all = messagesFor(db, target);
  const ch = target.kind === "channel" ? db.channels.find((c) => c.id === target.channel.id) ?? target.channel : null;
  const readOnly = !!ch && mode === "startup" && (ch.kind === "announcement" || !!ch.archived);
  const names = useMemo(() => mentionables(db, target), [db, target]);
  const needle = q.trim().toLowerCase();
  const msgs = all.filter((m) => (!needle || preview(m).toLowerCase().includes(needle)) && (!onlyStars || stars.includes(m.id)));
  const mentionQ = /(^|\s)@([\w .&-]{0,30})$/.exec(text)?.[2];
  const mentionList = mentionQ !== undefined ? names.filter((n) => n.toLowerCase().startsWith(mentionQ.toLowerCase())).slice(0, 6) : [];
  const nowStr = nowStamp();

  // Mark as read: direct = the other side's flag; groups = my name in seenBy.
  const unseen = target.kind === "direct" ? all.some((m) => m.role !== mode && !m.read) : all.some((m) => m.by !== me && !m.extra?.deleted && !m.extra?.seenBy?.[me]);
  useEffect(() => {
    if (!unseen || !me) return;
    update((d) => {
      d.messages.forEach((m) => {
        if (target.kind === "direct") { if (!m.channelId && m.startupId === target.startupId && m.role !== mode) m.read = true; }
        else if (m.channelId === target.channel.id && m.by !== me && !m.extra?.deleted && !m.extra?.seenBy?.[me]) m.extra = { ...m.extra, seenBy: { ...m.extra?.seenBy, [me]: nowStamp() } };
      });
    });
  }, [unseen, target, mode, me, update]);
  useEffect(() => { if (focusTick) box.current?.focus(); }, [focusTick]);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [all.length, target.key]);

  const post = (body: string, extra?: MsgExtra, to: Target = target) => {
    if (!user) return;
    const mentions = names.filter((n) => body.includes(`@${n}`));
    const x: MsgExtra = { ...extra, ...(reply && to === target ? { replyTo: reply.id } : {}), ...(mentions.length ? { mentions } : {}) };
    const where = to.kind === "direct" ? { startupId: to.startupId } : { channelId: to.channel.id };
    update((d) => { d.messages.push({ id: uid(), ...where, by: user.name, role: user.role, text: body, at: nowStamp(), read: false, ...(Object.keys(x).length ? { extra: x } : {}) }); });
    if (to === target) { setReply(null); setMenu(""); }
  };
  const patch = (id: string, fn: (m: Message) => void) => update((d) => { const m = d.messages.find((y) => y.id === id); if (m) { m.extra = structuredClone(m.extra ?? {}); fn(m); } });
  const send = () => {
    const t = text.trim();
    if (!t || t.length > MAX) return;
    if (editing) { patch(editing.id, (m) => { m.text = t; m.extra = { ...m.extra, edited: nowStamp() }; }); setEditing(null); }
    else post(t);
    setText("");
  };
  const react = (m: Message, emo: string) => patch(m.id, (x) => { const e = x.extra!; const l = (e.reactions ??= {})[emo] ?? []; e.reactions[emo] = l.includes(me) ? l.filter((v) => v !== me) : [...l, me]; if (!e.reactions[emo].length) delete e.reactions[emo]; });
  const vote = (m: Message, i: number) => patch(m.id, (x) => { const p = x.extra!.poll!; const had = p.options[i].votes.includes(me); p.options.forEach((o, j) => { if (j === i) o.votes = had ? o.votes.filter((v) => v !== me) : [...o.votes, me]; else if (!p.multi) o.votes = o.votes.filter((v) => v !== me); }); });
  const tick = (m: Message, i: number) => patch(m.id, (x) => { const it = x.extra!.checklist!.items[i]; it.done = it.done.includes(me) ? it.done.filter((v) => v !== me) : [...it.done, me]; });
  const setMeeting = (m: Message, fn: (mt: MeetingInfo) => void) => patch(m.id, (x) => { fn(x.extra!.meeting!); });
  const pin = (m: Message) => ch && update((d) => { const c = d.channels.find((y) => y.id === ch.id); if (c) c.pinned = c.pinned.includes(m.id) ? c.pinned.filter((v) => v !== m.id) : [...c.pinned, m.id].slice(-10); }, `Pinned a message in ${ch.name}`);
  const remove = (m: Message) => { if (window.confirm("Delete this message for everyone?")) patch(m.id, (x) => { x.text = ""; x.extra = { deleted: true }; }); };
  const attach = async (f: File, kind: "file" | "voice" = "file") => {
    setBusy(true); setErr("");
    try {
      const ref = await uploadFile(f, mode === "startup" ? user?.startupId : target.kind === "direct" ? target.startupId : undefined);
      post(kind === "file" ? text.trim() : "", { [kind]: ref });
      if (kind === "file") setText("");
    } catch (x) { setErr(x instanceof Error ? x.message : "Upload failed."); } finally { setBusy(false); }
  };
  const record = async () => {
    if (rec) { rec.r.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/ogg";
      const r = new MediaRecorder(stream, { mimeType: type }); const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => { stream.getTracks().forEach((t) => t.stop()); setRec(null); const blob = new Blob(chunks, { type }); if (blob.size > 2000) void attach(new File([blob], `voice-note.${type.includes("webm") ? "webm" : "ogg"}`, { type }), "voice"); };
      r.start(); setRec({ r, started: Date.now() });
      setTimeout(() => { if (r.state === "recording") r.stop(); }, 120000);
    } catch { setErr("Microphone not available. Allow microphone access in your browser."); }
  };
  const pinned = ch ? ch.pinned.map((id) => all.find((m) => m.id === id)).filter((m): m is Message => !!m && !m.extra?.deleted) : [];
  const memberNames = (ids?: string[]) => (ids ?? []).map((id) => db.startups.find((s) => s.id === id)?.name).filter((x): x is string => !!x);

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col bg-white">
      <header className="flex items-center gap-2 border-b border-slate-200 px-3 py-2">
        {onBack && <button onClick={onBack} aria-label="Back to chats" className={cx("flex size-10 items-center justify-center rounded-full hover:bg-slate-100", !compact && "md:hidden")}><ArrowLeft size={18} aria-hidden /></button>}
        <button onClick={onInfo} disabled={!onInfo} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-1 text-left hover:bg-slate-50 disabled:hover:bg-transparent">
          <span className={cx("flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white", ch?.kind === "announcement" ? "bg-amber-500" : ch ? "bg-violet-600" : "bg-brand")} aria-hidden>{ch?.kind === "announcement" ? <Megaphone size={18} /> : target.name[0]}</span>
          <span className="min-w-0 leading-tight"><b className="block truncate text-slate-900">{target.name}</b>
            <span className="block truncate text-xs text-slate-500">{ch ? `${ch.members.length} startups + SRIIF${ch.kind === "announcement" ? " · only SRIIF posts" : ""}${ch.archived ? " · archived" : ""}` : mode === "startup" ? "Direct chat with SRIIF admins" : "Direct chat"}</span></span>
        </button>
        <button onClick={() => { setSearching(!searching); setQ(""); }} aria-label="Search in chat" aria-pressed={searching} className="flex size-10 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"><Search size={18} aria-hidden /></button>
        <button onClick={() => setOnlyStars(!onlyStars)} aria-label="Starred messages" aria-pressed={onlyStars} className={cx("flex size-10 items-center justify-center rounded-full hover:bg-slate-100", onlyStars ? "text-amber-500" : "text-slate-600")}><Star size={18} aria-hidden fill={onlyStars ? "currentColor" : "none"} /></button>
        {onInfo && <button onClick={onInfo} aria-label="Chat info" className="flex size-10 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"><Info size={18} aria-hidden /></button>}
      </header>
      {searching && <div className="border-b border-slate-100 px-3 py-2"><input autoFocus className="field" placeholder="Search messages in this chat" value={q} onChange={(e) => setQ(e.target.value)} /></div>}
      {pinned.length > 0 && <div className="flex items-center gap-2 border-b border-slate-100 bg-amber-50/60 px-4 py-1.5 text-xs"><Pin size={13} className="shrink-0 text-amber-600" aria-hidden /><span className="min-w-0 flex-1 truncate"><b>Pinned:</b> {preview(pinned.at(-1)!)}</span>{pinned.length > 1 && <span className="text-slate-500">+{pinned.length - 1}</span>}</div>}

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-[#eef1f7] bg-[radial-gradient(#dfe5f0_1px,transparent_1px)] [background-size:18px_18px] px-3 py-4 sm:px-8" aria-live="polite" onClick={() => setActions(null)}>
        {msgs.length === 0 && <Empty>{needle || onlyStars ? "No messages match." : readOnly ? "No announcements yet." : "No messages yet. Say hello, share a file, start a poll or schedule a meeting."}</Empty>}
        {msgs.map((m, idx) => {
          const mine = m.by === me && m.role === user?.role;
          const newDay = idx === 0 || dayOf(msgs[idx - 1].at) !== dayOf(m.at);
          const grouped = !newDay && idx > 0 && msgs[idx - 1].by === m.by && !m.extra?.replyTo;
          const parent = m.extra?.replyTo ? all.find((y) => y.id === m.extra!.replyTo) : undefined;
          const del = !!m.extra?.deleted;
          const seen = Object.keys(m.extra?.seenBy ?? {});
          const canEdit = mine && canEditOwn(m, me, nowStr) && !!m.text && !m.extra?.poll && !m.extra?.meeting;
          const canDelete = !del && ((mine && canEditOwn(m, me, nowStr)) || mode === "admin");
          const author = mine || mode === "admin";
          const mentioned = !mine && m.extra?.mentions?.some((n) => n === "everyone" || (mode === "startup" && n === db.startups.find((s) => s.id === user?.startupId)?.name) || (mode === "admin" && n === "SRIIF"));
          return (
            <Fragment key={m.id}>
              {newDay && <p className="sticky top-0 z-10 mx-auto w-fit rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold text-slate-500 shadow-sm">{dayLabel(dayOf(m.at))}</p>}
              <div className={cx("group flex items-end gap-1", mine ? "flex-row-reverse" : "", grouped ? "!mt-0.5" : "")}>
                <div className={cx("relative max-w-[88%] rounded-2xl px-3 py-2 text-sm shadow-sm sm:max-w-[65%]", mine ? "rounded-br-md bg-brand text-white" : "rounded-bl-md bg-white text-slate-800", mentioned && "ring-2 ring-amber-300", stars.includes(m.id) && "outline outline-2 outline-amber-300/60")}>
                  {!mine && !grouped && <p className={cx("text-xs font-semibold", m.role === "admin" ? "text-brand" : "text-violet-700")}>{m.role === "admin" ? `${m.by} · SRIIF` : m.by}</p>}
                  {m.extra?.forwarded && <p className={cx("text-[11px] italic", mine ? "text-white/70" : "text-slate-400")}>Forwarded</p>}
                  {del ? <p className={cx("italic", mine ? "text-white/70" : "text-slate-400")}>This message was deleted</p> : <>
                    {parent && <p className={cx("mb-1 line-clamp-2 rounded-lg border-l-4 px-2 py-1 text-xs", mine ? "border-white/60 bg-white/15 text-white/85" : "border-brand bg-slate-50 text-slate-600")}><b>{parent.by}</b><br />{preview(parent)}</p>}
                    {m.extra?.share && <ShareCard m={m} mine={mine} />}
                    {m.extra?.file && <FileCard m={m} mine={mine} />}
                    {m.extra?.voice && <VoiceCard m={m} />}
                    {m.extra?.poll && <PollCard m={m} me={me} mine={mine} now={nowStr} onVote={(i) => vote(m, i)} canClose={author} onClose={() => patch(m.id, (x) => { x.extra!.poll!.closed = true; })} onAdd={(t) => patch(m.id, (x) => { x.extra!.poll!.options.push({ text: t, votes: [] }); })} />}
                    {m.extra?.meeting && <MeetingCard m={m} me={me} mine={mine} nowMs={now} attendeeNames={memberNames(m.extra.meeting.attendees)} canManage={author}
                      onRsvp={(r) => setMeeting(m, (mt) => { mt.rsvp[me] = r; })} onEdit={() => setResched(m)}
                      onCancel={() => { if (window.confirm("Cancel this meeting for everyone?")) setMeeting(m, (mt) => { mt.status = "Cancelled"; mt.seq += 1; }); }}
                      onNotes={(t) => setMeeting(m, (mt) => { mt.notes = t; })} />}
                    {m.extra?.checklist && <ChecklistCard m={m} me={me} mine={mine} onTick={(i) => tick(m, i)} />}
                    {m.text && <p className="whitespace-pre-wrap break-words"><Rich text={m.text} names={names} mine={mine} /></p>}
                  </>}
                  <p className={cx("mt-0.5 flex items-center justify-end gap-1 text-[10px]", mine ? "text-white/65" : "text-slate-400")}>
                    {stars.includes(m.id) && <Star size={10} fill="currentColor" aria-label="Starred" />}{m.extra?.edited && !del && "edited · "}{m.at.slice(11, 16) || m.at}
                    {mine && !del && (target.kind === "direct" ? (m.read ? <CheckCheck size={13} aria-label="Seen" /> : <Check size={13} aria-label="Sent" />) : <span title={seen.length ? `Seen by ${seen.join(", ")}` : "Not seen yet"} className="inline-flex items-center gap-0.5">{seen.length ? <CheckCheck size={13} aria-hidden /> : <Check size={13} aria-hidden />}{seen.length > 0 && seen.length}</span>)}
                  </p>
                  {!del && m.extra?.reactions && Object.keys(m.extra.reactions).length > 0 && <div className="-mb-3.5 mt-1 flex flex-wrap gap-1">{Object.entries(m.extra.reactions).map(([e, l]) => <button key={e} onClick={() => react(m, e)} title={l.join(", ")} className={cx("rounded-full bg-white px-1.5 text-xs text-slate-700 shadow ring-1", l.includes(me) ? "ring-brand" : "ring-slate-200")}>{e} {l.length}</button>)}</div>}
                </div>
                {!del && <div className={cx("relative flex shrink-0 gap-0.5 transition md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100", actions === m.id && "md:opacity-100")}>
                  {!readOnly && <button onClick={(e) => { e.stopPropagation(); setReply(m); setFocusTick((t) => t + 1); }} aria-label="Reply" title="Reply" className="flex size-8 items-center justify-center rounded-full text-slate-500 hover:bg-white"><Reply size={15} aria-hidden /></button>}
                  <button onClick={(e) => { e.stopPropagation(); setActions(actions === m.id ? null : m.id); }} aria-label="More actions" aria-expanded={actions === m.id} className="flex size-8 items-center justify-center rounded-full text-slate-500 hover:bg-white"><MoreHorizontal size={16} aria-hidden /></button>
                  {actions === m.id && <div className={cx("absolute bottom-9 z-30 w-48 rounded-xl border border-slate-200 bg-white p-1.5 text-sm shadow-xl", mine ? "right-0" : "left-0")} onClick={(e) => e.stopPropagation()}>
                    <div className="mb-1 flex justify-between border-b border-slate-100 pb-1">{REACTIONS.slice(0, 6).map((e) => <button key={e} onClick={() => { react(m, e); setActions(null); }} className="flex size-7 items-center justify-center rounded-full text-base hover:bg-slate-100">{e}</button>)}</div>
                    {[
                      !readOnly && { i: Reply, l: "Reply", f: () => { setReply(m); setFocusTick((t) => t + 1); } },
                      m.text && { i: Copy, l: "Copy text", f: () => navigator.clipboard?.writeText(m.text) },
                      { i: Star, l: stars.includes(m.id) ? "Unstar" : "Star", f: () => setStars(toggleStar(m.id)) },
                      mode === "admin" && ch && { i: Pin, l: ch.pinned.includes(m.id) ? "Unpin" : "Pin for everyone", f: () => pin(m) },
                      mode === "admin" && { i: Forward, l: "Forward", f: () => setFwd(m) },
                      canEdit && { i: Pencil, l: "Edit", f: () => { setEditing(m); setText(m.text); setFocusTick((t) => t + 1); } },
                      canDelete && { i: Trash2, l: "Delete", f: () => remove(m), danger: true },
                    ].filter((a): a is { i: typeof Reply; l: string; f: () => void; danger?: boolean } => !!a).map((a) => <button key={a.l} onClick={() => { a.f(); setActions(null); }} className={cx("flex min-h-9 w-full items-center gap-2 rounded-lg px-2 text-left hover:bg-slate-50", a.danger && "text-red-700")}><a.i size={15} aria-hidden />{a.l}</button>)}
                    {!mine && seen.length === 0 && target.kind === "channel" && null}
                    {mine && target.kind === "channel" && <p className="border-t border-slate-100 px-2 pt-1 text-[11px] text-slate-500">{seen.length ? `Seen by ${seen.join(", ")}` : "Not seen yet"}</p>}
                  </div>}
                </div>}
              </div>
            </Fragment>
          );
        })}
        <div ref={end} />
      </div>

      {readOnly ? <p className="border-t border-slate-200 bg-slate-50 px-4 py-3 text-center text-sm text-slate-500">{ch?.archived ? "This group is archived." : "Only SRIIF can post in this announcement group. You can react, vote and reply Yes/No to invites."}</p> : <>
        {(reply || editing) && <div className="flex items-center gap-2 border-t border-slate-200 bg-slate-50 px-3 py-2 text-xs">{editing ? <Pencil size={14} className="text-brand" aria-hidden /> : <Reply size={14} className="text-brand" aria-hidden />}<span className="min-w-0 flex-1 truncate">{editing ? <>Editing message</> : <>Replying to <b>{reply!.by}</b>: {preview(reply!)}</>}</span><button onClick={() => { setReply(null); if (editing) { setEditing(null); setText(""); } }} aria-label="Cancel" className="flex size-8 items-center justify-center rounded-full hover:bg-slate-200"><X size={14} aria-hidden /></button></div>}
        {err && <p className="px-3 pt-2 text-xs text-red-700" role="alert">{err}</p>}
        <form className="relative flex items-end gap-1.5 border-t border-slate-200 p-2.5" onSubmit={(e) => { e.preventDefault(); send(); }}>
          {mentionList.length > 0 && <ul className="absolute bottom-16 left-24 z-20 w-60 rounded-xl border border-slate-200 bg-white p-1 shadow-xl" aria-label="Mention">{mentionList.map((n) => <li key={n}><button type="button" onClick={() => { setText(text.replace(/@([\w .&-]{0,30})$/, `@${n} `)); setFocusTick((t) => t + 1); }} className="flex min-h-9 w-full items-center gap-2 rounded-lg px-2 text-left text-sm hover:bg-slate-50"><span className="flex size-6 items-center justify-center rounded-full bg-brand text-[10px] font-bold text-white" aria-hidden>{n[0]}</span>{n}</button></li>)}</ul>}
          {menu === "attach" && <div className="absolute bottom-16 left-2 z-20 grid w-56 gap-1 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
            <MenuItem icon={Paperclip} label={busy ? "Uploading…" : "Photo or document"} tone="bg-violet-100 text-violet-700" onClick={() => fileIn.current?.click()} />
            <MenuItem icon={BarChart3} label="Poll" tone="bg-amber-100 text-amber-700" onClick={() => { setSheet("poll"); setMenu(""); }} />
            <MenuItem icon={CalendarPlus} label="Meeting" tone="bg-emerald-100 text-emerald-700" onClick={() => { setSheet("meeting"); setMenu(""); }} />
            <MenuItem icon={CheckSquare} label="Checklist" tone="bg-sky-100 text-sky-700" onClick={() => { setSheet("checklist"); setMenu(""); }} />
          </div>}
          {menu === "emoji" && <div className="absolute bottom-16 left-12 z-20 grid w-72 grid-cols-8 gap-0.5 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">{EMOJI.map((e) => <button key={e} type="button" onClick={() => setText((t) => t + e)} className="flex size-8 items-center justify-center rounded text-lg hover:bg-slate-100">{e}</button>)}</div>}
          <input ref={fileIn} type="file" accept={`${DOC_ACCEPT},.webp`} className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void attach(f); setMenu(""); }} />
          <button type="button" onClick={() => setMenu(menu === "attach" ? "" : "attach")} aria-label="Attach: photo, document, poll, meeting or checklist" aria-expanded={menu === "attach"} className={cx("flex size-11 shrink-0 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100", menu === "attach" && "rotate-45 bg-slate-100")}><Plus size={22} aria-hidden /></button>
          <button type="button" onClick={() => setMenu(menu === "emoji" ? "" : "emoji")} aria-label="Emoji" aria-expanded={menu === "emoji"} className="flex size-11 shrink-0 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"><Smile size={20} aria-hidden /></button>
          <label className="sr-only" htmlFor={`msg-${target.key}`}>Message</label>
          {rec ? <p className="flex min-h-11 flex-1 items-center gap-2 rounded-2xl bg-red-50 px-4 text-sm text-red-700"><span className="size-2.5 animate-pulse rounded-full bg-red-600" aria-hidden />Recording… {Math.floor((now - rec.started) / 1000)}s · tap stop to send</p>
            : <textarea ref={box} id={`msg-${target.key}`} className="field max-h-36 min-h-11 flex-1 resize-none rounded-2xl" rows={1} placeholder={compact ? "Message" : "Type a message (@ to mention)"} title="Enter to send, Shift+Enter for a new line" value={text}
              onChange={(e) => setText(e.target.value)} onFocus={() => setMenu("")} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } if (e.key === "Escape") { setReply(null); setEditing(null); } }} />}
          {text.length > MAX * 0.8 && <span className={cx("self-center text-xs", text.length > MAX ? "text-red-600" : "text-slate-400")}>{text.length}/{MAX}</span>}
          {text.trim() || editing ? <button type="submit" disabled={!text.trim() || text.length > MAX} aria-label={editing ? "Save edit" : "Send message"} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand text-white disabled:opacity-40">{editing ? <Check size={18} aria-hidden /> : <Send size={18} aria-hidden />}</button>
            : <button type="button" onClick={record} disabled={busy} aria-label={rec ? "Stop and send voice note" : "Record voice note"} className={cx("flex size-11 shrink-0 items-center justify-center rounded-full text-white", rec ? "bg-red-600" : "bg-brand")}>{rec ? <Square size={16} aria-hidden /> : <Mic size={18} aria-hidden />}</button>}
        </form>
      </>}
      <PollSheet open={sheet === "poll"} onClose={() => setSheet("")} onSend={(p) => { post("", { poll: p }); setSheet(""); }} />
      {sheet === "meeting" && <MeetingSheet open target={target} onClose={() => setSheet("")} onSend={(mt) => { post("", { meeting: mt }); setSheet(""); }} />}
      {resched?.extra?.meeting && <MeetingSheet open initial={resched.extra.meeting} target={target} onClose={() => setResched(null)} onSend={(mt) => { setMeeting(resched, (x) => { Object.assign(x, { ...mt, rsvp: x.rsvp, seq: x.seq + 1, status: "Scheduled" }); }); setResched(null); }} />}
      <ChecklistSheet open={sheet === "checklist"} onClose={() => setSheet("")} onSend={(c) => { post("", { checklist: c }); setSheet(""); }} />
      <ForwardSheet open={!!fwd} targets={targets.filter((t) => t.key !== target.key)} onClose={() => setFwd(null)} onPick={(t) => { if (fwd) post(fwd.text, { ...(fwd.extra?.file ? { file: fwd.extra.file } : {}), forwarded: true }, t); setFwd(null); }} />
    </div>
  );
}

function MenuItem({ icon: I, label, tone, onClick }: { icon: typeof Plus; label: string; tone: string; onClick: () => void }) {
  return <button type="button" onClick={onClick} className="flex min-h-11 items-center gap-3 rounded-lg px-2 text-sm hover:bg-slate-50"><span className={cx("flex size-9 items-center justify-center rounded-full", tone)}><I size={17} aria-hidden /></span>{label}</button>;
}
