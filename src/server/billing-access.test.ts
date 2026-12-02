// Access rules for billing: what accounts staff and startups can see and change, and webhook verification.
// Run: npm test
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { describe, it } from "node:test";
import { seed } from "@/lib/seed";
import type { DB, Invoice, User } from "@/lib/types";
import { apply, scope } from "./sync";
import { checkDelivery, eventKind } from "./youpi";

const base = (): DB => {
  const d = structuredClone(seed);
  const s = d.startups[0];
  s.pitch = { problem: "secret", solution: "", market: "", model: "", traction: "", ask: "", video: "" };
  s.compliance = { pan: "ABCDE1234F", cin: "U1", dpiit: "D1", bankName: "Bank", bankAccount: "000111222", ifsc: "BANK0001" };
  s.invoices = [
    { id: "due1", no: "", month: "2026-12", period: "December 2026", issued: "2026-12-01", due: "2026-12-10", lines: [{ label: "Seat", amount: 2000 }], status: "Due" },
    { id: "paid1", no: "SRIIF-1", period: "November 2026", issued: "2026-11-01", due: "2026-11-10", lines: [{ label: "Seat", amount: 2000 }], status: "Paid", paidOn: "2026-11-05", receiptNo: "RCPT-1" },
  ];
  return d;
};
const accountant: User = { id: "u-ac1", name: "Ravi", email: "accounts@sriif.in", phone: "", role: "accountant", designation: "Accounts", active: true };
const startupUser = (d: DB): User => d.users.find((u) => u.role === "startup" && u.startupId === d.startups[0].id)!;
const edit = (d: DB, fn: (x: DB) => void) => { const n = structuredClone(d); fn(n); return n; };

describe("accounts login: what it sees", () => {
  const d = base();
  const v = scope(d, accountant);
  const s = v.startups[0];
  it("sees invoices, contact and tax details needed for billing", () => {
    assert.equal(s.invoices.length, 2);
    assert.equal(s.name, d.startups[0].name);
    assert.equal(s.compliance?.pan, "ABCDE1234F");
  });
  it("does not see pitch, cap table, documents, founders, funding or bank details", () => {
    assert.equal(s.pitch, undefined);
    assert.deepEqual(s.docs, []);
    assert.deepEqual(s.founders, []);
    assert.deepEqual(s.holdings, []);
    assert.deepEqual(s.funding, []);
    assert.equal(s.compliance?.bankAccount, "");
    assert.equal(s.compliance?.cin, "");
  });
  it("does not see tickets, inquiries, requests, the audit log or other users' contact details", () => {
    assert.deepEqual(v.tickets, []);
    assert.deepEqual(v.inquiries, []);
    assert.deepEqual(v.requests, []);
    assert.deepEqual(v.audit, []);
    assert.ok(v.users.filter((u) => u.id !== accountant.id).every((u) => u.email === "" && u.phone === ""));
  });
});

