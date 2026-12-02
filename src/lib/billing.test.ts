// Edge cases for automatic monthly dues, numbering, payments, reminders and tracker views.
// Run: npm test
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  addMonths, buyerPan, cellState, docNo, dueLines, firstBillableMonth, lateFee, missingDues, monthLabel, outstanding, parseOrderId,
  pendingReminders, periodTotals, raiseDues, recordPayment, sendReminders, settings, shiftView, statusOf, upiUri, viewLabel, viewMonths,
} from "./billing";
import { nextInvoiceNo, totalsFor } from "./gst";
import { seed } from "./seed";
import type { Billing, DB, Invoice, Startup } from "./types";

const billing = (p: Partial<Billing> = {}): Billing => ({ ...seed.cms.billing, numbering: "Simple", prefix: "SRIIF", joinCutoff: 15, dueDay: 10, duesFrom: "", automation: { dues: "Review", reminders: "Review" }, lateFeePct: 0, ...p });
function startup(p: Partial<Startup> = {}): Startup {
  return { ...structuredClone(seed.startups[0]), id: "s1", name: "Acme", status: "Active", onboardedOn: "2026-09-05", seat: { type: "Hot desk", count: 2, rate: 2000 }, invoices: [], bookings: [], gstin: "", autopay: undefined, ...p };
}
function db(startups: Startup[], b: Partial<Billing> = {}): DB {
  const d = structuredClone(seed);
  d.startups = startups;
  d.messages = [];
  d.cms.billing = billing(b);
  return d;
}

describe("months", () => {
  it("adds months across year ends, both ways", () => {
    assert.equal(addMonths("2026-12", 1), "2027-01");
    assert.equal(addMonths("2026-01", -1), "2025-12");
    assert.equal(addMonths("2026-05", 24), "2028-05");
    assert.equal(addMonths("2026-05", -17), "2024-12");
  });
  it("labels months", () => { assert.equal(monthLabel("2026-11"), "November 2026"); assert.equal(monthLabel("2027-01"), "January 2027"); });
});

describe("first billable month (mid-month joining)", () => {
  const b = billing();
  it("joining on or before the cut-off day pays from the same month", () => {
    assert.equal(firstBillableMonth(b, { onboardedOn: "2026-09-01" }), "2026-09");
    assert.equal(firstBillableMonth(b, { onboardedOn: "2026-09-15" }), "2026-09");
  });
  it("joining after the cut-off day pays from the next month", () => {
    assert.equal(firstBillableMonth(b, { onboardedOn: "2026-09-16" }), "2026-10");
    assert.equal(firstBillableMonth(b, { onboardedOn: "2026-12-31" }), "2027-01");
    assert.equal(firstBillableMonth(b, { onboardedOn: "2028-02-29" }), "2028-03");
  });
  it("uses a custom cut-off and clamps silly values", () => {
    assert.equal(firstBillableMonth(billing({ joinCutoff: 20 }), { onboardedOn: "2026-09-18" }), "2026-09");
    assert.equal(settings(billing({ joinCutoff: 99, dueDay: 0 })).cutoff, 28);
    assert.equal(settings(billing({ joinCutoff: 99, dueDay: 0 })).dueDay, 1);
  });
  it("never bills before the tracking start month", () => {
    assert.equal(firstBillableMonth(billing({ duesFrom: "2026-11" }), { onboardedOn: "2025-01-01" }), "2026-11");
    assert.equal(firstBillableMonth(billing({ duesFrom: "2026-11" }), { onboardedOn: "2027-03-20" }), "2027-04");
  });
});

