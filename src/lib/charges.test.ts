// Edge cases for the modular charge engine: seat history and proration, billing cycles, add-ons and usage.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { missingDues } from "./billing";
import { bookingCharge, catalogue, changeSeats, DEFAULT_CHARGES, dueLines, monthlyRun, seatsOn } from "./charges";
import { SEED_SPACES } from "./facilities";
import { listsOf } from "./lists";
import { seed } from "./seed";
import type { Billing, ChargeType, Cms, DB, Startup } from "./types";

// Hot desk ₹2,000, Dedicated desk ₹3,000, wet lab ₹300/hour (SEED_SPACES).
function cms(p: Partial<Billing> = {}, charges?: ChargeType[]): Cms {
  const c = structuredClone(seed.cms);
  c.spaces = structuredClone(SEED_SPACES);
  c.billing = { ...c.billing, joinCutoff: 15, dueDay: 10, duesFrom: "", ...p, charges: charges ?? structuredClone(DEFAULT_CHARGES).map((x) => ({ ...x, active: true })) };
  return c;
}
const st = (p: Partial<Startup> = {}): Startup => ({ ...structuredClone(seed.startups[0]), id: "s1", status: "Active", onboardedOn: "2026-09-05", seat: { type: "Hot desk", count: 1, rate: 2000 }, bookings: [], invoices: [], charges: [], seatLog: undefined, ...p });
const sum = (l: { amount: number }[]) => l.reduce((a, x) => a + x.amount, 0);
const labels = (l: { label: string }[]) => l.map((x) => x.label);
const seatOnly = () => cms({}, structuredClone(DEFAULT_CHARGES).map((x) => ({ ...x, active: !!x.system })));

describe("seat rent and history", () => {
  it("bills the seats in effect on the 1st, and on the joining day in the joining month", () => {
    const s = st({ onboardedOn: "2026-09-10", seat: { type: "Hot desk", count: 2, rate: 2000 } });
    assert.equal(sum(dueLines(seatOnly(), s, "2026-09")), 4000);
    assert.equal(sum(dueLines(seatOnly(), s, "2026-10")), 4000);
  });
  it("pro-rates a mid-month upgrade on the next due", () => {
    const c = seatOnly(), s = st();
    changeSeats(c, s, { type: "Dedicated desk", count: 2, from: "2026-11-16" }, "2026-11-16");
    const l = dueLines(c, s, "2026-12");
    assert.deepEqual(labels(l), ["Dedicated desk rent, December 2026", "Seat change from 16 Nov 2026: Hot desk × 1 → Dedicated desk × 2 (15 of 30 days)"]);
    assert.equal(l[1].amount, 2000); // (6000 − 2000) × 15/30
    assert.equal(sum(dueLines(c, s, "2026-11")), 2000, "November itself was billed on the old seats");
  });
  it("gives a credit for a mid-month downgrade or release of all seats", () => {
    const c = seatOnly(), s = st({ seat: { type: "Dedicated desk", count: 2, rate: 3000 } });
    changeSeats(c, s, { type: "Hot desk", count: 0, from: "2026-10-22" }, "2026-10-22");
    const l = dueLines(c, s, "2026-11");
    assert.equal(l.length, 1, "no seat rent once seats are released");
    assert.equal(l[0].amount, -1935); // −6000 × 10/31
  });
  it("adds up several changes in one month", () => {
    const c = seatOnly(), s = st();
    changeSeats(c, s, { type: "Hot desk", count: 3, from: "2026-11-11" }, "2026-11-11");
    changeSeats(c, s, { type: "Hot desk", count: 2, from: "2026-11-21" }, "2026-11-21");
    const adj = dueLines(c, s, "2026-12").slice(1);
    assert.deepEqual(adj.map((x) => x.amount), [2667, -667]); // +4000 × 20/30, −2000 × 10/30
  });
  it("does not pro-rate a change on the 1st, or one before the startup started paying", () => {
    const c = seatOnly();
    const a = st(); changeSeats(c, a, { type: "Hot desk", count: 3, from: "2026-11-01" }, "2026-11-01");
    assert.equal(dueLines(c, a, "2026-12").length, 1);
    assert.equal(sum(dueLines(c, a, "2026-11")), 6000);
    const b = st({ onboardedOn: "2026-09-20" }); changeSeats(c, b, { type: "Hot desk", count: 2, from: "2026-09-25" }, "2026-09-25");
    assert.equal(dueLines(c, b, "2026-10").length, 1, "joined after the cut-off: September is not billed, so no adjustment");
  });
  it("keeps today's seat for a future-dated change and replaces a change on the same date", () => {
    const c = seatOnly(), s = st();
    changeSeats(c, s, { type: "Hot desk", count: 4, from: "2027-01-01" }, "2026-12-02");
    assert.equal(s.seat.count, 1);
    changeSeats(c, s, { type: "Hot desk", count: 5, from: "2027-01-01" }, "2026-12-02");
    assert.equal(s.seatLog!.filter((x) => x.from === "2027-01-01").length, 1);
    assert.equal(seatsOn(c, s, "2027-01-05").count, 5);
    assert.equal(s.seatLog![0].from, "2026-09-05", "the starting allocation is kept");
  });
  it("bills quarterly seat rent only in cycle months, without proration", () => {
    const c = cms({}, structuredClone(DEFAULT_CHARGES).map((x) => (x.system === "seats" ? { ...x, every: 3 as const } : { ...x, active: false })));
    const s = st({ onboardedOn: "2026-10-01" });
    assert.equal(sum(dueLines(c, s, "2026-10")), 6000);
    assert.equal(dueLines(c, s, "2026-11").length, 0);
    assert.equal(sum(dueLines(c, s, "2027-01")), 6000);
    assert.match(dueLines(c, s, "2026-10")[0].label, /October 2026 – December 2026/);
  });
});

