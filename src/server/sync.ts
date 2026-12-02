import "server-only";
import { applyAuthorEdit, channelsOf, cleanExtra, hideAnonymous, mergeOwn } from "@/lib/chat";
// Access rules. The browser sends {base, next}: the state it last received and the state after its
// edits. Only the entities that changed between the two are considered, each is checked against the
// user's role, and the allowed changes are applied to the current database state.
import { cleanCustom } from "@/lib/custom";
import type { Booking, DB, DocFile, FundingEntry, Invoice, Message, ProgressReport, Startup, Ticket, User } from "@/lib/types";
import { CHILDREN, type ChildKey } from "./data";

type Obj = Record<string, unknown>;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const byId = <T extends { id: string }>(l: T[]) => new Map(l.map((x) => [x.id, x]));
const clone = <T,>(x: T): T => structuredClone(x);

/** Changes between two lists: added, changed (with base version) and removed ids. */
function diff<T extends { id: string }>(base: T[], next: T[]) {
  const b = byId(base), n = byId(next);
  return {
    added: next.filter((x) => !b.has(x.id)),
    changed: next.filter((x) => b.has(x.id) && !same(b.get(x.id), x)).map((x) => ({ before: b.get(x.id)!, after: x })),
    removed: base.filter((x) => !n.has(x.id)).map((x) => x.id),
  };
}

/** Apply a list diff onto the current list (new items go to the front, matching the app's unshift). */
function applyList<T extends { id: string }>(cur: T[], d: ReturnType<typeof diff<T>>, front = false) {
  let out = cur.filter((x) => !d.removed.includes(x.id));
  out = out.map((x) => d.changed.find((c) => c.after.id === x.id)?.after ?? x);
  const fresh = d.added.filter((a) => !out.some((x) => x.id === a.id));
  return front ? [...fresh, ...out] : [...out, ...fresh];
}

// ── What each role may see ─────────────────────────────────────────────

/** Public mentor directory: name, designation and expertise only (no contact details). */
const publicMentors = (db: DB): User[] => db.users.filter((u) => u.role === "mentor" && u.active).map((u) => ({ id: u.id, name: u.name, email: "", phone: "", role: "mentor", designation: u.designation, expertise: u.expertise, active: true }));
const PUBLIC_CMS = (db: DB) => ({ ...db, users: publicMentors(db), startups: [], tickets: [], requests: [], notices: [], audit: [], messages: [], channels: [], inquiries: [] });
/** Visitors: same content, but facility rates are shared at onboarding, not published. */
const ANON = (db: DB): DB => { const o = PUBLIC_CMS(db); return { ...o, cms: { ...o.cms, spaces: o.cms.spaces?.map((f) => ({ ...f, rate: 0 })) } }; };

/** Other startups as anonymous stubs that only carry facility bookings (needed for slot availability). */
function stub(s: Startup): Startup {
  return {
    id: s.id, name: "Another startup", logo: "", gstin: "", trl: 0, sectors: [], stage: s.stage, program: s.program, cohort: "", onboardedOn: "",
    website: "", linkedin: "", regAddress: "", commAddress: "", email: "", phone: "", oneLiner: "", status: s.status, mentorIds: [],
    seat: { type: "", count: 0, rate: 0 }, equityTaken: false, docs: [], founders: [], holdings: [], shareClasses: "", funding: [], awards: [],
    reports: [], annual: [], meetings: [], invoices: [], memberRequests: [],
    bookings: s.bookings.filter((b) => b.status === "Pending" || b.status === "Approved").map((b) => ({ id: b.id, facility: b.facility, date: b.date, slot: b.slot, purpose: "", status: b.status })),
  };
}

