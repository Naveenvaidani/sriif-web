"use client";

import Link from "next/link";
import { showValue } from "@/components/custom-fields";
import { type Column, DataView, type Filter } from "@/components/data-view";
import { Badge, PageTitle } from "@/components/ui";
import { fieldsFor } from "@/lib/custom";
import { listsOf } from "@/lib/lists";
import { completeness } from "@/lib/profile";
import { fmtDate, inr, totalsFor, useStore } from "@/lib/store";
import type { Startup } from "@/lib/types";

export default function Startups() {
  const { db, day } = useStore();
  const L = listsOf(db.cms);
  const team = (s: Startup) => db.users.filter((u) => u.startupId === s.id && u.active);
  const due = (s: Startup) => s.invoices.filter((i) => i.status === "Due").reduce((a, i) => a + totalsFor(db.cms.billing, s, i).total, 0);
  const ms = (s: Startup) => { const m = s.milestones ?? []; return m.length ? Math.round((m.filter((x) => x.status === "Completed").length / m.length) * 100) : null; };
  const custom = fieldsFor(db.cms, "Startup");

  const columns: Column<Startup>[] = [
    { id: "name", label: "Startup", get: (s) => s.name, render: (s) => <Link href={`/admin/startups/view?id=${s.id}`} className="font-semibold text-brand underline">{s.name}</Link> },
    { id: "program", label: "Program", get: (s) => s.program },
    { id: "cohort", label: "Cohort", get: (s) => s.cohort },
    { id: "stage", label: "Stage / TRL", get: (s) => `${s.stage} · ${s.trl}` },
    { id: "sectors", label: "Sectors", get: (s) => s.sectors.join(", "), hidden: true },
    { id: "team", label: "Team", get: (s) => team(s).length },
    { id: "seats", label: "Seats", get: (s) => `${s.seat.type} × ${s.seat.count}`, hidden: true },
    { id: "funding", label: "Funding", get: (s) => s.funding.filter((f) => f.currency === "INR").reduce((a, f) => a + f.amount, 0), render: (s) => inr(s.funding.filter((f) => f.currency === "INR").reduce((a, f) => a + f.amount, 0)) },
    { id: "due", label: "Dues", get: due, render: (s) => { const d = due(s); return d ? <span className={s.invoices.some((i) => i.status === "Due" && i.due < day) ? "font-semibold text-red-700" : ""}>{inr(d)}</span> : "—"; }, hidden: true },
    { id: "profile", label: "Profile", get: (s) => completeness(s, team(s), db.cms).pct, render: (s) => { const c = completeness(s, team(s), db.cms).pct; return <Badge tone={c === 100 ? "green" : c >= 60 ? "blue" : "amber"}>{`${c}%`}</Badge>; } },
    { id: "milestones", label: "Milestones", get: (s) => ms(s) ?? -1, render: (s) => (ms(s) === null ? "—" : `${ms(s)}%`), hidden: true },
    { id: "lastReport", label: "Last report", get: (s) => s.reports.at(-1)?.period ?? "", hidden: true },
    { id: "email", label: "Email", get: (s) => s.email, hidden: true },
    { id: "onboarded", label: "Onboarded", get: (s) => s.onboardedOn, render: (s) => fmtDate(s.onboardedOn) },
    { id: "status", label: "Status", get: (s) => s.status, render: (s) => <Badge>{s.status}</Badge> },
    ...custom.map((f): Column<Startup> => ({ id: `cf:${f.id}`, label: f.label, get: (s) => showValue(f, s.custom?.[f.id]), hidden: !f.showInList })),
  ];
  const filters: Filter<Startup>[] = [
    { id: "status", label: "Status", options: ["Onboarded", "Active", "Graduated", "Exited"], get: (s) => s.status },
    { id: "program", label: "Program", options: L.programs.map((p) => p.name), get: (s) => s.program },
    { id: "cohort", label: "Cohort", options: [...new Set(db.startups.map((s) => s.cohort))].sort(), get: (s) => s.cohort },
    { id: "sector", label: "Sector", options: L.sectors.map((x) => x.name), get: (s) => s.sectors },
    ...custom.filter((f) => f.type === "Select" || f.type === "Multi-select").map((f): Filter<Startup> => ({ id: `cf:${f.id}`, label: f.label, options: f.options.split(",").map((o) => o.trim()).filter(Boolean), get: (s) => s.custom?.[f.id] as string | string[] | undefined })),
  ];
  return (
    <>
      <PageTitle title="All startups" sub="Pick columns, filter and save views. Only admins see every startup." action={<Link href="/admin/onboard" className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white">+ Onboard</Link>} />
      <DataView id="startups" rows={db.startups} columns={columns} filters={filters} rowKey={(s) => s.id} exportName={`sriif-startups-${day || "export"}`} empty="No startups match." />
    </>
  );
}
