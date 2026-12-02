"use client";

// Header notification dropdown and the floating chat bubble shown on every startup portal page.
import { Bell, DoorOpen, LifeBuoy, Megaphone, MessageCircle, MessagesSquare, Receipt, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { notificationsFor, type NoteKind } from "@/lib/notifications";
import { fmtDate, useStore } from "@/lib/store";
import type { Startup } from "@/lib/types";
import { ChatApp } from "./chat/chat-app";
import { targetsFor, unreadIn } from "./chat/model";
import { cx } from "./ui";

const ICON = { Billing: Receipt, Support: LifeBuoy, Messages: MessagesSquare, Facilities: DoorOpen, Notices: Megaphone } as const;
const KINDS: ("All" | NoteKind)[] = ["All", "Billing", "Support", "Facilities", "Notices"];

/** Close a popover on outside click or Escape. */
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) close(); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [open, close]);
  return ref;
}

export function NotificationBell({ s, day }: { s: Startup; day: string }) {
  const { db } = useStore();
  const [open, setOpen] = useState(false);
  const [k, setK] = useState<(typeof KINDS)[number]>("All");
  const ref = useDismiss(open, () => setOpen(false));
  const all = notificationsFor(db, s, day);
  const n = all.filter((x) => x.action).length;
  const list = all.filter((x) => k === "All" || x.kind === k).slice(0, 30);
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`Notifications${n ? `, ${n} need action` : ""}`} title="Notifications" className="relative flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-brand">
        <Bell size={20} aria-hidden />{n > 0 && <span className="absolute right-1.5 top-1.5 min-w-4 rounded-full bg-red-600 px-1 text-center text-[10px] font-bold leading-4 text-white">{n}</span>}
      </button>
      {open && (
        <div className="fixed inset-x-3 top-16 z-50 rounded-2xl border border-slate-200 bg-white shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><b className="text-sm">Notifications</b><span className="text-xs text-slate-500">{n} need action</span></div>
          <div className="flex gap-1 overflow-x-auto px-3 py-2">{KINDS.map((x) => <button key={x} onClick={() => setK(x)} aria-pressed={k === x} className={cx("min-h-8 shrink-0 rounded-full px-3 text-xs ring-1", k === x ? "bg-brand text-white ring-brand" : "text-slate-600 ring-slate-200")}>{x}</button>)}</div>
          <ul className="max-h-[60vh] overflow-y-auto pb-2">
            {list.length === 0 && <li className="px-4 py-6 text-center text-sm text-slate-500">All caught up.</li>}
            {list.map((x) => {
              const I = ICON[x.kind];
              return (
                <li key={x.id}>
                  <Link href={x.href} onClick={() => setOpen(false)} className="flex gap-3 px-4 py-2.5 hover:bg-slate-50">
                    <span className={cx("mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg", x.action ? "bg-accent/20 text-brand-dark" : "bg-slate-100 text-slate-500")}><I size={16} aria-hidden /></span>
                    <span className="min-w-0 text-sm"><span className={cx("block", x.action ? "font-semibold text-slate-900" : "text-slate-700")}>{x.title}</span><span className="line-clamp-1 text-xs text-slate-500">{x.body}</span><span className="text-[11px] text-slate-400">{fmtDate(x.date)}</span></span>
                    {x.action && <span className="ml-auto mt-2 size-2 shrink-0 rounded-full bg-red-500" aria-label="Needs action" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Floating chat with the SRIIF team, bottom-right on every page. */
export function ChatBubble({ startupId }: { startupId: string }) {
  const { db, user } = useStore();
  const [open, setOpen] = useState(false);
  const unread = user ? targetsFor(db, user, "startup").reduce((a, t) => a + unreadIn(db, t, user, "startup"), 0) : 0;
  void startupId;
  return (
    <div className="no-print fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3">
      {open && (
        <div className="h-[min(36rem,75dvh)] w-[calc(100vw-2rem)] max-w-sm overflow-hidden rounded-2xl border border-slate-200 shadow-2xl">
          <ChatApp mode="startup" compact />
        </div>
      )}
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Close chat" : `Chat with SRIIF${unread ? `, ${unread} unread` : ""}`} className="relative flex size-14 items-center justify-center rounded-full bg-brand text-white shadow-lg transition hover:scale-105 hover:bg-brand-dark">
        {open ? <X size={24} aria-hidden /> : <MessageCircle size={24} aria-hidden />}
        {!open && unread > 0 && <span className="absolute -right-0.5 -top-0.5 min-w-5 rounded-full bg-red-600 px-1 text-center text-[11px] font-bold leading-5 text-white">{unread}</span>}
      </button>
    </div>
  );
}

/** CRM-style account menu at the top right: who is signed in, quick links and sign out. */
export function AccountMenu({ name, designation, email, role, startupName, onLogout }: { name: string; designation: string; email: string; role: string; startupName?: string; onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const initials = name.replace(/^(Dr\.|Mr\.|Ms\.)\s*/, "").split(" ").map((x) => x[0]).slice(0, 2).join("");
  const links: [string, string][] = role === "startup"
    ? [["My startup profile", "/portal/profile"], ["Team & KYC", "/portal/team"], ["Billing & payments", "/portal/invoices"], ["Support tickets", "/portal/tickets"]]
    : role === "admin" ? [["Dashboard", "/admin"], ["Billing", "/admin/billing"], ["Helpdesk", "/admin/tickets"], ["Website content", "/admin/cms"]]
    : role === "accountant" ? [["Billing & dues", "/accounts"]] : [];
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Account menu" className="flex min-h-11 items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-slate-100">
        <span className="flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-dark text-sm font-bold text-white" aria-hidden>{initials}</span>
        <span className="hidden text-left leading-tight md:block"><span className="block max-w-36 truncate text-sm font-semibold text-slate-900">{name}</span><span className="block max-w-36 truncate text-[11px] text-slate-500">{designation || role}</span></span>
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-72 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <span className="flex size-11 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-dark font-bold text-white" aria-hidden>{initials}</span>
            <span className="min-w-0 text-sm leading-tight"><b className="block truncate">{name}</b><span className="block truncate text-xs text-slate-500">{email}</span><span className="mt-1 inline-block rounded-full bg-brand-50 px-2 text-[11px] font-semibold capitalize text-brand">{startupName ?? role}</span></span>
          </div>
          <ul className="my-1">{links.map(([l, h]) => <li key={h}><Link href={h} onClick={() => setOpen(false)} className="flex min-h-10 items-center rounded-lg px-3 text-sm text-slate-700 hover:bg-slate-50">{l}</Link></li>)}
            <li><Link href="/" className="flex min-h-10 items-center rounded-lg px-3 text-sm text-slate-700 hover:bg-slate-50">Public website</Link></li></ul>
          <button onClick={onLogout} className="flex min-h-10 w-full items-center rounded-lg px-3 text-sm font-semibold text-red-700 hover:bg-red-50">Sign out</button>
        </div>
      )}
    </div>
  );
}
