"use client";

// Admin-defined fields (Setup → Custom fields), rendered inside the existing forms.
import { fieldsFor } from "@/lib/custom";
import { useStore } from "@/lib/store";
import type { CustomField, FileRef } from "@/lib/types";
import { FileActions, FileUpload } from "./files";
import { Field } from "./ui";

type Who = "startup" | "admin" | "public" | "mentor";

/** Text shown for a stored value in lists, PDFs and read-only views. */
export function showValue(f: CustomField, v: unknown): string {
  if (v === undefined || v === null || v === "") return "—";
  if (f.type === "Checkbox") return v ? "Yes" : "No";
  if (f.type === "Multi-select" && Array.isArray(v)) return v.join(", ");
  if (f.type === "File") return (v as FileRef).name ?? "—";
  return String(v);
}

export function CustomFields({ entity, values, onChange, who, startupId, className }: {
  entity: CustomField["entity"]; values: Record<string, unknown> | undefined; onChange: (v: Record<string, unknown>) => void;
  who: Who; startupId?: string; className?: string;
}) {
  const { db } = useStore();
  const list = fieldsFor(db.cms, entity);
  if (!list.length) return null;
  const vals = values ?? {};
  const set = (id: string, v: unknown) => onChange({ ...vals, [id]: v });
  return (
    <div className={className ?? "grid gap-4 md:grid-cols-2"}>
      {list.map((f) => {
        const ro = who === "mentor" || ((who === "startup" || who === "public") && f.editableBy === "SRIIF only");
        const v = vals[f.id];
        const label = `${f.label}${f.required && !ro ? " *" : ""}`;
        const wide = f.type === "Long text" || f.type === "Multi-select" ? "md:col-span-2" : undefined;
        const opts = f.options.split(",").map((o) => o.trim()).filter(Boolean);
        if (ro) return <Field key={f.id} label={f.label} hint={f.help || undefined} className={wide}><p className="min-h-11 rounded-lg bg-slate-50 px-3 py-2.5 text-sm">{f.type === "File" && v ? <FileActions file={v as FileRef} /> : showValue(f, v)}</p></Field>;
        switch (f.type) {
          case "Long text": return <Field key={f.id} label={label} hint={f.help || undefined} className={wide}><textarea className="field min-h-20" required={f.required} value={String(v ?? "")} onChange={(e) => set(f.id, e.target.value)} /></Field>;
          case "Number": return <Field key={f.id} label={label} hint={f.help || undefined}><input className="field" type="number" required={f.required} value={v === undefined ? "" : String(v)} onChange={(e) => set(f.id, e.target.value === "" ? undefined : Number(e.target.value))} /></Field>;
          case "Date": return <Field key={f.id} label={label} hint={f.help || undefined}><input className="field" type="date" required={f.required} value={String(v ?? "")} onChange={(e) => set(f.id, e.target.value)} /></Field>;
          case "Link": return <Field key={f.id} label={label} hint={f.help || undefined}><input className="field" type="url" required={f.required} value={String(v ?? "")} onChange={(e) => set(f.id, e.target.value)} /></Field>;
          case "Select": return <Field key={f.id} label={label} hint={f.help || undefined}><select className="field" required={f.required} value={String(v ?? "")} onChange={(e) => set(f.id, e.target.value)}><option value="">—</option>{opts.map((o) => <option key={o}>{o}</option>)}</select></Field>;
          case "Multi-select": {
            const cur = Array.isArray(v) ? (v as string[]) : [];
            return (
              <Field key={f.id} label={label} hint={f.help || undefined} className={wide}>
                <span className="flex flex-wrap gap-2">{opts.map((o) => { const on = cur.includes(o); return <button type="button" key={o} aria-pressed={on} onClick={() => set(f.id, on ? cur.filter((x) => x !== o) : [...cur, o])} className={`inline-flex min-h-10 items-center rounded-full px-3 text-xs ring-1 ${on ? "bg-brand text-white ring-brand" : "bg-white text-slate-700 ring-slate-300"}`}>{o}</button>; })}</span>
              </Field>
            );
          }
          case "Checkbox": return <label key={f.id} className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={!!v} onChange={(e) => set(f.id, e.target.checked)} />{f.label}</label>;
          case "File": return (
            <Field key={f.id} label={label} hint={f.help || undefined}>
              <span className="flex flex-wrap items-center gap-2">{!!v && <><span className="text-xs">{(v as FileRef).name}</span><FileActions file={v as FileRef} compact /></>}{who !== "public" && <FileUpload label={v ? "Replace" : "Upload"} startupId={startupId} onUploaded={(r) => set(f.id, r)} />}</span>
            </Field>
          );
          default: return <Field key={f.id} label={label} hint={f.help || undefined}><input className="field" required={f.required} value={String(v ?? "")} onChange={(e) => set(f.id, e.target.value)} /></Field>;
        }
      })}
    </div>
  );
}
