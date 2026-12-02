// Automatic monthly dues for incubated startups.
//
// Each month a startup holds seats, a "dues" entry is raised for that month (e.g. "November 2026"), payable by the
// due day. It has no tax invoice number yet. When it is paid in full, the tax invoice is generated: it gets the next
// reference number (SRIIF-1, SRIIF-2…), the bill date is the payment date, and a receipt is issued.
// A startup that joins after the cut-off day (default the 15th) starts paying from the next month.
// Pure functions only: used by the browser and by the server (payment webhook).
import { firstBillableMonth, settings } from "./billing-rules";
import { dueLines, hasCharges } from "./charges";
import { nextInvoiceNo, placeOfSupply, totalsFor, validGstin } from "./gst";
import { addMonths, daysIn, monthLabel, shortLabel } from "./months";
import type { Billing, DB, Invoice, Startup } from "./types";

export { addMonths, monthLabel } from "./months";
export { firstBillableMonth, settings } from "./billing-rules";
export { dueLines } from "./charges";

const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const billable = (s: Startup) => (s.status === "Active" || s.status === "Onboarded") && /^\d{4}-\d{2}-\d{2}/.test(s.onboardedOn) && hasCharges(s);

/** True if the month is already billed (automatic dues, or the manual billing run's "Nov 2026" period). */
const covered = (s: Startup, ym: string) => s.invoices.some((i) => i.status !== "Cancelled" && (i.kind ?? "Monthly") === "Monthly" && (i.month === ym || i.period === shortLabel(ym) || i.period === monthLabel(ym)));

/** Months that should have dues by `day` but don't yet, per startup (at most 24 months back). */
export function missingDues(db: Pick<DB, "startups" | "cms">, day: string) {
  const now = day.slice(0, 7);
  const out: { s: Startup; ym: string }[] = [];
  for (const s of db.startups.filter(billable)) {
    let ym = firstBillableMonth(db.cms.billing, s);
    if (ym < addMonths(now, -23)) ym = addMonths(now, -23);
    for (; ym <= now; ym = addMonths(ym, 1)) if (!covered(s, ym) && dueLines(db.cms, s, ym).length) out.push({ s, ym });
  }
  return out;
}

const rid = () => Math.random().toString(36).slice(2, 10);

/** Raise the missing dues on a draft DB (all, or only the approved startup/month pairs). Returns how many were raised. */
export function raiseDues(d: DB, day: string, only?: { sid: string; ym: string }[]) {
  const list = missingDues(d, day).filter(({ s, ym }) => !only || only.some((o) => o.sid === s.id && o.ym === ym));
  const { dueDay } = settings(d.cms.billing);
  for (const { s, ym } of list) {
    const x = d.startups.find((y) => y.id === s.id)!;
    x.invoices.push({
      id: rid(), no: "", kind: "Monthly", month: ym, period: monthLabel(ym), issued: `${ym}-01`, due: `${ym}-${String(Math.min(dueDay, daysIn(ym))).padStart(2, "0")}`,
      lines: dueLines(d.cms, x, ym), status: "Due", pos: placeOfSupply(d.cms.billing, x), buyerGstin: x.gstin || undefined,
    });
  }
  return list.length;
}

/** Number shown for an invoice: its tax invoice reference, or "Dues · November 2026" before payment. */
export const docNo = (i: Pick<Invoice, "no" | "period">) => i.no || `Dues · ${i.period}`;
export const paidSoFar = (i: Pick<Invoice, "payments">) => (i.payments ?? []).reduce((a, p) => a + p.amount, 0);

/** Status for lists. "Verifying" = the startup paid (UTR or gateway alert) and SRIIF has not confirmed it yet. */
export function statusOf(i: Invoice, day: string) {
  if (i.status !== "Due") return i.status;
  if (i.utr || i.gateway?.status === "Observed") return "Verifying";
  if (paidSoFar(i) > 0) return "Part paid";
  return i.due < day ? "Overdue" : "Due";
}

/** Whole days past the due date (0 if not overdue). */
export const daysOverdue = (i: Pick<Invoice, "due">, day: string) => Math.max(0, Math.round((Date.parse(day) - Date.parse(i.due)) / 864e5));

/** Unpaid items for a startup with the balance left on each, oldest first. */
export function outstanding(b: Billing, s: Startup, day: string) {
  return s.invoices.filter((i) => i.status === "Due").map((i) => ({ i, balance: totalsFor(b, s, i).total - paidSoFar(i), late: daysOverdue(i, day), state: statusOf(i, day) }))
    .sort((a, c) => a.i.due.localeCompare(c.i.due));
}

/**
 * Record a payment. When the invoice is fully paid it becomes a tax invoice: monthly dues get the next reference
 * number and the payment date as bill date; a receipt number is issued for every paid invoice.
 */