describe("accounts login: what it can change", () => {
  it("can record a payment on a due and raise a new invoice", () => {
    const d = base();
    const n = edit(d, (x) => {
      const i = x.startups[0].invoices[0];
      i.status = "Paid"; i.no = "SRIIF-2"; i.paidOn = "2026-12-05";
      x.startups[0].invoices.push({ id: "new", no: "", period: "Jan 2027", issued: "2027-01-01", due: "2027-01-10", lines: [], status: "Due" } as Invoice);
    });
    const out = apply(d, d, n, accountant, "2026-12-05 10:00");
    assert.equal(out.startups[0].invoices.find((i) => i.id === "due1")!.status, "Paid");
    assert.ok(out.startups[0].invoices.some((i) => i.id === "new"));
  });
  it("cannot change a paid invoice or delete any invoice", () => {
    const d = base();
    const n = edit(d, (x) => { x.startups[0].invoices = x.startups[0].invoices.filter((i) => i.id !== "due1"); x.startups[0].invoices[0].lines[0].amount = 1; });
    const out = apply(d, d, n, accountant, "now");
    assert.equal(out.startups[0].invoices.length, 2);
    assert.equal(out.startups[0].invoices.find((i) => i.id === "paid1")!.lines[0].amount, 2000);
  });
  it("cannot edit startup profile fields, users or website content", () => {
    const d = base();
    const n = edit(d, (x) => { x.startups[0].name = "Hacked"; x.startups[0].gstin = "X"; x.users.push({ ...accountant, id: "evil", role: "admin", email: "evil@x.in" }); x.cms.slides = []; });
    const out = apply(d, d, n, accountant, "now");
    assert.equal(out.startups[0].name, d.startups[0].name);
    assert.equal(out.startups[0].gstin, d.startups[0].gstin);
    assert.ok(!out.users.some((u) => u.id === "evil"));
    assert.equal(out.cms.slides.length, d.cms.slides.length);
  });
  it("can change billing settings; reminders are always sent under its own name", () => {
    const d = base();
    const n = edit(d, (x) => { x.cms.billing.dueDay = 5; x.messages.push({ id: "m1", startupId: x.startups[0].id, by: "Admin Boss", role: "admin", text: "Pay", at: "", read: true }); });
    const out = apply(d, d, n, accountant, "now");
    assert.equal(out.cms.billing.dueDay, 5);
    const m = out.messages.find((x) => x.id === "m1")!;
    assert.equal(m.by, "Ravi");
    assert.equal(m.read, false);
  });
});

describe("startup: payments and autopay", () => {
  it("can submit a UTR but cannot mark itself paid or change amounts", () => {
    const d = base();
    const u = startupUser(d);
    const n = edit(d, (x) => { const i = x.startups[0].invoices[0]; i.utr = "123456789012"; i.status = "Paid"; i.lines[0].amount = 1; });
    const out = apply(d, d, n, u, "now");
    const i = out.startups[0].invoices.find((x) => x.id === "due1")!;
    assert.equal(i.utr, "123456789012");
    assert.equal(i.status, "Due");
    assert.equal(i.lines[0].amount, 2000);
  });
  it("sets up autopay as Requested only; it cannot activate itself", () => {
    const d = base();
    const n = edit(d, (x) => { x.startups[0].autopay = { on: true, vpa: "acme@okbank", max: 5000, since: "2000-01-01", status: "Active" }; });
    const out = apply(d, d, n, startupUser(d), "2026-12-02 09:00");
    assert.deepEqual(out.startups[0].autopay, { on: true, vpa: "acme@okbank", max: 5000, since: "2026-12-02", status: "Requested", note: undefined });
  });
  it("rejects a bad UPI ID or limit, and can switch autopay off", () => {
    const d = base();
    const bad = apply(d, d, edit(d, (x) => { x.startups[0].autopay = { on: true, vpa: "<script>", max: 5000, since: "", status: "Requested" }; }), startupUser(d), "now");
    assert.equal(bad.startups[0].autopay, undefined);
    const huge = apply(d, d, edit(d, (x) => { x.startups[0].autopay = { on: true, vpa: "ab@ok", max: 1e9, since: "", status: "Requested" }; }), startupUser(d), "now");
    assert.equal(huge.startups[0].autopay?.max, 100000);
    const on = structuredClone(d); on.startups[0].autopay = { on: true, vpa: "ab@ok", max: 5000, since: "2026-11-01", status: "Active" };
    const off = apply(on, on, edit(on, (x) => { x.startups[0].autopay = { ...x.startups[0].autopay!, on: false }; }), startupUser(on), "now");
    assert.equal(off.startups[0].autopay?.status, "Off");
  });
  it("only sees its own invoices", () => {
    const d = base();
    const v = scope(d, startupUser(d));
    assert.ok(v.startups.filter((s) => s.id !== d.startups[0].id).every((s) => s.invoices.length === 0));
  });
});