/** What accounts staff see of a startup: billing details only (no pitch, cap table, documents, founders or bank details). */
function billingView(s: Startup): Startup {
  return {
    ...stub(s), name: s.name, logo: s.logo, gstin: s.gstin, program: s.program, cohort: s.cohort, onboardedOn: s.onboardedOn, regAddress: s.regAddress, commAddress: s.commAddress,
    email: s.email, phone: s.phone, status: s.status, seat: s.seat, invoices: s.invoices, autopay: s.autopay, charges: s.charges, seatLog: s.seatLog,
    bookings: s.bookings.filter((b) => b.status === "Approved").map((b) => ({ id: b.id, facility: b.facility, date: b.date, slot: b.slot, purpose: "", status: b.status })),
    compliance: s.compliance ? { pan: s.compliance.pan, cin: "", dpiit: "", bankName: "", bankAccount: "", ifsc: "" } : undefined,
  };
}

export function scope(db: DB, user: User | null): DB {
  if (!user) return ANON(db);
  if (user.role === "admin") return db;
  if (user.role === "accountant") {
    return {
      ...PUBLIC_CMS(db),
      startups: db.startups.map(billingView),
      users: [...publicMentors(db), ...db.users.filter((u) => u.id === user.id || u.role === "admin").map((u) => (u.id === user.id ? u : { id: u.id, name: u.name, email: "", phone: "", role: u.role, designation: u.designation, active: u.active }))],
      messages: db.messages.filter((m) => m.role === "admin" && (m.by === user.name || m.by === "SRIIF Billing")),
    };
  }
  const sid = user.startupId!;
  return {
    ...PUBLIC_CMS(db),
    startups: db.startups.map((s) => (s.id === sid ? s : stub(s))),
    users: [...publicMentors(db), ...db.users.filter((u) => u.startupId === sid || u.role === "admin").map((u) => (u.role === "admin" ? { id: u.id, name: u.name, email: "", phone: "", role: u.role, designation: u.designation, active: u.active } : u))],
    tickets: db.tickets.filter((t) => t.startupId === sid),
    // Own direct thread plus the groups SRIIF added this startup to.
    channels: channelsOf(db, sid),
    messages: db.messages.filter((m) => (!m.channelId && m.startupId === sid) || (!!m.channelId && db.channels.some((c) => c.id === m.channelId && c.members.includes(sid)))).map((m) => hideAnonymous(m, user.name)),
    notices: db.notices,
  };
}

// ── Applying changes ───────────────────────────────────────────────────

/** Fields a startup team may edit on its own profile. Everything else is set by SRIIF. */
/** name and gstin are sensitive: a team's change is queued in `pending` for SRIIF approval. */
const STARTUP_EDITABLE = new Set(["autopay", "capTableFileId", "custom", "name", "logo", "pitchDeck", "gstin", "pitch", "pending", "milestones", "seatRequests", "trl", "sectors", "stage", "website", "linkedin", "regAddress", "commAddress", "email", "phone", "oneLiner", "founders", "holdings", "shareClasses", "capTableFile", "annual", "memberRequests"]);
const FREE_CHILDREN = new Set<ChildKey>(["docs", "funding", "awards", "reports"]);

/** owned: ids of stored files that belong to the user's startup (checked before attaching). */
export function apply(cur: DB, base: DB, next: DB, user: User | null, now: string, owned: Set<string> = new Set()): DB {
  const out = clone(cur);
  if (user?.role === "admin") return applyAdmin(out, base, next, now);
  if (user?.role === "accountant") return applyAccountant(out, base, next, user, now);
  if (!user) {
    // Visitors may only send website forms (Contact Us / Join Us).
    for (const q of diff(base.inquiries, next.inquiries).added.slice(0, 3)) {
      if (q.kind !== "Contact" && q.kind !== "Join Us") continue;
      out.inquiries.unshift({ id: q.id, kind: q.kind, type: str(q.type, 80), name: str(q.name, 120), email: str(q.email, 200), phone: str(q.phone, 30), org: str(q.org, 200), message: str(q.message, 4000), at: now, status: "New" });
    }
    // Apply for Incubation form: lands in Onboarding requests, always New, decided by SRIIF.
    for (const r of diff(base.requests, next.requests).added.slice(0, 1)) {
      if (out.requests.some((x) => x.id === r.id)) continue;
      out.requests.unshift({ id: str(r.id, 40), name: str(r.name, 120), email: str(r.email, 200), phone: "", startupName: str(r.startupName, 200), idea: str(r.idea, 4000), stage: str(r.stage, 40), via: "Website", receivedOn: now.slice(0, 10), status: "New", note: "", custom: cleanCustom(out.cms, "Onboarding request", r.custom, undefined, true, () => undefined) });
    }
    return out;
  }
  return applyStartup(out, base, next, user, now, owned);
}

