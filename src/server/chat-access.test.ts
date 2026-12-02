// Group chat access: who can read, post, edit and manage groups. Run: npm test
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { seed } from "@/lib/seed";
import type { DB, Message, User } from "@/lib/types";
import { apply, scope } from "./sync";

const base = (): DB => {
  const d = structuredClone(seed);
  d.channels = [
    { id: "g1", name: "Cohort", desc: "", kind: "group", members: ["s1", "s2"], createdBy: "Lakshmi", createdAt: "2026-11-01", pinned: [] },
    { id: "g2", name: "News", desc: "", kind: "announcement", members: ["s1"], createdBy: "Lakshmi", createdAt: "2026-11-01", pinned: [] },
    { id: "g3", name: "Private", desc: "", kind: "group", members: ["s3"], createdBy: "Lakshmi", createdAt: "2026-11-01", pinned: [] },
  ];
  d.messages = [
    { id: "m1", channelId: "g1", by: "Lakshmi", role: "admin", text: "Welcome", at: "2026-12-03 10:00", read: false, extra: { poll: { q: "Day?", options: [{ text: "Tue", votes: [] }, { text: "Thu", votes: [] }] } } },
    { id: "m3", channelId: "g3", by: "Lakshmi", role: "admin", text: "Secret", at: "2026-12-03 10:00", read: false },
    { id: "m4", channelId: "g1", by: "Lakshmi", role: "admin", text: "Anon", at: "2026-12-03 10:00", read: false, extra: { poll: { q: "?", anonymous: true, options: [{ text: "A", votes: ["Karthik N"] }, { text: "B", votes: [] }] } } },
  ];
  return d;
};
const userOf = (d: DB, sid: string): User => d.users.find((u) => u.role === "startup" && u.startupId === sid)!;
const edit = (d: DB, fn: (x: DB) => void) => { const n = structuredClone(d); fn(n); return n; };
const msg = (p: Partial<Message>): Message => ({ id: "n1", by: "x", role: "startup", text: "hi", at: "", read: false, ...p });

describe("group chat: reading", () => {
  it("a startup sees only groups it belongs to and their messages", () => {
    const d = base(), v = scope(d, userOf(d, "s1"));
    assert.deepEqual(v.channels.map((c) => c.id).sort(), ["g1", "g2"]);
    assert.ok(!v.messages.some((m) => m.channelId === "g3"));
  });
  it("hides other voters in anonymous polls but keeps their counts", () => {
    const d = base(), v = scope(d, userOf(d, "s1"));
    const votes = v.messages.find((m) => m.id === "m4")!.extra!.poll!.options[0].votes;
    assert.equal(votes.length, 1);
    assert.ok(!votes.includes("Karthik N"));
  });
});

describe("group chat: posting and changing", () => {
  it("members post in a group; not in a group they are not in, nor in an announcement group", () => {
    const d = base(), u = userOf(d, "s1");
    const n = edit(d, (x) => { x.messages.push(msg({ id: "a", channelId: "g1" }), msg({ id: "b", channelId: "g3" }), msg({ id: "c", channelId: "g2" })); });
    const out = apply(d, scope(d, u), { ...scope(d, u), messages: [...scope(d, u).messages, ...n.messages.filter((m) => ["a", "b", "c"].includes(m.id))] }, u, "2026-12-03 10:05");
    assert.ok(out.messages.some((m) => m.id === "a" && m.by === u.name && m.channelId === "g1"));
    assert.ok(!out.messages.some((m) => m.id === "b" || m.id === "c"));
  });
  it("a startup cannot create, rename or join groups", () => {
    const d = base(), u = userOf(d, "s3"), v = scope(d, u);
    const n = edit(v, (x) => { x.channels.push({ ...x.channels[0], id: "evil", name: "Mine" }); x.channels[0].name = "Hacked"; x.channels[0].members.push("s1"); });
    const out = apply(d, v, n, u, "now");
    assert.ok(!out.channels.some((c) => c.id === "evil"));
    assert.equal(out.channels.find((c) => c.id === "g3")!.name, "Private");
    assert.deepEqual(out.channels.find((c) => c.id === "g3")!.members, ["s3"]);
  });
  it("votes only for itself, cannot change text or others' votes", () => {
    const d = base(), u = userOf(d, "s1"), v = scope(d, u);
    const n = edit(v, (x) => { const m = x.messages.find((y) => y.id === "m1")!; m.text = "changed"; m.extra!.poll!.options[0].votes = [u.name, "Someone else"]; });
    const out = apply(d, v, n, u, "2026-12-03 10:05");
    const m = out.messages.find((y) => y.id === "m1")!;
    assert.equal(m.text, "Welcome");
    assert.deepEqual(m.extra!.poll!.options[0].votes, [u.name]);
  });
  it("edits and deletes its own message only within 15 minutes", () => {
    const d = base(), u = userOf(d, "s1");
    d.messages.push(msg({ id: "own", channelId: "g1", by: u.name, at: "2026-12-03 10:00" }));
    const v = scope(d, u);
    const early = apply(d, v, edit(v, (x) => { x.messages.find((m) => m.id === "own")!.text = "fixed"; }), u, "2026-12-03 10:10");
    assert.equal(early.messages.find((m) => m.id === "own")!.text, "fixed");
    const late = apply(d, v, edit(v, (x) => { x.messages.find((m) => m.id === "own")!.extra = { deleted: true }; }), u, "2026-12-03 10:30");
    assert.equal(late.messages.find((m) => m.id === "own")!.text, "hi");
    const notMine = apply(d, v, edit(v, (x) => { x.messages.find((m) => m.id === "m1")!.extra = { deleted: true }; }), u, "2026-12-03 10:01");
    assert.equal(notMine.messages.find((m) => m.id === "m1")!.text, "Welcome");
  });
  it("marks seen only under its own name", () => {
    const d = base(), u = userOf(d, "s1"), v = scope(d, u);
    const out = apply(d, v, edit(v, (x) => { x.messages.find((m) => m.id === "m1")!.extra!.seenBy = { [u.name]: "x", Fake: "x" }; }), u, "2026-12-03 10:05");
    assert.deepEqual(Object.keys(out.messages.find((m) => m.id === "m1")!.extra!.seenBy!), [u.name]);
  });
  it("admins create groups and post anywhere", () => {
    const d = base(), admin = d.users.find((u) => u.role === "admin")!;
    const n = edit(d, (x) => { x.channels.push({ id: "g9", name: "New", desc: "", kind: "group", members: ["s2"], createdBy: admin.name, createdAt: "2026-12-03", pinned: [] }); x.messages.push(msg({ id: "z", channelId: "g9", by: admin.name, role: "admin" })); });
    const out = apply(d, d, n, admin, "now");
    assert.ok(out.channels.some((c) => c.id === "g9"));
    assert.ok(out.messages.some((m) => m.id === "z"));
  });
});
