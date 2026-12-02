"use client";

import { Check, FileText, Plus } from "lucide-react";

// The eight sections of the "startup login" sheet. Each one is used by:
//  - the startup portal (mode "startup": own data only),
//  - the admin startup detail page (mode "admin": everything, plus admin-only actions),
//  - the mentor view (mode "mentor": read-only, no financial data).
import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { allows, bookable, byName, seatRate, seatTypes } from "@/lib/facilities";
import { fieldsFor } from "@/lib/custom";
import { listsOf } from "@/lib/lists";
import { CustomFields, showValue } from "./custom-fields";
import { FileActions, FileUpload, ReviewBadge, VerifyActions } from "./files";
import { slotConflict } from "@/lib/facility";
import { daysUntil, fmtDate, inr, totalsFor, today, uid, useStore } from "@/lib/store";
import type { Award, Booking, FileRef, FundingEntry, InvoiceLine, Milestone, Startup } from "@/lib/types";
import { LineEditor, LineTable } from "./invoice-editor";
import { PaymentModal } from "./billing-desk";
import { AutopayCard, DuesBanner, PayModal } from "./startup-billing";
import { docNo, paidSoFar, statusOf } from "@/lib/billing";
import { bookingCharge } from "@/lib/charges";
import { monthLabel } from "@/lib/months";
import { isInter, nextInvoiceNo, placeOfSupply, validGstin } from "@/lib/gst";
import { complianceErrors, completeness, EMPTY_COMPLIANCE, EMPTY_PITCH, panFromGstin } from "@/lib/profile";
import { Badge, Button, Card, cx, EditPen, Empty, Field, Modal, readFile, ReadOnlyNote, Stat, Table } from "./ui";

export type Mode = "startup" | "admin" | "mentor";
type P = { s: Startup; mode: Mode };

function useEdit(s: Startup) {
  const { update } = useStore();
  return (fn: (x: Startup) => void, audit?: string) =>
    update((d) => {
      const x = d.startups.find((y) => y.id === s.id);
      if (x) fn(x);
    }, audit ? `${audit} (${s.name})` : undefined);
}

function useForm<T extends object>(init: T) {
  const [f, setF] = useState<T>(init);
  const bind = (k: keyof T) => ({
    value: String(f[k] ?? ""),
    onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }),
  });
  return { f, setF, bind };
}

/* ───────────── 1. Profile ───────────── */
export function ProfileSection({ s, mode }: P) {
  const edit = useEdit(s);
  const canEdit = mode !== "mentor";
  const { f, setF, bind } = useForm({ ...s, sectorsText: "" });
  const [saved, setSaved] = useState(false);
  const [editing, setEditing] = useState(false);

  const { user, db } = useStore();
  const gst = f.gstin.toUpperCase();
  const gstBad = !!gst && !validGstin(gst);
  const save = () => {
    if (gstBad) return;
    edit((x) => {
      Object.assign(x, {
        logo: f.logo, trl: Number(f.trl), sectors: f.sectors, stage: f.stage, website: f.website, linkedin: f.linkedin,
        regAddress: f.regAddress, commAddress: f.commAddress, email: f.email, phone: f.phone, oneLiner: f.oneLiner,
      });
      // Legal name and GSTIN: SRIIF edits directly; a team's change waits for approval (FR-PRO-009).
      if (mode === "admin") Object.assign(x, { name: f.name, gstin: gst, compliance: { ...(x.compliance ?? EMPTY_COMPLIANCE), pan: panFromGstin(gst) || x.compliance?.pan || "" } });
      else if (f.name !== s.name || gst !== s.gstin) {
        const prev = x.pending?.[0]?.fields ?? {};
        x.pending = [{ id: uid(), fields: { ...prev, ...(f.name !== s.name ? { name: f.name } : {}), ...(gst !== s.gstin ? { gstin: gst, pan: panFromGstin(gst) } : {}) }, by: user?.name ?? "", on: today() }];
      }
      if (mode === "admin") Object.assign(x, { program: f.program, cohort: f.cohort, onboardedOn: f.onboardedOn, status: f.status, equityTaken: f.equityTaken });
    }, "Updated startup profile");
    setEditing(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="grid min-w-0 gap-6">
      <Card title="Startup profile" action={<span className="flex items-center gap-2"><Link className="inline-flex min-h-10 items-center text-sm font-semibold text-brand underline" href={`/print/profile?sid=${s.id}`} target="_blank">PDF</Link>{canEdit && <EditPen editing={editing} onEdit={() => setEditing(true)} onCancel={() => { setF({ ...s, sectorsText: "" }); setEditing(false); }} />}</span>}>
        {!canEdit && <ReadOnlyNote>Read-only view.</ReadOnlyNote>}
        <fieldset disabled={!canEdit || !editing} className="grid gap-4 md:grid-cols-2">
          <Field label="Startup name (as per incorporation)" hint={mode === "startup" ? "Changes are approved by SRIIF before they appear on invoices" : undefined} className="md:col-span-2"><input className="field" {...bind("name")} /></Field>
          <Field label="One-line description" className="md:col-span-2"><input className="field" {...bind("oneLiner")} /></Field>
          <Field label="TRL level" hint="Technology Readiness Level 1–9">
            <select className="field" {...bind("trl")}>{Array.from({ length: 9 }, (_, i) => <option key={i + 1} value={i + 1}>TRL {i + 1}</option>)}</select>
          </Field>
          <Field label="Stage"><select className="field" {...bind("stage")}>{["Idea", "MVP", "Revenue", "Scaling"].map((x) => <option key={x}>{x}</option>)}</select></Field>
          <div className="md:col-span-2">
            <p className="mb-1 text-sm font-medium text-slate-700">Sector tags</p>
            <div className="flex flex-wrap gap-2">
              {listsOf(db.cms).sectors.map((x) => x.name).map((t) => {
                const on = f.sectors.includes(t);
                return <button type="button" key={t} onClick={() => setF({ ...f, sectors: on ? f.sectors.filter((y) => y !== t) : [...f.sectors, t] })} className={`inline-flex min-h-10 items-center rounded-full px-3 py-1 text-xs ring-1 ${on ? "bg-brand text-white ring-brand" : "bg-white text-slate-700 ring-slate-300"}`}>{t}</button>;
              })}
            </div>
          </div>
          <Field label="Program">{mode === "admin" ? <select className="field" {...bind("program")}>{listsOf(db.cms).programs.map((x) => <option key={x.id}>{x.name}</option>)}</select> : <input className="field" value={s.program} readOnly />}</Field>
          <Field label="Incubation cohort"><input className="field" {...bind("cohort")} readOnly={mode !== "admin"} /></Field>
          <Field label="Onboarding date"><input className="field" type="date" {...bind("onboardedOn")} readOnly={mode !== "admin"} /></Field>
          <Field label="Status">{mode === "admin" ? <select className="field" {...bind("status")}>{["Onboarded", "Active", "Graduated", "Exited"].map((x) => <option key={x}>{x}</option>)}</select> : <input className="field" value={s.status} readOnly />}</Field>
          <Field label="Website"><input className="field" type="url" {...bind("website")} /></Field>
          <Field label="LinkedIn / social link"><input className="field" type="url" {...bind("linkedin")} /></Field>
          <Field label="Registered address"><textarea className="field" {...bind("regAddress")} /></Field>
          <Field label="Communication address"><textarea className="field" {...bind("commAddress")} /></Field>
          <Field label="Startup email"><input className="field" type="email" {...bind("email")} /></Field>
          <Field label="Startup phone"><input className="field" {...bind("phone")} /></Field>
          <Field label="GSTIN" hint={gstBad ? "Not a valid GSTIN (15 characters, starts with a state code)" : gst ? `PAN from GSTIN: ${panFromGstin(gst)}` : "Printed on your tax invoices. Your PAN is read from it."}><input className={cx("field uppercase", gstBad && "border-red-400")} {...bind("gstin")} /></Field>
          {mode === "admin" && (
            <label className="flex items-center gap-2 text-sm md:col-span-2"><input type="checkbox" checked={f.equityTaken} onChange={(e) => setF({ ...f, equityTaken: e.target.checked })} /> SRIIF holds equity in this startup (enables section 3 – cap table)</label>
          )}
        </fieldset>
        {canEdit && <div className="mt-5 flex items-center gap-3">{editing && <Button onClick={save} disabled={gstBad}>Save profile</Button>}{saved && <span className="text-sm text-emerald-600">Saved{mode === "startup" && (f.name !== s.name || gst !== s.gstin) ? ". Name / GSTIN sent to SRIIF for approval." : ""}</span>}</div>}
      </Card>
      <ComplianceCard s={s} mode={mode} />
      <PitchCard s={s} mode={mode} />
      <MoreDetails s={s} mode={mode} />
      </div>
      <aside className="flex min-w-0 flex-col gap-6 lg:sticky lg:top-24">
      <Card title="Logo">
        <div className="flex h-36 items-center justify-center rounded-xl bg-surface">
          {f.logo ? <Image src={f.logo} alt="Startup logo" width={140} height={140} className="max-h-36 w-auto object-contain" unoptimized /> : <span className="text-5xl font-bold text-brand">{s.name[0]}</span>}
        </div>
        {canEdit && editing && (
          <label className="mt-3 block text-sm">
            <span className="mb-1 block text-slate-600">Upload logo (PNG/JPG, max 1 MB)</span>
            <input type="file" accept="image/png,image/jpeg" className="text-xs" onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              if (file.size > 1_000_000) return alert("Logo must be under 1 MB");
              setF({ ...f, logo: await readFile(file) });
            }} />
          </label>
        )}
        {canEdit && f.logo !== s.logo && <p className="mt-2 text-xs text-amber-700">Click “Save profile” to keep the new logo.</p>}
      </Card>
      <CompletenessCard s={s} />
      <PitchDeck s={s} canEdit={canEdit} />
      </aside>
    </div>
  );
}

