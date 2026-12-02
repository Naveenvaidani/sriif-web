// Charge engine: builds a month's due lines from the charge catalogue, the startup's add-ons,
// its effective-dated seat history and its approved facility bookings.
//
// Modelled on standard subscription billing: a catalogue of charges (plans/add-ons), customer subscriptions
// with start and end dates, usage billed after the period, and proration shown as explicit invoice lines.
import { firstBillableMonth, firstMonthFrom, inWindow, settings } from "./billing-rules";
import { byName, slotHours, spacesOf } from "./facilities";
import { addMonths, daysIn, dmy, monthLabel, monthsBetween } from "./months";
import type { Billing, ChargeType, Cms, InvoiceLine, SeatChange, Startup } from "./types";

/** Default catalogue. Seat rent and facility usage are built in; the rest are examples, off until SRIIF switches them on. */
export const DEFAULT_CHARGES: ChargeType[] = [
  { id: "ch-seat", name: "Seat rent", kind: "Recurring", basis: "Per seat", rate: 0, sac: "997212", every: 1, prorate: true, active: true, system: "seats", desc: "Rate per seat type from Facility control → Spaces & rates. Mid-month seat changes are pro-rated on the next due." },
  { id: "ch-usage", name: "Facility usage", kind: "Usage", basis: "Per hour", rate: 0, sac: "998346", every: 1, prorate: false, active: true, system: "usage", desc: "Approved bookings of charged labs and rooms × their hourly rate, billed with the next month's dues." },
  { id: "ch-net", name: "Internet & utilities", kind: "Recurring", basis: "Per seat", rate: 300, sac: "998599", every: 1, prorate: false, active: false, desc: "Per seat per month." },
  { id: "ch-mem", name: "Annual membership", kind: "Recurring", basis: "Flat", rate: 5000, sac: "998599", every: 12, prorate: false, active: false, desc: "Billed once a year from the start month." },
  { id: "ch-dep", name: "Security deposit", kind: "One-time", basis: "Flat", rate: 10000, sac: "997212", gst: 0, every: 1, prorate: false, active: false, desc: "Refundable; billed once." },
];

export const catalogue = (b: Billing): ChargeType[] => {
  const list = b.charges?.length ? b.charges : DEFAULT_CHARGES;
  // Built-in items always exist (an older saved catalogue may lack one).
  return [...DEFAULT_CHARGES.filter((d) => d.system && !list.some((c) => c.system === d.system)), ...list];
};
export const chargeOf = (b: Billing, id: string) => catalogue(b).find((c) => c.id === id);
const systemCharge = (b: Billing, k: "seats" | "usage") => catalogue(b).find((c) => c.system === k);

/** Seat history, oldest first. Without a log, the current allocation is taken to apply since joining. */
export function seatLogOf(s: Startup): SeatChange[] {
  const log = (s.seatLog ?? []).filter((x) => /^\d{4}-\d{2}-\d{2}/.test(x.from)).slice().sort((a, b) => a.from.localeCompare(b.from));
  return log.length ? log : [{ from: s.onboardedOn, type: s.seat.type, count: s.seat.count, rate: s.seat.rate }];
}
/** Seats in effect on a date (count 0 before the first entry). The rate is today's rate for the seat type. */
export function seatsOn(cms: Cms, s: Startup, iso: string) {
  const e = seatLogOf(s).filter((x) => x.from <= iso).at(-1);
  if (!e || e.count <= 0) return { type: e?.type ?? "", count: 0, rate: 0 };
  return { type: e.type, count: e.count, rate: byName(cms, e.type)?.rate ?? e.rate };
}

/** The date a month's in-advance charges are measured on: the 1st, or the joining day in the joining month. */
const measureDate = (s: Startup, ym: string) => (s.onboardedOn.slice(0, 7) === ym ? s.onboardedOn.slice(0, 10) : `${ym}-01`);
const period = (ym: string, every: number) => (every > 1 ? `${monthLabel(ym)} – ${monthLabel(addMonths(ym, every - 1))}` : monthLabel(ym));
/** Recurring charge due in this month: inside its window and on its cycle (every N months from its first month). */
const onCycle = (b: Billing, start: string, end: string | undefined, every: number, ym: string) => inWindow(b, start, end, ym) && monthsBetween(firstMonthFrom(b, start), ym) % every === 0;

