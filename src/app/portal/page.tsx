"use client";

import { listsOf, mandatoryKyc } from "@/lib/lists";
import { completeness } from "@/lib/profile";
import { AlertTriangle, ArrowRight, CalendarClock, CheckCircle2, ChartColumn, Coins, FileWarning, LifeBuoy, Megaphone, MessagesSquare, Receipt, ShieldAlert, Upload } from "lucide-react";
import { kycStatus } from "@/components/team-section";
import Link from "next/link";
import { Badge, Card, PageTitle, Progress, Stat } from "@/components/ui";
import { daysUntil, fmtDate, inr, today, totalsFor, useStartup, useStore } from "@/lib/store";
import { paidSoFar, statusOf } from "@/lib/billing";
import { DuesBanner } from "@/components/startup-billing";

export default function Dashboard() {
  const { db, user } = useStore();
  const s = useStartup();
  if (!s || !user) return null;

  const missing = listsOf(db.cms).docs.filter((t) => t.mandatory && !s.docs.some((d) => d.type === t.name)).map((t) => ({ type: t.name }));
  const expiring = s.docs.filter((d) => d.expiry && daysUntil(d.expiry) < 45);
  const due = s.invoices.filter((i) => i.status === "Due" && statusOf(i, today()) !== "Verifying");
  const dueAmt = due.reduce((a, i) => a + totalsFor(db.cms.billing, s, i).total - paidSoFar(i), 0);
  const lastReport = s.reports.at(-1);
  const unread = db.messages.filter((m) => m.startupId === s.id && m.role === "admin" && !m.read).length;
  const pendingKyc = db.users.filter((u) => u.startupId === s.id && kycStatus(u.kyc, mandatoryKyc(db.cms)) !== "Verified");
  const openTickets = db.tickets.filter((t) => t.startupId === s.id && (t.status === "Open" || t.status === "Assigned" || t.status === "In progress"));
  const funding = s.funding.filter((f) => f.currency === "INR").reduce((a, f) => a + f.amount, 0);

  // Same rules as the admin view (src/lib/profile.ts).
  const comp = completeness(s, db.users.filter((u) => u.startupId === s.id && u.active), db.cms);
  const complete = comp.pct;
  const docsMissing = new Set(missing.map((m) => m.type));
  const msDue = (s.milestones ?? []).filter((m) => m.status !== "Completed").sort((a, b) => a.target.localeCompare(b.target));

  const todo = [
    ...missing.map((m) => ({ icon: Upload, text: `Upload ${m.type}`, href: "/portal/documents", tone: "text-red-600" })),
    ...expiring.map((d) => ({ icon: FileWarning, text: `Renew ${d.type} – expires ${fmtDate(d.expiry)}`, href: "/portal/documents", tone: "text-amber-600" })),
    ...pendingKyc.filter((u) => kycStatus(u.kyc, mandatoryKyc(db.cms)) === "Missing" || kycStatus(u.kyc, mandatoryKyc(db.cms)) === "Rejected").map((u) => ({ icon: ShieldAlert, text: `Upload KYC documents for ${u.name}`, href: "/portal/team", tone: "text-red-600" })),
    ...comp.missing.filter((m) => !docsMissing.has(m) && m !== "Team KYC").map((m) => ({ icon: Upload, text: `Add ${m.toLowerCase()} to your profile`, href: "/portal/profile", tone: "text-slate-500" })),
    ...msDue.slice(0, 3).map((m) => ({ icon: CalendarClock, text: `Milestone: ${m.title} (target ${fmtDate(m.target)})`, href: "/portal/progress", tone: m.target < today() ? "text-red-600" : "text-brand" })),
    ...due.map((i) => ({ icon: Receipt, text: `Pay ${i.title || i.period} (${inr(totalsFor(db.cms.billing, s, i).total - paidSoFar(i))})${statusOf(i, today()) === "Overdue" ? ", overdue" : ""}`, href: "/portal/invoices", tone: statusOf(i, today()) === "Overdue" ? "text-red-600" : "text-amber-600" })),
  ];

  return (
    <>
      <PageTitle title={`Welcome, ${user.name.split(" ")[0]}`} sub={`${s.name} · ${s.cohort} · onboarded ${fmtDate(s.onboardedOn)}`} action={<Link href="/portal/tickets" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark"><LifeBuoy size={18} aria-hidden />Raise a ticket</Link>} />

      <div className="mb-6"><DuesBanner s={s} compact /></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={ChartColumn} label="Stage · TRL" value={`${s.stage} · ${s.trl}`} />
        <Stat icon={Coins} label="Funding raised" value={inr(funding)} tone="green" />
        <Stat icon={Receipt} label="Outstanding dues" value={inr(dueAmt)} tone={dueAmt > 0 ? "amber" : "green"} />
        <Stat icon={LifeBuoy} label="Open tickets" value={openTickets.length} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="Things to do" className="lg:col-span-2">
          <Progress value={complete} label="Startup record completeness" />
          {todo.length === 0 ? (
            <p className="mt-5 flex items-center gap-2 text-sm font-medium text-emerald-700"><CheckCircle2 size={18} aria-hidden />All caught up.</p>
          ) : (
            <ul className="mt-5 divide-y divide-slate-100">
              {todo.map(({ icon: I, text, href, tone }) => (
                <li key={text}>
                  <Link href={href} className="group flex min-h-12 items-center gap-3 rounded-lg px-2 text-sm hover:bg-slate-50">
                    <I size={18} className={tone} aria-hidden />
                    <span className="flex-1 text-slate-800">{text}</span>
                    <ArrowRight size={16} className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Progress review" action={<Badge tone={lastReport ? "green" : "amber"}>Top priority</Badge>}>
          <div className="flex gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand"><CalendarClock size={22} aria-hidden /></span>
            <div className="text-sm">
              <p className="font-semibold text-slate-900">{lastReport ? `Last submitted: ${lastReport.period}` : "No report submitted yet"}</p>
              <p className="text-slate-600">{lastReport ? `${fmtDate(lastReport.submittedOn)} · revenue ${inr(lastReport.revenue)}` : "Share KPIs, revenue and growth with SRIIF."}</p>
              <Link className="mt-3 inline-flex min-h-10 items-center gap-1 font-semibold text-brand underline" href="/portal/progress">Submit progress update<ArrowRight size={15} aria-hidden /></Link>
            </div>
          </div>
          {unread > 0 && <Link href="/portal/messages" className="mt-4 flex min-h-11 items-center gap-2 rounded-lg bg-accent/15 px-3 text-sm font-semibold text-brand-dark"><MessagesSquare size={18} aria-hidden />{unread} new message{unread > 1 ? "s" : ""} from SRIIF</Link>}
        </Card>

        <Card title="Notices from SRIIF" className="lg:col-span-3">
          {db.notices.length === 0 ? <p className="text-sm text-slate-500">No notices.</p> : (
            <ul className="grid gap-3 md:grid-cols-2">
              {db.notices.map((n) => (
                <li key={n.id} className="flex gap-3 rounded-xl bg-surface p-4">
                  <Megaphone size={20} className="mt-0.5 shrink-0 text-brand" aria-hidden />
                  <div className="text-sm"><p className="font-semibold text-slate-900">{n.title}</p><p className="text-slate-600">{n.body.split(/(\/e\?s=[\w-]+|https:\/\/\S+)/).map((part, i) => (/^(\/e\?s=|https:\/\/)/.test(part) ? <Link key={i} href={part} className="font-semibold text-brand underline">{part.startsWith("/e") ? "Open / register" : part}</Link> : part))}</p><p className="mt-1 text-xs text-slate-500">{fmtDate(n.date)}</p></div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      {s.status !== "Active" && s.status !== "Onboarded" && <p className="mt-6 flex items-center gap-2 rounded-xl bg-amber-50 p-4 text-sm text-amber-800"><AlertTriangle size={18} aria-hidden />This startup is marked {s.status}. Some actions are limited.</p>}
    </>
  );
}