const str = (v: unknown, max: number) => String(v ?? "").slice(0, max);
/** Only the expected fields of an uploaded KYC document; the status is always set by the server. */
const kycDoc = (d: { type?: unknown; name?: unknown; uploadedOn?: unknown; fileId?: unknown }, owned: Set<string>) => ({ type: str(d.type, 80), name: str(d.name, 200), uploadedOn: str(d.uploadedOn, 10), status: "Pending" as const, ...(typeof d.fileId === "string" && owned.has(d.fileId) ? { fileId: d.fileId } : {}) });
/** Keep a file id only if it is one of the startup's own stored files. */
const ownFile = (id: unknown, owned: Set<string>) => (typeof id === "string" && owned.has(id) ? id : undefined);

function applyAdmin(out: DB, base: DB, next: DB, now: string): DB {
  // Startups: whole-entity add/remove, field-level and child-level changes so concurrent edits by teams survive.
  const d = diff(base.startups, next.startups);
  out.startups = out.startups.filter((s) => !d.removed.includes(s.id));
  for (const s of d.added) if (!out.startups.some((x) => x.id === s.id)) out.startups.push(s);
  for (const { before, after } of d.changed) {
    const tgt = out.startups.find((s) => s.id === after.id);
    if (!tgt) continue;
    const paid = new Map(tgt.invoices.filter((i) => i.status === "Paid").map((i) => [i.id, i]));
    mergeStartup(tgt, before, after, () => true);
    tgt.invoices = tgt.invoices.map((i) => paid.get(i.id) ?? i); // paid invoices stay as issued
  }
  for (const k of ["users", "tickets", "requests", "notices", "blocks", "messages", "channels", "inquiries"] as const) {
    (out as unknown as Obj)[k] = applyList((out[k] ?? []) as { id: string }[], diff((base[k] ?? []) as { id: string }[], (next[k] ?? []) as { id: string }[]), k !== "users" && k !== "messages" && k !== "blocks" && k !== "channels");
  }
  // Union of keys so a setting the admin removed (e.g. back to defaults) is removed here too.
  for (const k of new Set([...Object.keys(base.cms), ...Object.keys(next.cms)]) as Set<keyof DB["cms"]>) {
    if (same(base.cms[k], next.cms[k])) continue;
    if (next.cms[k] === undefined) delete (out.cms as unknown as Obj)[k]; else (out.cms as unknown as Obj)[k] = next.cms[k];
  }
  if (!same(base.facilities, next.facilities)) out.facilities = next.facilities;
  addAudit(out, base, next, null, now);
  return out;
}

/** Copy changed fields and child items from after onto tgt, where allowed. */
function mergeStartup(tgt: Startup, before: Startup, after: Startup, fieldOk: (k: string) => boolean) {
  const t = tgt as unknown as Obj, b = before as unknown as Obj, a = after as unknown as Obj;
  for (const k of new Set([...Object.keys(b), ...Object.keys(a)])) {
    if ((CHILDREN as readonly string[]).includes(k)) continue;
    if (!same(b[k], a[k]) && fieldOk(k)) { if (a[k] === undefined) delete t[k]; else t[k] = a[k]; }
  }
  for (const k of CHILDREN) (t[k] as unknown) = applyList(tgt[k] as { id: string }[], diff(before[k] as { id: string }[], after[k] as { id: string }[]));
}

/** Audit lines describe the client's own edit; the server sets who and when (startups: max 5 per save). */
function addAudit(out: DB, base: DB, next: DB, forceBy: string | null, now: string) {
  const added = Math.max(0, next.audit.length - base.audit.length);
  const fresh = next.audit.slice(0, Math.min(added, forceBy ? 5 : 20)).map((a) => ({ at: now, by: forceBy ?? str(a.by, 120), action: str(a.action, 300) }));
  out.audit = [...fresh, ...out.audit];
}

