// One feed of everything a startup should look at: notices, ticket replies, messages, dues and facility decisions.
// Built from data the startup can already see; nothing new is stored.
import { outstanding } from "./billing";
import type { DB, Startup } from "./types";

export type NoteKind = "Billing" | "Support" | "Messages" | "Facilities" | "Notices";
export type Note = { id: string; kind: NoteKind; title: string; body: string; date: string; href: string; action?: boolean };

export function notificationsFor(db: DB, s: Startup, day: string): Note[] {
  const out: Note[] = [];
  for (const o of outstanding(db.cms.billing, s, day)) {
    out.push({ id: `due-${o.i.id}`, kind: "Billing", date: o.i.issued, href: "/portal/invoices", action: o.state !== "Verifying",
      title: o.state === "Verifying" ? `${o.i.title || o.i.period}: payment being verified` : o.late ? `${o.i.title || o.i.period} is ${o.late} days overdue` : `${o.i.title || o.i.period} is due`,
      body: o.state === "Verifying" ? "SRIIF is matching your reference with the bank statement." : `Pay ₹${o.balance.toLocaleString("en-IN")} by ${o.i.due}.` });
  }
  for (const i of s.invoices.filter((x) => x.status === "Paid" && x.paidOn)) {
    out.push({ id: `paid-${i.id}`, kind: "Billing", date: i.paidOn!, href: "/portal/invoices", title: `Payment received: ${i.title || i.period}`, body: `Tax invoice ${i.no} and receipt are ready.` });
  }
  for (const t of db.tickets.filter((x) => x.startupId === s.id)) {
    const last = t.messages.at(-1);
    if (last?.role === "admin" && t.status !== "Closed") out.push({ id: `tk-${t.id}`, kind: "Support", date: last.at.slice(0, 10), href: `/portal/tickets?t=${t.id}`, action: true, title: `SRIIF replied on ${t.no}: ${t.subject}`, body: last.text.slice(0, 140) });
    else if (t.status === "Resolved") out.push({ id: `tk-${t.id}`, kind: "Support", date: last?.at.slice(0, 10) ?? t.created, href: `/portal/tickets?t=${t.id}`, action: true, title: `${t.no} marked resolved`, body: "Confirm and close it, or reply if it is not fixed." });
  }
  // Group chats: @mentions of this startup (or @everyone) not yet seen, and meetings today or tomorrow.
  const groups = new Map((db.channels ?? []).filter((c) => c.members.includes(s.id)).map((c) => [c.id, c]));
  for (const m of db.messages.filter((x) => x.channelId && groups.has(x.channelId) && !x.extra?.deleted)) {
    const g = groups.get(m.channelId!)!;
    const team = db.users.filter((u) => u.startupId === s.id).map((u) => u.name);
    if (m.extra?.mentions?.some((n) => n === "everyone" || n === s.name) && !team.includes(m.by) && !team.some((n) => m.extra?.seenBy?.[n])) {
      out.push({ id: `men-${m.id}`, kind: "Messages", date: m.at.slice(0, 10), href: "/portal/messages", action: true, title: `${m.by} mentioned you in ${g.name}`, body: m.text.slice(0, 140) });
    }
  }
  for (const m of db.messages.filter((x) => x.extra?.meeting && (x.channelId ? groups.has(x.channelId) : x.startupId === s.id))) {
    const mt = m.extra!.meeting!;
    if (mt.status === "Cancelled" || (mt.attendees?.length && !mt.attendees.includes(s.id))) continue;
    const days = Math.round((Date.parse(mt.date) - Date.parse(day)) / 864e5);
    if (days === 0 || days === 1) out.push({ id: `mt-${m.id}`, kind: "Messages", date: mt.date, href: "/portal/messages", action: true, title: `Meeting ${days ? "tomorrow" : "today"} ${mt.time}: ${mt.title}`, body: [mt.room, mt.link ? "online" : ""].filter(Boolean).join(" · ") || "SRIIF" });
  }
  const unread = db.messages.filter((m) => !m.channelId && m.startupId === s.id && m.role === "admin" && !m.read);
  if (unread.length) out.push({ id: "msg", kind: "Messages", date: unread.at(-1)!.at.slice(0, 10), href: "/portal/messages", action: true, title: `${unread.length} new message${unread.length > 1 ? "s" : ""} from SRIIF`, body: unread.at(-1)!.text.slice(0, 140) });
  for (const b of s.bookings.filter((x) => x.status !== "Pending" && x.date >= day)) {
    out.push({ id: `bk-${b.id}`, kind: "Facilities", date: b.date, href: "/portal/facilities", title: `${b.facility} on ${b.date}: ${b.status.toLowerCase()}`, body: `${b.slot}${b.byAdmin ? " · allocated by SRIIF" : ""}` });
  }
  for (const r of (s.seatRequests ?? []).filter((x) => x.status !== "Pending")) {
    out.push({ id: `seat-${r.id}`, kind: "Facilities", date: r.on, href: "/portal/facilities", title: `Seat request ${r.status.toLowerCase()}`, body: `${r.type} × ${r.count}` });
  }
  for (const n of db.notices) out.push({ id: `n-${n.id}`, kind: "Notices", date: n.date, href: "/portal", title: n.title, body: n.body });
  return out.sort((a, b) => Number(!!b.action) - Number(!!a.action) || b.date.localeCompare(a.date));
}