/** How complete the record is, and what to do next (FR-PRO-010). */
export function CompletenessCard({ s }: { s: Startup }) {
  const { db } = useStore();
  const c = completeness(s, db.users.filter((u) => u.startupId === s.id && u.active), db.cms);
  return (
    <Card title="Profile completeness">
      <p className="display text-4xl text-brand-dark">{c.pct}%</p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className={cx("h-full rounded-full", c.pct === 100 ? "bg-emerald-500" : "bg-brand")} style={{ width: `${c.pct}%` }} /></div>
      {c.missing.length > 0 ? <ul className="mt-3 grid gap-1 text-xs text-slate-600">{c.missing.slice(0, 8).map((m) => <li key={m}>• {m}</li>)}{c.missing.length > 8 && <li>…and {c.missing.length - 8} more</li>}</ul> : <p className="mt-3 text-xs text-emerald-700">Everything is in place.</p>}
    </Card>
  );
}

/** PAN, CIN, DPIIT and bank (FR-PRO-005/008/009). Teams propose; SRIIF approves before invoices use them. */
function ComplianceCard({ s, mode }: P) {
  const edit = useEdit(s);
  const { user } = useStore();
  const cur = { ...EMPTY_COMPLIANCE, ...s.compliance, pan: s.compliance?.pan || panFromGstin(s.gstin) };
  const [c, setC] = useState(cur);
  const [msg, setMsg] = useState("");
  const [editing, setEditing] = useState(false);
  const pend = s.pending?.[0];
  const errs = complianceErrors({ ...c, gstin: s.gstin });
  const changed = (Object.keys(c) as (keyof typeof c)[]).filter((k) => c[k] !== cur[k]);
  const fromGst = !!panFromGstin(s.gstin);
  const save = () => {
    if (errs.length || !changed.length) return;
    if (mode === "admin") edit((x) => { x.compliance = c; }, "Updated statutory details");
    else edit((x) => { const prev = x.pending?.[0]?.fields ?? {}; x.pending = [{ id: uid(), fields: { ...prev, ...Object.fromEntries(changed.map((k) => [k, c[k]])) }, by: user?.name ?? "", on: today() }]; }, "Sent statutory details for approval");
    setMsg(mode === "admin" ? "Saved." : "Sent to SRIIF for approval.");
    setEditing(false);
  };
  const decide = (ok: boolean) => edit((x) => {
    const p = x.pending?.[0];
    if (!p) return;
    if (ok) {
      const { name, gstin, ...rest } = p.fields;
      if (name) x.name = name;
      if (gstin !== undefined) x.gstin = gstin;
      x.compliance = { ...EMPTY_COMPLIANCE, ...x.compliance, ...rest, ...(gstin ? { pan: panFromGstin(gstin) } : {}) };
    }
    x.pending = [];
  }, `${ok ? "Approved" : "Rejected"} profile change`);
  const F = (k: keyof typeof c, label: string, hint?: string) => (
    <Field label={label} hint={hint}><input className="field uppercase" value={c[k]} readOnly={!editing || mode === "mentor" || (k === "pan" && fromGst)} onChange={(e) => { setC({ ...c, [k]: e.target.value.toUpperCase().trim() }); setMsg(""); }} /></Field>
  );
  if (mode === "mentor") return null;
  return (
    <Card title="Statutory & bank details" action={<EditPen editing={editing} onEdit={() => setEditing(true)} onCancel={() => { setC(cur); setEditing(false); }} />}>
      {pend && (
        <div className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          <p className="font-semibold">Waiting for SRIIF approval · sent by {pend.by} on {fmtDate(pend.on)}</p>
          <ul className="mt-1 text-xs">{Object.entries(pend.fields).map(([k, v]) => <li key={k}>{k}: <b>{String(v) || "(cleared)"}</b></li>)}</ul>
          {mode === "admin" && <div className="mt-2 flex gap-2"><Button size="sm" onClick={() => decide(true)}>Approve</Button><Button size="sm" variant="outline" onClick={() => decide(false)}>Reject</Button></div>}
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-3">
        {F("pan", "PAN", fromGst ? "Read from your GSTIN" : "ABCDE1234F")}
        {F("cin", "CIN / LLPIN / registration no.")}
        {F("dpiit", "DPIIT recognition no.", "e.g. DIPP12345")}
        {F("bankName", "Bank name")}
        {F("bankAccount", "Account number")}
        {F("ifsc", "IFSC")}
      </div>
      {errs.length > 0 && <ul className="mt-3 text-sm text-red-700" role="alert">{errs.map((e) => <li key={e}>{e}</li>)}</ul>}
      <div className="mt-4 flex items-center gap-3">{editing && <Button onClick={save} disabled={!!errs.length || !changed.length}>{mode === "admin" ? "Save" : "Send for approval"}</Button>}{msg && <span className="text-sm text-emerald-700" role="status">{msg}</span>}</div>
    </Card>
  );
}

/** Admin approval card for a startup's queued statutory changes (used on E-verification). */
export function ComplianceReview({ s }: { s: Startup }) {
  return <ComplianceCard s={s} mode="admin" />;
}

/** Admin-defined Startup fields (Setup → Custom fields). */
function MoreDetails({ s, mode }: P) {
  const edit = useEdit(s);
  const { db } = useStore();
  const [v, setV] = useState(s.custom ?? {});
  const [ok, setOk] = useState(false);
  const [editing, setEditing] = useState(false);
  if (!fieldsFor(db.cms, "Startup").length) return null;
  return (
    <Card title="More details" action={mode !== "mentor" && <EditPen editing={editing} onEdit={() => setEditing(true)} onCancel={() => { setV(s.custom ?? {}); setEditing(false); }} />}>
      <form onSubmit={(e) => { e.preventDefault(); edit((x) => { x.custom = v; }, "Updated more details"); setOk(true); setEditing(false); }}>
        <fieldset disabled={!editing}><CustomFields entity="Startup" values={v} onChange={(x) => { setV(x); setOk(false); }} who={mode} startupId={s.id} /></fieldset>
        {mode !== "mentor" && <div className="mt-4 flex items-center gap-3">{editing && <Button type="submit">Save</Button>}{ok && <span className="text-sm text-emerald-700" role="status">Saved</span>}</div>}
      </form>
    </Card>
  );
}

/** Pitch details (FR-PRO-004); the deck itself is uploaded in the Pitch deck card. */
function PitchCard({ s, mode }: P) {
  const edit = useEdit(s);
  const [p, setP] = useState({ ...EMPTY_PITCH, ...s.pitch });
  const [ok, setOk] = useState(false);
  const [editing, setEditing] = useState(false);
  const ro = mode === "mentor" || !editing;
  const T = (k: keyof typeof p, label: string, hint?: string) => <Field label={label} hint={hint}><textarea className="field min-h-20" readOnly={ro} value={p[k]} onChange={(e) => { setP({ ...p, [k]: e.target.value }); setOk(false); }} /></Field>;
  return (
    <Card title="Pitch" action={mode !== "mentor" && <EditPen editing={editing} onEdit={() => setEditing(true)} onCancel={() => { setP({ ...EMPTY_PITCH, ...s.pitch }); setEditing(false); }} />}>
      <div className="grid gap-4 md:grid-cols-2">
        {T("problem", "Problem")}{T("solution", "Solution")}{T("market", "Target market")}{T("model", "Business model")}{T("traction", "Traction", "Users, pilots, revenue so far")}{T("ask", "Funding sought", "Amount and use of funds")}
        <Field label="Pitch video link (optional)" className="md:col-span-2"><input className="field" type="url" readOnly={ro} value={p.video} onChange={(e) => setP({ ...p, video: e.target.value })} /></Field>
      </div>
      {mode !== "mentor" && <div className="mt-4 flex items-center gap-3">{editing && <Button onClick={() => { edit((x) => { x.pitch = p; }, "Updated pitch"); setOk(true); setEditing(false); }}>Save pitch</Button>}{ok && <span className="text-sm text-emerald-700">Saved</span>}</div>}
    </Card>
  );
}

/** Pitch deck: always one current version; replacing keeps the history. */
function PitchDeck({ s, canEdit }: { s: Startup; canEdit: boolean }) {
  const edit = useEdit(s);
  const d = s.pitchDeck;
  return (
    <Card title="Pitch deck">
      {d ? (
        <div className="flex items-start gap-3 rounded-lg bg-surface p-3">
          <FileText size={28} className="shrink-0 text-brand" aria-hidden />
          <div className="min-w-0 flex-1 text-sm"><p className="truncate font-semibold text-slate-900">{d.name}</p><p className="text-xs text-slate-500">Version {d.version} · {fmtDate(d.uploadedOn)}</p><div className="mt-2"><FileActions file={d} /></div></div>
        </div>
      ) : <p className="text-sm text-slate-500">No pitch deck uploaded yet.</p>}
      {canEdit && (
        <FileUpload className="mt-3" label={d ? "Replace pitch deck" : "Upload pitch deck"} accept=".pdf,.pptx" startupId={s.id} onUploaded={(f) => edit((x) => {
          const prev = x.pitchDeck;
          x.pitchDeck = { name: f.name, fileId: f.fileId, version: (prev?.version ?? 0) + 1, uploadedOn: today(), history: prev ? [{ name: prev.name, fileId: prev.fileId, version: prev.version, uploadedOn: prev.uploadedOn }, ...prev.history] : [] };
        }, "Uploaded pitch deck")} />
      )}
      {d && d.history.length > 0 && (
        <details className="mt-3 text-xs text-slate-600"><summary className="cursor-pointer font-semibold">Earlier versions ({d.history.length})</summary>
          <ul className="mt-2 space-y-1">{d.history.map((h) => <li key={h.version} className="flex flex-wrap items-center gap-2">v{h.version} · {h.name} · {fmtDate(h.uploadedOn)} <FileActions file={h} compact /></li>)}</ul>
        </details>
      )}
    </Card>
  );
}

/* ───────────── 2. Documents vault ───────────── */
export function DocumentsSection({ s, mode }: P) {
  const edit = useEdit(s);
  const { db, user } = useStore();
  const types = listsOf(db.cms).docs;
  const [type, setType] = useState(types[0]?.name ?? "");
  const [expiry, setExpiry] = useState("");
  const visible = mode === "mentor" ? s.docs.filter((d) => !d.financial) : s.docs;
  const soon = (d?: string) => !!d && daysUntil(d) < 45;

  const add = (f: FileRef) => {
    const meta = types.find((t) => t.name === type);
    edit((x) => {
      const prev = x.docs.filter((d) => d.type === type);
      const version = prev.length ? Math.max(...prev.map((d) => d.version)) + 1 : 1;
      x.docs.push({ id: uid(), type, name: f.name, fileId: f.fileId, version, uploadedOn: today(), expiry: expiry || undefined, financial: !!meta?.financial, status: "Pending" });
    }, `Uploaded ${type}`);
    setExpiry("");
  };
  const review = (id: string, status: "Verified" | "Rejected", note: string) => edit((x) => { Object.assign(x.docs.find((d) => d.id === id)!, { status, note, verifiedBy: user?.name }); }, `${status} document`);

  // Types from Settings → Lists, plus any older type still on file.
  const allTypes = [...types.map((t) => ({ name: t.name, mandatory: t.mandatory, financial: t.financial })), ...[...new Set(s.docs.map((d) => d.type))].filter((n) => !types.some((t) => t.name === n)).map((name) => ({ name, mandatory: false, financial: s.docs.find((d) => d.type === name)!.financial }))];
  const latest = allTypes.map((t) => ({ ...t, doc: visible.filter((d) => d.type === t.name).sort((a, b) => b.version - a.version)[0] })).filter((t) => mode !== "mentor" || !t.financial);

  return (
    <div className="grid gap-6">
      {mode === "mentor" && <ReadOnlyNote>Mentors see only non-financial documents.</ReadOnlyNote>}
      {mode !== "mentor" && (
        <Card title="Upload a document">
          <div className="grid items-end gap-3 md:grid-cols-[2fr_1fr_auto]">
            <Field label="Document type"><select className="field" value={type} onChange={(e) => setType(e.target.value)}>{types.map((t) => <option key={t.id} value={t.name}>{t.name}{t.mandatory ? " *" : ""}</option>)}</select></Field>
            <Field label="Expiry date (if any)"><input type="date" className="field" value={expiry} onChange={(e) => setExpiry(e.target.value)} /></Field>
            <FileUpload label="Choose file" startupId={s.id} onUploaded={add} className="pb-0.5" />
          </div>
          <p className="mt-2 text-xs text-slate-500">PDF, JPG, PNG, DOCX, PPTX, up to 10 MB. Uploading the same type again makes a new version. * = mandatory. SRIIF verifies each document.</p>
        </Card>
      )}
      <Card title="Checklist">
        <Table head={["Document", "Status", "Latest file", "Version", "Expiry", ""]} rows={latest.map((t) => [
          <span key="t">{t.name}{t.mandatory && <span className="text-red-500"> *</span>}</span>,
          t.doc ? (t.doc.status ? <ReviewBadge key="r" review={t.doc} /> : <Badge tone="green">Uploaded</Badge>) : t.mandatory ? <Badge tone="red">Missing</Badge> : <Badge>Optional</Badge>,
          t.doc?.name ?? "—",
          t.doc ? `v${t.doc.version}` : "—",
          t.doc?.expiry ? <span className={soon(t.doc.expiry) ? "font-semibold text-red-600" : ""}>{fmtDate(t.doc.expiry)}{soon(t.doc.expiry) && " · renew soon"}</span> : "—",
          t.doc ? <span key="a" className="flex flex-wrap gap-1"><FileActions file={t.doc} compact />{mode === "admin" && <VerifyActions review={t.doc} onSet={(st, n) => review(t.doc!.id, st, n)} />}</span> : null,
        ])} />
      </Card>
      <Card title="All versions">
        <Table head={["Type", "File", "Version", "Uploaded", "Status", ""]} rows={[...visible].sort((a, b) => b.uploadedOn.localeCompare(a.uploadedOn)).map((d) => [d.type, d.name, `v${d.version}`, fmtDate(d.uploadedOn), <ReviewBadge key="r" review={d} />, <FileActions key="f" file={d} compact />])} />
      </Card>
    </div>
  );
}

/* ───────────── 3. Cap table ───────────── */
export function CapTableSection({ s, mode }: P) {
  const edit = useEdit(s);
  const canEdit = mode !== "mentor";
  const [founders, setFounders] = useState(s.founders);
  const [holdings, setHoldings] = useState(s.holdings);
  const [classes, setClasses] = useState(s.shareClasses);
  const total = holdings.reduce((a, h) => a + Number(h.pct || 0), 0);

  if (mode === "mentor") return <Empty>Cap table is financial data and is not shown to mentors.</Empty>;
  if (!s.equityTaken) return <Empty>SRIIF does not hold equity in this startup, so the cap table is not required. Founder details are kept in the profile.</Empty>;

  return (
    <div className="grid gap-6">
      <Card title="Founders & directors">
        <Table head={["Name", "Designation", "Equity %", "DIN", ""]} rows={founders.map((fd, i) => [
          <input key="n" aria-label={`Founder ${i + 1} name`} className="field" value={fd.name} onChange={(e) => setFounders(founders.map((y, j) => j === i ? { ...y, name: e.target.value } : y))} />,
          <input key="d" aria-label={`Founder ${i + 1} designation`} className="field" value={fd.designation} onChange={(e) => setFounders(founders.map((y, j) => j === i ? { ...y, designation: e.target.value } : y))} />,
          <input key="e" aria-label={`Founder ${i + 1} equity %`} className="field w-20" type="number" min={0} max={100} value={fd.equity} onChange={(e) => setFounders(founders.map((y, j) => j === i ? { ...y, equity: Number(e.target.value) } : y))} />,
          <input key="i" aria-label={`Founder ${i + 1} DIN`} className="field w-28" value={fd.din} placeholder="if director" onChange={(e) => setFounders(founders.map((y, j) => j === i ? { ...y, din: e.target.value } : y))} />,
          <button key="x" type="button" aria-label={`Remove founder ${i + 1}`} className="inline-flex min-h-10 items-center px-2 text-xs font-semibold text-red-600" onClick={() => setFounders(founders.filter((_, j) => j !== i))}>Remove</button>,
        ])} />
        <Button variant="ghost" size="sm" className="mt-2" onClick={() => setFounders([...founders, { name: "", designation: "", equity: 0, din: "" }])}>+ Add founder</Button>
      </Card>
      <Card title="Shareholding pattern" action={<span className={total === 100 ? "text-sm text-emerald-600" : "text-sm font-semibold text-red-600"}>Total {total}%</span>}>
        <Table head={["Holder", "Category", "%", ""]} rows={holdings.map((h, i) => [
          <input key="h" aria-label={`Holder ${i + 1} name`} className="field" value={h.holder} onChange={(e) => setHoldings(holdings.map((y, j) => j === i ? { ...y, holder: e.target.value } : y))} />,
          <select key="c" aria-label={`Holder ${i + 1} category`} className="field" value={h.category} onChange={(e) => setHoldings(holdings.map((y, j) => j === i ? { ...y, category: e.target.value as typeof h.category } : y))}>{["Founder", "ESOP pool", "Investor", "SRIIF", "Other"].map((c) => <option key={c}>{c}</option>)}</select>,
          <input key="p" aria-label={`Holder ${i + 1} shareholding %`} className="field w-20" type="number" step="0.01" value={h.pct} onChange={(e) => setHoldings(holdings.map((y, j) => j === i ? { ...y, pct: Number(e.target.value) } : y))} />,
          <button key="x" type="button" aria-label={`Remove holder ${i + 1}`} className="inline-flex min-h-10 items-center px-2 text-xs font-semibold text-red-600" onClick={() => setHoldings(holdings.filter((_, j) => j !== i))}>Remove</button>,
        ])} />
        <Button variant="ghost" size="sm" className="mt-2" onClick={() => setHoldings([...holdings, { holder: "", category: "Investor", pct: 0 }])}>+ Add row</Button>
        <Field label="Share class details" className="mt-4"><textarea className="field" value={classes} onChange={(e) => setClasses(e.target.value)} /></Field>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">Latest cap table document: <b>{s.capTableFile ?? "none"}</b>
          {s.capTableFile && <FileActions file={{ name: s.capTableFile, fileId: s.capTableFileId }} compact />}
          {canEdit && <FileUpload label={s.capTableFile ? "Replace" : "Upload"} accept=".csv,.pdf,.xlsx" startupId={s.id} onUploaded={(f) => edit((x) => { x.capTableFile = f.name; x.capTableFileId = f.fileId; }, "Uploaded cap table")} />}
        </div>
      </Card>
      {canEdit && <div><Button disabled={total !== 100} onClick={() => edit((x) => { x.founders = founders; x.holdings = holdings; x.shareClasses = classes; }, "Updated cap table")}>Save cap table</Button>{total !== 100 && <span className="ml-3 text-sm text-red-600">Shareholding must add up to 100%.</span>}</div>}
    </div>
  );
}

/* ───────────── 4. Funding ───────────── */
export function FundingSection({ s, mode }: P) {
  const edit = useEdit(s);
  const [open, setOpen] = useState(false);
  const blank: Omit<FundingEntry, "id"> = { amount: 0, currency: "INR", type: "Grant", source: "", date: today(), round: "Not applicable" };
  const { f, setF, bind } = useForm(blank);
  if (mode === "mentor") return <Empty>Funding details are financial data and are not shown to mentors.</Empty>;

  const totalInr = s.funding.filter((x) => x.currency === "INR").reduce((a, x) => a + x.amount, 0);
  const byType = Object.entries(s.funding.reduce<Record<string, number>>((a, x) => ({ ...a, [x.type]: (a[x.type] ?? 0) + x.amount }), {}));
  const max = Math.max(1, ...byType.map(([, v]) => v));
  const lastDate = s.funding.map((x) => x.date).sort().at(-1);
  const stale = !lastDate || daysUntil(lastDate) < -90;

  return (
    <div className="grid gap-6">
      {stale && mode === "startup" && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">Reminder: please update your funding details every quarter.</p>}
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Total funding (INR)" value={inr(totalInr)} />
        <Stat label="Entries" value={s.funding.length} />
        <Stat label="Last update" value={fmtDate(lastDate)} />
      </div>
      <Card title="Funding by type">
        {byType.length === 0 ? <Empty>No funding recorded.</Empty> : byType.map(([k, v]) => (
          <div key={k} className="mb-2 flex items-center gap-3 text-sm">
            <span className="w-28 shrink-0">{k}</span>
            <div className="h-5 flex-1 rounded bg-slate-100"><div className="h-5 rounded bg-brand" style={{ width: `${(v / max) * 100}%` }} /></div>
            <span className="w-28 text-right font-medium">{inr(v)}</span>
          </div>
        ))}
      </Card>
      <Card title="Funding secured" action={<Button size="sm" onClick={() => { setF(blank); setOpen(true); }}>+ Add funding</Button>}>
        <Table head={["Date", "Source", "Type", "Round", "Amount", "Proof", ""]} rows={s.funding.map((x) => [
          fmtDate(x.date), x.source, x.type, x.round, `${x.currency === "INR" ? inr(x.amount) : "$" + x.amount.toLocaleString()}`, x.proof ? <span key="pf" className="flex items-center gap-1 text-xs">{x.proof}<FileActions file={{ name: x.proof, fileId: x.proofId }} compact /></span> : "—",
          <button key="d" className="inline-flex min-h-10 items-center px-2 text-xs font-semibold text-red-600" onClick={() => { if (confirm(`Delete funding entry ${x.round}?`)) edit((y) => { y.funding = y.funding.filter((z) => z.id !== x.id); }, "Removed funding entry"); }}>Delete</button>,
        ])} />
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title="Add funding">
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); edit((y) => { y.funding.push({ ...f, id: uid(), amount: Number(f.amount) }); }, `Added funding ${f.source}`); setOpen(false); }}>
          <Field label="Amount"><input className="field" type="number" min={1} required {...bind("amount")} /></Field>
          <Field label="Currency"><select className="field" {...bind("currency")}><option>INR</option><option>USD</option></select></Field>
          <Field label="Type"><select className="field" {...bind("type")}>{["Grant", "Angel", "VC", "Debt", "CSR", "Bootstrapped"].map((x) => <option key={x}>{x}</option>)}</select></Field>
          <Field label="Round"><select className="field" {...bind("round")}>{["Not applicable", "Pre-seed", "Seed", "Series A", "Series B+"].map((x) => <option key={x}>{x}</option>)}</select></Field>
          <Field label="Investor / grant agency" className="sm:col-span-2"><input className="field" required {...bind("source")} /></Field>
          <Field label="Date received"><input className="field" type="date" required {...bind("date")} /></Field>
          <Field label="Proof (term sheet / grant letter)"><span className="flex flex-wrap items-center gap-2">{f.proof && <span className="text-xs">{f.proof}</span>}<FileUpload label={f.proof ? "Replace" : "Upload"} startupId={s.id} onUploaded={(r) => setF({ ...f, proof: r.name, proofId: r.fileId })} /></span></Field>
          <Button type="submit" className="sm:col-span-2">Save</Button>
        </form>
      </Modal>
    </div>
  );
}

