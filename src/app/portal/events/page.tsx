"use client";

// Startup portal: open events and forms (public + startups-only), and this user's registrations and tickets.
import { CalendarDays, ExternalLink, Ticket } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { call } from "@/components/forms/api";
import { Badge, Card, Empty, PageTitle } from "@/components/ui";
import { inr } from "@/lib/store";

type Open = { id: string; slug: string; title: string; kind: string; desc: string; event: { start: string; venue: string } | null; deadline: string; audience: string };
type Mine = { id: string; form: string; kind: string; event: { start: string } | null; status: string; payStatus: string; amount: number; at: string; checkedInAt: string | null; door: string; token: string };

export default function Page() {
  const [d, setD] = useState<{ forms: Open[]; mine: Mine[] } | null>(null);
  useEffect(() => { call<{ forms: Open[]; mine: Mine[] }>("/mine").then((r) => setD(r.error ? { forms: [], mine: [] } : r)); }, []);
  return (
    <>
      <PageTitle title="Events & forms" sub="Register for SRIIF events and fill internal forms. Your tickets with QR codes are kept here." />
      {!d ? <p className="text-slate-500">Loading…</p> : <div className="grid gap-6">
        <Card title="Open now">
          {d.forms.length === 0 ? <Empty>Nothing open right now.</Empty> : <ul className="grid gap-3 md:grid-cols-2">{d.forms.map((f) => (
            <li key={f.id}><Link href={`/e?s=${f.slug}`} target="_blank" className="flex h-full flex-col rounded-xl border border-slate-200 p-4 hover:border-brand">
              <span className="flex items-center gap-2"><b className="flex-1">{f.title}</b>{f.audience === "startups" && <Badge tone="blue">Startups only</Badge>}<ExternalLink size={14} className="text-slate-400" aria-hidden /></span>
              {f.event?.start && <span className="mt-1 flex items-center gap-1 text-sm text-slate-600"><CalendarDays size={14} aria-hidden />{new Date(f.event.start).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span>}
              <span className="mt-1 line-clamp-2 text-sm text-slate-500">{f.desc}</span>
              {f.deadline && <span className="mt-2 text-xs text-slate-400">Closes {f.deadline}</span>}
            </Link></li>))}</ul>}
        </Card>
        <Card title="My registrations">
          {d.mine.length === 0 ? <Empty>You haven&apos;t registered for anything yet.</Empty> : <ul className="divide-y divide-slate-100">{d.mine.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
              <Ticket size={18} className="text-brand" aria-hidden />
              <span className="min-w-0 flex-1"><b>{m.form}</b><span className="block text-xs text-slate-500">{m.event?.start ? new Date(m.event.start).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) + " · " : ""}Door code <span className="font-mono">{m.door}</span></span></span>
              <Badge tone={m.status === "Confirmed" ? "green" : m.status === "Cancelled" ? "slate" : "amber"}>{m.status}</Badge>
              {m.amount > 0 && <Badge tone={m.payStatus === "Paid" ? "green" : "amber"}>{`${m.payStatus} · ${inr(m.amount)}`}</Badge>}
              {m.checkedInAt && <Badge tone="green">Attended</Badge>}
              <Link href={`/ticket?t=${encodeURIComponent(m.token)}`} target="_blank" className="inline-flex min-h-10 items-center rounded-lg bg-brand px-3 text-xs font-semibold text-white">View ticket</Link>
            </li>))}</ul>}
        </Card>
      </div>}
    </>
  );
}
