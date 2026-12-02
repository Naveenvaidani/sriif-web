"use client";

// Lists & options: every dropdown and checklist in the portal, edited here instead of in code.
import { useState } from "react";
import { Editor, type FieldDef, type Row } from "@/components/cms-editor";
import { Badge, Button, Card, cx, Field, PageTitle } from "@/components/ui";
import { DEFAULT_LISTS, type ListKey, listsOf } from "@/lib/lists";
import { uid, useStore } from "@/lib/store";

type Spec = { title: string; help: string; head: string[]; cells: (r: Row) => React.ReactNode[]; fields: FieldDef[]; blank: () => Row };
const yes = (v: unknown, t = "Yes") => (v ? <Badge key={t} tone="green">{t}</Badge> : <span key={t} className="text-slate-400">—</span>);

const SPECS: Record<ListKey, Spec> = {
  docs: {
    title: "Document types", help: "The startup Documents vault checklist. Mandatory ones count towards profile completeness; financial ones are hidden from mentors.",
    head: ["Document", "Mandatory", "Financial"], cells: (r) => [String(r.name), yes(r.mandatory), yes(r.financial, "Financial")],
    fields: [{ key: "name", label: "Name", required: true, wide: true }, { key: "mandatory", label: "Mandatory for every startup", type: "checkbox" }, { key: "financial", label: "Financial (hidden from mentors)", type: "checkbox" }],
    blank: () => ({ id: uid(), name: "", mandatory: false, financial: false }),
  },
  kyc: {
    title: "KYC documents", help: "What each team member uploads for e-verification. A member is verified when every mandatory one is verified.",
    head: ["Document", "Mandatory"], cells: (r) => [String(r.name), yes(r.mandatory)],
    fields: [{ key: "name", label: "Name", required: true, wide: true }, { key: "mandatory", label: "Mandatory", type: "checkbox" }],
    blank: () => ({ id: uid(), name: "", mandatory: false }),
  },
  tickets: {
    title: "Ticket categories", help: "Categories startups pick when raising a ticket. Some ask extra questions.",
    head: ["Category", "Extra questions"], cells: (r) => [String(r.name), String(r.asks)],
    fields: [{ key: "name", label: "Name", required: true }, { key: "asks", label: "Extra questions", type: "select", options: ["Nothing extra", "Mentor details", "Which facility"] }],
    blank: () => ({ id: uid(), name: "", asks: "Nothing extra" }),
  },
  sectors: {
    title: "Sectors", help: "Sector tags on startup profiles, onboarding and dashboard filters.",
    head: ["Sector"], cells: (r) => [String(r.name)],
    fields: [{ key: "name", label: "Name", required: true }], blank: () => ({ id: uid(), name: "" }),
  },
  slots: {
    title: "Booking slots", help: "Time slots for facility bookings. Hours are used to bill charged facilities.",
    head: ["Slot", "Billed hours"], cells: (r) => [String(r.name), String(r.hours)],
    fields: [{ key: "name", label: "Slot label", required: true, hint: "e.g. 09:00–10:00 or Full day" }, { key: "hours", label: "Hours billed", required: true }],
    blank: () => ({ id: uid(), name: "", hours: 1 }),
  },
  programs: {
    title: "Programs", help: "Incubation programs (tiers). Used at onboarding, in the Apply form, for facility access and on dashboards.",
    head: ["Program", "Months", "Description"], cells: (r) => [String(r.name), String(r.months), String(r.desc)],
    fields: [{ key: "name", label: "Name", required: true, hint: "Renaming does not change startups already in this program" }, { key: "months", label: "Length (months)", required: true }, { key: "desc", label: "Short description", type: "textarea" }],
    blank: () => ({ id: uid(), name: "", months: 6, desc: "" }),
  },
};
const TABS = [...(Object.keys(SPECS) as ListKey[]), "defaults"] as const;
const NUM: Partial<Record<ListKey, string[]>> = { slots: ["hours"], programs: ["months"] };

export default function ListsPage() {
  const { db, update } = useStore();
  const [tab, setTab] = useState<(typeof TABS)[number]>("docs");
  const L = listsOf(db.cms);
  const edit = (k: ListKey, fn: (l: Row[]) => void, why: string) => update((d) => {
    d.cms.lists = { ...d.cms.lists };
    const l = structuredClone((d.cms.lists[k] ?? DEFAULT_LISTS[k]) as unknown as Row[]);
    fn(l);
    (d.cms.lists as Record<string, unknown>)[k] = l;
  }, why);
  return (
    <>
      <PageTitle title="Lists & options" sub="Every dropdown and checklist in the portal. Changes apply everywhere at once; records already saved keep their old values." />
      <div className="mb-6 flex flex-wrap gap-x-1 border-b border-slate-200" role="tablist">
        {TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cx("min-h-11 whitespace-nowrap border-b-2 px-4 text-sm", tab === t ? "border-brand font-semibold text-brand" : "border-transparent text-slate-500 hover:text-slate-800")}>{t === "defaults" ? "Defaults" : SPECS[t].title}</button>)}
      </div>
      {tab === "defaults" ? <Defaults /> : (() => {
        const sp = SPECS[tab], k = tab;
        return (
          <>
            <p className="mb-4 text-sm text-slate-600">{sp.help}</p>
            <Editor key={k} title={sp.title} rows={L[k] as unknown as Row[]} head={sp.head} cells={sp.cells} fields={sp.fields} blank={sp.blank}
              onMove={(id, dir) => edit(k, (l) => { const i = l.findIndex((x) => x.id === id), j = i + dir; if (i >= 0 && j >= 0 && j < l.length) [l[i], l[j]] = [l[j], l[i]]; }, `Reordered ${sp.title}`)}
              onSave={(r) => edit(k, (l) => { const x = { ...r }; for (const n of NUM[k] ?? []) x[n] = Number(x[n]) || 0; const i = l.findIndex((y) => y.id === r.id); if (i >= 0) l[i] = x; else l.push(x); }, `${sp.title}: saved ${String(r.name)}`)}
              onDelete={(id) => edit(k, (l) => { const i = l.findIndex((y) => y.id === id); if (i >= 0) l.splice(i, 1); }, `${sp.title}: deleted an item`)} />
            {db.cms.lists?.[k] && <Button variant="ghost" size="sm" className="mt-3" onClick={() => { if (window.confirm(`Reset ${sp.title} to the original list?`)) update((d) => { const l = { ...d.cms.lists }; delete l[k]; d.cms.lists = l; }, `Reset ${sp.title}`); }}>Reset to original list</Button>}
          </>
        );
      })()}
    </>
  );
}

function Defaults() {
  const { db, update } = useStore();
  const [cohort, setCohort] = useState(listsOf(db.cms).cohort);
  const [ok, setOk] = useState(false);
  return (
    <Card title="Defaults">
      <form className="grid max-w-md gap-3" onSubmit={(e) => { e.preventDefault(); update((d) => { d.cms.lists = { ...d.cms.lists, cohort }; }, `Default cohort: ${cohort}`); setOk(true); }}>
        <Field label="Cohort for new startups" hint="Pre-filled on the Onboard form"><input className="field" required value={cohort} onChange={(e) => { setCohort(e.target.value); setOk(false); }} /></Field>
        <div className="flex items-center gap-3"><Button type="submit">Save</Button>{ok && <span className="text-sm text-emerald-700" role="status">Saved</span>}</div>
      </form>
    </Card>
  );
}