/* ───────────── 5. Awards & media ───────────── */
export function AwardsSection({ s, mode }: P) {
  const edit = useEdit(s);
  const [open, setOpen] = useState(false);
  const blank: Omit<Award, "id"> = { kind: "Award", title: "", org: "", year: String(new Date().getFullYear()), category: "", link: "" };
  const { f, setF, bind } = useForm(blank);
  const kinds: Award["kind"][] = ["Award", "Achievement", "Media", "Association"];
  const labels: Record<Award["kind"], string> = { Award: "Awards", Achievement: "Achievements", Media: "Media mentions", Association: "StartupTN / other incubator associations" };
  return (
    <div className="grid gap-6">
      {mode !== "mentor" && <div><Button onClick={() => { setF(blank); setOpen(true); }}>+ Add entry</Button></div>}
      {kinds.map((k) => (
        <Card key={k} title={labels[k]}>
          <Table head={["Title", "Organiser", "Year", "Category", "Link", ""]} rows={s.awards.filter((a) => a.kind === k).map((a) => [
            a.title, a.org, a.year, a.category, a.link ? <a key="l" className="text-brand underline" href={a.link} target="_blank" rel="noreferrer">Open</a> : "—",
            mode !== "mentor" ? <button key="d" className="inline-flex min-h-10 items-center px-2 text-xs font-semibold text-red-600" onClick={() => { if (confirm(`Delete award ${a.title}?`)) edit((x) => { x.awards = x.awards.filter((y) => y.id !== a.id); }); }}>Delete</button> : null,
          ])} />
        </Card>
      ))}
      <Modal open={open} onClose={() => setOpen(false)} title="Add award, achievement or media">
        <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); edit((x) => { x.awards.push({ ...f, id: uid() }); }, `Added ${f.kind.toLowerCase()}`); setOpen(false); }}>
          <Field label="Kind"><select className="field" {...bind("kind")}>{kinds.map((k) => <option key={k}>{k}</option>)}</select></Field>
          <Field label="Title / name"><input className="field" required {...bind("title")} /></Field>
          <Field label="Organiser / outlet"><input className="field" {...bind("org")} /></Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Year"><input className="field" {...bind("year")} /></Field><Field label="Category"><input className="field" placeholder="e.g. patent filed, clinical pilot" {...bind("category")} /></Field></div>
          <Field label="Link (media)"><input className="field" type="url" {...bind("link")} /></Field>
          <Button type="submit">Save</Button>
        </form>
      </Modal>
    </div>
  );
}

