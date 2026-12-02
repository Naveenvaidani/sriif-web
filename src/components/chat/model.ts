// Chat targets (direct threads and groups), message selection, unread counts and per-user stars.
import type { Channel, DB, Message, User } from "@/lib/types";

export type Mode = "startup" | "admin";
export type Target = { key: string; kind: "direct"; startupId: string; name: string } | { key: string; kind: "channel"; channel: Channel; name: string };

export const directKey = (sid: string) => `d:${sid}`;
export const channelKey = (id: string) => `c:${id}`;

/** Chats this user can open, groups first for startups, then the SRIIF thread; admins see every startup thread. */
export function targetsFor(db: DB, user: User, mode: Mode): Target[] {
  const groups: Target[] = (db.channels ?? []).filter((c) => mode === "admin" || c.members.includes(user.startupId ?? "")).map((c) => ({ key: channelKey(c.id), kind: "channel", channel: c, name: c.name }));
  const direct: Target[] = mode === "startup"
    ? [{ key: directKey(user.startupId!), kind: "direct", startupId: user.startupId!, name: "SRIIF team" }]
    : db.startups.map((s) => ({ key: directKey(s.id), kind: "direct", startupId: s.id, name: s.name }));
  return [...direct, ...groups];
}

export const messagesFor = (db: DB, t: Target): Message[] =>
  t.kind === "direct" ? db.messages.filter((m) => !m.channelId && m.startupId === t.startupId) : db.messages.filter((m) => m.channelId === t.channel.id);

/** Unread for this user: direct = the other side's unread flag; groups = not marked seen by me. */
export function unreadIn(db: DB, t: Target, user: User, mode: Mode) {
  const msgs = messagesFor(db, t);
  if (t.kind === "direct") return msgs.filter((m) => m.role !== mode && !m.read).length;
  return msgs.filter((m) => m.by !== user.name && !m.extra?.deleted && !m.extra?.seenBy?.[user.name]).length;
}

export const preview = (m: Message) =>
  m.extra?.deleted ? "Message deleted" : m.text || (m.extra?.share ? `🔗 ${m.extra.share.title}` : "") || (m.extra?.poll ? `📊 ${m.extra.poll.q}` : m.extra?.meeting ? `📅 ${m.extra.meeting.title}` : m.extra?.checklist ? `☑️ ${m.extra.checklist.title}` : m.extra?.voice ? "🎤 Voice note" : m.extra?.file ? `📎 ${m.extra.file.name}` : "");

/** Starred message ids, kept only in this browser. */
const STAR = "sriif-chat-stars";
export const readStars = (): string[] => { try { return JSON.parse(localStorage.getItem(STAR) ?? "[]"); } catch { return []; } };
export const toggleStar = (id: string) => { const s = readStars(); const n = s.includes(id) ? s.filter((x) => x !== id) : [...s, id]; try { localStorage.setItem(STAR, JSON.stringify(n.slice(-500))); } catch { /* storage blocked */ } return n; };

/** Names that can be @mentioned in a chat. */
export function mentionables(db: DB, t: Target): string[] {
  if (t.kind === "direct") return ["SRIIF"];
  return ["everyone", "SRIIF", ...t.channel.members.map((id) => db.startups.find((s) => s.id === id)?.name).filter((x): x is string => !!x)];
}
