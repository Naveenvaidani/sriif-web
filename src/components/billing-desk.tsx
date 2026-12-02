"use client";

// Billing desk building blocks shared by Admin → Billing and the Accounts login:
// the dues tracker (month and year views), the payment recorder and small buttons.
import { Bell, BellRing, ChevronLeft, ChevronRight, FilePlus2, PenLine, RefreshCw } from "lucide-react";
import { useState } from "react";
import {
  cellState, daysOverdue, docNo, dueLines, firstBillableMonth, lateFee, missingDues, monthLabel, outstanding, paidSoFar, pendingReminders, periodTotals,
  raiseDues, recordPayment, sendReminders, settings, shiftView, statusOf, viewLabel, viewMonths, type TrackerView,
} from "@/lib/billing";
import { invoiceTotals, isInter, nextInvoiceNo, placeOfSupply, totalsFor } from "@/lib/gst";
import { fmtDate, inr, nowStamp, today, uid, useStore } from "@/lib/store";
import type { Invoice, InvoiceLine, Startup } from "@/lib/types";
import { LineEditor } from "./invoice-editor";
import { Button, Card, cx, Field, Modal, Stat, Table } from "./ui";

const MODES = ["UPI", "NEFT / RTGS", "Cheque", "Cash", "Card"];
const addDays = (iso: string, n: number) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);

export function IconBtn({ label, onClick, children, danger }: { label: string; onClick: () => void; children: React.ReactNode; danger?: boolean }) {
  return <button type="button" aria-label={label} title={label} onClick={onClick} className={cx("flex h-10 w-10 items-center justify-center rounded-lg", danger ? "text-red-600 hover:bg-red-50" : "text-brand hover:bg-brand-50")}>{children}</button>;
}

/**
 * Record a full or part payment. A full payment turns monthly dues into a tax invoice (next reference number,
 * bill date = payment date) and issues the receipt. A UTR already used on another payment is refused.
 */