describe("add-on charges", () => {
  const c = cms();
  const add = (chargeId: string, p: Partial<NonNullable<Startup["charges"]>[number]> = {}) => ({ id: chargeId + (p.start ?? ""), chargeId, qty: 1, start: "2026-10-01", ...p });
  it("bills a monthly per-seat add-on × seats", () => {
    const s = st({ seat: { type: "Hot desk", count: 3, rate: 2000 }, charges: [add("ch-net")] });
    const l = dueLines(c, s, "2026-11").find((x) => x.label.startsWith("Internet"))!;
    assert.equal(l.qty, 3);
    assert.equal(l.amount, 900);
  });
  it("bills a yearly charge once a year from its start month", () => {
    const s = st({ charges: [add("ch-mem", { start: "2026-10-03" })] });
    const has = (ym: string) => dueLines(c, s, ym).some((x) => x.label.startsWith("Annual membership"));
    assert.equal(has("2026-10"), true);
    assert.equal(has("2026-11"), false);
    assert.equal(has("2027-09"), false);
    assert.equal(has("2027-10"), true);
    assert.match(dueLines(c, s, "2026-10").find((x) => x.label.startsWith("Annual"))!.label, /October 2026 – September 2027/);
  });
  it("bills a one-time charge once, in the next month if it starts after the cut-off day", () => {
    const s = st({ charges: [add("ch-dep", { start: "2026-10-20" })] });
    const months = ["2026-10", "2026-11", "2026-12"].filter((m) => dueLines(c, s, m).some((x) => x.label.startsWith("Security deposit")));
    assert.deepEqual(months, ["2026-11"]);
    assert.equal(dueLines(c, s, "2026-11").find((x) => x.label.startsWith("Security"))!.gst, 0, "uses the charge's own GST");
  });
  it("stops at the end date: the last month counts only if it ends after the cut-off day", () => {
    const early = st({ charges: [add("ch-net", { end: "2026-12-10" })] });
    const late = st({ charges: [add("ch-net", { end: "2026-12-20" })] });
    const has = (s: Startup, ym: string) => dueLines(c, s, ym).some((x) => x.label.startsWith("Internet"));
    assert.equal(has(early, "2026-11"), true);
    assert.equal(has(early, "2026-12"), false);
    assert.equal(has(late, "2026-12"), true);
    assert.equal(has(late, "2027-01"), false);
  });
  it("uses a special rate, and skips switched-off, unknown, built-in or zero-quantity add-ons", () => {
    const s = st({ charges: [add("ch-net", { rate: 100 }), add("nope"), add("ch-seat"), add("ch-mem", { qty: 0 })] });
    const l = dueLines(c, s, "2026-11");
    assert.equal(l.find((x) => x.label.startsWith("Internet"))!.amount, 100);
    assert.equal(l.filter((x) => x.label.includes("rent")).length, 1, "built-in seat rent is not doubled by an add-on");
    const off = cms({}, structuredClone(DEFAULT_CHARGES).map((x) => ({ ...x, active: !!x.system })));
    assert.equal(dueLines(off, st({ charges: [add("ch-net")] }), "2026-11").some((x) => x.label.startsWith("Internet")), false);
  });
  it("adds the note to the invoice line", () => {
    assert.match(dueLines(c, st({ charges: [add("ch-net", { note: "fibre" })] }), "2026-11").find((x) => x.label.startsWith("Internet"))!.label, /\(fibre\)$/);
  });
});

