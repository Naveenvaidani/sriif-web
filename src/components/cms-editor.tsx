"use client";

// Shared admin list editor: table + add/edit modal, used by Website content and Facilities.
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { FOCUS_ICON_GROUPS } from "@/lib/focus-icons";
import Image from "next/image";
import { useState } from "react";
import { Button, Card, cx, Field, Modal, readFile, Table } from "@/components/ui";
import { API } from "@/lib/store";

const MAX_IMG = 800_000;
const MAX_PDF = 1_500_000;

/** Video by link, or (when the server API is on) uploaded file. Calls onChange with the final URL or "". */
export function VideoInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [url, setUrl] = useState(value);
  const upload = async (file?: File) => {
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) return setErr("Video must be under 50 MB.");
    setBusy(true); setErr("");
    try {
      const fd = new FormData(); fd.append("file", file);
      const r = await fetch("/api/media", { method: "POST", body: fd });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Upload failed.");
      setUrl(j.url); onChange(j.url);
    } catch (e) { setErr(e instanceof Error ? e.message : "Upload failed."); } finally { setBusy(false); }
  };
  return (
    <span className="grid gap-2">
      <span className="flex flex-wrap items-center gap-2">
        <input className="field min-w-0 flex-1" placeholder={placeholder ?? "https://…/clip.mp4"} value={url} onChange={(e) => setUrl(e.target.value)} onBlur={() => url.trim() !== value && onChange(url.trim())} />
        {API && <label className={cx("inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50", busy && "pointer-events-none opacity-60")}>{busy ? "Uploading…" : "Upload video"}<input type="file" accept="video/mp4,video/webm" className="sr-only" disabled={busy} onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} /></label>}
        {url && <button type="button" className="min-h-11 px-2 text-sm font-semibold text-red-700 underline" onClick={() => { setUrl(""); onChange(""); }}>Remove</button>}
      </span>
      {url && <video src={url} muted controls preload="metadata" className="h-28 w-48 rounded-lg bg-black object-cover" />}
      {err && <span className="text-sm text-red-700" role="alert">{err}</span>}
    </span>
  );
}

export type FieldDef = { key: string; label: string; type?: "text" | "textarea" | "date" | "select" | "image" | "video" | "pdf" | "checkbox" | "icon"; options?: readonly string[]; optionLabels?: Record<string, string>; required?: boolean; hint?: string; wide?: boolean; /** Max characters (text and textarea). Shows a live counter. */ max?: number };
export type Row = { id: string } & Record<string, unknown>;

/** Hint text plus a "12 / 40 characters" counter when the field has a limit. */
export function limitHint(f: Pick<FieldDef, "hint" | "max">, v: unknown) {
  if (!f.max) return f.hint;
  const count = `${String(v ?? "").length} / ${f.max} characters`;
  return f.hint ? `${f.hint} · ${count}` : count;
}