describe("modular charges: who can change them", () => {
  it("accounts staff can add a startup's add-on; bad values are dropped", () => {
    const d = base();
    const n = edit(d, (x) => { x.startups[0].charges = [
      { id: "a1", chargeId: "ch-net", qty: 2, start: "2026-12-01" },
      { id: "a2", chargeId: "ch-mem", qty: -1, start: "2026-12-01" },
      { id: "a3", chargeId: "ch-dep", qty: 1, start: "not-a-date" },
      { id: "a4", chargeId: "ch-net", qty: 1, start: "2026-12-10", end: "2026-11-01" },
    ]; });
    const out = apply(d, d, n, accountant, "now");
    assert.deepEqual(out.startups[0].charges?.map((c) => c.id), ["a1"]);
  });
  it("a startup cannot change its own charges or seat history", () => {
    const d = base();
    const n = edit(d, (x) => { x.startups[0].charges = [{ id: "free", chargeId: "ch-net", qty: 1, rate: 0, start: "2026-12-01" }]; x.startups[0].seatLog = [{ from: "2026-01-01", type: "Hot desk", count: 0, rate: 0 }]; x.startups[0].seat = { type: "Cabin", count: 9, rate: 0 }; });
    const out = apply(d, d, n, startupUser(d), "now");
    assert.equal(out.startups[0].charges, d.startups[0].charges);
    assert.equal(out.startups[0].seatLog, d.startups[0].seatLog);
    assert.deepEqual(out.startups[0].seat, d.startups[0].seat);
  });
  it("accounts staff cannot change seats (that is Facility control, admin only)", () => {
    const d = base();
    const out = apply(d, d, edit(d, (x) => { x.startups[0].seat = { type: "Cabin", count: 9, rate: 0 }; }), accountant, "now");
    assert.deepEqual(out.startups[0].seat, d.startups[0].seat);
  });
});

describe("payment webhook verification", () => {
  const secret = "x".repeat(40);
  const raw = JSON.stringify({ event: "RECONCILED", orderId: "SRIIF.s1.i1" });
  const ts = String(Date.now());
  const sig = (s: string, t: string, body: string) => "sha256=" + createHmac("sha256", s).update(`${t}.${body}`).digest("hex");
  it("accepts a correctly signed, fresh delivery", () => assert.equal(checkDelivery(secret, raw, ts, sig(secret, ts, raw)), ""));
  it("rejects a wrong secret, a changed body, a changed timestamp or a malformed header", () => {
    assert.equal(checkDelivery(secret, raw, ts, sig("y".repeat(40), ts, raw)), "Invalid signature.");
    assert.equal(checkDelivery(secret, raw.replace("i1", "i2"), ts, sig(secret, ts, raw)), "Invalid signature.");
    assert.equal(checkDelivery(secret, raw, String(Number(ts) + 1), sig(secret, ts, raw)), "Invalid signature.");
    assert.equal(checkDelivery(secret, raw, ts, "sha256=zz"), "Invalid signature.");
    assert.equal(checkDelivery(secret, raw, "abc", sig(secret, "abc", raw)), "Invalid signature.");
  });
  it("rejects replays older than 2 hours", () => {
    const old = String(Date.now() - 3 * 3600_000);
    assert.equal(checkDelivery(secret, raw, old, sig(secret, old, raw)), "Stale delivery.");
  });
  it("marks paid only for reconciled UPI payments", () => {
    assert.equal(eventKind({ event: "RECONCILED", settlementState: "RECONCILED", method: "UPI" }), "reconciled");
    assert.equal(eventKind({ event: "RECONCILED", settlementState: "NOT_RECONCILED", method: "UPI" }), "ignore");
    assert.equal(eventKind({ event: "RECONCILED", settlementState: "RECONCILED", method: "COD" }), "ignore");
    assert.equal(eventKind({ event: "SUCCESS" }), "ignore");
    assert.equal(eventKind({ event: "OBSERVED_SUCCESS" }), "observed");
  });
});