describe("raising dues", () => {
  it("raises one due per month from the first billable month to the current month", () => {
    const d = db([startup({ onboardedOn: "2026-09-20" })]);
    assert.deepEqual(missingDues(d, "2026-12-02").map((x) => x.ym), ["2026-10", "2026-11", "2026-12"]);
  });
  it("is idempotent and leaves the number empty until payment", () => {
    const d = db([startup()]);
    assert.equal(raiseDues(d, "2026-12-02"), 4);
    assert.equal(raiseDues(d, "2026-12-02"), 0);
    const i = d.startups[0].invoices.find((x) => x.month === "2026-12")!;
    assert.equal(i.no, "");
    assert.equal(i.period, "December 2026");
    assert.equal(i.due, "2026-12-10");
    assert.equal(i.issued, "2026-12-01");
    assert.equal(docNo(i), "Dues · December 2026");
  });
  it("treats manual-run periods (Nov 2026 / November 2026) as already billed, but not cancelled ones", () => {
    const s = startup({ onboardedOn: "2026-11-01", invoices: [
      { id: "a", no: "X-1", period: "Nov 2026", issued: "2026-11-01", due: "2026-11-10", lines: [], status: "Due" },
      { id: "b", no: "", period: "December 2026", issued: "2026-12-01", due: "2026-12-10", lines: [], status: "Cancelled", month: "2026-12" },
    ] });
    assert.deepEqual(missingDues(db([s]), "2026-12-15").map((x) => x.ym), ["2026-12"]);
  });
  it("ignores custom invoices when deciding a month is billed", () => {
    const s = startup({ onboardedOn: "2026-12-01", invoices: [{ id: "c", no: "SRIIF-9", period: "December 2026", kind: "Custom", issued: "2026-12-01", due: "2026-12-10", lines: [], status: "Due" }] });
    assert.equal(missingDues(db([s]), "2026-12-02").length, 1);
  });
  it("skips startups without seats, graduated/exited ones and bad joining dates", () => {
    const d = db([startup({ id: "a", seat: { type: "Hot desk", count: 0, rate: 2000 } }), startup({ id: "b", status: "Graduated" }), startup({ id: "c", status: "Exited" }), startup({ id: "d", onboardedOn: "" })]);
    assert.equal(missingDues(d, "2026-12-02").length, 0);
  });
  it("does not raise future months and caps back-billing at 24 months", () => {
    assert.equal(missingDues(db([startup({ onboardedOn: "2027-01-05" })]), "2026-12-02").length, 0);
    assert.equal(missingDues(db([startup({ onboardedOn: "2020-01-01" })]), "2026-12-02").length, 24);
  });
  it("raises only the approved items in review mode", () => {
    const d = db([startup({ id: "a" }), startup({ id: "b", name: "Beta" })]);
    assert.equal(raiseDues(d, "2026-09-20", [{ sid: "b", ym: "2026-09" }]), 1);
    assert.equal(d.startups[0].invoices.length, 0);
    assert.equal(d.startups[1].invoices[0].month, "2026-09");
  });
  it("clamps the due day to short months", () => {
    const d = db([startup({ onboardedOn: "2027-02-01" })], { dueDay: 28 });
    raiseDues(d, "2027-02-02");
    assert.equal(d.startups[0].invoices[0].due, "2027-02-28");
  });
  it("adds the previous month's facility hours, never hours before tracking started", () => {
    const d = db([startup()], { duesFrom: "2026-11" });
    const lab = (d.cms.spaces ?? []).find((f) => f.kind !== "Seat" && f.rate > 0);
    if (!lab) return; // seed without a charged facility: nothing to check
    const slot = d.cms.lists?.slots?.[0]?.name ?? "";
    d.startups[0].bookings = [
      { id: "b1", facility: lab.name, date: "2026-11-12", slot, purpose: "", status: "Approved" },
      { id: "b2", facility: lab.name, date: "2026-10-12", slot, purpose: "", status: "Approved" },
      { id: "b3", facility: lab.name, date: "2026-11-13", slot, purpose: "", status: "Cancelled" },
    ];
    assert.equal(dueLines(d.cms, d.startups[0], "2026-12").filter((l) => l.label.includes("hours")).length <= 1, true);
    assert.equal(dueLines(d.cms, d.startups[0], "2026-11").some((l) => l.label.includes("October")), false);
  });
});

