// Forms & events rules. Run: npm test
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { autoJobs, cleanDef, CORE, placement, summarize, template, ticketTotal, validate, visible, type FormDef, type Registration } from "./forms";

const def = (p: Partial<FormDef> = {}): FormDef => ({ ...cleanDef({ ...template("workshop"), status: "Open", ...p }), id: "f1", createdBy: "", createdAt: "", updatedAt: "", views: 0, starts: 0, short: "abc", sent: {}, clicks: {} });
const reg = (p: Partial<Registration> = {}): Registration => ({ id: "r" + Math.random(), formId: "f1", answers: {}, name: "A", email: "a@x.in", phone: "", qty: 1, amount: 0, payStatus: "Free", status: "Confirmed", code: "c", at: "2026-12-03 10:00", ...p });

describe("answers", () => {
  const d = def();
  it("requires required fields and checks formats", () => {
    const { errors } = validate(d, { [CORE.name]: "", [CORE.email]: "not-an-email" });
    assert.ok(errors[CORE.name]);
    assert.ok(errors[CORE.email]);
  });
  it("keeps only known, visible fields and trims text", () => {
    const { answers, errors } = validate(d, { [CORE.name]: "  Asha  ", [CORE.email]: "asha@x.in", "q-college": "SRIHER", hacker: "<script>" });
    assert.deepEqual(errors, {});
    assert.equal(answers[CORE.name], "Asha");
    assert.equal(answers.hacker, undefined);
  });
  it("shows a conditional field only when its rule matches", () => {
    const f = d.sections[0].fields.find((x) => x.id === "q-id")!;
    assert.equal(visible(f, { __ticket: "t-std" }), false);
    assert.equal(visible(f, { __ticket: "t-student" }), true);
  });
  it("rejects choices that are not options, and checks number limits", () => {
    const h = def(template("hackathon"));
    const { errors } = validate(h, { [CORE.name]: "A", [CORE.email]: "a@x.in", "q-team": "T", "q-size": 9, "q-track": "Crypto", "q-idea": "x", "q-consent": true });
    assert.ok(errors["q-size"]);
    assert.ok(errors["q-track"]);
  });
  it("needs the consent box ticked", () => {
    const h = def(template("hackathon"));
    assert.ok(validate(h, { "q-consent": false }).errors["q-consent"]);
  });
});

describe("tickets, capacity and waitlist", () => {
  it("charges price × qty + GST", () => assert.equal(ticketTotal({ id: "t", name: "", price: 500, gst: 18, qty: 0 }, 2), 1180));
  it("confirms until full, then waitlists (or refuses without a waitlist)", () => {
    const d = def({ rules: { capacity: 2, waitlist: true, onePerEmail: true, deadline: "", approval: false } });
    const regs = [reg({ ticketId: "t-std" }), reg({ ticketId: "t-std", email: "b@x.in" })];
    const p = placement(d, regs, "c@x.in", "t-std", 1, "2026-12-03");
    assert.ok(p.ok && p.status === "Waitlist");
    const noWait = def({ rules: { capacity: 2, waitlist: false, onePerEmail: true, deadline: "", approval: false } });
    assert.equal(placement(noWait, regs, "c@x.in", "t-std", 1, "2026-12-03").ok, false);
  });
  it("cancelled registrations free their seats", () => {
    const d = def({ rules: { capacity: 1, waitlist: false, onePerEmail: true, deadline: "", approval: false } });
    assert.ok(placement(d, [reg({ status: "Cancelled" })], "c@x.in", "t-std", 1, "2026-12-03").ok);
  });
  it("respects per-ticket quantity", () => {
    const d = def();
    const full = Array.from({ length: 20 }, (_, i) => reg({ ticketId: "t-student", email: `s${i}@x.in` }));
    const p = placement(d, full, "new@x.in", "t-student", 1, "2026-12-03");
    assert.ok(p.ok && p.status === "Waitlist");
  });
  it("blocks duplicate emails, closed forms, past deadlines and a missing ticket", () => {
    const d = def({ rules: { capacity: 0, waitlist: false, onePerEmail: true, deadline: "2026-12-01", approval: false } });
    assert.equal(placement(def(), [reg({ email: "A@x.in" })], "a@x.in", "t-std", 1, "2026-12-03").ok, false);
    assert.equal(placement(d, [], "z@x.in", "t-std", 1, "2026-12-03").ok, false);
    assert.equal(placement(def({ status: "Closed" }), [], "z@x.in", "t-std", 1, "2026-12-03").ok, false);
    assert.equal(placement(def(), [], "z@x.in", undefined, 1, "2026-12-03").ok, false);
  });
  it("sends to approval when the form needs approval", () => {
    const p = placement(def({ rules: { capacity: 0, waitlist: false, onePerEmail: true, deadline: "", approval: true } }), [], "z@x.in", "t-std", 1, "2026-12-03");
    assert.ok(p.ok && p.status === "Pending approval");
  });
});

describe("definitions and analytics", () => {
  it("cleans unsafe builder input", () => {
    const c = cleanDef({ title: "x".repeat(500), cover: "javascript:alert(1)", theme: "red", payment: "bitcoin" as never, sections: [{ id: "s", title: "S", fields: [{ id: "bad id!", type: "evil" as never, label: "" }] }] });
    assert.equal(c.title.length, 200);
    assert.equal(c.cover, "");
    assert.equal(c.theme, "#0B3C6F");
    assert.equal(c.payment, "free");
    assert.equal(c.sections[0].fields[0].type, "short");
    assert.match(c.sections[0].fields[0].id, /^q\d+$/);
  });
  it("summarises choice and rating answers", () => {
    const f = def(template("feedback"));
    const rate = f.sections[0].fields.find((x) => x.id === "q-rate")!;
    const s = summarize(rate, [reg({ answers: { "q-rate": 4 } }), reg({ answers: { "q-rate": 5 } })]);
    assert.equal(s.kind, "number");
    assert.equal(s.kind === "number" && s.avg, 4.5);
  });
});

describe("scheduled and automatic posts", () => {
  const T = { groups: ["g1"], startups: [], allStartups: false, notice: false };
  it("builds publish, reminder and last-call jobs only with somewhere to post", () => {
    const d = def({ status: "Open", event: { ...def().event!, start: "2026-12-20T10:00" }, rules: { capacity: 0, waitlist: false, onePerEmail: true, deadline: "2026-12-18", approval: false } });
    assert.deepEqual(autoJobs({ ...d, auto: { onPublish: true, reminderHours: 24, lastCall: true, targets: { ...T, groups: [] } } }), []);
    const jobs = autoJobs({ ...d, auto: { onPublish: true, reminderHours: 24, lastCall: true, targets: T } });
    assert.deepEqual(jobs.map((j) => j.at), ["", "2026-12-19T10:00", "2026-12-18T09:00"]);
  });
  it("drops bad schedule times and limits reminder choices", () => {
    const c = cleanDef({ schedules: [{ id: "a", at: "tomorrow", text: "", targets: T, label: "" }, { id: "b", at: "2026-12-10T09:00", text: "Hi", targets: T, label: "" }], auto: { onPublish: true, reminderHours: 5, lastCall: false, targets: T } });
    assert.deepEqual(c.schedules.map((j) => j.id), ["b"]);
    assert.equal(c.auto.reminderHours, 0);
  });
});