/** Add-on charges as sent by billing staff, limited to the expected fields and sane values. */
function cleanCharges(list: Startup["charges"]): Startup["charges"] {
  const date = (v: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v ?? "")) ? String(v) : undefined);
  return (list ?? []).slice(0, 50).flatMap((a) => {
    const start = date(a.start), end = date(a.end), qty = Number(a.qty), rate = a.rate === undefined ? undefined : Number(a.rate);
    if (!start || !(qty > 0) || qty > 10000 || (rate !== undefined && !(rate >= 0 && rate <= 10_000_000)) || (end && end < start)) return [];
    return [{ id: str(a.id, 40), chargeId: str(a.chargeId, 40), qty, rate, start, end, note: a.note ? str(a.note, 80) : undefined }];
  });
}

/** Paid invoices are final: nobody edits them through a save (corrections are a new invoice or credit note). */
const lockedPaid = (cur: Invoice | undefined, after: Invoice) => cur?.status === "Paid" && !same(cur, after);

/** Accounts staff: invoices of any startup, autopay activation, billing settings and payment reminders. Nothing else. */
function applyAccountant(out: DB, base: DB, next: DB, user: User, now: string): DB {
  for (const n of next.startups) {
    const b = base.startups.find((x) => x.id === n.id), tgt = out.startups.find((x) => x.id === n.id);
    if (!b || !tgt) continue;
    const d = diff(b.invoices, n.invoices);
    for (const x of d.added) if (!tgt.invoices.some((y) => y.id === x.id)) tgt.invoices.push(x);
    for (const { after } of d.changed) {
      const i = tgt.invoices.findIndex((y) => y.id === after.id);
      if (i >= 0 && !lockedPaid(tgt.invoices[i], after)) tgt.invoices[i] = after;
    }
    // No deletions: invoices are cancelled, never removed.
    if (!same(b.charges, n.charges)) tgt.charges = cleanCharges(n.charges);
    if (!same(b.autopay, n.autopay) && tgt.autopay && n.autopay) {
      const st = ["Requested", "Active", "Paused", "Off"].includes(n.autopay.status) ? n.autopay.status : tgt.autopay.status;
      tgt.autopay = { ...tgt.autopay, status: st, note: str(n.autopay.note, 300) || undefined };
    }
  }
  if (!same(base.cms.billing, next.cms.billing)) out.cms.billing = next.cms.billing;
  for (const m of diff(base.messages, next.messages).added.slice(0, 50) as Message[]) {
    if (m.channelId || out.messages.some((y) => y.id === m.id) || !out.startups.some((s) => s.id === m.startupId)) continue;
    out.messages.push({ id: str(m.id, 40), startupId: m.startupId, by: user.name, role: "admin", text: str(m.text, 2000), at: now, read: false, extra: cleanExtra(m.extra, () => undefined) });
  }
  addAudit(out, base, next, user.name, now);
  return out;
}