/* ───────────── 6. Progress & reviews ───────────── */
const QUARTERS = ["Q1 2026", "Q2 2026", "Q3 2026", "Q4 2026", "Q1 2027"];
const ANNUAL_DOCS = ["Annual progress report", "Audited financials", "Pitch deck (updated)", "Product roadmap"];

/** Milestones set by SRIIF; the team updates status and attaches evidence from its Documents vault. */
function MilestonesCard({ s, mode }: P) {
  const edit = useEdit(s);
  const { user } = useStore();
  const list = [...(s.milestones ?? [])].sort((a, b) => a.target.localeCompare(b.target));
  const done = list.filter((m) => m.status === "Completed").length;
  const pct = list.length ? Math.round((done / list.length) * 100) : 0;
  const [form, setForm] = useState<null | { id?: string; title: string; desc: string; target: string }>(null);
  const day = today();
  const setM = (id: string, p: Partial<Milestone>, why: string) => edit((x) => { const m = (x.milestones ?? []).find((y) => y.id === id); if (m) Object.assign(m, p, { updatedOn: today() }); }, why);
  return (
    <Card title="Milestones" action={mode === "admin" && <Button size="sm" onClick={() => setForm({ title: "", desc: "", target: "" })}>+ Add milestone</Button>}>
      {list.length === 0 ? <p className="text-sm text-slate-500">{mode === "admin" ? "No milestones yet. Add the goals this startup should reach, with target dates." : "SRIIF has not set milestones yet."}</p> : (
        <>
          <div className="mb-5 flex items-center gap-4">
            <p className="display text-3xl text-brand-dark">{pct}%</p>
            <div className="flex-1"><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} /></div><p className="mt-1 text-xs text-slate-500">{done} of {list.length} completed</p></div>
          </div>
          <ol className="relative grid gap-4 border-l-2 border-slate-200 pl-6">
            {list.map((m) => {
              const late = m.status !== "Completed" && m.target < day;
              const ev = s.docs.find((d) => d.id === m.evidence);
              return (
                <li key={m.id} className="relative">
                  <span className={cx("absolute -left-[33px] top-1 grid size-4 place-items-center rounded-full ring-4 ring-white", m.status === "Completed" ? "bg-emerald-500" : m.status === "In progress" ? "bg-brand" : late ? "bg-red-500" : "bg-slate-300")} aria-hidden />
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">{m.title}</p>
                      {m.desc && <p className="text-sm text-slate-600">{m.desc}</p>}
                      <p className={cx("text-xs", late ? "text-red-700" : "text-slate-500")}>Target {fmtDate(m.target)}{late ? " · overdue" : ""}{m.updatedOn ? ` · updated ${fmtDate(m.updatedOn)}` : ""}{ev ? ` · evidence: ${ev.name}` : ""}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {mode === "startup" ? (
                        <>
                          <select aria-label={`Status of ${m.title}`} className="field min-h-10 w-36 py-1 text-sm" value={m.status} onChange={(e) => setM(m.id, { status: e.target.value as Milestone["status"] }, `Milestone ${m.title}: ${e.target.value}`)}>{["Not started", "In progress", "Completed"].map((x) => <option key={x}>{x}</option>)}</select>
                          <select aria-label={`Evidence for ${m.title}`} className="field min-h-10 w-44 py-1 text-sm" value={m.evidence ?? ""} onChange={(e) => setM(m.id, { evidence: e.target.value || undefined }, `Milestone ${m.title}: evidence`)}>
                            <option value="">Evidence from vault…</option>{s.docs.map((d) => <option key={d.id} value={d.id}>{d.type}: {d.name}</option>)}
                          </select>
                        </>
                      ) : <Badge tone={m.status === "Completed" ? "green" : m.status === "In progress" ? "blue" : late ? "red" : undefined}>{m.status}</Badge>}
                      {mode === "admin" && <><Button size="sm" variant="ghost" onClick={() => setForm({ id: m.id, title: m.title, desc: m.desc, target: m.target })}>Edit</Button><Button size="sm" variant="ghost" onClick={() => { if (window.confirm("Delete this milestone?")) edit((x) => { x.milestones = (x.milestones ?? []).filter((y) => y.id !== m.id); }, `Deleted milestone ${m.title}`); }}>Delete</Button></>}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          {mode === "startup" && <p className="mt-4 text-xs text-slate-500">Evidence is picked from your <Link className="text-brand underline" href="/portal/documents">Documents vault</Link>; upload it there once.</p>}
        </>
      )}
      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "Edit milestone" : "Add milestone"}>
        {form && (
          <form className="grid gap-3" onSubmit={(e) => {
            e.preventDefault();
            edit((x) => {
              x.milestones ??= [];
              const m = x.milestones.find((y) => y.id === form.id);
              if (m) Object.assign(m, { title: form.title, desc: form.desc, target: form.target });
              else x.milestones.push({ id: uid(), title: form.title, desc: form.desc, target: form.target, status: "Not started", by: user?.name ?? "" });
            }, `${form.id ? "Edited" : "Added"} milestone ${form.title}`);
            setForm(null);
          }}>
            <Field label="Title"><input className="field" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
            <Field label="Description"><textarea className="field" value={form.desc} onChange={(e) => setForm({ ...form, desc: e.target.value })} /></Field>
            <Field label="Target date"><input className="field" type="date" required value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} /></Field>
            <Button type="submit">Save milestone</Button>
          </form>
        )}
      </Modal>
    </Card>
  );
}

export function ProgressSection({ s, mode }: P) {
  const edit = useEdit(s);
  const { user } = useStore();
  const [open, setOpen] = useState(false);
  // Prefill from the last report and from milestones done since then, so nothing is typed twice.
  const last = s.reports.at(-1);
  const doneSince = (s.milestones ?? []).filter((m) => m.status === "Completed" && (!last || (m.updatedOn ?? "") > last.submittedOn)).map((m) => m.title).join("; ");
  const { f, setF, bind } = useForm({ period: QUARTERS.find((q) => !s.reports.some((r) => r.period === q)) ?? QUARTERS[0], milestones: doneSince, users: String(last?.users ?? 0), revenue: String(last?.revenue ?? 0), pilots: String(last?.pilots ?? 0), partnerships: String(last?.partnerships ?? 0), challenges: "", support: "" });
  const year = String(new Date().getFullYear());
  const annual = s.annual.find((a) => a.year === year);
  const dup = s.reports.some((r) => r.period === f.period);
  const [rc, setRc] = useState<Record<string, unknown>>({});
  const { db } = useStore();
  const rCols = fieldsFor(db.cms, "Quarterly report").filter((c) => c.showInList);

  return (
    <div className="grid gap-6">
      <MilestonesCard s={s} mode={mode} />
      <p className="rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-800">Quarterly report due by the 10th after each quarter. Annual review documents due every year after onboarding ({fmtDate(s.onboardedOn)}).</p>
      <Card title="Quarterly progress reports" action={mode === "startup" && <Button size="sm" onClick={() => setOpen(true)}>+ Submit report</Button>}>
        <Table head={["Period", "Milestones", "Users", "Revenue", "Pilots", "Partners", "Support needed", ...rCols.map((c) => c.label), ""]} rows={[...s.reports].reverse().map((r) => [
          <b key="p">{r.period}</b>, r.milestones, r.users, mode === "mentor" ? "—" : inr(r.revenue), r.pilots, r.partnerships, r.support, ...rCols.map((c) => showValue(c, r.custom?.[c.id])),
          <Link key="pdf" className="inline-flex min-h-10 items-center px-2 text-xs font-semibold text-brand underline" href={`/print/quarterly?sid=${s.id}&rid=${r.id}`} target="_blank">PDF</Link>,
        ])} />
      </Card>
      <Card title={`Yearly review ${year}`} action={<Link className="inline-flex min-h-10 items-center text-sm text-brand underline" href={`/print/annual?sid=${s.id}&year=${year}`} target="_blank">Annual Review Summary PDF</Link>}>
        <div className="grid gap-3 md:grid-cols-2">
          {ANNUAL_DOCS.map((t) => {
            const file = annual?.files.find((x) => x.type === t);
            const hidden = mode === "mentor" && t === "Audited financials";
            return (
              <div key={t} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-sm">
                <span>{t}<br /><span className="text-xs text-slate-500">{hidden ? "Hidden for mentors" : file ? `${file.name} · ${fmtDate(file.uploadedOn)}` : "Not uploaded"}</span></span>
                <span className="flex flex-wrap items-center gap-1">
                  {file && !hidden && <FileActions file={file} compact />}
                  {mode === "startup" && <FileUpload label={file ? "Replace" : "Upload"} startupId={s.id} onUploaded={(f) => edit((x) => {
                    let a = x.annual.find((y) => y.year === year);
                    if (!a) { a = { year, files: [] }; x.annual.push(a); }
                    a.files = a.files.filter((y) => y.type !== t).concat({ type: t, name: f.name, fileId: f.fileId, uploadedOn: today() });
                  }, `Uploaded ${t}`)} />}
                </span>
              </div>
            );
          })}
        </div>
        <Scorecard s={s} mode={mode} year={year} />
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title="Quarterly progress report" wide>
        <form className="grid gap-3 md:grid-cols-4" onSubmit={(e) => {
          e.preventDefault();
          if (dup) return;
          edit((x) => { x.reports.push({ id: uid(), period: f.period, milestones: f.milestones, users: +f.users, revenue: +f.revenue, pilots: +f.pilots, partnerships: +f.partnerships, challenges: f.challenges, support: f.support, submittedOn: today(), submittedBy: user?.name ?? "", custom: rc }); }, `Submitted ${f.period} report`);
          setRc({});
          setOpen(false);
          setF({ ...f, milestones: "", challenges: "", support: "" });
        }}>
          <Field label="Period" className="md:col-span-4"><select className="field" {...bind("period")}>{QUARTERS.map((q) => <option key={q}>{q}</option>)}</select>{dup && <span role="alert" className="mt-1 block text-xs text-red-700">Already submitted for this period.</span>}</Field>
          <Field label="Milestones achieved" className="md:col-span-4"><textarea className="field" required {...bind("milestones")} /></Field>
          <Field label="Users"><input className="field" type="number" min={0} {...bind("users")} /></Field>
          <Field label="Revenue (₹)"><input className="field" type="number" min={0} {...bind("revenue")} /></Field>
          <Field label="Pilots"><input className="field" type="number" min={0} {...bind("pilots")} /></Field>
          <Field label="Partnerships"><input className="field" type="number" min={0} {...bind("partnerships")} /></Field>
          <Field label="Challenges" className="md:col-span-2"><textarea className="field" {...bind("challenges")} /></Field>
          <Field label="Support required from SRIIF" className="md:col-span-2"><textarea className="field" {...bind("support")} /></Field>
          <CustomFields entity="Quarterly report" values={rc} onChange={setRc} who={mode} startupId={s.id} className="grid gap-3 md:col-span-4 md:grid-cols-2" />
          <Button type="submit" disabled={dup} className="md:col-span-4">Submit report</Button>
        </form>
      </Modal>
    </div>
  );
}

const RUBRIC = ["team", "product", "market", "execution", "compliance"] as const;

function Scorecard({ s, mode, year }: P & { year: string }) {
  const edit = useEdit(s);
  const { user } = useStore();
  const a = s.annual.find((x) => x.year === year);
  const [sc, setSc] = useState(a?.score ?? { team: 3, product: 3, market: 3, execution: 3, compliance: 3, note: "", by: "" });
  const [decision, setDecision] = useState(a?.decision ?? "Continue");
  const avg = (RUBRIC.reduce((t, k) => t + Number(sc[k]), 0) / RUBRIC.length).toFixed(1);

  if (mode !== "admin") {
    if (!a?.score) return <p className="mt-4 text-sm text-slate-500">Review scorecard: not yet reviewed by SRIIF.</p>;
    return (
      <div className="mt-4 rounded-lg bg-surface p-4 text-sm">
        <p className="font-semibold">SRIIF review scorecard · decision: <Badge tone="blue">{a.decision ?? "—"}</Badge></p>
        <p className="mt-1">{RUBRIC.map((k) => `${k[0].toUpperCase() + k.slice(1)} ${a.score![k]}/5`).join(" · ")}</p>
        {a.score.note && <p className="mt-1 text-slate-600">“{a.score.note}”</p>}
      </div>
    );
  }
  return (
    <div className="mt-6 rounded-lg border border-brand/20 bg-surface p-4">
      <p className="mb-3 font-semibold text-brand-dark">Review scorecard (admin) · average {avg}/5</p>
      <div className="grid gap-3 sm:grid-cols-5">
        {RUBRIC.map((k) => (
          <Field key={k} label={k[0].toUpperCase() + k.slice(1)}><select className="field" value={sc[k]} onChange={(e) => setSc({ ...sc, [k]: Number(e.target.value) })}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></Field>
        ))}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_200px]">
        <Field label="Comments"><textarea className="field" value={sc.note} onChange={(e) => setSc({ ...sc, note: e.target.value })} /></Field>
        <Field label="Decision"><select className="field" value={decision} onChange={(e) => setDecision(e.target.value as typeof decision)}>{["Continue", "Extend", "Graduate", "Exit"].map((d) => <option key={d}>{d}</option>)}</select></Field>
      </div>
      <Button className="mt-3" onClick={() => edit((x) => {
        let r = x.annual.find((y) => y.year === year);
        if (!r) { r = { year, files: [] }; x.annual.push(r); }
        r.score = { ...sc, by: user?.name ?? "" };
        r.decision = decision;
        if (decision === "Graduate") x.status = "Graduated";
        if (decision === "Exit") x.status = "Exited";
      }, `Saved ${year} review (${decision})`)}>Save review</Button>
    </div>
  );
}