export function recordPayment(d: DB, sid: string, iid: string, p: { amount: number; on: string; ref: string; mode: string }) {
  const s = d.startups.find((x) => x.id === sid), i = s?.invoices.find((x) => x.id === iid);
  if (!s || !i || i.status !== "Due") return null;
  i.payments = [...(i.payments ?? []), { id: rid(), ...p }];
  if (!i.utr && p.ref) i.utr = p.ref;
  const total = totalsFor(d.cms.billing, s, i).total;
  if (paidSoFar(i) + 0.5 >= total) settle(d, s, i, p.on);
  return i;
}

/** Mark paid without itemised payments (older admin shortcut) or after a full payment. */
export function settle(d: DB, s: Startup, i: Invoice, on: string) {
  i.status = "Paid";
  i.paidOn = on;
  i.pos ??= placeOfSupply(d.cms.billing, s);
  if (i.buyerGstin === undefined && s.gstin) i.buyerGstin = s.gstin;
  if (!i.no) { i.no = nextInvoiceNo(d, d.cms.billing, on); i.billDate = on; }
  i.billDate ??= i.issued;
  i.receiptNo = `RCPT-${i.no.split(/[-/]/).pop()}`;
}

/** Buyer PAN: from approved compliance details, else characters 3–12 of a valid GSTIN. Empty if unknown. */
export function buyerPan(s: Pick<Startup, "gstin" | "compliance">) {
  if (s.compliance?.pan) return s.compliance.pan.toUpperCase();
  const g = (s.gstin ?? "").toUpperCase();
  return validGstin(g) ? g.slice(2, 12) : "";
}

/** UPI payment link (opens any UPI app; also used for the QR code). tr = our reference so the payment is easy to match. */
export function upiUri(b: Billing, amount: number, note: string, tr: string) {
  const q = new URLSearchParams({ pa: b.bank.upi, pn: b.legalName.slice(0, 40), am: amount.toFixed(2), cu: "INR", tn: note.slice(0, 60), tr: tr.slice(0, 35) });
  return `upi://pay?${q.toString().replace(/\+/g, "%20")}`;
}

/** Gateway order id for an invoice: stable, so a retried checkout reuses the same order and amount. */
export const orderIdFor = (sid: string, iid: string) => `SRIIF.${sid}.${iid}`;
export function parseOrderId(id: string) {
  const m = /^SRIIF\.([\w-]{1,40})\.([\w-]{1,40})$/.exec(id);
  return m ? { sid: m[1], iid: m[2] } : null;
}

/** Autopay applies to an item if the startup set it up, SRIIF activated it, and the amount is within the startup's limit. */
export const autopayCovers = (s: Startup, amount: number) => !!s.autopay?.on && s.autopay.status === "Active" && amount <= s.autopay.max;