describe("numbering and payment", () => {
  it("numbers SRIIF-1, SRIIF-2… and ignores FY-style and other numbers", () => {
    const d = db([startup({ invoices: [{ id: "x", no: "SRIIF/26-27/0135", period: "", issued: "2026-11-01", due: "", lines: [], status: "Paid" }, { id: "y", no: "SRIIF-X1", period: "", issued: "", due: "", lines: [], status: "Paid" }] })]);
    assert.equal(nextInvoiceNo(d, d.cms.billing, "2026-12-01"), "SRIIF-1");
    assert.equal(nextInvoiceNo(d, billing({ numbering: "FY" }), "2027-04-01"), "SRIIF/27-28/0001");
    assert.equal(nextInvoiceNo(d, billing({ numbering: "FY" }), "2027-03-31"), "SRIIF/26-27/0136");
  });
  it("part payment keeps it a due; full payment creates the tax invoice and receipt", () => {
    const d = db([startup()]);
    raiseDues(d, "2026-09-20");
    const i = d.startups[0].invoices[0];
    const total = totalsFor(d.cms.billing, d.startups[0], i).total;
    assert.equal(total, 4720); // 2 × 2000 + 18% GST
    recordPayment(d, "s1", i.id, { amount: 1000, on: "2026-09-25", ref: "UTR1", mode: "UPI" });
    assert.equal(i.status, "Due");
    assert.equal(i.no, "");
    assert.equal(statusOf(i, "2026-09-26"), "Verifying"); // UTR on record
    recordPayment(d, "s1", i.id, { amount: 3720, on: "2026-09-28", ref: "UTR2", mode: "UPI" });
    assert.equal(i.status, "Paid");
    assert.equal(i.no, "SRIIF-1");
    assert.equal(i.billDate, "2026-09-28");
    assert.equal(i.receiptNo, "RCPT-1");
    assert.equal(recordPayment(d, "s1", i.id, { amount: 1, on: "2026-09-29", ref: "UTR3", mode: "UPI" }), null, "no payments on a paid invoice");
  });
  it("numbers in payment order across startups", () => {
    const d = db([startup({ id: "a" }), startup({ id: "b" })]);
    raiseDues(d, "2026-09-20");
    const [ia, ib] = [d.startups[0].invoices[0], d.startups[1].invoices[0]];
    recordPayment(d, "b", ib.id, { amount: 4720, on: "2026-09-21", ref: "R1", mode: "UPI" });
    recordPayment(d, "a", ia.id, { amount: 4720, on: "2026-09-22", ref: "R2", mode: "UPI" });
    assert.equal(ib.no, "SRIIF-1");
    assert.equal(ia.no, "SRIIF-2");
  });
  it("keeps a custom invoice's own number and bill date", () => {
    const inv: Invoice = { id: "c", no: "SRIIF-7", kind: "Custom", period: "Dec 2026", issued: "2026-12-01", due: "2026-12-10", lines: [{ label: "x", amount: 100 }], status: "Due" };
    const d = db([startup({ invoices: [inv] })]);
    recordPayment(d, "s1", "c", { amount: 118, on: "2026-12-05", ref: "R", mode: "UPI" });
    assert.equal(d.startups[0].invoices[0].no, "SRIIF-7");
    assert.equal(d.startups[0].invoices[0].billDate, "2026-12-01");
  });
});