/* ───────────── 7. Mentorship ───────────── */
export function MentorshipSection({ s, mode }: P) {
  const { db, user } = useStore();
  const edit = useEdit(s);
  const mentors = db.users.filter((u) => u.role === "mentor" && u.active);
  const assigned = mentors.filter((m) => s.mentorIds.includes(m.id));
  const [open, setOpen] = useState(false);
  const { f, bind } = useForm({ mentorId: assigned[0]?.id ?? "", date: "", time: "11:00", agenda: "" });
  const [notes, setNotes] = useState<Record<string, string>>({});
  const meetings = mode === "mentor" ? s.meetings.filter((m) => m.mentorId === user?.id) : s.meetings;
  const name = (id: string) => db.users.find((u) => u.id === id)?.name ?? "—";

  return (
    <div className="grid gap-6">
      <Card title="Assigned mentors">
        {mode === "admin" ? (
          <div className="flex flex-wrap gap-2">
            {mentors.map((m) => {
              const on = s.mentorIds.includes(m.id);
              return <button key={m.id} onClick={() => edit((x) => { x.mentorIds = on ? x.mentorIds.filter((y) => y !== m.id) : [...x.mentorIds, m.id]; }, `${on ? "Unassigned" : "Assigned"} mentor ${m.name}`)} aria-pressed={on} className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm ring-1 transition-colors ${on ? "bg-brand text-white ring-brand" : "ring-slate-300 hover:bg-slate-50"}`}>{on ? <Check size={14} aria-hidden /> : <Plus size={14} aria-hidden />}{m.name}</button>;
            })}
          </div>
        ) : assigned.length === 0 ? <Empty>No mentor assigned yet. Raise a ticket under “Mentor request”.</Empty> : (
          <div className="grid gap-3 sm:grid-cols-2">{assigned.map((m) => <div key={m.id} className="rounded-lg bg-surface p-3 text-sm"><b>{m.name}</b><br />{m.designation}<br /><span className="text-xs text-slate-500">{m.expertise}</span></div>)}</div>
        )}
        {mode === "admin" && <p className="mt-2 text-xs text-slate-500">Only admins assign mentors.</p>}
      </Card>
      <Card title="Meetings" action={mode === "startup" && assigned.length > 0 && <Button size="sm" onClick={() => setOpen(true)}>+ Request meeting</Button>}>
        <Table head={["Date", "Mentor", "Agenda", "Status", "Notes / minutes", ""]} rows={[...meetings].sort((a, b) => b.date.localeCompare(a.date)).map((m) => [
          `${fmtDate(m.date)} ${m.time}`, name(m.mentorId), m.agenda, <Badge key="s">{m.status}</Badge>,
          mode === "mentor" && m.status !== "Cancelled" ? <textarea key="n" className="field min-w-48" defaultValue={m.notes} onChange={(e) => setNotes({ ...notes, [m.id]: e.target.value })} /> : (m.notes || "—"),
          <span key="a" className="flex flex-col gap-1">
            {mode === "mentor" && m.status === "Requested" && <Button size="sm" onClick={() => edit((x) => { x.meetings.find((y) => y.id === m.id)!.status = "Confirmed"; }, "Confirmed mentor meeting")}>Confirm</Button>}
            {mode === "mentor" && m.status !== "Cancelled" && <Button size="sm" variant="outline" onClick={() => edit((x) => { const y = x.meetings.find((z) => z.id === m.id)!; y.notes = notes[m.id] ?? y.notes; y.status = "Done"; }, "Saved meeting notes")}>Save notes & mark done</Button>}
            {mode === "startup" && m.status === "Requested" && <button className="inline-flex min-h-10 items-center px-2 text-xs font-semibold text-red-600" onClick={() => edit((x) => { x.meetings.find((y) => y.id === m.id)!.status = "Cancelled"; })}>Cancel</button>}
          </span>,
        ])} />
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title="Request a mentor meeting">
        <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); edit((x) => { x.meetings.push({ id: uid(), mentorId: f.mentorId, date: f.date, time: f.time, agenda: f.agenda, status: "Requested", notes: "" }); }, "Requested mentor meeting"); setOpen(false); }}>
          <Field label="Mentor"><select className="field" {...bind("mentorId")}>{assigned.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Date"><input className="field" type="date" min={today()} required {...bind("date")} /></Field><Field label="Time"><input className="field" type="time" required {...bind("time")} /></Field></div>
          <Field label="Agenda"><textarea className="field" required {...bind("agenda")} /></Field>
          <Button type="submit">Send request</Button>
        </form>
      </Modal>
    </div>
  );
}

/* ───────────── 8. Space & facilities ───────────── */
export function FacilitiesSection({ s, mode }: P) {
  const { db, user } = useStore();
  const edit = useEdit(s);
  const spaces = bookable(db.cms);
  const allowed = spaces.filter((x) => allows(x, s.program)).map((x) => x.name);
  const [open, setOpen] = useState(false);
  const [seatOpen, setSeatOpen] = useState(false);
  const { f, setF, bind } = useForm({ facility: allowed[0] ?? "", date: "", slot: (listsOf(db.cms).slots[1] ?? listsOf(db.cms).slots[0])?.name ?? "", purpose: "" });
  const seatsAllowed = seatTypes(db.cms).filter((x) => allows(x, s.program));
  const [sr, setSr] = useState({ type: s.seat.type, count: String(s.seat.count), note: "" });
  const conflict = f.date ? slotConflict(db, f.facility, f.date, f.slot) : null;
  const notAllowed = spaces.filter((x) => !allowed.includes(x.name)).map((x) => x.name);
  const picked = byName(db.cms, f.facility);
  const set = (id: string, status: Booking["status"], what: string) => edit((x) => { x.bookings.find((y) => y.id === id)!.status = status; }, `${what} booking`);
  const reqs = [...(s.seatRequests ?? [])].reverse();
  const pendingSeat = reqs.find((r) => r.status === "Pending");
  const decide = (id: string, ok: boolean) => edit((x) => {
    const r = (x.seatRequests ?? []).find((y) => y.id === id)!;
    r.status = ok ? "Approved" : "Rejected";
    if (ok) x.seat = { type: r.type, count: r.count, rate: byName(db.cms, r.type)?.rate ?? x.seat.rate };
  }, `${ok ? "Approved" : "Rejected"} seat request from ${s.name}`);
  return (
    <div className="grid gap-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Program" value={s.program} note={`${listsOf(db.cms).programs.find((p) => p.name === s.program)?.months ?? "—"} months`} />
        <Stat label="Seat allocation" value={`${s.seat.type} × ${s.seat.count}`} note={`${inr(seatRate(db.cms, s))} per seat / month`} />
        <Stat label="Access card" value={s.status === "Active" || s.status === "Onboarded" ? "Active" : "Revoked"} note="Issued by SRIIF office" />
      </div>
      <Card title="Seats" action={mode === "startup" && !pendingSeat && <Button size="sm" variant="outline" className="min-h-10" onClick={() => setSeatOpen(true)}>Request seat change</Button>}>
        {reqs.length === 0 ? <p className="text-sm text-slate-500">{mode === "startup" ? "Need more or fewer seats? Send a request; SRIIF approves it and the next invoice follows." : "No seat requests."}</p> : (
          <Table head={["Requested", "Change to", "Note", "Status", ""]} rows={reqs.map((r) => [
            <span key="o">{fmtDate(r.on)}<span className="block text-xs text-slate-500">{r.by}</span></span>, `${r.type} × ${r.count}`, r.note || "—", <Badge key="s">{r.status}</Badge>,
            mode === "admin" && r.status === "Pending" ? <span key="a" className="flex gap-1"><Button size="sm" onClick={() => decide(r.id, true)}>Approve</Button><Button size="sm" variant="outline" onClick={() => decide(r.id, false)}>Reject</Button></span> : null,
          ])} />
        )}
      </Card>
      <Card title="Facility bookings" action={mode === "startup" && <Button size="sm" className="min-h-10" onClick={() => setOpen(true)}>+ Book facility</Button>}>
        <Table head={["Date", "Facility", "Slot", "Purpose", "Status", ""]} rows={[...s.bookings].sort((a, b) => b.date.localeCompare(a.date)).map((b) => [
          fmtDate(b.date), b.facility, b.slot, <span key="p">{b.purpose}{b.byAdmin && <span className="block text-xs text-slate-500">Allocated by SRIIF</span>}</span>, <Badge key="s">{b.status}</Badge>,
          mode === "admin" && b.status === "Pending" ? <span key="a" className="flex gap-1"><Button size="sm" onClick={() => set(b.id, "Approved", "Approved")}>Approve</Button><Button size="sm" variant="outline" onClick={() => set(b.id, "Rejected", "Rejected")}>Reject</Button></span>
            : mode === "startup" && (b.status === "Pending" || b.status === "Approved") && b.date >= today() ? <button key="c" className="min-h-10 text-xs text-red-700 underline" onClick={() => set(b.id, "Cancelled", "Cancelled")}>Cancel</button> : null,
        ])} />
        {mode === "startup" && notAllowed.length > 0 && <p className="mt-3 text-xs text-slate-500">Not included in {s.program}: {notAllowed.join(", ")}. Raise a ticket if you need them.</p>}
      </Card>
      <Modal open={seatOpen} onClose={() => setSeatOpen(false)} title="Request a seat change">
        <form className="grid gap-3" onSubmit={(e) => {
          e.preventDefault();
          edit((x) => { (x.seatRequests ??= []).push({ id: uid(), type: sr.type, count: Math.max(0, Number(sr.count)), note: sr.note, by: user?.name ?? "", on: today(), status: "Pending" }); }, `Requested seats: ${sr.type} × ${sr.count}`);
          setSeatOpen(false);
        }}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Seat type"><select className="field" value={sr.type} onChange={(e) => setSr({ ...sr, type: e.target.value })}>{seatsAllowed.map((x) => <option key={x.id} value={x.name}>{x.name} · {inr(x.rate)}/month</option>)}</select></Field>
            <Field label="Seats needed" hint={`Now: ${s.seat.count}`}><input className="field" type="number" min={0} max={50} required value={sr.count} onChange={(e) => setSr({ ...sr, count: e.target.value })} /></Field>
          </div>
          <Field label="Reason (optional)"><input className="field" value={sr.note} onChange={(e) => setSr({ ...sr, note: e.target.value })} /></Field>
          <p className="text-sm text-slate-600">New monthly rent: <b>{inr((byName(db.cms, sr.type)?.rate ?? 0) * Number(sr.count || 0))}</b> + GST, from the next invoice after approval.</p>
          <Button type="submit">Send request</Button>
        </form>
      </Modal>
      <Modal open={open} onClose={() => setOpen(false)} title="Book a facility">
        <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (conflict) return; edit((x) => { x.bookings.push({ id: uid(), ...f, status: "Pending" }); }, `Requested booking ${f.facility}`); setF({ ...f, date: "", purpose: "" }); setOpen(false); }}>
          <Field label="Facility" hint={picked?.rate ? `${inr(picked.rate)} per hour, added to your invoice` : "No usage charge"}><select className="field" {...bind("facility")}>{allowed.map((x) => <option key={x}>{x}</option>)}</select></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date"><input className="field" type="date" min={today()} required {...bind("date")} /></Field>
            <Field label="Slot"><select className="field" {...bind("slot")}>{listsOf(db.cms).slots.map((y) => y.name).map((x) => <option key={x}>{x}</option>)}</select></Field>
          </div>
          {f.date && (
            <div className="flex flex-wrap gap-1.5" aria-label="Slot availability">
              {listsOf(db.cms).slots.map((y) => y.name).map((sl) => { const c = slotConflict(db, f.facility, f.date, sl); return <button type="button" key={sl} onClick={() => setF({ ...f, slot: sl })} title={c ?? "Free"} className={cx("min-h-9 rounded-full px-3 text-xs font-medium ring-1", f.slot === sl ? "bg-brand text-white ring-brand" : c ? "bg-slate-100 text-slate-400 line-through ring-slate-200" : "bg-emerald-50 text-emerald-800 ring-emerald-200")}>{sl}</button>; })}
            </div>
          )}
          <Field label="Purpose"><input className="field" required {...bind("purpose")} /></Field>
          {conflict && <p className="text-sm text-red-700" role="alert">This slot is not available. {conflict}.</p>}
          <Button type="submit" disabled={!!conflict || !f.facility}>Request booking</Button>
          {f.facility && f.date && f.slot && (() => { const ch = bookingCharge(db.cms, { facility: f.facility, date: f.date, slot: f.slot }); return ch.amount > 0
            ? <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">Charge if approved: <b>{inr(ch.amount)}</b> + GST ({ch.hours} h × {inr(ch.rate)}), added to your {monthLabel(ch.billedIn)} dues.</p>
            : <p className="text-xs text-emerald-700">No charge for this facility.</p>; })()}
          <p className="text-xs text-slate-500">SRIIF approves each booking. Usage of charged facilities is added to the next month&apos;s dues.</p>
        </form>
      </Modal>
    </div>
  );
}

/* ───────────── Invoices ───────────── */
export function InvoicesSection({ s, mode }: P) {
  const edit = useEdit(s);
  const { db } = useStore();
  const bill = db.cms.billing;
  const inter = isInter(bill, s);
  const [pay, setPay] = useState<string | null>(null);
  const [record, setRecord] = useState<string | null>(null);
  const [view, setView] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const seatLine = (): InvoiceLine => { const r = seatRate(db.cms, s); return { label: s.seat.type, sac: "997212", qty: s.seat.count, rate: r, amount: r * s.seat.count }; };
  const [lines, setLines] = useState<InvoiceLine[]>([seatLine()]);
  const [period, setPeriod] = useState("");
  if (mode === "mentor") return <Empty>Not available for mentors.</Empty>;
  const shown = (i: Startup["invoices"][number]) => statusOf(i, today());
  const due = s.invoices.filter((i) => i.status === "Due").reduce((a, i) => a + totalsFor(db.cms.billing, s, i).total - paidSoFar(i), 0);
  const paying = s.invoices.find((i) => i.id === pay), recording = s.invoices.find((i) => i.id === record);
  const paid = s.invoices.filter((i) => i.status === "Paid").reduce((a, i) => a + totalsFor(db.cms.billing, s, i).total, 0);
  const viewing = s.invoices.find((i) => i.id === view);
  const openEditor = (id: string | "new") => {
    const i = s.invoices.find((x) => x.id === id);
    setLines(i ? structuredClone(i.lines) : [seatLine()]);
    setPeriod(i?.period ?? new Date().toLocaleDateString("en-IN", { month: "short", year: "numeric" }));
    setEditing(id);
  };

  return (
    <div className="grid gap-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Outstanding" value={inr(due)} tone={due ? "amber" : "green"} />
        <Stat label="Paid to date" value={inr(paid)} />
        <Stat label="Monthly rent" value={inr(s.seat.rate * s.seat.count)} note={`+ ${bill.defaultGst}% GST (${inter ? "IGST" : "CGST + SGST"})`} />
      </div>
      <DuesBanner s={s} onPay={mode === "startup" ? setPay : undefined} />
      {!s.gstin && mode === "startup" && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">Add your GSTIN in Profile & pitch deck so it is printed on your tax invoices.</p>}
      <Card title="Invoices" action={mode === "admin" && <Button size="sm" className="min-h-10" onClick={() => openEditor("new")}>+ Raise invoice</Button>}>
        <Table head={["Invoice", "Period", "Due", "Taxable", "GST", "Total", "Status", "Documents", ""]} rows={[...s.invoices].reverse().map((i) => {
          const t = totalsFor(db.cms.billing, s, i);
          const st = shown(i);
          return [
            <button key="n" className="min-h-10 text-left font-medium text-brand underline" onClick={() => setView(i.id)}>{docNo(i)}</button>, i.title || i.period, fmtDate(i.due), inr(t.sub), inr(t.gst), <b key="t">{inr(t.total)}</b>, <Badge key="b">{st}</Badge>,
            <span key="d" className="flex flex-col text-xs">
              <Link className="inline-flex min-h-10 items-center text-brand underline" href={`/print/invoice?sid=${s.id}&iid=${i.id}`} target="_blank">{i.status === "Paid" ? "Tax invoice PDF" : i.no ? "Invoice PDF" : "Payment request PDF"}</Link>
              {i.status === "Paid" && <Link className="inline-flex min-h-10 items-center text-brand underline" href={`/print/receipt?sid=${s.id}&iid=${i.id}`} target="_blank">Receipt PDF</Link>}
            </span>,
            <span key="a">
              {mode === "startup" && i.status === "Due" && st !== "Verifying" && <Button size="sm" onClick={() => setPay(i.id)}>Pay</Button>}
              {mode === "startup" && st === "Verifying" && <span className="text-xs text-slate-500">Payment received, SRIIF is verifying</span>}
              {mode === "admin" && i.status === "Due" && (
                <span className="flex flex-col gap-1">
                  {i.utr && <span className="text-xs">UTR: {i.utr}</span>}
                  <Button size="sm" onClick={() => setRecord(i.id)}>{i.utr ? "Verify & record" : "Record payment"}</Button>
                  {!i.utr && paidSoFar(i) === 0 && <Button size="sm" variant="outline" onClick={() => openEditor(i.id)}>Edit</Button>}
                  {paidSoFar(i) === 0 && <Button size="sm" variant="outline" onClick={() => { const r = window.prompt("Reason for waiving (kept on record)"); if (r && r.trim().length >= 3) edit((x) => { const y = x.invoices.find((z) => z.id === i.id)!; y.status = "Waived"; y.notes = [y.notes, `Waived: ${r.trim()}`].filter(Boolean).join(" · ").slice(0, 500); }, `Waived ${docNo(i)}`); }}>Waive</Button>}
                </span>
              )}
            </span>,
          ];
        })} />
      </Card>
      <Modal wide open={!!viewing} onClose={() => setView(null)} title={viewing ? docNo(viewing) : ""}>
        {viewing && (
          <div className="grid gap-4">
            <div className="grid gap-2 text-sm sm:grid-cols-3">
              <p><span className="block text-xs text-slate-500">Billed to</span>{s.name}<span className="block text-xs text-slate-500">GSTIN: {s.gstin || "not provided"}</span></p>
              <p><span className="block text-xs text-slate-500">Issued · due</span>{fmtDate(viewing.issued)} · {fmtDate(viewing.due)}</p>
              <p><span className="block text-xs text-slate-500">Status</span><Badge>{shown(viewing)}</Badge>{viewing.paidOn && <span className="block text-xs text-slate-500">Paid {fmtDate(viewing.paidOn)} · {viewing.receiptNo}</span>}</p>
            </div>
            <LineTable lines={viewing.lines} discount={viewing.discount} defaultGst={bill.defaultGst} inter={isInter(bill, s, viewing)} />
            {viewing.notes && <p className="text-sm text-slate-600"><b>Notes:</b> {viewing.notes}</p>}
          </div>
        )}
      </Modal>
      {paying && <PayModal s={s} i={paying} balance={totalsFor(bill, s, paying).total - paidSoFar(paying)} onClose={() => setPay(null)} onSubmitUtr={(ref) => edit((x) => { const y = x.invoices.find((z) => z.id === paying.id); if (y && y.status === "Due" && !y.utr) y.utr = ref; }, `Submitted payment reference for ${paying.title || paying.period}`)} />}
      {recording && <PaymentModal s={s} i={recording} onClose={() => setRecord(null)} />}
      {mode === "startup" && <AutopayCard s={s} onSave={(a, audit) => edit((x) => { x.autopay = a; }, audit)} />}
      {mode === "admin" && s.autopay?.on && <p className="text-sm text-slate-600">Autopay: {s.autopay.vpa}, up to {inr(s.autopay.max)} per debit · {s.autopay.status}. Manage it in Billing → Payments.</p>}
      <Modal wide open={!!editing} onClose={() => setEditing(null)} title={editing === "new" ? "Raise invoice" : "Edit invoice"}>
        <div className="grid gap-3">
          <Field label="Billing period"><input className="field" value={period} onChange={(e) => setPeriod(e.target.value)} /></Field>
          <LineEditor lines={lines} onChange={setLines} defaultGst={bill.defaultGst} inter={inter} />
          <Button disabled={lines.length === 0} onClick={() => {
            if (editing === "new") {
              const issued = today();
              const dueOn = new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10);
              const no = nextInvoiceNo(db, bill, issued);
              edit((x) => { x.invoices.push({ id: uid(), no, billDate: issued, kind: "Custom", period, issued, due: dueOn, lines, status: "Due", pos: placeOfSupply(bill, s), buyerGstin: s.gstin || undefined }); }, `Raised invoice ${no} for ${period}`);
            } else {
              edit((x) => { const y = x.invoices.find((z) => z.id === editing)!; y.lines = lines; y.period = period; }, `Edited invoice for ${period}`);
            }
            setEditing(null);
          }}>{editing === "new" ? "Raise invoice" : "Save changes"}</Button>
        </div>
      </Modal>
    </div>
  );
}

export { TeamSection } from "./team-section";

/* ───────────── Letters & reports (Excel "Home" sheet PDFs) ───────────── */
export function LettersSection({ s }: { s: Startup }) {
  const docs: [string, string, ReactNode][] = [
    ["Startup Profile", `/print/profile?sid=${s.id}`, "Auto-generated from your profile, for SRIIF records."],
    ["Incubation Offer Letter", `/print/offer?sid=${s.id}`, "Template-based offer letter."],
    ["Incubation Agreement Pack", `/print/agreement?sid=${s.id}`, "Agreement, NDA and annexures merged."],
    ["Quarterly Progress Report", `/print/quarterly?sid=${s.id}`, "Latest submitted quarter."],
    ["Annual Review Summary", `/print/annual?sid=${s.id}&year=${new Date().getFullYear()}`, "Yearly review and scorecard."],
    ["Graduation Certificate / Exit Letter", `/print/exit?sid=${s.id}`, s.status === "Active" || s.status === "Onboarded" ? "Available after graduation or exit." : "Ready."],
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {docs.map(([t, href, d]) => {
        const locked = t.startsWith("Graduation") && (s.status === "Active" || s.status === "Onboarded");
        return (
          <div key={t} className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <div><p className="font-semibold">{t}</p><p className="text-xs text-slate-500">{d}</p></div>
            {locked ? <Badge>Locked</Badge> : <Link className="inline-flex min-h-10 shrink-0 items-center rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white" href={href} target="_blank">Open PDF</Link>}
          </div>
        );
      })}
      <p className="text-xs text-slate-500 sm:col-span-2">Monthly invoices and payment receipts are under Invoices & payments.</p>
    </div>
  );
}
