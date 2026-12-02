"use client";

// Billing desk: invoice list with filters, custom invoice builder, monthly run, payments ledger and export.
import { Ban, Bell, Copy, Download, Eye, FilePlus2, Pencil, Search, Wallet } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { DuesTracker, IconBtn, PaymentModal } from "@/components/billing-desk";
import { ChargesDesk } from "@/components/charges-desk";
import { LineEditor, LineTable } from "@/components/invoice-editor";
import { Badge, Button, Card, cx, Field, Modal, PageTitle, Stat, Table } from "@/components/ui";
import { downloadCsv } from "@/lib/export";
import { fyOf, GST_RATES, isInter, nextInvoiceNo, placeOfSupply, STATES, stateLabel, validGstin } from "@/lib/gst";
import { fmtDate, inr, invoiceTotals, totalsFor, nowStamp, today, uid, useStore } from "@/lib/store";
import { seatRate, slotHours, spacesOf } from "@/lib/facilities";
import type { Cms, Billing as BillingCfg, Invoice, InvoiceLine, Startup, User } from "@/lib/types";
import { docNo, firstBillableMonth, missingDues, monthLabel, paidSoFar, pendingReminders, raiseDues, sendReminders, settings, statusOf } from "@/lib/billing";

const TABS = ["Dues tracker", "Invoices", "Charges", "Custom invoice", "Billing run", "Payments", "Settings"] as const;

/** Seat rent for each month of the period, plus approved bookings of charged facilities × their hourly rate. */
function draftLines(cms: Cms, s: Startup, months: string[]): InvoiceLine[] {
  const rate = seatRate(cms, s), n = months.length;
  const lines: InvoiceLine[] = s.seat.count > 0 ? [{ label: n > 1 ? `${s.seat.type} × ${s.seat.count} seat(s), ${n} months` : s.seat.type, sac: "997212", qty: s.seat.count * n, rate, amount: s.seat.count * n * rate }] : [];
  for (const f of spacesOf(cms).filter((x) => x.kind !== "Seat" && x.rate > 0)) {
    const hrs = s.bookings.filter((b) => b.status === "Approved" && b.facility === f.name && months.some((m) => b.date.startsWith(m))).reduce((a, b) => a + slotHours(cms, b.slot), 0);
    if (hrs) lines.push({ label: `${f.name} (hours)`, sac: "998346", qty: hrs, rate: f.rate, amount: hrs * f.rate });
  }
  return lines;
}
/** Months (YYYY-MM) in the calendar quarter that contains the given month. */
const quarterMonths = (ym: string) => { const [y, m] = ym.split("-").map(Number); const q0 = Math.floor((m - 1) / 3) * 3; return [1, 2, 3].map((k) => `${y}-${String(q0 + k).padStart(2, "0")}`); };
const addDays = (iso: string, n: number) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);

type Draft = { id?: string; sid: string; title: string; period: string; issued: string; due: string; lines: InvoiceLine[]; discount: number; notes: string };

export default function Billing() {
  const { db, day, update, user } = useStore();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Dues tracker");
  // Automatic tracking: when billing staff open the desk, raise this month's missing dues and send due reminders.
  const ran = useRef(false);
  useEffect(() => {
    if (ran.current || !day || !user || (user.role !== "admin" && user.role !== "accountant")) return;
    ran.current = true;
    // Only modules set to Auto run here; Review modules wait for staff approval in the Dues tracker.
    const cfg = settings(db.cms.billing);
    const dues = cfg.dues === "Auto" ? missingDues(db, day).length : 0;
    const rem = cfg.reminders === "Auto" ? pendingReminders(db, day).length : 0;
    if (dues + rem === 0) return;
    update((d) => { if (dues) raiseDues(d, day); if (rem) sendReminders(d, day, nowStamp()); }, `Billing (auto): raised ${dues} due(s), sent ${rem} reminder(s)`);
  }, [db, day, user, update]);
  const [draft, setDraft] = useState<Draft | null>(null);

  const openBuilder = (d?: Partial<Draft>) => {
    const s = db.startups.find((x) => x.status === "Active");
    const t = today();
    setDraft({ sid: s?.id ?? "", title: "", period: new Date().toLocaleDateString("en-IN", { month: "short", year: "numeric" }), issued: t, due: addDays(t, 10), lines: [{ label: "Incubation support services", sac: "998599", qty: 1, rate: 0, amount: 0 }], discount: 0, notes: "", ...d });
    setTab("Custom invoice");
  };

  return (
    <>
      <PageTitle title="Billing" sub="Raise custom or monthly invoices, record payments and export ledgers. GST is CGST + SGST within Tamil Nadu and IGST for other states."
        action={<Button className="min-h-11" onClick={() => openBuilder()}><FilePlus2 size={18} aria-hidden />New custom invoice</Button>} />
      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-200" role="tablist">
        {TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cx("min-h-11 whitespace-nowrap border-b-2 px-4 text-sm", tab === t ? "border-brand font-semibold text-brand" : "border-transparent text-slate-500 hover:text-slate-800")}>{t}</button>)}
      </div>
      {tab === "Dues tracker" && <DuesTracker onOpen={() => setTab("Invoices")} />}
      {tab === "Invoices" && <InvoiceList day={day} onEdit={openBuilder} />}
      {tab === "Charges" && <ChargesDesk />}
      {tab === "Custom invoice" && <Builder draft={draft} setDraft={setDraft} onStart={() => openBuilder()} onDone={() => { setDraft(null); setTab("Invoices"); }} />}
      {tab === "Billing run" && <MonthlyRun />}
      {tab === "Payments" && <Payments />}
      {tab === "Settings" && <BillingSettings isAdmin={user?.role === "admin"} />}
    </>
  );
}