export function PaymentModal({ s, i, onClose }: { s: Startup; i: Invoice; onClose: () => void }) {
  const { db, update } = useStore();
  const total = totalsFor(db.cms.billing, s, i).total;
  const balance = Math.max(0, total - paidSoFar(i));
  const [p, setP] = useState({ amount: balance, on: today(), ref: i.utr ?? i.gateway?.utr ?? "", mode: i.utr || i.gateway ? "UPI" : "NEFT / RTGS" });
  const ref = p.ref.trim();
  const usedRef = ref && ref !== i.utr && ref !== i.gateway?.utr && db.startups.some((x) => x.invoices.some((y) => (y.payments ?? []).some((q) => q.ref.trim().toLowerCase() === ref.toLowerCase())));
  const err = !(p.amount > 0) ? "Enter the amount received." : p.amount > balance + 0.5 ? `More than the balance of ${inr(balance)}.` : p.on > today() ? "The date cannot be in the future." : p.on < i.issued.slice(0, 10) ? "The date is before the due was raised." : usedRef ? "This reference is already recorded on another payment." : ref.length < 4 ? "Enter the UTR, cheque or receipt number." : "";
  return (
    <Modal open onClose={onClose} title={`Record payment · ${docNo(i)}`}>
      <form className="grid gap-3" onSubmit={(e) => {
        e.preventDefault();
        if (err) return;
        update((d) => { recordPayment(d, s.id, i.id, { ...p, ref, amount: Math.round(p.amount * 100) / 100 }); }, `Recorded ${inr(p.amount)} against ${docNo(i)} (${s.name})`);
        onClose();
      }}>
        <p className="text-sm text-slate-600">{s.name} · {i.title || i.period} · total {inr(total)} · balance <b>{inr(balance)}</b></p>
        {(i.utr || i.gateway?.status === "Observed") && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{i.gateway?.status === "Observed" ? "The gateway saw a bank alert" : "The startup submitted"} UTR <b>{i.utr ?? i.gateway?.utr}</b>. Check it in SRIIF&apos;s bank statement before recording.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Amount received (₹)"><input className="field" type="number" min={1} step="0.01" max={balance} required value={p.amount} onChange={(e) => setP({ ...p, amount: Number(e.target.value) })} /></Field>
          <Field label="Received on"><input className="field" type="date" required max={today()} value={p.on} onChange={(e) => setP({ ...p, on: e.target.value })} /></Field>
          <Field label="Mode"><select className="field" value={p.mode} onChange={(e) => setP({ ...p, mode: e.target.value })}>{MODES.map((m) => <option key={m}>{m}</option>)}</select></Field>
          <Field label="Reference (UTR / cheque no)"><input className="field" required maxLength={40} value={p.ref} onChange={(e) => setP({ ...p, ref: e.target.value })} /></Field>
        </div>
        {err && <p className="text-sm text-red-700" role="alert">{err}</p>}
        {!err && p.amount >= balance && !i.no && <p className="text-xs text-slate-500">Paying in full generates the tax invoice now (reference {nextInvoiceNo(db, db.cms.billing, p.on)}, bill date {fmtDate(p.on)}) and a receipt.</p>}
        <Button type="submit" disabled={!!err}>{p.amount >= balance ? "Record and mark paid" : "Record part payment"}</Button>
      </form>
    </Modal>
  );
}

const CELL: Record<string, string> = {
  Paid: "bg-emerald-100 text-emerald-800", Due: "bg-amber-100 text-amber-900", Overdue: "bg-red-100 text-red-800", Verifying: "bg-blue-100 text-blue-800",
  "Part paid": "bg-amber-100 text-amber-900", Waived: "bg-slate-100 text-slate-600", "Not raised": "bg-slate-50 text-slate-500 ring-1 ring-dashed ring-slate-300",
};

/** Dues for every startup in a month window or a calendar year, with ageing, late fees, reminders and autopay status. */
export function DuesTracker({ onOpen }: { onOpen: () => void }) {
  const { db, update, day } = useStore();
  const [view, setView] = useState<TrackerView | null>(null);
  const [msg, setMsg] = useState("");
  const [pay, setPay] = useState<{ s: Startup; i: Invoice } | null>(null);
  const [compose, setCompose] = useState<string[] | null>(null); // startup ids preselected for a written reminder
  const [review, setReview] = useState<"dues" | "reminders" | null>(null);
  const [act, setAct] = useState<{ s: Startup; i: Invoice } | null>(null);
  if (!day) return null;
  const b = db.cms.billing, cfg = settings(b), now = day.slice(0, 7);
  const v: TrackerView = view ?? { kind: "6m", end: now };
  const months = viewMonths(v);
  const rows = db.startups.filter((s) => s.invoices.some((i) => i.status !== "Cancelled") || ((s.status === "Active" || s.status === "Onboarded") && s.seat.count > 0))
    .map((s) => ({ s, out: outstanding(b, s, day), period: periodTotals(b, s, months) }));
  const items = rows.flatMap((r) => r.out.map((o) => ({ ...o, s: r.s })));
  const sum = (f: (x: (typeof items)[number]) => boolean) => items.filter(f).reduce((a, x) => a + x.balance, 0);
  const buckets: [string, (late: number, due: string) => boolean][] = [
    ["Not yet due", (late, due) => late === 0 && due >= day], ["1–30 days", (l) => l >= 1 && l <= 30], ["31–60 days", (l) => l > 30 && l <= 60], ["61–90 days", (l) => l > 60 && l <= 90], ["Over 90 days", (l) => l > 90],
  ];
  const missing = missingDues(db, day), reminders = pendingReminders(db, day);
  const years = [...new Set([Number(now.slice(0, 4)), ...db.startups.flatMap((s) => s.invoices.map((i) => Number((i.month ?? i.issued).slice(0, 4))))])].filter((y) => y > 2000).sort((a, c) => c - a);

  const remindOne = (s: Startup) => setCompose([s.id]);
  const raiseLateFee = (s: Startup) => {
    const late = outstanding(b, s, day).filter((o) => o.late > 0 && o.state !== "Verifying" && lateFee(b, o.balance, o.late) > 0);
    const fee = late.reduce((a, o) => a + lateFee(b, o.balance, o.late), 0);
    if (!fee || !window.confirm(`Raise a late-fee invoice of ${inr(fee)} (+ GST) for ${s.name}?`)) return;
    update((d) => {
      const x = d.startups.find((y) => y.id === s.id)!;
      x.invoices.push({ id: uid(), no: nextInvoiceNo(d, d.cms.billing, day), billDate: day, pos: placeOfSupply(d.cms.billing, x), buyerGstin: x.gstin || undefined, kind: "Custom", title: "Late payment fee", period: monthLabel(now), issued: day, due: addDays(day, 10),
        lines: late.map((o) => ({ label: `Late fee on ${o.i.title || o.i.period} (${o.late} days @ ${b.lateFeePct}% per quarter)`, sac: "997212", qty: 1, rate: lateFee(b, o.balance, o.late), amount: lateFee(b, o.balance, o.late) })), status: "Due" });
    }, `Raised late fee ${inr(fee)} for ${s.name}`);
    setMsg(`Late-fee invoice raised for ${s.name}.`);
  };
  const grand = rows.reduce((a, r) => ({ billed: a.billed + r.period.billed, received: a.received + r.period.received, due: a.due + r.period.due }), { billed: 0, received: 0, due: 0 });

  return (
    <div className="grid gap-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Outstanding" value={inr(sum(() => true))} tone="amber" note={`${items.length} unpaid item(s)`} />
        <Stat label="Overdue" value={inr(sum((x) => x.state === "Overdue"))} tone="red" note={`${new Set(items.filter((x) => x.state === "Overdue").map((x) => x.s.id)).size} startup(s)`} />
        <Stat label="Paid, to verify" value={items.filter((x) => x.state === "Verifying").length} note="UTR or online payment alert" />
        <Stat label="Autopay" value={db.startups.filter((s) => s.autopay?.on).length} tone="green" note={`${db.startups.filter((s) => s.autopay?.on && s.autopay.status === "Requested").length} waiting for activation`} />
      </div>

      <Card title="Automation" action={<Button size="sm" className="min-h-10" onClick={() => setCompose([])}><PenLine size={16} aria-hidden />Write reminder</Button>}>
        <div className="grid gap-3 md:grid-cols-2">
          {([
            { k: "dues" as const, name: "Raise monthly dues", n: missing.length, what: "due(s) to raise", review: () => setReview("dues"),
              about: <>For each month a startup holds seats{cfg.from && <>, from {monthLabel(cfg.from)}</>}, payable by the {cfg.dueDay}th. Joining after the {cfg.cutoff}th = pays from next month.</> },
            { k: "reminders" as const, name: "Payment reminders", n: reminders.length, what: "reminder(s) to send", review: () => setReview("reminders"),
              about: <>3 days before, on the due date, then 7, 15 and 30 days late. Autopay: notice 1–2 days before the debit.</> },
          ]).map((m) => (
            <div key={m.k} className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-brand-dark">{m.name}</p>
                <span className="inline-flex rounded-lg border border-slate-200 p-0.5" role="group" aria-label={`${m.name} mode`}>
                  {(["Auto", "Review", "Off"] as const).map((x) => (
                    <button key={x} type="button" aria-pressed={cfg[m.k] === x} onClick={() => update((d) => { d.cms.billing.automation = { ...d.cms.billing.automation, [m.k]: x }; }, `Billing: ${m.name} set to ${x}`)}
                      className={cx("min-h-9 rounded-md px-3 text-xs", cfg[m.k] === x ? "bg-brand font-semibold text-white" : "text-slate-600 hover:bg-slate-100")}>{x}</button>
                  ))}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">{m.about}</p>
              <p className="mt-1 text-xs text-slate-500">{cfg[m.k] === "Auto" ? "Runs by itself when billing staff open the desk." : cfg[m.k] === "Review" ? "Prepared for you; nothing happens until you approve." : "Off: nothing is prepared. You can still do it by hand."}</p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Button size="sm" variant={m.n ? "primary" : "outline"} className="min-h-10" disabled={!m.n} onClick={m.review}>{m.k === "dues" ? <RefreshCw size={16} aria-hidden /> : <BellRing size={16} aria-hidden />}Review {m.n} {m.what}</Button>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-500">When a due is paid in full its tax invoice ({b.prefix}{(b.numbering ?? "Simple") === "Simple" ? "-n" : "/FY/nnnn"}) and receipt are generated. Click any due in the grid to record a payment, edit it, extend its due date, waive or cancel it.</p>
        {msg && <p className="mt-2 text-sm text-emerald-700" role="status">{msg}</p>}
      </Card>

      <Card title={`Dues · ${viewLabel(v)}`} action={
        <span className="flex flex-wrap items-center gap-2">
          <span className="inline-flex rounded-lg border border-slate-200 p-0.5" role="group" aria-label="Period">
            {([["6m", "6 months"], ["12m", "12 months"], ["year", "Year"]] as const).map(([k, label]) => (
              <button key={k} type="button" aria-pressed={v.kind === k} onClick={() => setView(k === "year" ? { kind: "year", year: v.kind === "year" ? v.year : Number(now.slice(0, 4)) } : { kind: k, end: v.kind === "year" ? (v.year === Number(now.slice(0, 4)) ? now : `${v.year}-12`) : v.end })}
                className={cx("min-h-9 rounded-md px-3 text-sm", v.kind === k ? "bg-brand font-semibold text-white" : "text-slate-600 hover:bg-slate-100")}>{label}</button>
            ))}
          </span>
          {v.kind === "year" && <select aria-label="Year" className="field min-h-9 w-auto py-1" value={v.year} onChange={(e) => setView({ kind: "year", year: Number(e.target.value) })}>{[...new Set([...years, v.year])].sort((a, c) => c - a).map((y) => <option key={y}>{y}</option>)}</select>}
          <IconBtn label="Previous period" onClick={() => setView(shiftView(v, -1))}><ChevronLeft size={18} aria-hidden /></IconBtn>
          <IconBtn label="Next period" onClick={() => setView(shiftView(v, 1))}><ChevronRight size={18} aria-hidden /></IconBtn>
          {view && <Button size="sm" variant="ghost" onClick={() => setView(null)}>Today</Button>}
        </span>}>
        <div className="overflow-x-auto">
          <table className={cx("w-full text-sm", months.length > 6 ? "min-w-[1100px]" : "min-w-[760px]")}>
            <thead><tr className="border-b text-left text-xs text-slate-500">
              <th className="py-2 pr-3">Startup</th>
              {months.map((m) => <th key={m} className={cx("px-1 py-2 text-center", m === now && "text-brand")}>{monthLabel(m).slice(0, 3)}{(v.kind !== "year" || m.endsWith("-01")) && <span className="block">{m.slice(0, 4)}</span>}</th>)}
              <th className="py-2 text-right">In period</th><th className="py-2 text-right">Balance now</th><th className="py-2"></th>
            </tr></thead>
            <tbody>
              {rows.map(({ s, out, period }) => {
                const bal = out.reduce((a, o) => a + o.balance, 0);
                const fee = out.filter((o) => o.state !== "Verifying").reduce((a, o) => a + lateFee(b, o.balance, o.late), 0);
                return (
                  <tr key={s.id} className="border-b last:border-0">
                    <td className="py-2 pr-3"><b>{s.name}</b><span className="block text-xs text-slate-500">{s.seat.count} × {s.seat.type || "—"} · joined {fmtDate(s.onboardedOn)} · pays from {monthLabel(firstBillableMonth(b, s))}{s.autopay?.on && <> · autopay {s.autopay.status.toLowerCase()}</>}</span></td>
                    {months.map((m) => {
                      const c = cellState(b, s, m, day);
                      return <td key={m} className="px-1 py-2 text-center">
                        {c.i ? <button type="button" title={`${c.i.period}: ${c.label}${c.i.no ? ` · ${c.i.no}` : ""}`} onClick={() => c.i!.status === "Due" ? setAct({ s, i: c.i! }) : onOpen()} className={cx("min-h-9 w-full rounded-md px-1 text-xs font-semibold", CELL[c.label] ?? "bg-slate-100 text-slate-600")}>{c.label === "Overdue" ? `${daysOverdue(c.i, day)}d late` : c.label}</button>
                          : c.label === "Not raised" ? <span className={cx("inline-flex min-h-9 w-full items-center justify-center rounded-md text-xs", CELL["Not raised"])}>Not raised</span>
                          : <span className="text-xs text-slate-400">{c.label}</span>}
                      </td>;
                    })}
                    <td className="py-2 text-right text-xs tabular-nums">{period.count ? <>{inr(period.billed)}<span className="block text-slate-500">{inr(period.received)} received</span></> : "—"}</td>
                    <td className="py-2 text-right tabular-nums"><b>{inr(bal)}</b>{fee > 0 && <span className="block text-xs text-red-700">+ {inr(fee)} late fee</span>}</td>
                    <td className="py-2 pl-2"><span className="flex gap-1">
                      {out.some((o) => o.state !== "Verifying") && <IconBtn label={`Remind ${s.name}`} onClick={() => remindOne(s)}><Bell size={16} aria-hidden /></IconBtn>}
                      {fee > 0 && <IconBtn label={`Raise late fee for ${s.name}`} onClick={() => raiseLateFee(s)}><FilePlus2 size={16} aria-hidden /></IconBtn>}
                    </span></td>
                  </tr>
                );
              })}
              {rows.length === 0 && <tr><td colSpan={months.length + 4} className="py-6 text-center text-slate-500">No startups with seats yet.</td></tr>}
            </tbody>
            {rows.length > 0 && <tfoot><tr className="border-t-2 text-sm font-semibold"><td className="py-2" colSpan={months.length + 1}>Total for {viewLabel(v)}</td><td className="py-2 text-right tabular-nums">{inr(grand.billed)}<span className="block text-xs font-normal text-slate-500">{inr(grand.received)} received</span></td><td className="py-2 text-right tabular-nums">{inr(sum(() => true))}</td><td /></tr></tfoot>}
          </table>
        </div>
        <p className="mt-3 text-xs text-slate-500">Click a due to record its payment. “—” = before the startup pays (joined later, or after the cut-off day) or no seats. “Not raised” = a past month with seats but no due (raise it above). Late fee: {b.lateFeePct ? `${b.lateFeePct}% per quarter on overdue amounts, raised only when you click` : "off (Settings)"}.</p>
      </Card>

      <Card title="Ageing of unpaid dues">
        <Table head={["Age", "Items", "Amount"]} rows={buckets.map(([name, f]) => { const xs = items.filter((x) => f(x.late, x.i.due)); return [name, xs.length, <b key="a" className="tabular-nums">{inr(xs.reduce((a, x) => a + x.balance, 0))}</b>]; })} />
      </Card>
      {pay && <PaymentModal s={pay.s} i={pay.i} onClose={() => setPay(null)} />}
      {review === "dues" && <ReviewDues onClose={() => setReview(null)} onDone={(n) => { setReview(null); setMsg(`${n} due(s) raised.`); }} />}
      {review === "reminders" && <ReviewReminders onClose={() => setReview(null)} onDone={(n) => { setReview(null); setMsg(`${n} reminder(s) sent.`); }} />}
      {act && <DueActions s={act.s} i={act.i} onClose={() => setAct(null)} onPay={() => { setPay(act); setAct(null); }} onDone={(m) => { setAct(null); setMsg(m); }} />}
      {compose && <ReminderComposer preselect={compose} onClose={() => setCompose(null)} onSent={(n) => { setCompose(null); setMsg(`Reminder sent to ${n} startup(s).`); }} />}
    </div>
  );
}

const TEMPLATES: Record<string, string> = {
  "Friendly reminder": "Dear {startup} team, this is a reminder that {items} is due. Total {amount}. Please pay in Invoices & billing on the SRIIF portal. Thank you!",
  "Overdue notice": "Dear {startup} team, the following is overdue: {items}. Total {amount}. Please pay this week, or reply in Messages if you need an extension.",
  "Final notice": "Dear {startup} team, despite earlier reminders, {items} remains unpaid (total {amount}). Please pay within 7 days. Late fees apply as per SRIIF policy.",
  Custom: "",
};
const MAX_REMINDER = 1000;

/** Staff-written reminder: pick startups (or a group), choose a template or write freely; placeholders are filled per startup. */
function ReminderComposer({ preselect, onClose, onSent }: { preselect: string[]; onClose: () => void; onSent: (n: number) => void }) {
  const { db, update, day } = useStore();
  const b = db.cms.billing;
  const withDues = db.startups.map((s) => ({ s, out: outstanding(b, s, day).filter((o) => o.state !== "Verifying") })).filter((x) => x.out.length > 0);
  const [ids, setIds] = useState<string[]>(preselect.length ? preselect : withDues.filter((x) => x.out.some((o) => o.state === "Overdue")).map((x) => x.s.id));
  const [tpl, setTpl] = useState(preselect.length && withDues.find((x) => x.s.id === preselect[0])?.out.some((o) => o.state === "Overdue") ? "Overdue notice" : "Friendly reminder");
  const [text, setText] = useState(TEMPLATES[tpl]);
  const fill = (s: Startup) => {
    const out = outstanding(b, s, day).filter((o) => o.state !== "Verifying");
    const items = out.length ? out.map((o) => `${o.i.title || o.i.period} ${inr(o.balance)}${o.late ? ` (${o.late} days overdue)` : ` (due ${fmtDate(o.i.due)})`}`).join("; ") : "no amount";
    return text.replaceAll("{startup}", s.name).replaceAll("{items}", items).replaceAll("{amount}", inr(out.reduce((a, o) => a + o.balance, 0))).replaceAll("{due}", out[0] ? fmtDate(out[0].i.due) : "—").slice(0, 2000);
  };
  const chosen = db.startups.filter((s) => ids.includes(s.id));
  const toggle = (id: string) => setIds((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id]));
  const err = !chosen.length ? "Choose at least one startup." : text.trim().length < 10 ? "Write the reminder (at least 10 characters)." : "";
  return (
    <Modal wide open onClose={onClose} title="Write a reminder">
      <form className="grid gap-4" onSubmit={(e) => {
        e.preventDefault();
        if (err) return;
        const at = nowStamp();
        update((d) => { chosen.forEach((s) => d.messages.push({ id: uid(), startupId: s.id, by: "SRIIF Billing", role: "admin", text: fill(s), at, read: false })); }, `Sent written reminder to ${chosen.length} startup(s)`);
        onSent(chosen.length);
      }}>
        <div className="flex flex-wrap gap-2 text-sm">
          <span className="self-center text-slate-500">Select:</span>
          <Button type="button" size="sm" variant="outline" onClick={() => setIds(withDues.filter((x) => x.out.some((o) => o.state === "Overdue")).map((x) => x.s.id))}>All overdue</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setIds(withDues.map((x) => x.s.id))}>All with dues</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setIds(db.startups.filter((s) => s.status === "Active" || s.status === "Onboarded").map((s) => s.id))}>All active startups</Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setIds([])}>Clear</Button>
        </div>
        <fieldset className="grid max-h-48 gap-1 overflow-y-auto rounded-lg border border-slate-200 p-2 sm:grid-cols-2">
          <legend className="px-1 text-xs text-slate-500">Startups ({chosen.length} selected)</legend>
          {db.startups.map((s) => { const w = withDues.find((x) => x.s.id === s.id); return (
            <label key={s.id} className="flex min-h-10 items-center gap-2 rounded px-2 text-sm hover:bg-slate-50">
              <input type="checkbox" className="h-5 w-5" checked={ids.includes(s.id)} onChange={() => toggle(s.id)} />
              <span className="min-w-0 truncate">{s.name}</span>
              <span className={cx("ml-auto shrink-0 text-xs", w?.out.some((o) => o.state === "Overdue") ? "text-red-700" : "text-slate-500")}>{w ? inr(w.out.reduce((a, o) => a + o.balance, 0)) : "no dues"}</span>
            </label>); })}
        </fieldset>
        <Field label="Template"><select className="field" value={tpl} onChange={(e) => { setTpl(e.target.value); if (e.target.value !== "Custom") setText(TEMPLATES[e.target.value]); }}>{Object.keys(TEMPLATES).map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Message" hint={`Placeholders filled for each startup: {startup}, {items}, {amount}, {due} · ${text.length} / ${MAX_REMINDER} characters`}>
          <textarea className="field min-h-28" maxLength={MAX_REMINDER} value={text} onChange={(e) => { setText(e.target.value); setTpl("Custom"); }} />
        </Field>
        {chosen[0] && <div className="rounded-lg bg-surface p-3 text-sm"><p className="mb-1 text-xs font-semibold text-slate-500">Preview for {chosen[0].name}</p><p className="whitespace-pre-wrap">{fill(chosen[0])}</p></div>}
        {err && <p className="text-sm text-red-700" role="alert">{err}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={!!err}>Send to {chosen.length} startup(s)</Button>
          <span className="text-xs text-slate-500">Sent to each startup&apos;s portal Messages. Email delivery will be added later.</span>
        </div>
      </form>
    </Modal>
  );
}

/** Review mode for dues: see what would be raised, untick anything that should not be billed, then raise. */
function ReviewDues({ onClose, onDone }: { onClose: () => void; onDone: (n: number) => void }) {
  const { db, update, day } = useStore();
  const b = db.cms.billing;
  const list = missingDues(db, day).map(({ s, ym }) => ({ s, ym, lines: dueLines(db.cms, s, ym) }));
  const key = (x: { s: Startup; ym: string }) => `${x.s.id}|${x.ym}`;
  const [on, setOn] = useState<string[]>(list.map(key));
  const chosen = list.filter((x) => on.includes(key(x)));
  return (
    <Modal wide open onClose={onClose} title={`Review ${list.length} monthly due(s)`}>
      <p className="mb-3 text-sm text-slate-600">Untick a month that should not be billed (for example a rent-free month). You can still edit amounts or the due date of each due after raising, until it is paid.</p>
      <Table head={["", "Startup", "Month", "Charges", "Total with GST"]} rows={list.map((x) => {
        const t = invoiceTotals(x.lines, b.defaultGst, 0, isInter(b, x.s));
        return [<input key="c" type="checkbox" aria-label={`Raise ${x.s.name} ${monthLabel(x.ym)}`} className="h-5 w-5" checked={on.includes(key(x))} onChange={(e) => setOn((o) => (e.target.checked ? [...o, key(x)] : o.filter((y) => y !== key(x))))} />,
          x.s.name, monthLabel(x.ym), <span key="l" className="text-xs">{x.lines.map((l) => `${l.label} × ${l.qty}`).join("; ")}</span>, <b key="t" className="tabular-nums">{inr(t.total)}</b>];
      })} empty="Nothing to raise." />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button disabled={!chosen.length} onClick={() => { const only = chosen.map((x) => ({ sid: x.s.id, ym: x.ym })); update((d) => { raiseDues(d, day, only); }, `Billing: raised ${only.length} due(s) after review`); onDone(only.length); }}>Raise {chosen.length} due(s)</Button>
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
      </div>
    </Modal>
  );
}

/** Review mode for reminders: read and edit each prepared message, untick any, then send. */
function ReviewReminders({ onClose, onDone }: { onClose: () => void; onDone: (n: number) => void }) {
  const { db, update, day } = useStore();
  const list = pendingReminders(db, day);
  const key = (x: { i: Invoice; stage: string }) => `${x.i.id}|${x.stage}`;
  const [items, setItems] = useState(() => list.map((x) => ({ k: key(x), iid: x.i.id, stage: x.stage, text: x.text, on: true, who: x.s.name })));
  const chosen = items.filter((x) => x.on && x.text.trim().length >= 10);
  const STAGE: Record<string, string> = { before: "Before due", due: "Due today", "late-7": "7 days late", "late-15": "15 days late", "late-30": "30 days late", autopay: "Autopay notice" };
  return (
    <Modal wide open onClose={onClose} title={`Review ${list.length} reminder(s)`}>
      <div className="grid max-h-[60vh] gap-3 overflow-y-auto">
        {items.map((x, n) => (
          <div key={x.k} className="rounded-lg border border-slate-200 p-3">
            <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={x.on} onChange={(e) => setItems((o) => o.map((y, j) => (j === n ? { ...y, on: e.target.checked } : y)))} /><b>{x.who}</b><span className="text-xs text-slate-500">· {STAGE[x.stage] ?? x.stage}</span></label>
            <textarea aria-label={`Reminder to ${x.who}`} className="field mt-2 min-h-20 text-sm" maxLength={1000} value={x.text} onChange={(e) => setItems((o) => o.map((y, j) => (j === n ? { ...y, text: e.target.value } : y)))} />
          </div>
        ))}
        {items.length === 0 && <p className="text-sm text-slate-500">Nothing to send.</p>}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button disabled={!chosen.length} onClick={() => { const only = chosen.map(({ iid, stage, text }) => ({ iid, stage, text })); update((d) => { sendReminders(d, day, nowStamp(), only); }, `Billing: sent ${only.length} reminder(s) after review`); onDone(only.length); }}>Send {chosen.length} reminder(s)</Button>
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
      </div>
    </Modal>
  );
}

/** Manual control over one unpaid due: record payment, change charges, extend the due date, waive or cancel (with a reason). */
function DueActions({ s, i, onClose, onPay, onDone }: { s: Startup; i: Invoice; onClose: () => void; onPay: () => void; onDone: (msg: string) => void }) {
  const { db, update, day } = useStore();
  const b = db.cms.billing;
  const [tab, setTab] = useState<"edit" | "extend" | "waive">("edit");
  const [lines, setLines] = useState<InvoiceLine[]>(structuredClone(i.lines));
  const [due, setDue] = useState(i.due);
  const [reason, setReason] = useState("");
  const paidAny = paidSoFar(i) > 0;
  const locked = !!i.utr || i.gateway?.status === "Observed";
  const change = (fn: (x: Invoice) => void, audit: string, m: string) => { update((d) => { const x = d.startups.find((y) => y.id === s.id)?.invoices.find((y) => y.id === i.id); if (x && x.status === "Due") fn(x); }, `${audit} (${s.name}, ${i.title || i.period})`); onDone(m); };
  const note = (x: Invoice, t: string) => { x.notes = [x.notes, `${t} on ${fmtDate(day)}`].filter(Boolean).join(" · ").slice(0, 500); };
  const t = invoiceTotals(lines, b.defaultGst, i.discount, isInter(b, s, i));
  return (
    <Modal wide open onClose={onClose} title={`${s.name} · ${i.title || i.period}`}>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Button onClick={onPay}>Record payment</Button>
        <span className="text-sm text-slate-600">Balance {inr(totalsFor(b, s, i).total - paidSoFar(i))} · due {fmtDate(i.due)} · {statusOf(i, day)}</span>
      </div>
      {locked && <p className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">The startup has reported a payment (UTR {i.utr ?? i.gateway?.utr}). Verify it before changing this due.</p>}
      <div className="mb-4 flex gap-1 border-b border-slate-200" role="tablist">
        {([["edit", "Change charges"], ["extend", "Extend due date"], ["waive", "Waive or cancel"]] as const).map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cx("min-h-11 border-b-2 px-3 text-sm", tab === k ? "border-brand font-semibold text-brand" : "border-transparent text-slate-500")}>{label}</button>)}
      </div>
      {tab === "edit" && <div className="grid gap-3">
        <LineEditor lines={lines} onChange={setLines} discount={i.discount} defaultGst={b.defaultGst} inter={isInter(b, s, i)} />
        <Field label="Reason for the change (kept on record)"><input className="field" maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. one seat released from 15th" /></Field>
        <Button disabled={locked || !lines.length || t.total < paidSoFar(i) || reason.trim().length < 3} onClick={() => change((x) => { x.lines = lines; note(x, `Charges changed: ${reason.trim()}`); }, "Changed charges", "Charges updated.")}>Save charges ({inr(t.total)} with GST)</Button>
        {t.total < paidSoFar(i) && <p className="text-sm text-red-700" role="alert">The new total is less than what has already been received.</p>}
      </div>}
      {tab === "extend" && <div className="grid gap-3 sm:grid-cols-2">
        <Field label="New due date"><input className="field" type="date" min={i.due} value={due} onChange={(e) => setDue(e.target.value)} /></Field>
        <Field label="Reason (shown to the startup)"><input className="field" maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. extension requested, grant awaited" /></Field>
        <div className="sm:col-span-2"><Button disabled={due <= i.due || reason.trim().length < 3} onClick={() => change((x) => { x.due = due; x.reminders = []; note(x, `Due date extended to ${fmtDate(due)}: ${reason.trim()}`); }, `Extended due date to ${due}`, "Due date extended. Reminders restart from the new date.")}>Extend to {fmtDate(due)}</Button></div>
      </div>}
      {tab === "waive" && <div className="grid gap-3">
        <Field label="Reason (kept on record)"><input className="field" maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. rent-free month as per offer letter" /></Field>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={paidAny || reason.trim().length < 3} onClick={() => { if (window.confirm("Waive this due? The startup will not have to pay it.")) change((x) => { x.status = "Waived"; note(x, `Waived: ${reason.trim()}`); }, "Waived due", "Due waived."); }}>Waive</Button>
          <Button variant="outline" disabled={paidAny || reason.trim().length < 3} onClick={() => { if (window.confirm("Cancel this due? It stays on record as Cancelled; the month can be raised again.")) change((x) => { x.status = "Cancelled"; note(x, `Cancelled: ${reason.trim()}`); }, "Cancelled due", "Due cancelled."); }}>Cancel due</Button>
        </div>
        {paidAny && <p className="text-sm text-slate-500">Part of this due has been paid, so it cannot be waived or cancelled. Change the charges instead.</p>}
      </div>}
    </Modal>
  );
}