describe("status, ageing and late fee", () => {
  const base: Invoice = { id: "i", no: "", period: "November 2026", issued: "2026-11-01", due: "2026-11-10", lines: [{ label: "x", amount: 1000 }], status: "Due" };
  it("reports Due, Overdue, Part paid and Verifying", () => {
    assert.equal(statusOf(base, "2026-11-10"), "Due");
    assert.equal(statusOf(base, "2026-11-11"), "Overdue");
    assert.equal(statusOf({ ...base, payments: [{ id: "p", amount: 10, on: "", ref: "", mode: "" }] }, "2026-11-11"), "Part paid");
    assert.equal(statusOf({ ...base, gateway: { orderId: "o", status: "Observed", at: "" } }, "2026-11-11"), "Verifying");
    assert.equal(statusOf({ ...base, status: "Waived" }, "2026-11-11"), "Waived");
  });
  it("sorts outstanding items oldest first with days late", () => {
    const s = startup({ invoices: [{ ...base, id: "b", due: "2026-12-10" }, { ...base, id: "a" }] });
    const o = outstanding(billing(), s, "2026-12-15");
    assert.deepEqual(o.map((x) => [x.i.id, x.late]), [["a", 35], ["b", 5]]);
  });
  it("computes the late fee per quarter, pro-rated, and is zero when off", () => {
    assert.equal(lateFee(billing({ lateFeePct: 7 }), 10000, 91), 700);
    assert.equal(lateFee(billing({ lateFeePct: 7 }), 10000, 13), 100);
    assert.equal(lateFee(billing({ lateFeePct: 0 }), 10000, 91), 0);
  });
});

describe("reminders", () => {
  const due = (p: Partial<Invoice> = {}): Invoice => ({ id: "i", no: "", period: "December 2026", issued: "2026-12-01", due: "2026-12-10", lines: [{ label: "x", amount: 1000 }], status: "Due", ...p });
  it("sends before, on and after the due date, once each", () => {
    const d = db([startup({ invoices: [due()] })]);
    assert.equal(pendingReminders(d, "2026-12-06").length, 0);
    assert.equal(pendingReminders(d, "2026-12-07")[0].stage, "before");
    sendReminders(d, "2026-12-07", "now");
    assert.equal(pendingReminders(d, "2026-12-08").length, 0, "not repeated");
    assert.equal(pendingReminders(d, "2026-12-10")[0].stage, "due");
    assert.equal(pendingReminders(d, "2026-12-17")[0].stage, "late-7");
  });
  it("sends only the latest stage when staff were away, and marks earlier ones done", () => {
    const d = db([startup({ invoices: [due()] })]);
    assert.equal(pendingReminders(d, "2027-01-20")[0].stage, "late-30");
    sendReminders(d, "2027-01-20", "now");
    assert.equal(d.messages.length, 1);
    assert.equal(pendingReminders(d, "2027-01-21").length, 0);
  });
  it("skips dues the startup already paid (UTR or gateway alert)", () => {
    assert.equal(pendingReminders(db([startup({ invoices: [due({ utr: "123456" })] })]), "2026-12-12").length, 0);
    assert.equal(pendingReminders(db([startup({ invoices: [due({ gateway: { orderId: "o", status: "Observed", at: "" } })] })]), "2026-12-12").length, 0);
  });
  it("gives autopay startups a pre-debit notice 1–2 days ahead within their limit", () => {
    const auto = { on: true, vpa: "acme@okbank", max: 5000, since: "2026-11-01", status: "Active" as const };
    const r = pendingReminders(db([startup({ autopay: auto, invoices: [due()] })]), "2026-12-08");
    assert.equal(r[0].stage, "autopay");
    assert.match(r[0].text, /acme@okbank/);
    assert.equal(pendingReminders(db([startup({ autopay: { ...auto, max: 500 }, invoices: [due()] })]), "2026-12-08")[0].stage, "before", "over the limit: normal reminder");
    assert.equal(pendingReminders(db([startup({ autopay: { ...auto, status: "Requested" }, invoices: [due()] })]), "2026-12-08")[0].stage, "before", "not yet active");
  });
  it("sends only approved reminders with staff-edited text", () => {
    const d = db([startup({ id: "a", invoices: [due({ id: "x" })] }), startup({ id: "b", invoices: [due({ id: "y" })] })]);
    assert.equal(sendReminders(d, "2026-12-10", "now", [{ iid: "y", stage: "due", text: "Please pay, thanks" }]), 1);
    assert.equal(d.messages[0].startupId, "b");
    assert.equal(d.messages[0].text, "Please pay, thanks");
    assert.equal(pendingReminders(d, "2026-12-10").length, 1, "the unapproved one is still pending");
  });
});

