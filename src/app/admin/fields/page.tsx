"use client";

// Custom fields: add your own questions to startup profiles, the Apply form, quarterly reports and tickets.
import { useState } from "react";
import { Editor, type Row } from "@/components/cms-editor";
import { Badge, cx, PageTitle } from "@/components/ui";
import { ENTITIES, FIELD_TYPES } from "@/lib/custom";
import { uid, useStore } from "@/lib/store";
import type { CustomField } from "@/lib/types";

const WHERE: Record<CustomField["entity"], string> = {
  Startup: "Startup profile (portal and admin), Onboard form, startup list columns and exports.",
  "Onboarding request": "Website Apply form and Admin → Onboarding requests.",
  "Quarterly report": "Quarterly progress report form and review pages.",
  Ticket: "Raise-a-ticket form and the ticket view.",
};

export default function FieldsPage() {
  const { db, update } = useStore();
  const [entity, setEntity] = useState<CustomField["entity"]>("Startup");
  const all = db.cms.fields ?? [];
  const rows = all.filter((f) => f.entity === entity) as unknown as Row[];
  const edit = (fn: (l: CustomField[]) => void, why: string) => update((d) => { d.cms.fields = structuredClone(d.cms.fields ?? []); fn(d.cms.fields); }, why);
  return (
    <>
      <PageTitle title="Custom fields" sub="Add your own fields to forms without code. Values are saved with each record and can be shown as list columns." />
      <div className="mb-6 flex flex-wrap gap-x-1 border-b border-slate-200" role="tablist">
        {ENTITIES.map((t) => <button key={t} role="tab" aria-selected={entity === t} onClick={() => setEntity(t)} className={cx("min-h-11 whitespace-nowrap border-b-2 px-4 text-sm", entity === t ? "border-brand font-semibold text-brand" : "border-transparent text-slate-500 hover:text-slate-800")}>{t} <span className="text-xs text-slate-400">({all.filter((f) => f.entity === t).length})</span></button>)}
      </div>
      <p className="mb-4 text-sm text-slate-600">Shown in: {WHERE[entity]}</p>
      <Editor key={entity} title={`${entity} fields`} rows={rows} head={["Field", "Type", "Who fills it", "Required", "List column"]}
        cells={(r) => [<span key="l"><b>{String(r.label)}</b>{r.help ? <span className="block text-xs text-slate-500">{String(r.help)}</span> : null}</span>, <span key="t">{String(r.type)}{r.options ? <span className="block text-xs text-slate-500">{String(r.options)}</span> : null}</span>, String(r.editableBy), r.required ? <Badge key="r" tone="amber">Required</Badge> : "—", r.showInList ? <Badge key="c" tone="blue">Shown</Badge> : "—"]}
        fields={[
          { key: "label", label: "Label", required: true },
          { key: "type", label: "Type", type: "select", options: FIELD_TYPES },
          { key: "options", label: "Options (for Select / Multi-select)", hint: "Comma-separated, e.g. Seed, Series A, Series B", wide: true },
          { key: "editableBy", label: "Who fills it", type: "select", options: ["Startup and SRIIF", "SRIIF only"], hint: entity === "Onboarding request" ? "Startup = the applicant on the website" : "SRIIF only = internal notes the startup can see but not change" },
          { key: "help", label: "Help text", wide: true },
          { key: "required", label: "Required", type: "checkbox" },
          { key: "showInList", label: "Show as a column in lists and exports", type: "checkbox" },
        ]}
        blank={() => ({ id: uid(), entity, label: "", type: "Text", options: "", required: false, editableBy: "Startup and SRIIF", showInList: false, help: "" })}
        onMove={(id, dir) => edit((l) => { const same = l.filter((x) => x.entity === entity); const i = same.findIndex((x) => x.id === id), j = i + dir; if (i < 0 || j < 0 || j >= same.length) return; const a = l.indexOf(same[i]), b = l.indexOf(same[j]); [l[a], l[b]] = [l[b], l[a]]; }, "Reordered custom fields")}
        onSave={(r) => edit((l) => { const x = { ...(r as unknown as CustomField), entity }; const i = l.findIndex((y) => y.id === r.id); if (i >= 0) l[i] = x; else l.push(x); }, `Custom field: ${String(r.label)}`)}
        onDelete={(id) => edit((l) => { const i = l.findIndex((y) => y.id === id); if (i >= 0) l.splice(i, 1); }, "Deleted a custom field")} />
      <p className="mt-3 text-sm text-slate-500">Deleting a field hides it everywhere. Values already saved stay in each record.</p>
    </>
  );
}
