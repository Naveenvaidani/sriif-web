"use client";

// One form: Responses (table, actions, Excel/CSV/PDF export), Analytics (funnel, trend, per-question charts) and Check-in.
import { Download, ExternalLink, FileSpreadsheet, Pencil, Printer, ScanLine, Search } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { AreaChart, BarList, Donut } from "@/components/charts";
import { call } from "@/components/forms/api";
import { ShareButton } from "@/components/forms/share-hub";
import { Badge, Button, Card, cx, Modal, PageTitle, Stat } from "@/components/ui";
import { allFields, answerText, perDay, summarize, type FormDef, type Registration } from "@/lib/forms";
import { inr, useStore } from "@/lib/store";

type Reg = Omit<Registration, "code"> & { door: string; token?: string };
type Tab = "Responses" | "Analytics" | "Check-in";

function View() {
  const sp = useSearchParams();
  const id = sp.get("id") ?? "";
  const { user } = useStore();
  const [tab, setTab] = useState<Tab>((sp.get("tab") as Tab) || "Responses");
  const [def, setDef] = useState<FormDef | null>(null);
  const [regs, setRegs] = useState<Reg[]>([]);
  const [err, setErr] = useState("");
  const load = () => call<{ def: FormDef; regs: Reg[] }>(`/${id}`).then((r) => { if (r.error) setErr(r.error); else { setDef(r.def); setRegs(r.regs); } });
  useEffect(() => { if (id) void load(); const t = setInterval(() => { if (id && document.visibilityState === "visible") void load(); }, 20000); return () => clearInterval(t); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (err) return <p className="text-red-700">{err}</p>;
  if (!def) return <p className="text-slate-500">Loading…</p>;
  const admin = user?.role === "admin";
  return (
    <>
      <Link href="/admin/forms" className="mb-2 inline-block text-sm text-brand underline">← All forms</Link>
      <PageTitle title={def.title} sub={`${def.kind === "event" ? "Event" : "Form"} · ${def.status} · ${regs.filter((r) => r.status !== "Cancelled").length} responses`} action={<div className="flex flex-wrap gap-2">
        <Link href={`/e?s=${def.slug}`} target="_blank" className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold"><ExternalLink size={14} aria-hidden />Open</Link>
        {admin && <ShareButton d={def} size="md" onChange={setDef} />}
        {admin && <Link href={`/admin/forms/edit?id=${def.id}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold"><Pencil size={14} aria-hidden />Edit</Link>}
        {admin && <Link href={`/admin/forms/scan?id=${def.id}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-brand px-3 text-sm font-semibold text-white"><ScanLine size={14} aria-hidden />Scan tickets</Link>}
      </div>} />
      <nav className="no-print mb-5 flex gap-1 border-b border-slate-200">{(["Responses", "Analytics", "Check-in"] as Tab[]).map((t) => <button key={t} onClick={() => setTab(t)} aria-current={tab === t ? "page" : undefined} className={cx("min-h-11 border-b-2 px-4 text-sm", tab === t ? "border-brand font-semibold text-brand" : "border-transparent text-slate-500")}>{t}</button>)}</nav>
      {tab === "Responses" && <Responses def={def} regs={regs} admin={admin} onChange={load} />}
      {tab === "Analytics" && <Analytics def={def} regs={regs} />}
      {tab === "Check-in" && <CheckinList def={def} regs={regs} admin={admin} onChange={load} />}
    </>
  );
}
export default function Page() { return <Suspense><View /></Suspense>; }

const tone = (s: string) => (s === "Confirmed" || s === "Paid" || s === "Free" ? "green" : s === "Cancelled" || s === "Refunded" ? "slate" : s === "Waitlist" || s === "Pending approval" || s === "Pending" ? "amber" : "blue") as "green" | "slate" | "amber" | "blue";

function Responses({ def, regs, admin, onChange }: { def: FormDef; regs: Reg[]; admin: boolean; onChange: () => void }) {
  const [q, setQ] = useState("");
  const [st, setSt] = useState("All");
  const [pay, setPay] = useState("All");
  const [open, setOpen] = useState<Reg | null>(null);
  const [busy, setBusy] = useState("");
  const fields = allFields(def).filter((f) => f.type !== "heading");
  const ticketName = (id?: string) => def.tickets.find((t) => t.id === id)?.name ?? "";
  const rows = regs.filter((r) => (st === "All" || r.status === st) && (pay === "All" || r.payStatus === pay) && (!q || `${r.name} ${r.email} ${r.phone} ${r.door} ${Object.values(r.answers).map(String).join(" ")}`.toLowerCase().includes(q.toLowerCase()))).reverse();
  const act = async (r: Reg, action: string) => { setBusy(r.id + action); const x = await call(`/${def.id}/registrations`, { method: "PATCH", body: { regId: r.id, action } }); setBusy(""); if (x.error) alert(x.error); onChange(); setOpen(null); };
  const table = () => [["Submitted", "Name", "Email", "Phone", "Ticket", "Qty", "Amount", "Payment", "UTR", "Status", "Checked in", "Door code", ...fields.filter((f) => !["f_name", "f_email", "f_phone"].includes(f.id)).map((f) => f.label)],
    ...rows.map((r) => [r.at, r.name, r.email, r.phone, ticketName(r.ticketId), r.qty, r.amount, r.payStatus, r.utr ?? "", r.status, r.checkedInAt ?? "", r.door, ...fields.filter((f) => !["f_name", "f_email", "f_phone"].includes(f.id)).map((f) => answerText(f, r.answers[f.id]))])];
  const file = def.slug.slice(0, 40);
  const csv = () => { const t = table().map((row) => row.map((c) => { const v = String(c ?? ""); return /^[=+\-@]/.test(v) ? `'${v}` : v; }).map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\r\n"); dl(new Blob(["﻿" + t], { type: "text/csv" }), `${file}.csv`); };
  const xlsx = async () => {
    const { Workbook } = await import("exceljs");
    const wb = new Workbook(); const ws = wb.addWorksheet("Responses");
    const t = table();
    ws.addRow(t[0]).font = { bold: true };
    t.slice(1).forEach((row) => ws.addRow(row.map((c) => (typeof c === "string" && /^[=+\-@]/.test(c) ? `'${c}` : c))));
    ws.columns.forEach((c) => { c.width = 18; });
    ws.views = [{ state: "frozen", ySplit: 1 }];
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: t[0].length } };
    const s = wb.addWorksheet("Summary");
    s.addRows([["Form", def.title], ["Responses", rows.length], ["Confirmed", rows.filter((r) => r.status === "Confirmed").length], ["Checked in", rows.filter((r) => r.checkedInAt).length], ["Collected (₹)", rows.filter((r) => r.payStatus === "Paid").reduce((a, r) => a + r.amount, 0)]]);
    dl(new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `${file}.xlsx`);
  };
  return (
    <div className="grid gap-4">
      <div className="no-print flex flex-wrap items-center gap-2">
        <label className="relative min-w-56 flex-1"><span className="sr-only">Search responses</span><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden /><input className="field pl-9" placeholder="Search name, email, door code, answers" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <select className="field w-44" aria-label="Status" value={st} onChange={(e) => setSt(e.target.value)}>{["All", "Confirmed", "Pending approval", "Waitlist", "Cancelled"].map((x) => <option key={x}>{x}</option>)}</select>
        {def.tickets.some((t) => t.price) && <select className="field w-40" aria-label="Payment" value={pay} onChange={(e) => setPay(e.target.value)}>{["All", "Pending", "Verifying", "Paid", "Refunded", "Free"].map((x) => <option key={x}>{x}</option>)}</select>}
        <Button variant="outline" size="sm" onClick={xlsx}><FileSpreadsheet size={14} aria-hidden />Excel</Button>
        <Button variant="outline" size="sm" onClick={csv}><Download size={14} aria-hidden />CSV</Button>
        <Button variant="outline" size="sm" onClick={() => window.print()}><Printer size={14} aria-hidden />PDF</Button>
      </div>
      <p className="hidden text-sm print:block">{def.title} · {rows.length} responses · printed {new Date().toLocaleString("en-IN")}</p>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[48rem] text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500"><tr>{["Name", "Contact", def.tickets.length ? "Ticket" : null, "Status", def.tickets.some((t) => t.price) ? "Payment" : null, "Checked in", "Submitted"].filter(Boolean).map((h) => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}<th className="no-print" /></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 && <tr><td colSpan={8} className="p-8 text-center text-slate-500">No responses{q || st !== "All" ? " match" : " yet"}.</td></tr>}
            {rows.map((r) => <tr key={r.id} className="hover:bg-slate-50">
              <td className="px-3 py-2"><button className="text-left font-medium text-brand hover:underline" onClick={() => setOpen(r)}>{r.name || "—"}</button><span className="block font-mono text-[11px] text-slate-400">{r.door}</span></td>
              <td className="px-3 py-2 text-xs">{r.email}<span className="block text-slate-500">{r.phone}</span></td>
              {def.tickets.length > 0 && <td className="px-3 py-2 text-xs">{ticketName(r.ticketId)}{r.qty > 1 && ` × ${r.qty}`}</td>}
              <td className="px-3 py-2"><Badge tone={tone(r.status)}>{r.status}</Badge></td>
              {def.tickets.some((t) => t.price) && <td className="px-3 py-2 text-xs"><Badge tone={tone(r.payStatus)}>{r.payStatus}</Badge> {r.amount > 0 && inr(r.amount)}{r.utr && <span className="block font-mono text-slate-500">{r.utr}</span>}</td>}
              <td className="px-3 py-2 text-xs">{r.checkedInAt ? <span className="text-emerald-700">✓ {r.checkedInAt.slice(11, 16)}</span> : "—"}</td>
              <td className="px-3 py-2 text-xs text-slate-500">{r.at}</td>
              <td className="no-print px-3 py-2 text-right">
                {r.payStatus === "Verifying" && <Button size="sm" disabled={!!busy} onClick={() => act(r, "paid")}>Verify paid</Button>}
                {admin && (r.status === "Waitlist" || r.status === "Pending approval") && <Button size="sm" disabled={!!busy} onClick={() => act(r, "confirm")}>Confirm</Button>}
              </td>
            </tr>)}
          </tbody>
        </table>
      </div>
      <Modal wide open={!!open} onClose={() => setOpen(null)} title={open?.name || "Response"}>
        {open && <div className="grid gap-4">
          <div className="flex flex-wrap gap-2"><Badge tone={tone(open.status)}>{open.status}</Badge>{open.amount > 0 && <Badge tone={tone(open.payStatus)}>{`${open.payStatus} · ${inr(open.amount)}`}</Badge>}{open.checkedInAt && <Badge tone="green">{`Checked in ${open.checkedInAt}`}</Badge>}<span className="font-mono text-sm text-slate-500">Door code {open.door}</span></div>
          <dl className="grid gap-3 sm:grid-cols-2">{fields.map((f) => <div key={f.id} className="rounded-lg bg-slate-50 p-3"><dt className="text-xs text-slate-500">{f.label}</dt><dd className="mt-0.5 whitespace-pre-wrap text-sm">{f.type === "file" && open.answers[f.id] ? <a className="text-brand underline" href={`/api/files/${(open.answers[f.id] as { fileId: string }).fileId}`} target="_blank" rel="noreferrer">{answerText(f, open.answers[f.id])}</a> : answerText(f, open.answers[f.id]) || "—"}</dd></div>)}</dl>
          <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
            {open.payStatus === "Verifying" || open.payStatus === "Pending" ? <Button size="sm" onClick={() => act(open, "paid")}>Mark paid</Button> : null}
            {open.payStatus === "Paid" && <Button size="sm" variant="outline" onClick={() => { if (window.confirm("Mark this payment as refunded? Do the actual refund from the bank.")) void act(open, "refund"); }}>Mark refunded</Button>}
            {admin && open.status !== "Confirmed" && open.status !== "Cancelled" && <Button size="sm" onClick={() => act(open, "confirm")}>Confirm</Button>}
            {admin && open.status === "Confirmed" && !open.checkedInAt && <Button size="sm" variant="outline" onClick={() => act(open, "checkin")}>Check in manually</Button>}
            {admin && open.checkedInAt && <Button size="sm" variant="outline" onClick={() => act(open, "undo-checkin")}>Undo check-in</Button>}
            {admin && open.token && <a className="inline-flex min-h-10 items-center rounded-lg border border-slate-300 px-3 text-xs font-semibold" href={`/ticket?t=${encodeURIComponent(open.token)}`} target="_blank" rel="noreferrer">Open ticket</a>}
            {admin && open.status !== "Cancelled" && <Button size="sm" variant="danger" className="ml-auto" onClick={() => { if (window.confirm("Cancel this registration? Their QR stops working.")) void act(open, "cancel"); }}>Cancel registration</Button>}
          </div>
        </div>}
      </Modal>
    </div>
  );
}

function dl(b: Blob, name: string) { const u = URL.createObjectURL(b); const a = document.createElement("a"); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); }

const CHANNEL: Record<string, string> = { wa: "WhatsApp", li: "LinkedIn", x: "X", fb: "Facebook", tg: "Telegram", email: "Email", qr: "QR / posters", chat: "SRIIF chat", notice: "Dashboard", web: "Phone share", copy: "Copied link", direct: "Direct" };

function Analytics({ def, regs }: { def: FormDef; regs: Reg[] }) {
  const live = regs.filter((r) => r.status !== "Cancelled");
  const fields = allFields(def).filter((f) => !["heading", "file", "email", "phone"].includes(f.type) && !["f_name"].includes(f.id));
  const stats = useMemo(() => fields.map((f) => ({ f, s: summarize(f, live) })), [fields, live]);
  const conv = def.views ? Math.round((live.length / def.views) * 100) : 0;
  const revenue = live.filter((r) => r.payStatus === "Paid").reduce((a, r) => a + r.amount, 0);
  const pending = live.filter((r) => r.payStatus === "Pending" || r.payStatus === "Verifying").reduce((a, r) => a + r.amount, 0);
  const confirmed = live.filter((r) => r.status === "Confirmed");
  const count = (key: (r: Reg) => string) => { const m = new Map<string, number>(); live.forEach((r) => m.set(key(r), (m.get(key(r)) ?? 0) + 1)); return [...m].map(([label, value]) => ({ label, value })); };
  return (
    <div className="grid gap-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Responses" value={live.length} note={`${def.views} views · ${conv}% converted`} />
        <Stat label="Started, not submitted" value={Math.max(0, def.starts - live.length)} note={def.starts ? `${Math.round((live.length / def.starts) * 100)}% completion` : "—"} tone="amber" />
        <Stat label="Checked in" value={`${confirmed.filter((r) => r.checkedInAt).length}/${confirmed.length}`} note={confirmed.length ? `${Math.round((confirmed.filter((r) => r.checkedInAt).length / confirmed.length) * 100)}% attendance` : "—"} tone="green" />
        <Stat label="Collected" value={inr(revenue)} note={pending ? `${inr(pending)} pending` : "Nothing pending"} />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Funnel" className="lg:col-span-1"><BarList data={[{ label: "Viewed", value: def.views }, { label: "Started", value: def.starts }, { label: "Submitted", value: live.length }, { label: "Confirmed", value: confirmed.length }, { label: "Attended", value: confirmed.filter((r) => r.checkedInAt).length }]} /></Card>
        <Card title="Responses per day" className="lg:col-span-2">{live.length ? <AreaChart points={perDay(live)} format={(v) => String(v)} label="Responses per day" /> : <p className="text-sm text-slate-500">No responses yet.</p>}</Card>
        <Card title="Status"><Donut data={count((r) => r.status)} /></Card>
        {def.tickets.length > 0 && <Card title="Tickets"><Donut data={count((r) => def.tickets.find((t) => t.id === r.ticketId)?.name ?? "—")} /></Card>}
        {def.tickets.some((t) => t.price) && <Card title="Payments"><Donut data={count((r) => r.payStatus)} /></Card>}
        <Card title="Short-link clicks by channel" className="lg:col-span-3">{Object.keys(def.clicks ?? {}).length ? <BarList data={Object.entries(def.clicks).map(([k, value]) => ({ label: CHANNEL[k] ?? k, value })).sort((a, b) => b.value - a.value)} /> : <p className="text-sm text-slate-500">No clicks on the short link yet. Share it from the Share button to see which channel works best.</p>}</Card>
      </div>
      <h2 className="text-lg font-bold text-slate-900">Question by question</h2>
      <div className="grid gap-6 lg:grid-cols-2">{stats.map(({ f, s }) => (
        <Card key={f.id} title={f.label}>
          <p className="mb-3 text-xs text-slate-500">{s.answered} answered</p>
          {s.kind === "choice" && (f.type === "single" || f.type === "dropdown") && s.data.length <= 6 ? <Donut data={s.data} /> : s.kind === "choice" ? <BarList data={s.data} /> : null}
          {s.kind === "number" && <><p className="mb-2 text-3xl font-bold text-brand-dark">{s.avg}<span className="text-sm font-normal text-slate-500"> average</span></p>{s.data.length > 0 && <BarList data={s.data} />}</>}
          {s.kind === "text" && (s.samples.length ? <ul className="grid gap-1.5 text-sm">{s.samples.map((t, i) => <li key={i} className="rounded-lg bg-slate-50 px-3 py-2">{t}</li>)}</ul> : <p className="text-sm text-slate-500">No answers yet.</p>)}
        </Card>
      ))}</div>
    </div>
  );
}

function CheckinList({ def, regs, admin, onChange }: { def: FormDef; regs: Reg[]; admin: boolean; onChange: () => void }) {
  const [q, setQ] = useState("");
  const list = regs.filter((r) => r.status === "Confirmed" && (!q || `${r.name} ${r.email} ${r.door}`.toLowerCase().includes(q.toLowerCase())));
  const inCount = list.filter((r) => r.checkedInAt).length;
  return <Card title={`Guest list · ${inCount}/${list.length} checked in`} action={admin && <Link href={`/admin/forms/scan?id=${def.id}`} className="text-sm font-semibold text-brand underline">Open scanner</Link>}>
    <div className="mb-3 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-emerald-500" style={{ width: `${list.length ? (inCount / list.length) * 100 : 0}%` }} /></div>
    <input className="field mb-3" placeholder="Search by name, email or door code" value={q} onChange={(e) => setQ(e.target.value)} />
    <ul className="divide-y divide-slate-100">{list.map((r) => <li key={r.id} className="flex items-center gap-3 py-2 text-sm"><span className="min-w-0 flex-1"><b>{r.name}</b><span className="block text-xs text-slate-500">{r.email} · <span className="font-mono">{r.door}</span></span></span>
      {r.amount > 0 && r.payStatus !== "Paid" && <Badge tone="amber">{r.payStatus}</Badge>}
      {r.checkedInAt ? <span className="text-xs text-emerald-700">✓ {r.checkedInAt.slice(11, 16)}</span> : admin && <Button size="sm" variant="outline" disabled={r.amount > 0 && r.payStatus !== "Paid"} onClick={async () => { await call(`/${def.id}/registrations`, { method: "PATCH", body: { regId: r.id, action: "checkin" } }); onChange(); }}>Check in</Button>}</li>)}</ul>
  </Card>;
}
