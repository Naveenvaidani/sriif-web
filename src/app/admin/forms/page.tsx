"use client";

// Forms & events list: create from a template, open the builder or the responses.
import { BarChart3, CalendarDays, ClipboardList, ExternalLink, Lock, Pencil, Plus, ScanLine, Trash2, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { call } from "@/components/forms/api";
import { Badge, Button, Card, cx, PageTitle } from "@/components/ui";
import { syncSiteEvent, type FormDef } from "@/lib/forms";
import { QuickCreate } from "@/components/forms/quick-create";
import { ShareButton } from "@/components/forms/share-hub";
import { inr, useStore } from "@/lib/store";

type Row = FormDef & { stats: { total: number; checkedIn: number; paid: number } };

export default function FormsPage() {
  const router = useRouter();
  const { update } = useStore();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState("");
  const [pick, setPick] = useState(false);
  const [filter, setFilter] = useState<"All" | "Open" | "Draft" | "Closed">("All");
  const load = () => call<{ forms: Row[] }>("").then((r) => (r.error ? setErr(r.error) : setRows(r.forms)));
  useEffect(() => { void load(); }, []);
  const shown = (rows ?? []).filter((f) => filter === "All" || f.status === filter);
  return (
    <>
      <PageTitle title="Forms & events" sub="Registration forms, event pages, paid tickets with QR check-in, exports and analytics." action={<div className="flex gap-2"><Link href="/admin/forms/scan" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold"><ScanLine size={16} aria-hidden />Check-in scanner</Link><Button onClick={() => setPick(true)}><Plus size={16} aria-hidden />New</Button></div>} />
      {err && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{err}</p>}
      <div className="mb-4 flex flex-wrap items-center gap-2">{(["All", "Open", "Draft", "Closed"] as const).map((x) => <button key={x} onClick={() => setFilter(x)} aria-pressed={filter === x} className={cx("min-h-9 rounded-full px-4 text-sm ring-1", filter === x ? "bg-brand text-white ring-brand" : "bg-white text-slate-600 ring-slate-200")}>{x}{rows && <span className="ml-1 opacity-70">{x === "All" ? rows.length : rows.filter((r) => r.status === x).length}</span>}</button>)}
        <Link href="/e" target="_blank" className="ml-auto inline-flex items-center gap-1 text-sm font-semibold text-brand underline">Public events page<ExternalLink size={13} aria-hidden /></Link></div>
      {!rows ? <p className="text-slate-500">Loading…</p> : shown.length === 0 ? <Card><div className="py-8 text-center"><ClipboardList size={36} className="mx-auto text-slate-300" aria-hidden /><p className="mt-2 text-slate-600">No forms yet.</p><Button className="mt-4" onClick={() => setPick(true)}>Create your first form</Button></div></Card> : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{shown.map((f) => (
          <li key={f.id} className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="h-1.5" style={{ background: f.theme }} />
            <div className="flex flex-1 flex-col p-4">
              <div className="flex items-start gap-2"><b className="flex-1 text-slate-900">{f.title}</b><Badge tone={f.status === "Open" ? "green" : f.status === "Draft" ? "amber" : "slate"}>{f.status}</Badge></div>
              <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-500"><span>{f.kind === "event" ? "Event" : "Form"}</span><span>{f.audience === "public" ? "Anyone" : f.audience === "startups" ? "Startups only" : "Staff only"}</span>{f.visibility === "link" && f.kind !== "event" && <span className="inline-flex items-center gap-0.5"><Lock size={10} aria-hidden />Link only</span>}{f.event?.start && <span className="inline-flex items-center gap-0.5"><CalendarDays size={10} aria-hidden />{f.event.start.slice(0, 10)}</span>}</p>
              <dl className="my-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-slate-50 p-2"><dt className="text-[11px] text-slate-500">Responses</dt><dd className="text-lg font-bold">{f.stats.total}</dd></div>
                <div className="rounded-lg bg-slate-50 p-2"><dt className="text-[11px] text-slate-500">Views</dt><dd className="text-lg font-bold">{f.views}</dd></div>
                <div className="rounded-lg bg-slate-50 p-2"><dt className="text-[11px] text-slate-500">{f.tickets.some((t) => t.price) ? "Collected" : "Checked in"}</dt><dd className="text-lg font-bold">{f.tickets.some((t) => t.price) ? inr(f.stats.paid) : f.stats.checkedIn}</dd></div>
              </dl>
              <div className="mt-auto flex flex-wrap gap-2">
                <Link href={`/admin/forms/view?id=${f.id}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-brand px-3 text-xs font-semibold text-white"><Users size={14} aria-hidden />Responses</Link>
                <Link href={`/admin/forms/view?id=${f.id}&tab=Analytics`} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-semibold"><BarChart3 size={14} aria-hidden />Analytics</Link>
                <ShareButton d={f} />
                <Link href={`/admin/forms/edit?id=${f.id}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-semibold"><Pencil size={14} aria-hidden />Edit</Link>
                <button aria-label={`Duplicate ${f.title}`} onClick={async () => { const { id: _i, ...rest } = f; void _i; const r = await call<{ def: FormDef }>("", { body: { def: { ...rest, title: `${f.title} (copy)`, slug: `${f.slug}-copy`, status: "Draft" } } }); if (!r.error) void load(); }} className="inline-flex min-h-10 items-center rounded-lg border border-slate-300 px-3 text-xs font-semibold">Duplicate</button>
                <button aria-label={`Delete ${f.title}`} onClick={async () => { if (window.confirm(`Delete "${f.title}" and all ${f.stats.total} responses? This cannot be undone.`)) { await call(`/${f.id}`, { method: "DELETE", body: {} }); update((db) => { syncSiteEvent(db.cms.events, { id: f.id, deleted: true }); }, `Deleted ${f.title}`); void load(); } }} className="ml-auto inline-flex min-h-10 items-center rounded-lg px-2 text-red-700 hover:bg-red-50"><Trash2 size={15} aria-hidden /></button>
              </div>
            </div>
          </li>
        ))}</ul>
      )}
      <QuickCreate open={pick} onClose={() => setPick(false)} onCreated={(id, edit) => { setPick(false); router.push(edit ? `/admin/forms/edit?id=${id}` : `/admin/forms/view?id=${id}`); }} />
    </>
  );
}