/** Generic add / edit / delete list for one CMS collection. */
export function Editor({ title, rows, head, cells, fields, blank, onSave, onDelete, onMove, extra }: {
  title: string; rows: Row[]; head: string[]; cells: (r: Row) => React.ReactNode[]; fields: FieldDef[];
  blank: () => Row; onSave: (r: Row) => void; onDelete: (id: string) => void; onMove?: (id: string, dir: -1 | 1) => void; extra?: React.ReactNode;
}) {
  const [edit, setEdit] = useState<Row | null>(null);
  const [err, setErr] = useState("");
  const isNew = edit ? !rows.some((r) => r.id === edit.id) : false;
  const set = (k: string, v: unknown) => setEdit((e) => (e ? { ...e, [k]: v } : e));
  return (
    <Card title={title} action={<span className="flex flex-wrap gap-2">{extra}<Button size="sm" className="min-h-10" onClick={() => { setErr(""); setEdit(blank()); }}><Plus size={16} aria-hidden />Add</Button></span>}>
      <Table head={[...head, ""]} rows={rows.map((r) => [...cells(r),
        <span key="a" className="flex gap-1">
          {onMove && <><button aria-label="Move up" className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100" onClick={() => onMove(r.id, -1)}><ArrowUp size={16} aria-hidden /></button><button aria-label="Move down" className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100" onClick={() => onMove(r.id, 1)}><ArrowDown size={16} aria-hidden /></button></>}
          <button aria-label="Edit" className="flex h-10 w-10 items-center justify-center rounded-lg text-brand hover:bg-brand-50" onClick={() => { setErr(""); setEdit(structuredClone(r)); }}><Pencil size={16} aria-hidden /></button>
          <button aria-label="Delete" className="flex h-10 w-10 items-center justify-center rounded-lg text-red-600 hover:bg-red-50" onClick={() => { if (window.confirm("Delete this item from the website?")) onDelete(r.id); }}><Trash2 size={16} aria-hidden /></button>
        </span>])} />
      <Modal wide open={!!edit} onClose={() => setEdit(null)} title={`${isNew ? "Add" : "Edit"} ${title.toLowerCase().replace(/s$/, "")}`}>
        {edit && (
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => {
            e.preventDefault();
            const long = fields.find((f) => f.max && String(edit[f.key] ?? "").length > f.max);
            if (long) { setErr(`${long.label} is too long: ${String(edit[long.key]).length} characters, limit ${long.max}. Shorten it so the website layout stays intact.`); return; }
            onSave(edit); setEdit(null);
          }}>
            {fields.map((f) => {
              const v = edit[f.key];
              const cls = f.wide || f.type === "textarea" ? "sm:col-span-2" : undefined;
              if (f.type === "checkbox") return <label key={f.key} className="flex min-h-11 items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" className="h-5 w-5" checked={!!v} onChange={(e) => set(f.key, e.target.checked)} />{f.label}</label>;
              if (f.type === "textarea") return <Field key={f.key} label={f.label} hint={limitHint(f, v)} className={cls}><textarea className="field min-h-24" required={f.required} maxLength={f.max} value={String(v ?? "")} onChange={(e) => set(f.key, e.target.value)} /></Field>;
              if (f.type === "select") return <Field key={f.key} label={f.label} hint={f.hint} className={cls}><select className="field" value={String(v ?? "")} onChange={(e) => set(f.key, e.target.value)}>{f.options!.map((o) => <option key={o} value={o}>{f.optionLabels?.[o] ?? o}</option>)}</select></Field>;
              if (f.type === "image") return (
                <Field key={f.key} label={f.label} hint={f.hint ?? "PNG or JPG under 800 KB"} className="sm:col-span-2">
                  <span className="flex items-center gap-3">
                    {v ? <Image src={String(v)} alt="" width={96} height={64} className="h-16 w-24 rounded-lg object-cover" unoptimized /> : <span className="flex h-16 w-24 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-500">No image</span>}
                    <input type="file" accept="image/png,image/jpeg" className="text-xs" onChange={async (e) => { const file = e.target.files?.[0]; if (!file) return; if (file.size > MAX_IMG) return setErr("Image must be under 800 KB."); setErr(""); set(f.key, await readFile(file)); }} />
                  </span>
                </Field>
              );
              if (f.type === "icon") return <Field key={f.key} label={f.label} hint={f.hint ?? `Selected: ${String(v || "none")}`} className="sm:col-span-2"><IconPicker value={String(v ?? "")} onChange={(x) => set(f.key, x)} /></Field>;
              if (f.type === "video") return <Field key={f.key} label={f.label} hint={f.hint} className="sm:col-span-2"><VideoInput value={String(v ?? "")} onChange={(x) => set(f.key, x)} /></Field>;
              if (f.type === "pdf") {
                const pdf = v as { name: string } | undefined;
                return (
                  <Field key={f.key} label={f.label} hint={f.hint} className="sm:col-span-2">
                    <span className="flex flex-wrap items-center gap-3">
                      <span className="text-sm">{pdf ? pdf.name : "None: a printable brochure is generated from the event details."}</span>
                      <input type="file" accept="application/pdf" className="text-xs" onChange={async (e) => { const file = e.target.files?.[0]; if (!file) return; if (file.size > MAX_PDF) return setErr("Brochure must be under 1.5 MB in this demo."); setErr(""); set(f.key, { name: file.name, data: await readFile(file) }); }} />
                      {pdf && <button type="button" className="inline-flex min-h-10 items-center px-2 text-xs font-semibold text-red-700 underline" onClick={() => set(f.key, undefined)}>Remove</button>}
                    </span>
                  </Field>
                );
              }
              return <Field key={f.key} label={f.label} hint={f.type === "date" ? f.hint : limitHint(f, v)} className={cls}><input className="field" type={f.type === "date" ? "date" : "text"} required={f.required} maxLength={f.type === "date" ? undefined : f.max} value={String(v ?? "")} onChange={(e) => set(f.key, e.target.value)} /></Field>;
            })}
            {err && <p className="text-sm text-red-700 sm:col-span-2" role="alert">{err}</p>}
            <Button type="submit" className="sm:col-span-2 sm:justify-self-start">Save and publish</Button>
          </form>
        )}
      </Modal>
    </Card>
  );
}

/** Grid of icons grouped by theme; the chosen icon's name is saved. */
function IconPicker({ value, onChange }: { value: string; onChange: (name: string) => void }) {
  return (
    <div className="max-h-72 overflow-y-auto rounded-lg border border-slate-200 p-3" role="radiogroup" aria-label="Icon">
      {Object.entries(FOCUS_ICON_GROUPS).map(([group, icons]) => (
        <div key={group} className="mb-3 last:mb-0">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">{group}</p>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(icons).map(([name, I]) => (
              <button key={name} type="button" role="radio" aria-checked={value === name} aria-label={name} title={name} onClick={() => onChange(name)}
                className={value === name ? "flex h-11 w-11 items-center justify-center rounded-lg bg-brand text-white ring-2 ring-brand ring-offset-1" : "flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-brand-50 hover:text-brand"}>
                <I size={20} aria-hidden />
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