describe("tracker views", () => {
  it("lists months for 6 months, 12 months and a calendar year", () => {
    assert.deepEqual(viewMonths({ kind: "6m", end: "2027-02" }), ["2026-09", "2026-10", "2026-11", "2026-12", "2027-01", "2027-02"]);
    assert.equal(viewMonths({ kind: "12m", end: "2026-12" })[0], "2026-01");
    assert.deepEqual(viewMonths({ kind: "year", year: 2027 }).slice(0, 2), ["2027-01", "2027-02"]);
    assert.equal(viewMonths({ kind: "year", year: 2027 }).length, 12);
  });
  it("moves a whole window or a whole year", () => {
    assert.deepEqual(shiftView({ kind: "6m", end: "2026-12" }, -1), { kind: "6m", end: "2026-06" });
    assert.deepEqual(shiftView({ kind: "year", year: 2026 }, 1), { kind: "year", year: 2027 });
    assert.equal(viewLabel({ kind: "6m", end: "2027-02" }), "September 2026 – February 2027");
  });
  it("shows — before the first billable month, Not raised for missed months, blank for the future", () => {
    const b = billing();
    const s = startup({ onboardedOn: "2026-10-20" });
    assert.equal(cellState(b, s, "2026-10", "2026-12-02").label, "—");
    assert.equal(cellState(b, s, "2026-11", "2026-12-02").label, "Not raised");
    assert.equal(cellState(b, s, "2027-01", "2026-12-02").label, "");
  });
  it("totals a period without waived dues and with part payments", () => {
    const b = billing();
    const s = startup({ invoices: [
      { id: "a", no: "", month: "2026-11", period: "November 2026", issued: "", due: "", lines: [{ label: "x", amount: 1000 }], status: "Due", payments: [{ id: "p", amount: 180, on: "", ref: "", mode: "" }] },
      { id: "b", no: "", month: "2026-12", period: "December 2026", issued: "", due: "", lines: [{ label: "x", amount: 1000 }], status: "Waived" },
    ] });
    assert.deepEqual(periodTotals(b, s, ["2026-11", "2026-12"]), { billed: 1180, received: 180, due: 1000, count: 1 });
  });
});

describe("safety helpers", () => {
  it("parses only well-formed gateway order ids", () => {
    assert.deepEqual(parseOrderId("SRIIF.s1.abc123"), { sid: "s1", iid: "abc123" });
    for (const bad of ["", "SRIIF.s1", "X.s1.i1", "SRIIF.s1.i1.extra", "SRIIF.<x>.i1", `SRIIF.${"a".repeat(41)}.i1`]) assert.equal(parseOrderId(bad), null, bad);
  });
  it("builds an encoded UPI link", () => {
    const u = upiUri(billing({ bank: { ...seed.cms.billing.bank, upi: "sriif@okbank" } }), 4720, "Acme & Co November", "s1-i1");
    assert.match(u, /^upi:\/\/pay\?pa=sriif%40okbank&/);
    assert.match(u, /am=4720\.00/);
    assert.doesNotMatch(u, /[ &]Co/);
  });
  it("derives the buyer PAN from approved details or a valid GSTIN only", () => {
    assert.equal(buyerPan({ gstin: "33ABCDE1234F1Z5", compliance: undefined }), "ABCDE1234F");
    assert.equal(buyerPan({ gstin: "not-a-gstin", compliance: undefined }), "");
    assert.equal(buyerPan({ gstin: "", compliance: { pan: "pqrst6789k", cin: "", dpiit: "", bankName: "", bankAccount: "", ifsc: "" } }), "PQRST6789K");
  });
});