function applyStartup(out: DB, base: DB, next: DB, user: User, now: string, owned: Set<string>): DB {
  const sid = user.startupId!;
  const tgt = out.startups.find((s) => s.id === sid);
  const b = base.startups.find((s) => s.id === sid), n = next.startups.find((s) => s.id === sid);
  if (tgt && b && n) {
    const t = tgt as unknown as Obj, bo = b as unknown as Obj, no = n as unknown as Obj;
    for (const k of Object.keys(no)) {
      if ((CHILDREN as readonly string[]).includes(k) || !STARTUP_EDITABLE.has(k) || same(bo[k], no[k])) continue;
      if (k === "annual") {
        // Teams upload review files; scores and decisions stay with SRIIF.
        tgt.annual = n.annual.map((y) => { const c = tgt.annual.find((x) => x.year === y.year); return { year: y.year, files: y.files.map((f) => ({ type: str(f.type, 80), name: str(f.name, 200), uploadedOn: str(f.uploadedOn, 10), fileId: ownFile(f.fileId, owned) ?? c?.files.find((z) => z.type === f.type && z.name === f.name)?.fileId })), score: c?.score, decision: c?.decision }; });
      } else if (k === "pitchDeck") {
        const pd = n.pitchDeck;
        if (pd) tgt.pitchDeck = { ...pd, fileId: ownFile(pd.fileId, owned) ?? (tgt.pitchDeck?.name === pd.name ? tgt.pitchDeck.fileId : undefined), history: pd.history.map((h) => ({ ...h, fileId: tgt.pitchDeck && [tgt.pitchDeck, ...tgt.pitchDeck.history].find((z) => z.version === h.version)?.fileId })) };
      } else if (k === "custom") {
        tgt.custom = cleanCustom(out.cms, "Startup", n.custom, tgt.custom, true, (id) => ownFile(id, owned));
      } else if (k === "autopay") {
        // The team sets it up or switches it off; activation (status Active) is SRIIF's, after the mandate is approved.
        const a = n.autopay, c = tgt.autopay;
        if (!a) continue;
        const vpa = /^[\w.-]{2,64}@[a-zA-Z]{2,32}$/.test(String(a.vpa ?? "")) ? String(a.vpa) : "";
        const max = Math.max(0, Math.min(100000, Math.round(Number(a.max) || 0)));
        if (!a.on) tgt.autopay = c ? { ...c, on: false, status: "Off" } : undefined;
        else if (vpa && max > 0) {
          const unchanged = c?.on && c.vpa === vpa && c.max === max;
          tgt.autopay = { on: true, vpa, max, since: unchanged ? c!.since : now.slice(0, 10), status: unchanged ? c!.status : "Requested", note: unchanged ? c!.note : undefined };
        }
      } else if (k === "capTableFileId") {
        tgt.capTableFileId = ownFile(n.capTableFileId, owned);
      } else if (k === "memberRequests") {
        // New member requests only, always pending; existing requests are decided by SRIIF.
        const fresh = n.memberRequests.filter((r) => !b.memberRequests.some((x) => x.id === r.id) && !tgt.memberRequests.some((x) => x.id === r.id));
        tgt.memberRequests = [...tgt.memberRequests, ...fresh.slice(0, 5).map((r) => ({
          id: str(r.id, 40), name: str(r.name, 120), email: str(r.email, 200), phone: str(r.phone, 30), designation: str(r.designation, 120),
          kyc: (r.kyc ?? []).slice(0, 6).map((k) => kycDoc(k, owned)), requestedBy: user.name, on: now.slice(0, 10), status: "Pending" as const, note: "",
        }))];
      } else if (k === "name" || k === "gstin") {
        // Sensitive: never applied directly; the client also queues a pending change.
      } else if (k === "pending") {
        // At most one open request; fields limited to the sensitive set.
        const fresh = (n.pending ?? []).find((x) => !(b.pending ?? []).some((y) => y.id === x.id));
        if (fresh) {
          const F = ["name", "gstin", "pan", "cin", "dpiit", "bankName", "bankAccount", "ifsc"] as const;
          const fields = Object.fromEntries(F.filter((f) => fresh.fields[f] !== undefined).map((f) => [f, str(fresh.fields[f], 200)]));
          tgt.pending = [{ id: str(fresh.id, 40), fields, by: user.name, on: now.slice(0, 10) }];
        } else if ((n.pending ?? []).length === 0 && (b.pending ?? []).length > 0) tgt.pending = []; // team withdrew its request
      } else if (k === "milestones") {
        // Teams update status and evidence only; SRIIF sets titles and dates.
        tgt.milestones = (tgt.milestones ?? []).map((m) => {
          const a = (n.milestones ?? []).find((x) => x.id === m.id);
          const st = ["Not started", "In progress", "Completed"].includes(a?.status ?? "") ? a!.status : m.status;
          const ev = a?.evidence && tgt.docs.some((d) => d.id === a.evidence) ? a.evidence : m.evidence;
          return a ? { ...m, status: st, evidence: ev, updatedOn: st !== m.status || ev !== m.evidence ? now.slice(0, 10) : m.updatedOn } : m;
        });
      } else if (k === "seatRequests") {
        // New requests only, always pending; one open request at a time.
        const open = (tgt.seatRequests ?? []).some((x) => x.status === "Pending");
        const fresh = (n.seatRequests ?? []).filter((x) => !(b.seatRequests ?? []).some((y) => y.id === x.id)).slice(0, 1);
        if (!open && fresh.length) tgt.seatRequests = [...(tgt.seatRequests ?? []), ...fresh.map((x) => ({ id: str(x.id, 40), type: str(x.type, 80), count: Math.max(0, Math.min(100, Math.round(Number(x.count) || 0))), note: str(x.note, 300), by: user.name, on: now.slice(0, 10), status: "Pending" as const }))];
      } else t[k] = no[k];
    }
    for (const k of CHILDREN) {
      const d = diff(b[k] as { id: string }[], n[k] as { id: string }[]);
      if (k === "docs") {
        // New uploads start Pending; review fields (status, note, verifiedBy) are SRIIF's.
        for (const x of d.added as DocFile[]) if (!tgt.docs.some((y) => y.id === x.id)) tgt.docs.push({ id: str(x.id, 40), type: str(x.type, 120), name: str(x.name, 200), version: Number(x.version) || 1, uploadedOn: now.slice(0, 10), expiry: x.expiry ? str(x.expiry, 10) : undefined, financial: !!x.financial, fileId: ownFile(x.fileId, owned), status: "Pending" });
        tgt.docs = tgt.docs.filter((y) => !d.removed.includes(y.id) || y.status === "Verified");
        continue;
      }
      if (k === "funding") {
        for (const x of d.added as FundingEntry[]) if (!tgt.funding.some((y) => y.id === x.id)) tgt.funding.push({ ...x, proofId: ownFile(x.proofId, owned) });
        // Edits keep the proof file already on record; removals apply.
        tgt.funding = tgt.funding.filter((y) => !d.removed.includes(y.id)).map((y) => { const c = d.changed.find((z) => z.after.id === y.id); return c ? { ...(c.after as FundingEntry), proofId: y.proofId } : y; });
        continue;
      }
      if (k === "reports") {
        const clean = (x: ProgressReport, prev?: ProgressReport) => ({ ...x, custom: cleanCustom(out.cms, "Quarterly report", x.custom, prev?.custom, true, (id) => ownFile(id, owned)) });
        tgt.reports = applyList(tgt.reports, { ...d, added: (d.added as ProgressReport[]).map((x) => clean(x)), changed: (d.changed as { before: ProgressReport; after: ProgressReport }[]).map((c) => ({ ...c, after: clean(c.after, tgt.reports.find((y) => y.id === c.after.id)) })) });
        continue;
      }
      if (FREE_CHILDREN.has(k)) { (t[k] as unknown) = applyList(tgt[k] as { id: string }[], d); continue; }
      if (k === "bookings") {
        for (const x of d.added as Booking[]) if (!tgt.bookings.some((y) => y.id === x.id)) tgt.bookings.push({ id: x.id, facility: x.facility, date: x.date, slot: x.slot, purpose: str(x.purpose, 300), status: "Pending" });
        for (const { after } of d.changed as unknown as { after: Booking }[]) {
          const c = tgt.bookings.find((y) => y.id === after.id);
          if (c && after.status === "Cancelled" && (c.status === "Pending" || c.status === "Approved")) c.status = "Cancelled";
        }
      }
      if (k === "invoices") {
        for (const { after } of d.changed as unknown as { after: Invoice }[]) {
          const c = tgt.invoices.find((y) => y.id === after.id);
          if (c && c.status === "Due" && !c.utr && after.utr) c.utr = str(after.utr, 40);
        }
      }
    }
  }
  // Support tickets: own startup only; new messages are always from this user.
  const td = diff(base.tickets, next.tickets);
  for (const x of td.added.slice(0, 3) as Ticket[]) {
    if (out.tickets.some((y) => y.id === x.id)) continue;
    // Number from the full ticket list: the client only sees its own startup's tickets.
    const top = out.tickets.reduce((m, y) => Math.max(m, Number(y.no.replace(/\D/g, "")) || 0), 1000);
    out.tickets.unshift({ ...x, no: `TCK-${top + 1}`, category: str(x.category, 60), subject: str(x.subject, 200), priority: ["Low", "Normal", "High"].includes(x.priority) ? x.priority : "Normal", startupId: sid, raisedBy: user.name, status: "Open", created: x.created, assignee: undefined, feedback: undefined,
      custom: cleanCustom(out.cms, "Ticket", x.custom, undefined, true, (id) => ownFile(id, owned)),
      meta: x.meta ? { expertise: x.meta.expertise && str(x.meta.expertise, 120), slots: x.meta.slots && str(x.meta.slots, 300), facility: x.meta.facility && str(x.meta.facility, 120) } : undefined,
      messages: x.messages.slice(0, 1).map((m) => ({ ...m, by: user.name, role: "startup" })) });
  }
  for (const { before, after } of td.changed as { before: Ticket; after: Ticket }[]) {
    const c = out.tickets.find((y) => y.id === after.id && y.startupId === sid);
    if (!c) continue;
    const added = after.messages.slice(before.messages.length).map((m) => ({ ...m, text: str(m.text, 4000), by: user.name, role: "startup" as const }));
    c.messages = [...c.messages, ...added];
    if (after.status !== before.status && (after.status === "Closed" || after.status === "Open")) c.status = after.status;
    // Feedback once the ticket is resolved or closed.
    if (after.feedback && !c.feedback && (c.status === "Resolved" || c.status === "Closed")) c.feedback = { rating: Math.max(1, Math.min(5, Math.round(Number(after.feedback.rating) || 0))), note: str(after.feedback.note, 1000) };
  }
  // Direct messages: new ones from this user; may mark SRIIF messages read.
  const md = diff(base.messages, next.messages);
  const mine = new Set(channelsOf(out, sid).map((c) => c.id));
  const keepFile = (f: { fileId?: string; name: string }) => { const id = ownFile(f.fileId, owned); return id ? { ...f, fileId: id } : undefined; };
  for (const m of md.added.slice(0, 20) as Message[]) {
    if (out.messages.some((y) => y.id === m.id)) continue;
    const base = { id: str(m.id, 40), by: user.name, role: "startup" as const, text: str(m.text, 4000), at: now, read: false, extra: cleanExtra(m.extra, keepFile) };
    if (!base.text.trim() && !base.extra) continue;
    if (m.channelId) {
      // Groups: only members post; announcement groups and archived groups are read-only for startups.
      const ch = out.channels.find((c) => c.id === m.channelId);
      if (!ch || !mine.has(ch.id) || ch.kind === "announcement" || ch.archived) continue;
      out.messages.push({ ...base, channelId: ch.id });
    } else out.messages.push({ ...base, startupId: sid });
  }
  for (const { before, after } of md.changed as { before: Message; after: Message }[]) {
    const c = out.messages.find((y) => y.id === after.id && ((!y.channelId && y.startupId === sid) || (!!y.channelId && mine.has(y.channelId))));
    if (!c) continue;
    if (!c.channelId && c.role === "admin" && after.read) c.read = true;
    const author = c.role === "startup" && c.by === user.name;
    if (author && applyAuthorEdit(c, after, user.name, now)) continue;
    mergeOwn(c, before, after, user.name, author, now);
  }
  // Team e-verification: upload KYC documents for own team; statuses stay with SRIIF.
  for (const { after } of diff(base.users, next.users).changed as { after: User }[]) {
    const c = out.users.find((u) => u.id === after.id && u.startupId === sid);
    if (!c) continue;
    const kept = (c.kyc ?? []).filter((k) => (after.kyc ?? []).some((a) => a.type === k.type && a.name === k.name) || k.status === "Verified");
    const fresh = (after.kyc ?? []).filter((a) => !kept.some((k) => k.type === a.type && k.name === a.name)).slice(0, 6).map((k) => kycDoc(k, owned));
    c.kyc = [...kept, ...fresh];
  }
  addAudit(out, base, next, user.name, now);
  return out;
}