function Builder({ draft, setDraft, onDone, onStart }: { draft: Draft | null; setDraft: (d: Draft | null) => void; onDone: () => void; onStart: () => void }) {
  const { db, update } = useStore();
  if (!draft) return <Card><p className="text-sm text-slate-600">Start a new custom invoice for any service: events, consulting, lab packages, deposits or one-off charges.</p><Button className="mt-4" onClick={onStart}>Start custom invoice</Button></Card>;
  const d = draft;
  const s = db.startups.find((x) => x.id === d.sid);
  const t = invoiceTotals(d.lines, db.cms.billing.defaultGst, d.discount, !!s && isInter(db.cms.billing, s));
  const set = (p: Partial<Draft>) => setDraft({ ...d, ...p });
  const save = () => update((db2) => {
    const x = db2.startups.find((y) => y.id === d.sid)!;
    if (d.id) {
      const inv = x.invoices.find((z) => z.id === d.id)!;
      Object.assign(inv, { title: d.title, period: d.period, issued: d.issued, due: d.due, lines: d.lines, discount: d.discount, notes: d.notes });
    } else {
      x.invoices.push({ id: uid(), no: nextInvoiceNo(db2, db2.cms.billing, d.issued), pos: placeOfSupply(db2.cms.billing, x), buyerGstin: x.gstin || undefined, kind: "Custom", title: d.title, period: d.period, issued: d.issued, due: d.due, lines: d.lines, discount: d.discount || undefined, notes: d.notes, status: "Due" });
    }
  }, `${d.id ? "Edited" : "Raised custom"} invoice ${d.title || d.period} for ${s?.name}`);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <Card title={d.id ? "Edit invoice" : "Custom invoice"}>
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); save(); onDone(); }}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Bill to"><select className="field" required disabled={!!d.id} value={d.sid} onChange={(e) => set({ sid: e.target.value })}>{db.startups.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
            <Field label="Invoice title" hint="e.g. Demo Day stall, Consulting package"><input className="field" value={d.title} onChange={(e) => set({ title: e.target.value })} /></Field>
            <Field label="Billing period"><input className="field" required value={d.period} onChange={(e) => set({ period: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Issue date"><input className="field" type="date" required value={d.issued} onChange={(e) => set({ issued: e.target.value })} /></Field>
              <Field label="Due date"><input className="field" type="date" required min={d.issued} value={d.due} onChange={(e) => set({ due: e.target.value })} /></Field>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="self-center text-slate-500">Quick add:</span>
            {s && <button type="button" className="min-h-9 rounded-full bg-surface px-3" onClick={() => set({ lines: [...d.lines, { label: s.seat.type, sac: "997212", qty: s.seat.count, rate: seatRate(db.cms, s), amount: s.seat.count * seatRate(db.cms, s) }] })}>Seat rent</button>}
            <button type="button" className="min-h-9 rounded-full bg-surface px-3" onClick={() => set({ lines: [...d.lines, (() => { const lab = spacesOf(db.cms).find((x) => x.kind === "Lab" && x.rate > 0); return { label: `${lab?.name ?? "Lab"} (hours)`, sac: "998346", qty: 1, rate: lab?.rate ?? 0, amount: lab?.rate ?? 0 }; })()] })}>Lab hours</button>
            <button type="button" className="min-h-9 rounded-full bg-surface px-3" onClick={() => set({ lines: [...d.lines, { label: "Meeting room / event hall", sac: "997331", qty: 1, rate: 1500, amount: 1500 }] })}>Event hall</button>
            <button type="button" className="min-h-9 rounded-full bg-surface px-3" onClick={() => set({ lines: [...d.lines, { label: "Security deposit", sac: "997212", qty: 1, rate: 10000, amount: 10000 }] })}>Deposit</button>
          </div>
          <LineEditor lines={d.lines} onChange={(lines) => set({ lines })} discount={d.discount} defaultGst={db.cms.billing.defaultGst} inter={!!s && isInter(db.cms.billing, s)} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Discount (₹, before GST)"><input className="field" type="number" min={0} value={d.discount} onChange={(e) => set({ discount: Math.max(0, Number(e.target.value)) })} /></Field>
            <Field label="Notes on invoice" hint="Payment terms, PO number, thank-you note"><input className="field" value={d.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={!d.sid || d.lines.length === 0 || t.sub <= 0}>{d.id ? "Save changes" : "Raise invoice"}</Button>
            <Button type="button" variant="ghost" onClick={() => { setDraft(null); onDone(); }}>Cancel</Button>
          </div>
        </form>
      </Card>
      <Card title="Preview" className="self-start lg:sticky lg:top-20">
        <p className="text-xs text-slate-500">Billed to</p>
        <p className="font-semibold">{s?.name ?? "—"}</p>
        <p className="text-xs text-slate-500">GSTIN: {s?.gstin || "unregistered"}</p>
        <p className="mt-3 font-semibold text-brand-dark">{d.title || "Tax invoice"} · {d.period}</p>
        <p className="text-xs text-slate-500">Issued {fmtDate(d.issued)} · due {fmtDate(d.due)}</p>
        <p className="text-xs text-slate-500">Place of supply: {s ? stateLabel(placeOfSupply(db.cms.billing, s)) : "—"}</p>
        <div className="mt-3"><LineTable lines={d.lines} discount={d.discount} defaultGst={db.cms.billing.defaultGst} inter={!!s && isInter(db.cms.billing, s)} /></div>
        {d.notes && <p className="mt-2 text-xs text-slate-600">{d.notes}</p>}
      </Card>
    </div>
  );
}

function InvoiceList({ day, onEdit }: { day: string; onEdit: (d: Partial<Draft>) => void }) {
  const { db, update } = useStore();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("All");
  const [sid, setSid] = useState("All");
  const [kind, setKind] = useState("All");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [view, setView] = useState<{ s: Startup; i: Invoice } | null>(null);
  const [pay, setPay] = useState<{ s: Startup; i: Invoice } | null>(null);
  const [msg, setMsg] = useState("");

  const label = (i: Invoice) => statusOf(i, day);
  const all = db.startups.flatMap((s) => s.invoices.map((i) => ({ s, i, t: totalsFor(db.cms.billing, s, i) })));
  const list = all.filter(({ s, i }) =>
    (status === "All" || label(i) === status) && (sid === "All" || s.id === sid) && (kind === "All" || (i.kind ?? "Monthly") === kind) &&
    (!from || i.issued >= from) && (!to || i.issued <= to) &&
    (!q || `${docNo(i)} ${s.name} ${i.title ?? ""} ${i.period}`.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => b.i.issued.localeCompare(a.i.issued));
  const sum = (f: (x: (typeof all)[number]) => boolean) => inr(all.filter(f).reduce((a, x) => a + x.t.total - (x.i.status === "Due" ? paidSoFar(x.i) : 0), 0));

  const remind = (s: Startup, i: Invoice, total: number) => {
    update((d) => { d.messages.push({ id: uid(), startupId: s.id, by: "SRIIF Billing", role: "admin", text: `Reminder: ${i.title || `${i.period} dues`}, ${inr(total - paidSoFar(i))}, ${i.due < day ? "was" : "is"} due on ${fmtDate(i.due)}. Pay online or by bank transfer in Invoices & billing.`, at: nowStamp(), read: false }); }, `Sent payment reminder for ${docNo(i)}`);
    setMsg(`Reminder sent to ${s.name} in Messages.`);
  };
  const cancel = (s: Startup, i: Invoice) => { if (window.confirm(`Cancel ${docNo(i)}? It stays on record as Cancelled.`)) update((d) => { d.startups.find((x) => x.id === s.id)!.invoices.find((z) => z.id === i.id)!.status = "Cancelled"; }, `Cancelled ${docNo(i)} for ${s.name}`); };
  const exportCsv = () => downloadCsv(`sriif-invoices-${day || "export"}`, ["Invoice", "Type", "Startup", "GSTIN", "Title", "Period", "Issued", "Due", "Place of supply", "Taxable (INR)", "Discount (INR)", "CGST", "SGST", "IGST", "Total (INR)", "Received (INR)", "Status", "UTR", "Receipt"],
    list.map(({ s, i, t }) => [docNo(i), i.kind ?? "Monthly", s.name, i.buyerGstin ?? s.gstin, i.title ?? "", i.period, i.issued, i.due, stateLabel(placeOfSupply(db.cms.billing, s, i)), t.sub, t.discount, t.cgst, t.sgst, t.igst, t.total, i.status === "Paid" ? t.total : paidSoFar(i), label(i), i.utr ?? "", i.receiptNo ?? ""]));

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-4">
        <Stat label="Collected" value={sum((x) => x.i.status === "Paid")} tone="green" />
        <Stat label="Outstanding" value={sum((x) => x.i.status === "Due")} tone="amber" />
        <Stat label="Overdue" value={sum((x) => x.i.status === "Due" && !x.i.utr && x.i.due < day)} tone="red" />
        <Stat label="Awaiting UTR check" value={all.filter((x) => x.i.status === "Due" && x.i.utr).length} />
      </div>
      <Card className="mt-6">
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Field label="Search" className="lg:col-span-2"><span className="relative block"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden /><input className="field pl-9" placeholder="Invoice no, startup, title" value={q} onChange={(e) => setQ(e.target.value)} /></span></Field>
          <Field label="Status"><select className="field" value={status} onChange={(e) => setStatus(e.target.value)}>{["All", "Due", "Overdue", "Part paid", "Verifying", "Paid", "Waived", "Cancelled"].map((o) => <option key={o}>{o}</option>)}</select></Field>
          <Field label="Startup"><select className="field" value={sid} onChange={(e) => setSid(e.target.value)}><option>All</option>{db.startups.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
          <Field label="Type"><select className="field" value={kind} onChange={(e) => setKind(e.target.value)}>{["All", "Monthly", "Custom"].map((o) => <option key={o}>{o}</option>)}</select></Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="From"><input className="field" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
            <Field label="To"><input className="field" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
          <span className="text-sm text-slate-500">{list.length} invoice(s) · {inr(list.reduce((a, x) => a + x.t.total, 0))}</span>
          <Button size="sm" variant="outline" onClick={exportCsv}><Download size={16} aria-hidden />Export CSV</Button>
          {msg && <span className="text-sm text-emerald-700" role="status">{msg}</span>}
        </div>
        <div className="mt-4">
          <Table head={["Invoice", "Startup", "Issued", "Due", "Total", "Status", ""]} rows={list.map(({ s, i, t }) => [
            <button key="n" className="min-h-10 text-left font-medium text-brand underline" onClick={() => setView({ s, i })}>{docNo(i)}<span className="block text-xs font-normal text-slate-500 no-underline">{i.title || i.period}{i.kind === "Custom" ? " · custom" : ""}</span></button>,
            s.name, fmtDate(i.issued), fmtDate(i.due), <span key="t" className="tabular-nums">{inr(t.total)}{paidSoFar(i) > 0 && i.status === "Due" && <span className="block text-xs text-slate-500">{inr(paidSoFar(i))} received</span>}</span>,
            <Badge key="b">{label(i)}</Badge>,
            <span key="a" className="flex flex-wrap gap-1">
              <IconBtn label="View" onClick={() => setView({ s, i })}><Eye size={16} aria-hidden /></IconBtn>
              {i.status === "Due" && <IconBtn label="Record payment" onClick={() => setPay({ s, i })}><Wallet size={16} aria-hidden /></IconBtn>}
              {i.status === "Due" && !i.utr && <IconBtn label="Edit" onClick={() => onEdit({ id: i.id, sid: s.id, title: i.title ?? "", period: i.period, issued: i.issued, due: i.due, lines: structuredClone(i.lines), discount: i.discount ?? 0, notes: i.notes ?? "" })}><Pencil size={16} aria-hidden /></IconBtn>}
              <IconBtn label="Duplicate as new" onClick={() => onEdit({ sid: s.id, title: i.title ?? "", period: i.period, lines: structuredClone(i.lines), discount: i.discount ?? 0, notes: i.notes ?? "" })}><Copy size={16} aria-hidden /></IconBtn>
              {i.status === "Due" && <IconBtn label="Send reminder" onClick={() => remind(s, i, t.total)}><Bell size={16} aria-hidden /></IconBtn>}
              {i.status === "Due" && paidSoFar(i) === 0 && <IconBtn label="Cancel invoice" danger onClick={() => cancel(s, i)}><Ban size={16} aria-hidden /></IconBtn>}
            </span>,
          ])} empty="No invoices match these filters." />
        </div>
      </Card>

      <Modal wide open={!!view} onClose={() => setView(null)} title={view ? (view.i.no ? `Invoice ${view.i.no}` : docNo(view.i)) : ""}>
        {view && (
          <div className="grid gap-4 text-sm">
            <div className="grid gap-2 sm:grid-cols-3">
              <p><span className="block text-xs text-slate-500">Billed to</span>{view.s.name}<span className="block text-xs text-slate-500">GSTIN: {view.i.buyerGstin ?? (view.s.gstin || "not provided")} · Place of supply {stateLabel(placeOfSupply(db.cms.billing, view.s, view.i))}</span></p>
              <p><span className="block text-xs text-slate-500">{view.i.title || "Period"}</span>{view.i.period}<span className="block text-xs text-slate-500">Issued {fmtDate(view.i.issued)} · due {fmtDate(view.i.due)}</span></p>
              <p><span className="block text-xs text-slate-500">Status</span><Badge>{label(view.i)}</Badge>{view.i.utr && <span className="block text-xs">UTR {view.i.utr}</span>}</p>
            </div>
            <LineTable lines={view.i.lines} discount={view.i.discount} defaultGst={db.cms.billing.defaultGst} inter={isInter(db.cms.billing, view.s, view.i)} />
            {view.i.notes && <p className="text-slate-600"><b>Notes:</b> {view.i.notes}</p>}
            {(view.i.payments?.length ?? 0) > 0 && <Table head={["Received", "Mode", "Reference", "Amount"]} rows={view.i.payments!.map((p) => [fmtDate(p.on), p.mode, p.ref, inr(p.amount)])} />}
            <div className="flex flex-wrap gap-3">
              <Link className="inline-flex min-h-10 items-center text-brand underline" href={`/print/invoice?sid=${view.s.id}&iid=${view.i.id}`} target="_blank">{view.i.no ? "Tax invoice PDF" : "Payment request PDF"}</Link>
              {view.i.status === "Paid" && <Link className="inline-flex min-h-10 items-center text-brand underline" href={`/print/receipt?sid=${view.s.id}&iid=${view.i.id}`} target="_blank">Receipt PDF</Link>}
              <Link className="text-brand underline" href={`/admin/startups/view?id=${view.s.id}&tab=invoices`}>Startup billing</Link>
            </div>
          </div>
        )}
      </Modal>
      {pay && <PaymentModal s={pay.s} i={pay.i} onClose={() => setPay(null)} />}
    </>
  );
}

function MonthlyRun() {
  const { db, update } = useStore();
  const cycle = db.cms.billing.cycle ?? "Monthly";
  const [month, setMonth] = useState(today().slice(0, 7));
  const [msg, setMsg] = useState("");
  const months = cycle === "Quarterly" ? quarterMonths(month) : [month];
  const fmtM = (ym: string) => new Date(ym + "-01").toLocaleDateString("en-IN", { month: "short", year: "numeric" });
  const period = cycle === "Quarterly" ? `${fmtM(months[0]).split(" ")[0]}–${fmtM(months[2])}` : fmtM(month);
  const toBill = db.startups.filter((s) => (s.status === "Active" || s.status === "Onboarded") && draftLines(db.cms, s, months).length > 0 && months.at(-1)! >= firstBillableMonth(db.cms.billing, s) && !s.invoices.some((i) => (i.period === period || (cycle === "Monthly" && (i.month === month || i.period === monthLabel(month)))) && (i.kind ?? "Monthly") === "Monthly" && i.status !== "Cancelled"));
  const generate = () => {
    const issued = today();
    update((d) => {
      toBill.forEach((s) => {
        const x = d.startups.find((y) => y.id === s.id)!;
        // Dues: the tax invoice number is given when it is paid.
        x.invoices.push({ id: uid(), no: "", pos: placeOfSupply(d.cms.billing, x), buyerGstin: x.gstin || undefined, kind: "Monthly", month: cycle === "Monthly" ? month : undefined, period, issued, due: addDays(issued, 10), lines: draftLines(d.cms, s, months), status: "Due" });
      });
    }, `Generated ${toBill.length} invoice(s) for ${period}`);
    setMsg(`${toBill.length} invoice(s) raised for ${period}.`);
  };
  return (
    <Card title={`Generate ${cycle.toLowerCase()} invoices`}>
      <div className="flex flex-wrap items-end gap-4">
        <Field label={cycle === "Quarterly" ? "Any month in the quarter" : "Billing month"} hint={cycle === "Quarterly" ? `Quarter: ${period}` : undefined}><input className="field" type="month" value={month} onChange={(e) => { setMonth(e.target.value); setMsg(""); }} /></Field>
        <Button className="min-h-11" disabled={toBill.length === 0} onClick={generate}><FilePlus2 size={18} aria-hidden />Generate {toBill.length} invoice(s) for {period}</Button>
        {msg && <p className="text-sm text-emerald-700" role="status">{msg}</p>}
      </div>
      {toBill.length > 0 && (
        <div className="mt-4">
          <Table head={["Startup", "Lines", "Taxable", "Total with GST"]} rows={toBill.map((s) => {
            const l = draftLines(db.cms, s, months);
            const t = invoiceTotals(l, db.cms.billing.defaultGst, 0, isInter(db.cms.billing, s));
            return [s.name, l.map((x) => `${x.label} × ${x.qty}`).join(", "), inr(t.sub), inr(t.total)];
          })} />
        </div>
      )}
      <p className="mt-3 text-xs text-slate-500">Manual run, for quarterly billing or a month the automatic tracker skipped. Monthly dues are normally raised automatically (Dues tracker). Startups that joined after the {settings(db.cms.billing).cutoff}th start from the next month. The tax invoice number is given when a due is paid.</p>
    </Card>
  );
}

function Payments() {
  const { db, day, update } = useStore();
  const [pay, setPay] = useState<{ s: Startup; i: Invoice } | null>(null);
  const rows = db.startups.flatMap((s) => s.invoices.flatMap((i) => {
    const total = totalsFor(db.cms.billing, s, i).total;
    const recorded = (i.payments ?? []).map((p) => ({ s, i, on: p.on, mode: p.mode, ref: p.ref, amount: p.amount }));
    // Older invoices marked paid before payments were itemised.
    if (!recorded.length && i.status === "Paid") recorded.push({ s, i, on: i.paidOn ?? i.issued, mode: i.utr ? "UPI" : "—", ref: i.utr ?? "—", amount: total });
    return recorded;
  })).sort((a, b) => b.on.localeCompare(a.on));
  const pending = db.startups.flatMap((s) => s.invoices.filter((i) => i.status === "Due" && (i.utr || i.gateway?.status === "Observed")).map((i) => ({ s, i })));
  const mandates = db.startups.filter((s) => s.autopay && (s.autopay.on || s.autopay.status !== "Off"));
  const setMandate = (s: Startup, status: "Active" | "Paused", note = "") => update((d) => { const x = d.startups.find((y) => y.id === s.id)!; if (x.autopay) x.autopay = { ...x.autopay, status, note: note || undefined }; }, `Autopay ${status === "Active" ? "activated" : "paused"} for ${s.name}`);
  return (
    <div className="grid gap-6">
      <Card title="Payments to verify">
        <Table head={["Startup", "Due", "Source", "UTR", "Amount", ""]} rows={pending.map(({ s, i }) => [s.name, docNo(i), i.gateway?.status === "Observed" ? <Badge key="g" tone="blue">Online: bank alert</Badge> : <Badge key="g">UTR from startup</Badge>, i.utr ?? i.gateway?.utr ?? "—", inr(totalsFor(db.cms.billing, s, i).total - paidSoFar(i)),
          <Button key="v" size="sm" onClick={() => setPay({ s, i })}>Check &amp; record</Button>])} empty="Nothing to verify." />
        <p className="mt-2 text-xs text-slate-500">Match the UTR and amount in SRIIF&apos;s bank statement before recording. Online payments the gateway reconciles are recorded automatically.</p>
      </Card>
      <Card title="Autopay mandates">
        <Table head={["Startup", "UPI ID", "Limit per debit", "Since", "Status", ""]} rows={mandates.map((s) => [s.name, s.autopay!.vpa, inr(s.autopay!.max), fmtDate(s.autopay!.since), <Badge key="st">{s.autopay!.status}</Badge>,
          <span key="a" className="flex gap-1">
            {s.autopay!.on && s.autopay!.status !== "Active" && <Button size="sm" onClick={() => { if (window.confirm(`Activate autopay for ${s.name}? Only do this after the UPI AutoPay mandate is approved by the startup in its UPI app and registered with SRIIF's bank or gateway.`)) setMandate(s, "Active"); }}>Activate</Button>}
            {s.autopay!.status === "Active" && <Button size="sm" variant="outline" onClick={() => setMandate(s, "Paused", window.prompt("Reason shown to the startup (optional)") ?? "")}>Pause</Button>}
          </span>])} empty="No startup has set up autopay." />
        <p className="mt-2 text-xs text-slate-500">Startups set up autopay themselves (UPI ID and a limit). SRIIF activates it once the mandate is approved with the bank or gateway. Each debit is announced to the startup at least 24 hours before, and the startup can switch it off at any time.</p>
      </Card>
      <Card title="Payments received" action={<Button size="sm" variant="outline" onClick={() => downloadCsv(`sriif-payments-${day || "export"}`, ["Received", "Startup", "Invoice", "Mode", "Reference", "Amount (INR)"], rows.map((r) => [r.on, r.s.name, r.i.no, r.mode, r.ref, r.amount]))}><Download size={16} aria-hidden />Export CSV</Button>}>
        <Table head={["Received", "Startup", "Invoice", "Mode", "Reference", "Amount"]} rows={rows.map((r) => [fmtDate(r.on), r.s.name, docNo(r.i), r.mode, r.ref, <b key="a" className="tabular-nums">{inr(r.amount)}</b>])} empty="No payments yet." />
        <p className="mt-3 text-sm text-slate-600">Total received: <b>{inr(rows.reduce((a, r) => a + r.amount, 0))}</b></p>
      </Card>
      {pay && <PaymentModal s={pay.s} i={pay.i} onClose={() => setPay(null)} />}
    </div>
  );
}

/** SRIIF GST registration, invoice series and bank details printed on every invoice. */
function BillingSettings({ isAdmin }: { isAdmin: boolean }) {
  const { db, update } = useStore();
  const [f, setF] = useState<BillingCfg>(db.cms.billing);
  const [msg, setMsg] = useState("");
  const set = (p: Partial<BillingCfg>) => { setF({ ...f, ...p }); setMsg(""); };
  const bank = (p: Partial<BillingCfg["bank"]>) => set({ bank: { ...f.bank, ...p } });
  const gstin = f.gstin.trim().toUpperCase();
  const gstErr = gstin && !validGstin(gstin) ? "Enter a valid 15-character GSTIN." : gstin && gstin.slice(0, 2) !== f.state ? `GSTIN starts with ${gstin.slice(0, 2)} but the state is ${f.state}.` : "";
  const panErr = f.pan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(f.pan.toUpperCase()) ? "Enter a valid 10-character PAN." : gstin && f.pan && gstin.slice(2, 12) !== f.pan.toUpperCase() ? "PAN does not match characters 3–12 of the GSTIN." : "";
  const prefixErr = !/^[A-Z0-9]{1,8}$/i.test(f.prefix) ? "Use 1–8 letters or digits (invoice numbers must stay within 16 characters)." : "";
  const gw = f.gateway ?? { provider: "None" as const, url: "", key: "" };
  const gwErr = gw.provider === "YouPI" && !/^https:\/\/[\w.-]+(:\d+)?\/?$/.test(gw.url) ? "Enter the gateway's https address, e.g. https://pay.sriif.in" : gw.provider === "YouPI" && !/^[\w-]{8,128}$/.test(gw.key) ? "Enter the merchant public key from the gateway admin panel." : "";
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (gstErr || panErr || prefixErr || gwErr) return;
    update((d) => { d.cms.billing = { ...f, gstin, pan: f.pan.toUpperCase(), prefix: f.prefix.toUpperCase(), bank: { ...f.bank, ifsc: f.bank.ifsc.toUpperCase() }, gateway: { ...gw, url: gw.url.replace(/\/$/, "") } }; }, "Updated billing settings");
    setMsg("Saved. New invoices use these details.");
  };
  return (
    <Card title="GST and invoice settings">
      <form className="grid gap-4" onSubmit={save}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Legal name (as on GST registration)"><input className="field" required value={f.legalName} onChange={(e) => set({ legalName: e.target.value })} /></Field>
          <Field label="GSTIN" hint="15 characters, e.g. 33ABCDE1234F1Z5" error={gstErr}><input className="field uppercase" maxLength={15} value={f.gstin} onChange={(e) => set({ gstin: e.target.value })} /></Field>
          <Field label="PAN" error={panErr}><input className="field uppercase" maxLength={10} value={f.pan} onChange={(e) => set({ pan: e.target.value })} /></Field>
          <Field label="State of registration" hint="Same-state buyers pay CGST + SGST, others IGST"><select className="field" value={f.state} onChange={(e) => set({ state: e.target.value })}>{Object.entries(STATES).map(([c, n]) => <option key={c} value={c}>{n} ({c})</option>)}</select></Field>
          <Field label="Registered address" className="sm:col-span-2"><input className="field" required value={f.address} onChange={(e) => set({ address: e.target.value })} /></Field>
          <Field label="Invoice reference prefix" hint={`Next reference: ${nextInvoiceNo(db, { ...f, prefix: f.prefix.toUpperCase() || "X" }, today())}${(f.numbering ?? "Simple") === "FY" ? ` (restarts every financial year, now FY ${fyOf(today())})` : ""}`} error={prefixErr}><input className="field uppercase" maxLength={8} value={f.prefix} onChange={(e) => set({ prefix: e.target.value })} /></Field>
          <Field label="Reference style"><select className="field" value={f.numbering ?? "Simple"} onChange={(e) => set({ numbering: e.target.value as BillingCfg["numbering"] })}><option value="Simple">Simple: {f.prefix || "SRIIF"}-1, {f.prefix || "SRIIF"}-2…</option><option value="FY">Financial year: {f.prefix || "SRIIF"}/26-27/0001</option></select></Field>
          <Field label="Default GST rate"><select className="field" value={f.defaultGst} onChange={(e) => set({ defaultGst: Number(e.target.value) })}>{GST_RATES.map((r) => <option key={r} value={r}>{r ? `${r}%` : "Exempt"}</option>)}</select></Field>
          <Field label="Billing cycle" hint="How often the billing run raises seat and usage invoices"><select className="field" value={f.cycle ?? "Monthly"} onChange={(e) => set({ cycle: e.target.value as BillingCfg["cycle"] })}><option>Monthly</option><option>Quarterly</option></select></Field>
          <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={f.reverseCharge} onChange={(e) => set({ reverseCharge: e.target.checked })} />Tax payable on reverse charge</label>
        </div>
        <h3 className="font-semibold text-brand-dark">Monthly dues</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Joined after day… starts next month" hint="e.g. 15: a startup joining on the 16th or later pays from the next month"><input className="field" type="number" min={1} max={28} value={f.joinCutoff ?? 15} onChange={(e) => set({ joinCutoff: Math.min(28, Math.max(1, Number(e.target.value))) })} /></Field>
          <Field label="Dues payable by day of month"><input className="field" type="number" min={1} max={28} value={f.dueDay ?? 10} onChange={(e) => set({ dueDay: Math.min(28, Math.max(1, Number(e.target.value))) })} /></Field>
          <Field label="Track dues from month" hint="Earlier months are not back-billed"><input className="field" type="month" value={f.duesFrom ?? ""} onChange={(e) => set({ duesFrom: e.target.value || undefined })} /></Field>
          <Field label="Late fee (% per quarter)" hint="Pro-rated by day on overdue amounts. 0 = off. Raised only when you click it in the Dues tracker."><input className="field" type="number" min={0} max={24} step={0.5} value={f.lateFeePct ?? 0} onChange={(e) => set({ lateFeePct: Math.min(24, Math.max(0, Number(e.target.value))) })} /></Field>
          {(["dues", "reminders"] as const).map((k) => (
            <Field key={k} label={k === "dues" ? "Raising monthly dues" : "Payment reminders"} hint="Auto: runs by itself when billing staff open the desk · Review: prepared, staff approve or change before it happens · Off: manual only">
              <select className="field" value={settings(f)[k]} onChange={(e) => set({ automation: { ...f.automation, [k]: e.target.value as "Auto" | "Review" | "Off" } })}><option>Auto</option><option>Review</option><option>Off</option></select>
            </Field>
          ))}
        </div>
        <h3 className="font-semibold text-brand-dark">Online payment</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Gateway" hint="Without a gateway, startups pay by UPI QR or bank transfer and enter the UTR"><select className="field" value={gw.provider} onChange={(e) => set({ gateway: { ...gw, provider: e.target.value as "None" | "YouPI" } })}><option value="None">None (UPI QR + UTR)</option><option value="YouPI">YOUPI PG (self-hosted UPI gateway)</option></select></Field>
          {gw.provider === "YouPI" && <>
            <Field label="Gateway address" error={gwErr && gwErr.startsWith("Enter the gateway") ? gwErr : undefined}><input className="field" placeholder="https://pay.sriif.in" value={gw.url} onChange={(e) => set({ gateway: { ...gw, url: e.target.value.trim() } })} /></Field>
            <Field label="Merchant public key" hint="Public key only. The webhook secret is set on the server (YOUPI_WEBHOOK_SECRET), never here." error={gwErr && gwErr.startsWith("Enter the merchant") ? gwErr : undefined}><input className="field" value={gw.key} onChange={(e) => set({ gateway: { ...gw, key: e.target.value.trim() } })} /></Field>
            <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900 sm:col-span-2">YOUPI PG describes itself as experimental. A payment is marked paid only when the gateway reports it <b>reconciled</b> against the bank statement; bank alerts show as “Verifying”. Webhook URL for the gateway: <code>{typeof window !== "undefined" ? window.location.origin : ""}/api/payments/youpi</code></p>
          </>}
          <Field label="Payment terms (printed on invoice)" className="sm:col-span-2"><input className="field" value={f.terms} onChange={(e) => set({ terms: e.target.value })} /></Field>
        </div>
        <h3 className="font-semibold text-brand-dark">Bank details for payment</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Bank name"><input className="field" value={f.bank.name} onChange={(e) => bank({ name: e.target.value })} /></Field>
          <Field label="Account number"><input className="field" inputMode="numeric" value={f.bank.account} onChange={(e) => bank({ account: e.target.value })} /></Field>
          <Field label="IFSC"><input className="field uppercase" maxLength={11} value={f.bank.ifsc} onChange={(e) => bank({ ifsc: e.target.value })} /></Field>
          <Field label="Branch"><input className="field" value={f.bank.branch} onChange={(e) => bank({ branch: e.target.value })} /></Field>
          <Field label="UPI ID"><input className="field" value={f.bank.upi} onChange={(e) => bank({ upi: e.target.value })} /></Field>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={!!(gstErr || panErr || prefixErr || gwErr)}>Save settings</Button>
          {msg && <p role="status" className="text-sm text-emerald-700">{msg}</p>}
          {!f.gstin && <p className="text-sm text-amber-700">Invoices show a warning until the GSTIN is set.</p>}
        </div>
      </form>
      {isAdmin && <AccountantLogins />}
    </Card>
  );
}

/** Admin only: logins for accounts staff. They see billing only (no pitch, documents, cap table or bank details of startups). */
function AccountantLogins() {
  const { db, update } = useStore();
  const staff = db.users.filter((u) => u.role === "accountant");
  const [f, setF] = useState({ name: "", email: "", phone: "" });
  const [err, setErr] = useState("");
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const email = f.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setErr("Enter a valid email.");
    if (db.users.some((u) => u.email.toLowerCase() === email)) return setErr("This email already has a login.");
    update((d) => { d.users.push({ id: uid(), name: f.name.trim(), email, phone: f.phone.trim(), role: "accountant", designation: "Accounts", active: true } as User); }, `Created accounts login for ${f.name.trim()}`);
    setF({ name: "", email: "", phone: "" }); setErr("");
  };
  return (
    <div className="mt-8 border-t border-slate-100 pt-6">
      <h3 className="font-semibold text-brand-dark">Accounts logins</h3>
      <p className="mb-3 text-sm text-slate-600">Accounts staff log in with email OTP and see only Billing &amp; dues: invoices, payments, reminders and these settings.</p>
      <Table head={["Name", "Email", "Status", ""]} rows={staff.map((u) => [u.name, u.email, <Badge key="s">{u.active ? "Active" : "Disabled"}</Badge>,
        <Button key="a" size="sm" variant="outline" onClick={() => update((d) => { d.users.find((x) => x.id === u.id)!.active = !u.active; }, `${u.active ? "Disabled" : "Enabled"} accounts login ${u.email}`)}>{u.active ? "Disable" : "Enable"}</Button>])} empty="No accounts logins yet." />
      <form className="mt-3 grid gap-3 sm:grid-cols-4" onSubmit={add}>
        <Field label="Name"><input className="field" required maxLength={80} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Email" error={err}><input className="field" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Mobile"><input className="field" type="tel" maxLength={15} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <div className="flex items-end"><Button type="submit" className="min-h-11">Add login</Button></div>
      </form>
    </div>
  );
}
