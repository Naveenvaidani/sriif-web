"use client";

// Billing → Charges: the charge catalogue (what SRIIF can bill) and each startup's add-ons, with a live preview
// of the next due. Seat rent and facility usage are built in and read Facility control; everything else is modular.
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { addMonths, monthLabel } from "@/lib/months";
import { catalogue, DEFAULT_CHARGES, dueLines, monthlyRun, seatsOn } from "@/lib/charges";
import { GST_RATES, invoiceTotals, isInter } from "@/lib/gst";
import { fmtDate, inr, uid, useStore } from "@/lib/store";
import type { ChargeType, Startup, StartupCharge } from "@/lib/types";
import { Editor } from "./cms-editor";
import { Badge, Button, Card, Field, Modal, Table } from "./ui";

const EVERY: Record<number, string> = { 1: "Monthly", 3: "Quarterly", 6: "Half-yearly", 12: "Yearly" };

export function ChargesDesk() {
  const { db, update, day } = useStore();
  const b = db.cms.billing;
  const list = catalogue(b);
  const [sid, setSid] = useState(db.startups.find((s) => s.status === "Active")?.id ?? db.startups[0]?.id ?? "");
  const s = db.startups.find((x) => x.id === sid);
  const ensure = (d: typeof db) => { d.cms.billing.charges = structuredClone(catalogue(d.cms.billing)); return d.cms.billing.charges; };
  if (!day) return null;

  return (
    <div className="grid gap-6">
      <Editor title="Charge catalogue" rows={list as unknown as { id: string }[] as never}
        head={["Charge", "Type", "Rate", "Billed", "GST", "Status"]}
        cells={(r) => { const c = r as unknown as ChargeType; return [
          <span key="n"><b>{c.name}</b>{c.system && <Badge key="s" tone="blue">Built in</Badge>}<span className="block max-w-sm text-xs text-slate-500">{c.desc}</span></span>,
          `${c.kind} · ${c.basis}`, c.system === "seats" ? "Seat type rate" : c.system === "usage" ? "Facility hourly rate" : `${inr(c.rate)} / ${c.basis === "Per seat" ? "seat" : c.basis === "Per hour" ? "hour" : c.basis === "Per unit" ? "unit" : c.kind === "One-time" ? "once" : EVERY[c.every].toLowerCase().replace("ly", "")}`,
          c.kind === "One-time" ? "Once" : c.kind === "Usage" ? "Next month" : EVERY[c.every], c.gst === undefined ? `${b.defaultGst}%` : c.gst ? `${c.gst}%` : "Exempt",
          <Badge key="a">{c.active ? "Active" : "Off"}</Badge>]; }}
        fields={[
          { key: "name", label: "Name", required: true, max: 40 },
          { key: "kind", label: "Type", type: "select", options: ["Recurring", "One-time"], hint: "Recurring: billed every period in advance. One-time: billed once in its start month." },
          { key: "basis", label: "Charged", type: "select", options: ["Flat", "Per seat", "Per unit"], hint: "Per seat: × the startup's seats each period. Per unit: × the quantity you set for the startup." },
          { key: "rate", label: "Rate (₹ per period, before GST)", required: true },
          { key: "every", label: "Billed every", type: "select", options: ["1", "3", "6", "12"], optionLabels: { 1: "Month", 3: "Quarter (3 months)", 6: "Half year (6 months)", 12: "Year (12 months)" } },
          { key: "gst", label: "GST", type: "select", options: ["", ...GST_RATES.map(String)], optionLabels: { "": `Default (${b.defaultGst}%)`, ...Object.fromEntries(GST_RATES.map((g) => [String(g), g ? `${g}%` : "Exempt"])) } },
          { key: "sac", label: "SAC code", max: 8, hint: "e.g. 997212 rent, 998599 support services" },
          { key: "desc", label: "Description", wide: true, max: 160 },
          { key: "active", label: "Active (can be billed)", type: "checkbox" },
        ]}
        blank={() => ({ id: `ch-${uid()}`, name: "", kind: "Recurring", basis: "Flat", rate: 0, sac: "998599", every: 1, prorate: false, active: true, desc: "" })}
        onSave={(r) => update((d) => {
          const all = ensure(d);
          const prev = all.find((x) => x.id === r.id);
          const rate = Math.max(0, Math.round(Number(r.rate) || 0)), every = [1, 3, 6, 12].includes(Number(r.every)) ? Number(r.every) as ChargeType["every"] : 1;
          const gst = r.gst === "" || r.gst === undefined ? undefined : Number(r.gst);
          // Built-in charges keep their type and source; only name, SAC, GST, proration and status change.
          const next: ChargeType = prev?.system ? { ...prev, name: String(r.name).slice(0, 40), sac: String(r.sac ?? prev.sac).slice(0, 8), gst, active: !!r.active, desc: String(r.desc ?? "").slice(0, 160), prorate: prev.system === "seats" ? !!(r.prorate ?? prev.prorate) : false }
            : { id: String(r.id), name: String(r.name).slice(0, 40), kind: r.kind === "One-time" ? "One-time" : "Recurring", basis: (["Flat", "Per seat", "Per unit"].includes(String(r.basis)) ? r.basis : "Flat") as ChargeType["basis"], rate, every, gst, sac: String(r.sac ?? "").slice(0, 8), prorate: false, active: !!r.active, desc: String(r.desc ?? "").slice(0, 160) };
          if (prev) all[all.indexOf(prev)] = next; else all.push(next);
        }, `Billing: saved charge ${String(r.name)}`)}
        onDelete={(id) => {
          const c = list.find((x) => x.id === id);
          if (c?.system) return window.alert("Built-in charges cannot be deleted. Switch them off instead.");
          const users = db.startups.filter((x) => (x.charges ?? []).some((a) => a.chargeId === id));
          if (users.length) return window.alert(`In use by ${users.map((x) => x.name).join(", ")}. End it for those startups or switch it off instead.`);
          update((d) => { const all = ensure(d); all.splice(all.findIndex((x) => x.id === id), 1); }, `Billing: deleted charge ${c?.name}`);
        }}
      />
      <p className="-mt-3 text-xs text-slate-500">Rates are per billing period: a yearly charge of ₹5,000 bills ₹5,000 once a year. Changes apply to dues raised from now on; dues already raised keep their amounts (edit them in the Dues tracker). {b.charges ? "" : `Showing the default catalogue (${DEFAULT_CHARGES.length} items) until you save a change.`}</p>

      <Card title="Charges for a startup" action={<select aria-label="Startup" className="field min-h-10 w-auto" value={sid} onChange={(e) => setSid(e.target.value)}>{db.startups.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>}>
        {s ? <StartupCharges s={s} /> : <p className="text-sm text-slate-500">No startups yet.</p>}
      </Card>
    </div>
  );
}

function StartupCharges({ s }: { s: Startup }) {
  const { db, update, day } = useStore();
  const b = db.cms.billing;
  const list = catalogue(b).filter((c) => !c.system);
  const [add, setAdd] = useState<StartupCharge | null>(null);
  const seats = seatsOn(db.cms, s, day);
  const months = [0, 1, 2].map((k) => addMonths(day.slice(0, 7), k + 1));
  const save = (a: StartupCharge) => update((d) => {
    const x = d.startups.find((y) => y.id === s.id)!;
    x.charges = [...(x.charges ?? []).filter((y) => y.id !== a.id), a];
  }, `Billing: ${s.charges?.some((y) => y.id === a.id) ? "changed" : "added"} ${list.find((c) => c.id === a.chargeId)?.name} for ${s.name}`);
  const err = add ? (!add.chargeId ? "Choose a charge." : !(add.qty > 0) ? "Quantity must be more than 0." : !/^\d{4}-\d{2}-\d{2}$/.test(add.start) ? "Enter a start date." : add.end && add.end < add.start ? "End date is before the start date." : add.rate !== undefined && add.rate < 0 ? "Rate cannot be negative." : "") : "";
  return (
    <div className="grid gap-4">
      <p className="text-sm text-slate-600">Seats now: <b>{seats.count ? `${seats.type} × ${seats.count} @ ${inr(seats.rate)}` : "none"}</b> (change in Facility control → Seating) · monthly commitment about <b>{inr(monthlyRun(db.cms, s, day))}</b> + GST.</p>
      <Table head={["Add-on", "Qty", "Rate", "From", "Until", ""]} rows={(s.charges ?? []).map((a) => {
        const c = catalogue(b).find((x) => x.id === a.chargeId);
        return [<span key="n"><b>{c?.name ?? "Removed charge"}</b>{c && !c.active && <Badge tone="amber">Off in catalogue</Badge>}{a.note && <span className="block text-xs text-slate-500">{a.note}</span>}</span>,
          c?.basis === "Per seat" ? `${a.qty} × seats` : a.qty, inr(a.rate ?? c?.rate ?? 0), fmtDate(a.start), a.end ? fmtDate(a.end) : "Ongoing",
          <span key="a" className="flex gap-1">
            <Button size="sm" variant="outline" onClick={() => setAdd({ ...a })}>Edit</Button>
            {!a.end && <Button size="sm" variant="outline" onClick={() => { const e = window.prompt("End date (YYYY-MM-DD)", day); if (e && /^\d{4}-\d{2}-\d{2}$/.test(e) && e >= a.start) save({ ...a, end: e }); }}>End</Button>}
            <button type="button" aria-label="Remove" className="flex h-10 w-10 items-center justify-center rounded-lg text-red-600 hover:bg-red-50" onClick={() => { if (window.confirm("Remove this add-on? Dues already raised are not changed.")) update((d) => { const x = d.startups.find((y) => y.id === s.id)!; x.charges = (x.charges ?? []).filter((y) => y.id !== a.id); }, `Billing: removed add-on for ${s.name}`); }}><Trash2 size={16} aria-hidden /></button>
          </span>];
      })} empty="No add-ons. Seat rent and facility usage are billed automatically." />
      <div><Button size="sm" disabled={!list.some((c) => c.active)} onClick={() => setAdd({ id: uid(), chargeId: list.find((c) => c.active)?.id ?? "", qty: 1, start: day })}><Plus size={16} aria-hidden />Add a charge</Button>{!list.some((c) => c.active) && <span className="ml-2 text-xs text-slate-500">Switch on a charge in the catalogue first.</span>}</div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-brand-dark">Next dues preview</h3>
        <Table head={["Month", "Lines", "Total with GST"]} rows={months.map((m) => {
          const l = dueLines(db.cms, s, m);
          return [monthLabel(m), l.length ? <span key="l" className="text-xs">{l.map((x) => `${x.label}: ${inr(x.amount)}`).join(" · ")}</span> : <span key="l" className="text-xs text-slate-400">Nothing to bill</span>, <b key="t" className="tabular-nums">{inr(invoiceTotals(l, b.defaultGst, 0, isInter(b, s)).total)}</b>];
        })} />
        <p className="mt-1 text-xs text-slate-500">Facility usage appears once bookings in the previous month are approved.</p>
      </div>

      {add && <Modal open onClose={() => setAdd(null)} title={`${s.charges?.some((y) => y.id === add.id) ? "Edit" : "Add"} charge · ${s.name}`}>
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (err) return; save({ ...add, qty: Math.round(add.qty * 100) / 100, rate: add.rate === undefined || Number.isNaN(add.rate) ? undefined : Math.round(add.rate), note: add.note?.trim().slice(0, 80) || undefined, end: add.end || undefined }); setAdd(null); }}>
          <Field label="Charge" className="sm:col-span-2"><select className="field" value={add.chargeId} onChange={(e) => setAdd({ ...add, chargeId: e.target.value })}>{list.filter((c) => c.active || c.id === add.chargeId).map((c) => <option key={c.id} value={c.id}>{c.name} · {c.kind === "One-time" ? "once" : EVERY[c.every].toLowerCase()} · {inr(c.rate)}{c.basis === "Per seat" ? " per seat" : c.basis === "Per unit" ? " per unit" : ""}</option>)}</select></Field>
          <Field label="Quantity" hint={catalogue(b).find((c) => c.id === add.chargeId)?.basis === "Per seat" ? "Multiplied by the startup's seats each period" : undefined}><input className="field" type="number" min={0.01} step="any" value={add.qty} onChange={(e) => setAdd({ ...add, qty: Number(e.target.value) })} /></Field>
          <Field label="Special rate (₹, optional)" hint="Leave empty to use the catalogue rate"><input className="field" type="number" min={0} value={add.rate ?? ""} onChange={(e) => setAdd({ ...add, rate: e.target.value === "" ? undefined : Number(e.target.value) })} /></Field>
          <Field label="Start date" hint={`Starting after the ${b.joinCutoff ?? 15}th = billed from the next month`}><input className="field" type="date" value={add.start} onChange={(e) => setAdd({ ...add, start: e.target.value })} /></Field>
          <Field label="End date (optional)"><input className="field" type="date" min={add.start} value={add.end ?? ""} onChange={(e) => setAdd({ ...add, end: e.target.value || undefined })} /></Field>
          <Field label="Note on the invoice (optional)" className="sm:col-span-2"><input className="field" maxLength={80} value={add.note ?? ""} onChange={(e) => setAdd({ ...add, note: e.target.value })} /></Field>
          {err && <p className="text-sm text-red-700 sm:col-span-2" role="alert">{err}</p>}
          <div className="sm:col-span-2"><Button type="submit" disabled={!!err}>Save</Button></div>
        </form>
      </Modal>}
    </div>
  );
}