describe("usage and months with nothing to bill", () => {
  it("bills approved hours from the previous month only", () => {
    const c = cms(), slot = listSlot(c);
    const s = st({ bookings: [
      { id: "a", facility: "Instrument Facility (wet lab)", date: "2026-10-12", slot, purpose: "", status: "Approved" },
      { id: "b", facility: "Instrument Facility (wet lab)", date: "2026-10-13", slot, purpose: "", status: "Pending" },
      { id: "c", facility: "Instrument Facility (wet lab)", date: "2026-11-02", slot, purpose: "", status: "Approved" },
      { id: "d", facility: "Board Room", date: "2026-10-12", slot, purpose: "", status: "Approved" },
    ] });
    const u = dueLines(c, s, "2026-11").filter((x) => x.label.includes("hours"));
    assert.equal(u.length, 1);
    assert.match(u[0].label, /October 2026/);
  });
  it("raises no due for a month with nothing to bill", () => {
    const c = cms();
    const s = st({ seat: { type: "Hot desk", count: 0, rate: 2000 }, charges: [{ id: "m", chargeId: "ch-mem", qty: 1, start: "2026-10-01" }] });
    const d = { ...structuredClone(seed), cms: c, startups: [s] } as DB;
    assert.deepEqual(missingDues(d, "2026-12-02").map((x) => x.ym), ["2026-10"]);
  });
});

describe("helpers", () => {
  it("prices a booking and bills it the next month, across year end", () => {
    const c = cms(), slot = listSlot(c);
    const ch = bookingCharge(c, { facility: "Instrument Facility (wet lab)", date: "2026-12-30", slot });
    assert.equal(ch.billedIn, "2027-01");
    assert.equal(ch.amount, ch.hours * 300);
    assert.equal(bookingCharge(c, { facility: "Board Room", date: "2026-12-30", slot }).amount, 0);
  });
  it("always includes built-in charges, even in an older saved catalogue", () => {
    const b = { ...seed.cms.billing, charges: [DEFAULT_CHARGES[3]] };
    assert.deepEqual(catalogue(b).map((x) => x.system ?? x.id).sort(), ["ch-mem", "seats", "usage"]);
  });
  it("estimates the monthly commitment with yearly charges spread per month", () => {
    const s = st({ seat: { type: "Hot desk", count: 2, rate: 2000 }, charges: [{ id: "m", chargeId: "ch-mem", qty: 1, start: "2026-10-01" }] });
    assert.equal(monthlyRun(cms(), s, "2026-12-02"), 4000 + Math.round(5000 / 12));
  });
});

function listSlot(c: Cms) { return listsOf(c).slots.find((x) => x.hours > 0)!.name; }
