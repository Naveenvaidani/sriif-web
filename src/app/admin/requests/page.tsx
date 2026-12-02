"use client";

import Link from "next/link";
import { useState } from "react";
import { CustomFields, showValue } from "@/components/custom-fields";
import { type Column, DataView } from "@/components/data-view";
import { Badge, Button, Field, Modal, PageTitle } from "@/components/ui";
import { fieldsFor } from "@/lib/custom";
import { fmtDate, today, uid, useStore } from "@/lib/store";
import type { JoinRequest } from "@/lib/types";

export default function Requests() {
  const { db, update, day } = useStore();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<JoinRequest | null>(null);
  const blank = { name: "", email: "", phone: "", startupName: "", idea: "", stage: "Idea", via: "Email" as JoinRequest["via"], note: "" };
  const [f, setF] = useState(blank);
  const [custom, setCustom] = useState<Record<string, unknown>>({});
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const setStatus = (id: string, status: JoinRequest["status"]) => update((d) => { d.requests.find((r) => r.id === id)!.status = status; }, `Request ${status.toLowerCase()}`);
  const cf = fieldsFor(db.cms, "Onboarding request");

  const columns: Column<JoinRequest>[] = [
    { id: "received", label: "Received", get: (r) => r.receivedOn, render: (r) => fmtDate(r.receivedOn) },
    { id: "founder", label: "Founder", get: (r) => r.name, render: (r) => <span>{r.name}<br /><span className="text-xs text-slate-500">{r.email}{r.phone && ` · ${r.phone}`}</span></span> },
    { id: "startup", label: "Startup / idea", get: (r) => r.startupName, render: (r) => <button className="text-left" onClick={() => setView(r)}><b className="text-brand underline">{r.startupName}</b> <span className="text-xs">({r.stage})</span><br /><span className="line-clamp-2 text-xs text-slate-600">{r.idea}</span></button> },
    { id: "stage", label: "Stage", get: (r) => r.stage, hidden: true },
    { id: "via", label: "Via", get: (r) => r.via },
    { id: "status", label: "Status", get: (r) => r.status, render: (r) => <Badge>{r.status}</Badge> },
    { id: "note", label: "Note", get: (r) => r.note || "—" },
    ...cf.map((x): Column<JoinRequest> => ({ id: `cf:${x.id}`, label: x.label, get: (r) => showValue(x, r.custom?.[x.id]), hidden: !x.showInList })),
  ];

  return (
    <>
      <PageTitle title="Onboarding requests" sub="Applications from the website arrive here automatically. Log email, Google form or walk-in requests by hand, review, then onboard selected teams." action={<Button onClick={() => setOpen(true)}>+ Log request</Button>} />
      <DataView id="requests" rows={[...db.requests].sort((a, b) => b.receivedOn.localeCompare(a.receivedOn))} columns={columns} rowKey={(r) => r.id} exportName={`sriif-requests-${day || "export"}`}
        filters={[{ id: "status", label: "Status", options: ["New", "In review", "Onboarded", "Declined"], get: (r) => r.status }, { id: "via", label: "Via", options: ["Website", "Email", "Google Form", "Walk-in"], get: (r) => r.via }]}
        actions={(r) => r.status === "New" || r.status === "In review" ? (
          <span className="flex flex-col gap-1">
            {r.status === "New" && <Button size="sm" variant="outline" onClick={() => setStatus(r.id, "In review")}>Start review</Button>}
            <Link href={`/admin/onboard?req=${r.id}`} className="inline-flex min-h-10 items-center justify-center rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white">Onboard</Link>
            <Button size="sm" variant="ghost" onClick={() => setStatus(r.id, "Declined")}>Decline</Button>
          </span>
        ) : null} />
      <Modal open={open} onClose={() => setOpen(false)} title="Log an incoming request">
        <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); update((d) => { d.requests.push({ id: uid(), ...f, receivedOn: today(), status: "New", custom }); }, `Logged request from ${f.startupName}`); setF(blank); setCustom({}); setOpen(false); }}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Founder name"><input className="field" required value={f.name} onChange={set("name")} /></Field>
            <Field label="Startup / idea"><input className="field" required value={f.startupName} onChange={set("startupName")} /></Field>
            <Field label="Email"><input className="field" type="email" required value={f.email} onChange={set("email")} /></Field>
            <Field label="Phone"><input className="field" value={f.phone} onChange={set("phone")} /></Field>
            <Field label="Stage"><select className="field" value={f.stage} onChange={set("stage")}>{["Idea", "Prototype", "MVP", "Revenue"].map((x) => <option key={x}>{x}</option>)}</select></Field>
            <Field label="Received via"><select className="field" value={f.via} onChange={set("via")}>{["Email", "Google Form", "Walk-in"].map((x) => <option key={x}>{x}</option>)}</select></Field>
          </div>
          <Field label="Idea"><textarea className="field" value={f.idea} onChange={set("idea")} /></Field>
          <CustomFields entity="Onboarding request" values={custom} onChange={setCustom} who="admin" className="grid gap-3 sm:grid-cols-2" />
          <Field label="Internal note"><input className="field" value={f.note} onChange={set("note")} /></Field>
          <Button type="submit">Save</Button>
        </form>
      </Modal>
      <Modal open={!!view} onClose={() => setView(null)} title={view?.startupName ?? ""} wide>
        {view && (
          <div className="grid gap-4 text-sm">
            <p><b>{view.name}</b> · {view.email}{view.phone && ` · ${view.phone}`} · {view.stage} · via {view.via} on {fmtDate(view.receivedOn)}</p>
            <p className="whitespace-pre-wrap rounded-lg bg-slate-50 p-3">{view.idea}</p>
            {cf.length > 0 && <RequestDetails r={view} onSave={(v) => update((d) => { d.requests.find((x) => x.id === view.id)!.custom = v; }, `Updated request ${view.startupName}`)} />}
          </div>
        )}
      </Modal>
    </>
  );
}

function RequestDetails({ r, onSave }: { r: JoinRequest; onSave: (v: Record<string, unknown>) => void }) {
  const [v, setV] = useState(r.custom ?? {});
  const [ok, setOk] = useState(false);
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave(v); setOk(true); }}>
      <CustomFields entity="Onboarding request" values={v} onChange={(x) => { setV(x); setOk(false); }} who="admin" />
      <div className="mt-3 flex items-center gap-2"><Button size="sm" type="submit">Save</Button>{ok && <span className="text-xs text-emerald-700">Saved</span>}</div>
    </form>
  );
}