const inrText = (v: number) => "₹" + Math.round(v).toLocaleString("en-IN");
const dmy = (iso: string) => `${Number(iso.slice(8, 10))} ${SHORT[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;

/**
 * Reminder schedule (dunning): 3 days before the due date, on the due date, then 7, 15 and 30 days late.
 * Autopay startups get a pre-debit notice at least 24 hours before the debit instead of the "before" reminder
 * (RBI e-mandate framework 2026: merchant, amount, date and reason for the debit, with a way to opt out).
 * Each stage is sent once; if several are pending only the latest is sent.
 */
const STAGES = [
  { stage: "late-30", when: (late: number) => late >= 30 },
  { stage: "late-15", when: (late: number) => late >= 15 },
  { stage: "late-7", when: (late: number) => late >= 7 },
  { stage: "due", when: (late: number, toDue: number) => toDue <= 0 },
  { stage: "before", when: (_late: number, toDue: number) => toDue <= 3 },
] as const;

export function pendingReminders(db: Pick<DB, "startups" | "cms">, day: string) {
  const out: { s: Startup; i: Invoice; stage: string; text: string }[] = [];
  for (const s of db.startups) {
    for (const { i, balance, late } of outstanding(db.cms.billing, s, day)) {
      if (i.utr || i.gateway?.status === "Observed" || balance <= 0) continue; // already paid, awaiting verification
      const sent = new Set((i.reminders ?? []).map((r) => r.stage));
      const toDue = Math.round((Date.parse(i.due) - Date.parse(day)) / 864e5);
      const name = i.title || `${i.period} dues`;
      if (autopayCovers(s, balance) && toDue >= 1 && toDue <= 2 && !sent.has("autopay")) {
        out.push({ s, i, stage: "autopay", text: `Autopay notice: ${inrText(balance)} for ${name} will be collected from your UPI ID ${s.autopay!.vpa} on ${dmy(i.due)} (mandate set up on ${dmy(s.autopay!.since)}). To stop this debit, switch off autopay in Invoices & billing before then.` });
        continue;
      }
      const hit = STAGES.find((x) => x.when(late, toDue));
      if (!hit || sent.has(hit.stage)) continue;
      const text = hit.stage === "before" ? `Reminder: ${name}, ${inrText(balance)}, is due on ${dmy(i.due)}. Pay online or by bank transfer in Invoices & billing.`
        : hit.stage === "due" ? `${name}, ${inrText(balance)}, is due today (${dmy(i.due)}). Please pay in Invoices & billing to avoid a late fee.`
        : `Overdue: ${name}, ${inrText(balance)}, was due on ${dmy(i.due)} (${late} days ago). Please pay now, or ask SRIIF in Messages for an extension.`;
      out.push({ s, i, stage: hit.stage, text });
    }
  }
  return out;
}

/**
 * Send pending reminders as portal messages from "SRIIF Billing" and log them on the invoices.
 * `only` = the approved items (from Review), each with the text staff may have edited. Returns the count.
 */
export function sendReminders(d: DB, day: string, at: string, only?: { iid: string; stage: string; text: string }[]) {
  const list = pendingReminders(d, day).flatMap((r) => {
    if (!only) return [r];
    const o = only.find((x) => x.iid === r.i.id && x.stage === r.stage);
    return o ? [{ ...r, text: o.text.trim().slice(0, 2000) || r.text }] : [];
  });
  for (const { s, i, stage, text } of list) {
    const inv = d.startups.find((x) => x.id === s.id)!.invoices.find((x) => x.id === i.id)!;
    // Mark this stage and every earlier one as done, so a late start does not send a burst of old reminders.
    const order = ["before", "autopay", "due", "late-7", "late-15", "late-30"];
    const upto = order.indexOf(stage);
    const done = new Set((inv.reminders ?? []).map((r) => r.stage));
    inv.reminders = [...(inv.reminders ?? []), ...order.slice(0, upto + 1).filter((x) => !done.has(x) && (x !== "autopay" || stage === "autopay")).map((x) => ({ stage: x, on: day }))];
    d.messages.push({ id: rid(), startupId: s.id, by: "SRIIF Billing", role: "admin", text, at, read: false });
  }
  return list.length;
}

/** Late fee accrued so far on an overdue amount: lateFeePct per quarter, pro-rated by day. 0 when switched off. */
export const lateFee = (b: Billing, balance: number, late: number) => (b.lateFeePct ? Math.round((balance * b.lateFeePct * late) / (100 * 91)) : 0);


/** Tracker views: the last 6 or 12 months up to a month, or one calendar year (Jan–Dec). */
export type TrackerView = { kind: "6m" | "12m"; end: string } | { kind: "year"; year: number };
export function viewMonths(v: TrackerView) {
  if (v.kind === "year") return Array.from({ length: 12 }, (_, k) => `${v.year}-${String(k + 1).padStart(2, "0")}`);
  const n = v.kind === "6m" ? 6 : 12;
  return Array.from({ length: n }, (_, k) => addMonths(v.end, k - (n - 1)));
}
/** Move a view one step back (-1) or forward (+1): a whole window for month views, one year for the year view. */
export function shiftView(v: TrackerView, dir: -1 | 1): TrackerView {
  return v.kind === "year" ? { kind: "year", year: v.year + dir } : { ...v, end: addMonths(v.end, dir * (v.kind === "6m" ? 6 : 12)) };
}
export const viewLabel = (v: TrackerView) => {
  if (v.kind === "year") return `${v.year}`;
  const m = viewMonths(v);
  return `${monthLabel(m[0])} – ${monthLabel(m[m.length - 1])}`;
};

/** The monthly invoice that covers a month (automatic dues, or a manual run's "Nov 2026" / "November 2026"), if any. */
export const forMonth = (s: Startup, ym: string) =>
  s.invoices.find((i) => i.status !== "Cancelled" && (i.kind ?? "Monthly") === "Monthly" && (i.month === ym || i.period === shortLabel(ym) || i.period === monthLabel(ym)));

/** Cell state for the tracker grid. */
export function cellState(b: Billing, s: Startup, ym: string, day: string): { label: string; i?: Invoice } {
  const i = forMonth(s, ym);
  if (i) return { label: statusOf(i, day), i };
  const now = day.slice(0, 7);
  if (ym < firstBillableMonth(b, s) || !/^\d{4}-\d{2}/.test(s.onboardedOn)) return { label: "—" };
  if (ym > now) return { label: "" };
  return { label: billable(s) ? "Not raised" : "—" };
}

/** Totals for one startup over a set of months: billed (total with GST), received and still due. */
export function periodTotals(b: Billing, s: Startup, months: string[]) {
  const inv = months.map((m) => forMonth(s, m)).filter((x): x is Invoice => !!x && x.status !== "Waived");
  const billed = inv.reduce((a, i) => a + totalsFor(b, s, i).total, 0);
  const received = inv.reduce((a, i) => a + (i.status === "Paid" ? totalsFor(b, s, i).total : paidSoFar(i)), 0);
  return { billed, received, due: billed - received, count: inv.length };
}