/** All lines for one month's dues. Empty = nothing to bill that month. */
export function dueLines(cms: Cms, s: Startup, ym: string): InvoiceLine[] {
  const b = cms.billing, lines: InvoiceLine[] = [];
  const first = firstBillableMonth(b, s), from = settings(b).from;

  // 1. Seat rent, in advance, from the seats in effect at the start of the month.
  const seat = systemCharge(b, "seats");
  if (seat?.active && ym >= first && onCycle(b, s.onboardedOn, undefined, seat.every, ym)) {
    const now = seatsOn(cms, s, measureDate(s, ym));
    if (now.count > 0) lines.push({ label: `${now.type} rent, ${period(ym, seat.every)}`, sac: seat.sac, gst: seat.gst, qty: now.count * seat.every, rate: now.rate, amount: now.count * seat.every * now.rate });
  }

  // 2. Pro-rated seat changes made during the previous month (extra charge or credit), monthly seat billing only.
  const prev = addMonths(ym, -1);
  if (seat?.active && seat.prorate && seat.every === 1 && prev >= first && (!from || prev >= from) && ym >= first) {
    // The joining allocation is not a change: the joining month is already billed in full.
    for (const c of seatLogOf(s).filter((x) => x.from.startsWith(prev) && Number(x.from.slice(8, 10)) > 1 && x.from > s.onboardedOn.slice(0, 10))) {
      const before = seatsOn(cms, s, addDay(c.from, -1)), after = seatsOn(cms, s, c.from);
      const days = daysIn(prev) - Number(c.from.slice(8, 10)) + 1;
      const amount = Math.round(((after.count * after.rate - before.count * before.rate) * days) / daysIn(prev));
      if (amount) lines.push({ label: `Seat change from ${dmy(c.from)}: ${before.count ? `${before.type} × ${before.count}` : "none"} → ${after.count ? `${after.type} × ${after.count}` : "none"} (${days} of ${daysIn(prev)} days)`, sac: seat.sac, gst: seat.gst, qty: 1, rate: amount, amount });
    }
  }

  // 3. Facility usage from the previous month (never from before tracking started).
  const usage = systemCharge(b, "usage");
  if (usage?.active && ym >= first && (!from || prev >= from)) {
    for (const f of spacesOf(cms).filter((x) => x.kind !== "Seat" && x.rate > 0)) {
      const hrs = s.bookings.filter((x) => x.status === "Approved" && x.facility === f.name && x.date.startsWith(prev)).reduce((a, x) => a + slotHours(cms, x.slot), 0);
      if (hrs) lines.push({ label: `${f.name} hours, ${monthLabel(prev)}`, sac: usage.sac, gst: usage.gst, qty: hrs, rate: f.rate, amount: hrs * f.rate });
    }
  }

  // 4. Add-on charges.
  for (const a of s.charges ?? []) {
    const c = chargeOf(b, a.chargeId);
    if (!c || !c.active || c.system || !(a.qty > 0) || !/^\d{4}-\d{2}-\d{2}/.test(a.start)) continue;
    const rate = a.rate ?? c.rate;
    const qty = c.basis === "Per seat" ? a.qty * seatsOn(cms, s, measureDate(s, ym)).count : a.qty;
    if (!qty || !rate) continue;
    const due = c.kind === "One-time" ? firstMonthFrom(b, a.start) === ym && inWindow(b, a.start, a.end, ym) : c.kind === "Recurring" && onCycle(b, a.start, a.end, c.every, ym);
    if (due) lines.push({ label: `${c.name}${c.kind === "One-time" ? "" : `, ${period(ym, c.every)}`}${a.note ? ` (${a.note})` : ""}`, sac: c.sac, gst: c.gst, qty, rate, amount: qty * rate });
  }
  return lines;
}

const addDay = (iso: string, n: number) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);

/** Monthly amount a startup is committed to now (seat rent + monthly add-ons, before GST). For previews. */
export function monthlyRun(cms: Cms, s: Startup, iso: string) {
  const b = cms.billing, now = seatsOn(cms, s, iso);
  const seat = systemCharge(b, "seats");
  let total = seat?.active ? (now.count * now.rate * 1) : 0;
  for (const a of s.charges ?? []) {
    const c = chargeOf(b, a.chargeId);
    if (!c || !c.active || c.kind !== "Recurring" || (a.end && a.end < iso) || a.start > iso) continue;
    total += ((c.basis === "Per seat" ? a.qty * now.count : a.qty) * (a.rate ?? c.rate)) / c.every;
  }
  return Math.round(total);
}

/** Has anything to bill: seats now or in its history, or add-ons. */
export const hasCharges = (s: Startup) => s.seat.count > 0 || (s.charges ?? []).length > 0 || seatLogOf(s).some((x) => x.count > 0);

/**
 * Change a startup's seats from a date (on a draft). Keeps the history: adds the starting allocation if there was
 * no log, replaces a change on the same date, and keeps `seat` = the allocation in effect today.
 */
export function changeSeats(cms: Cms, s: Startup, next: { type: string; count: number; from: string; by?: string; note?: string }, today: string) {
  const log = s.seatLog?.length ? s.seatLog.slice() : [{ from: s.onboardedOn, type: s.seat.type, count: s.seat.count, rate: s.seat.rate }];
  const rate = byName(cms, next.type)?.rate ?? s.seat.rate;
  const entry = { from: next.from, type: next.type, count: Math.max(0, Math.round(next.count)), rate, by: next.by, note: next.note };
  s.seatLog = [...log.filter((x) => x.from !== next.from), entry].sort((a, b) => a.from.localeCompare(b.from));
  const now = s.seatLog.filter((x) => x.from <= today).at(-1);
  if (now) s.seat = { type: now.type, count: now.count, rate: byName(cms, now.type)?.rate ?? now.rate };
}

/** What an approved booking adds to the bill, and in which month's dues. 0 for free facilities. */
export function bookingCharge(cms: Cms, b: { facility: string; date: string; slot: string }) {
  const f = byName(cms, b.facility);
  const usage = systemCharge(cms.billing, "usage");
  const hours = slotHours(cms, b.slot);
  const amount = f && f.kind !== "Seat" && f.rate > 0 && usage?.active ? hours * f.rate : 0;
  return { amount, hours, rate: f?.rate ?? 0, billedIn: addMonths(b.date.slice(0, 7), 1) };
}
