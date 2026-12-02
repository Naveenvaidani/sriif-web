"use client";

// Google-Forms-style question editor: one column, click a question to edit it in place, "+" between questions
// to insert, drag or arrows to reorder. Rarely used options (help text, limits, show-if) sit under "More".
import { AlignLeft, ArrowDown, ArrowUp, AtSign, Calendar, CheckSquare, ChevronDown, CircleDot, Clock, Copy, FileUp, GripVertical, Hash, Heading, Link2, List, Phone, Plus, ShieldCheck, SlidersHorizontal, Star, Trash2, Type, X } from "lucide-react";
import { useState } from "react";
import { CHOICE, CORE, FIELD_TYPES, type FieldType, type FormDef, type FormField, type FormSection } from "@/lib/forms";
import { cx } from "../ui";

const ICON: Record<FieldType, typeof Type> = { short: Type, long: AlignLeft, email: AtSign, phone: Phone, number: Hash, url: Link2, date: Calendar, time: Clock, single: CircleDot, multi: CheckSquare, dropdown: List, rating: Star, scale: SlidersHorizontal, file: FileUp, consent: ShieldCheck, heading: Heading };
const rid = (p: string) => `${p}${Math.random().toString(36).slice(2, 8)}`;
const isCore = (id: string) => (Object.values(CORE) as string[]).includes(id);

export function newField(type: FieldType): FormField {
  return { id: rid("q-"), type, label: type === "heading" ? "Heading" : "", ...(CHOICE.has(type) ? { options: ["Option 1"] } : {}), ...(type === "rating" ? { max: 5 } : type === "scale" ? { min: 1, max: 10 } : {}), ...(type === "consent" ? { label: "I agree to the terms.", required: true } : {}) };
}

/** Grid of question types, used by every "+". */
function TypeMenu({ onPick, onClose }: { onPick: (t: FieldType) => void; onClose: () => void }) {
  return (
    <div className="absolute left-1/2 z-30 mt-2 w-[min(28rem,90vw)] -translate-x-1/2 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl" role="menu">
      <div className="mb-2 flex items-center justify-between"><b className="text-sm">Add a question</b><button aria-label="Close" onClick={onClose} className="flex size-8 items-center justify-center rounded hover:bg-slate-100"><X size={14} aria-hidden /></button></div>
      <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">{FIELD_TYPES.map((t) => { const I = ICON[t.type]; return <button key={t.type} role="menuitem" onClick={() => onPick(t.type)} className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-left text-sm hover:bg-brand-50"><I size={16} className="text-brand" aria-hidden />{t.label}</button>; })}</div>
    </div>
  );
}

function Insert({ onPick, big }: { onPick: (t: FieldType) => void; big?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={cx("relative flex justify-center", big ? "py-2" : "group/ins h-4")}>
      <button onClick={() => setOpen(!open)} aria-label="Add a question here" className={cx("flex items-center gap-1.5 rounded-full text-sm font-semibold transition", big ? "min-h-11 bg-brand px-5 text-white shadow-sm hover:bg-brand-dark" : "absolute -top-3 size-7 justify-center bg-white text-brand opacity-0 ring-1 ring-brand/40 group-hover/ins:opacity-100 focus:opacity-100", open && "opacity-100")}><Plus size={big ? 16 : 14} aria-hidden />{big && "Add question"}</button>
      {open && <div className={big ? "" : "absolute top-4"}><TypeMenu onPick={(t) => { onPick(t); setOpen(false); }} onClose={() => setOpen(false)} /></div>}
    </div>
  );
}

export function QuestionsEditor({ d, setSections }: { d: FormDef; setSections: (s: FormSection[]) => void }) {
  const [sel, setSel] = useState<string | null>(null);
  const [drag, setDrag] = useState<string | null>(null);
  const fields = d.sections.flatMap((s) => s.fields);
  const edit = (id: string, p: Partial<FormField>) => setSections(d.sections.map((s) => ({ ...s, fields: s.fields.map((f) => (f.id === id ? { ...f, ...p } : f)) })));
  const insert = (si: number, at: number, type: FieldType) => { const f = newField(type); setSections(d.sections.map((s, i) => (i === si ? { ...s, fields: [...s.fields.slice(0, at), f, ...s.fields.slice(at)] } : s))); setSel(f.id); };
  const remove = (id: string) => { setSections(d.sections.map((s) => ({ ...s, fields: s.fields.filter((f) => f.id !== id) }))); setSel(null); };
  const duplicate = (id: string) => { const f = fields.find((x) => x.id === id)!; const c = { ...structuredClone(f), id: rid("q-") }; setSections(d.sections.map((s) => ({ ...s, fields: s.fields.flatMap((x) => (x.id === id ? [x, c] : [x])) }))); setSel(c.id); };
  const move = (id: string, dir: -1 | 1) => {
    const flat = d.sections.flatMap((s, si) => s.fields.map((f) => ({ f, si })));
    const i = flat.findIndex((x) => x.f.id === id), j = i + dir;
    if (j < 0 || j >= flat.length) return;
    const tgt = flat[j].si; const [it] = flat.splice(i, 1); flat.splice(j, 0, { f: it.f, si: tgt });
    setSections(d.sections.map((s, si) => ({ ...s, fields: flat.filter((x) => x.si === si).map((x) => x.f) })));
  };
  const dropOn = (targetId: string | null, si: number) => {
    if (!drag || drag === targetId) return;
    const f = fields.find((x) => x.id === drag)!;
    const without = d.sections.map((s) => ({ ...s, fields: s.fields.filter((x) => x.id !== drag) }));
    setSections(without.map((s, i) => { if (i !== si) return s; const at = targetId ? s.fields.findIndex((x) => x.id === targetId) : s.fields.length; const l = [...s.fields]; l.splice(at < 0 ? l.length : at, 0, f); return { ...s, fields: l }; }));
    setDrag(null);
  };

  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      {d.sections.map((s, si) => (
        <section key={s.id} className="grid gap-1" onDragOver={(e) => e.preventDefault()} onDrop={() => dropOn(null, si)}>
          <div className="rounded-2xl border-t-8 bg-white p-5 shadow-sm ring-1 ring-slate-200" style={{ borderTopColor: d.theme }}>
            <div className="flex items-start gap-2">
              <div className="grid flex-1 gap-1">
                <input className="rounded px-1 text-xl font-bold text-slate-900 hover:bg-slate-50 focus:bg-slate-50" aria-label="Section title" placeholder={d.sections.length > 1 ? `Page ${si + 1} title` : "Section title (optional)"} value={s.title} onChange={(e) => setSections(d.sections.map((x) => (x.id === s.id ? { ...x, title: e.target.value } : x)))} />
                <input className="rounded px-1 text-sm text-slate-500 hover:bg-slate-50 focus:bg-slate-50" aria-label="Section description" placeholder="Description (optional)" value={s.desc ?? ""} onChange={(e) => setSections(d.sections.map((x) => (x.id === s.id ? { ...x, desc: e.target.value } : x)))} />
              </div>
              {d.sections.length > 1 && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">Page {si + 1} of {d.sections.length}</span>}
              {d.sections.length > 1 && <button aria-label="Delete page" onClick={() => { if (!s.fields.length || window.confirm("Delete this page and its questions?")) setSections(d.sections.filter((x) => x.id !== s.id)); }} className="flex size-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-700"><Trash2 size={15} aria-hidden /></button>}
            </div>
          </div>
          <Insert onPick={(t) => insert(si, 0, t)} />
          {s.fields.map((f, fi) => (
            <div key={f.id}>
              <Question f={f} all={fields} tickets={d.tickets} theme={d.theme} active={sel === f.id} dragging={drag === f.id}
                onSelect={() => setSel(f.id)} onChange={(p) => edit(f.id, p)} onUp={() => move(f.id, -1)} onDown={() => move(f.id, 1)} onCopy={() => duplicate(f.id)} onDelete={() => remove(f.id)}
                drag={{ draggable: true, onDragStart: () => setDrag(f.id), onDragEnd: () => setDrag(null), onDragOver: (e: React.DragEvent) => e.preventDefault(), onDrop: (e: React.DragEvent) => { e.stopPropagation(); dropOn(f.id, si); } }} />
              <Insert onPick={(t) => insert(si, fi + 1, t)} />
            </div>
          ))}
          <Insert big onPick={(t) => insert(si, s.fields.length, t)} />
        </section>
      ))}
      <button onClick={() => setSections([...d.sections, { id: rid("sec-"), title: "", fields: [] }])} className="mx-auto min-h-10 rounded-lg px-4 text-sm font-medium text-slate-600 ring-1 ring-dashed ring-slate-300 hover:bg-white">+ Add a page (section)</button>
    </div>
  );
}

function Question({ f, all, tickets, theme, active, dragging, onSelect, onChange, onUp, onDown, onCopy, onDelete, drag }: {
  f: FormField; all: FormField[]; tickets: FormDef["tickets"]; theme: string; active: boolean; dragging: boolean;
  onSelect: () => void; onChange: (p: Partial<FormField>) => void; onUp: () => void; onDown: () => void; onCopy: () => void; onDelete: () => void; drag: Record<string, unknown>;
}) {
  const [more, setMore] = useState(!!f.help || !!f.when?.length);
  const I = ICON[f.type];
  const core = isCore(f.id);
  const setOpt = (i: number, v: string) => onChange({ options: (f.options ?? []).map((o, j) => (j === i ? v : o)) });
  if (!active) return (
    <div {...drag} onClick={onSelect} className={cx("group cursor-pointer rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:ring-slate-300", dragging && "opacity-40")}>
      <div className="flex items-start gap-2">
        <GripVertical size={16} className="mt-1 shrink-0 cursor-grab text-slate-300 opacity-0 group-hover:opacity-100" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className={cx("font-medium", f.label ? "text-slate-900" : "italic text-slate-400")}>{f.label || "Untitled question"}{f.required && <span className="text-red-600"> *</span>}</p>
          {f.help && <p className="text-xs text-slate-500">{f.help}</p>}
          <div className="mt-2 text-sm text-slate-400">
            {CHOICE.has(f.type) ? <ul className="grid gap-1">{(f.options ?? []).slice(0, 5).map((o) => <li key={o} className="flex items-center gap-2">{f.type === "multi" ? <span className="size-3.5 rounded border border-slate-300" /> : f.type === "single" ? <span className="size-3.5 rounded-full border border-slate-300" /> : <span>•</span>}{o}</li>)}{(f.options?.length ?? 0) > 5 && <li>+{f.options!.length - 5} more</li>}</ul>
              : f.type === "heading" ? null : <span className="inline-flex items-center gap-1.5 border-b border-dotted border-slate-300 pb-0.5"><I size={14} aria-hidden />{FIELD_TYPES.find((t) => t.type === f.type)?.label}</span>}
          </div>
          {!!f.when?.length && <p className="mt-2 text-xs text-amber-700">Shown only when a condition matches</p>}
        </div>
      </div>
    </div>
  );
  return (
    <div {...drag} className="rounded-2xl border-l-4 bg-white p-5 shadow-md ring-1 ring-slate-200" style={{ borderLeftColor: theme }}>
      <div className="flex flex-wrap items-start gap-2">
        <textarea autoFocus rows={1} className="field min-h-12 flex-1 resize-none bg-slate-50 text-base font-medium" placeholder={f.type === "heading" ? "Heading" : "Question"} value={f.label} onChange={(e) => onChange({ label: e.target.value })} />
        {!core && <label className="relative"><span className="sr-only">Question type</span>
          <select className="field min-w-48 appearance-none pl-9" value={f.type} onChange={(e) => { const type = e.target.value as FieldType; onChange({ type, ...(CHOICE.has(type) && !f.options?.length ? { options: ["Option 1"] } : {}) }); }}>{FIELD_TYPES.map((t) => <option key={t.type} value={t.type}>{t.label}</option>)}</select>
          <I size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-brand" aria-hidden /><ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden /></label>}
      </div>

      {CHOICE.has(f.type) && <ul className="mt-3 grid gap-1">
        {(f.options ?? []).map((o, i) => <li key={i} className="flex items-center gap-2">
          {f.type === "multi" ? <span className="size-4 shrink-0 rounded border border-slate-300" /> : f.type === "single" ? <span className="size-4 shrink-0 rounded-full border border-slate-300" /> : <span className="w-4 text-center text-xs text-slate-400">{i + 1}.</span>}
          <input className="min-h-10 flex-1 border-b border-transparent px-1 text-sm hover:border-slate-200 focus:border-brand focus:outline-none" aria-label={`Option ${i + 1}`} value={o}
            onChange={(e) => setOpt(i, e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); const l = [...(f.options ?? [])]; l.splice(i + 1, 0, ""); onChange({ options: l }); setTimeout(() => (document.querySelectorAll<HTMLInputElement>(`[aria-label="Option ${i + 2}"]`)[0])?.focus(), 0); } if (e.key === "Backspace" && !o && (f.options?.length ?? 0) > 1) { e.preventDefault(); onChange({ options: f.options!.filter((_, j) => j !== i) }); } }}
            onPaste={(e) => { const t = e.clipboardData.getData("text"); if (t.includes("\n")) { e.preventDefault(); const lines = t.split(/\r?\n/).map((x) => x.trim()).filter(Boolean); const l = [...(f.options ?? [])]; l.splice(i, 1, ...lines); onChange({ options: l.slice(0, 50) }); } }} />
          {(f.options?.length ?? 0) > 1 && <button aria-label={`Remove option ${i + 1}`} onClick={() => onChange({ options: f.options!.filter((_, j) => j !== i) })} className="flex size-8 items-center justify-center rounded text-slate-400 hover:bg-slate-100"><X size={14} aria-hidden /></button>}
        </li>)}
        <li><button onClick={() => onChange({ options: [...(f.options ?? []), `Option ${(f.options?.length ?? 0) + 1}`] })} className="ml-6 min-h-9 text-sm text-brand hover:underline">Add option</button><span className="ml-2 text-xs text-slate-400">Tip: press Enter for the next option, or paste a list</span></li>
      </ul>}
      {f.type === "rating" && <p className="mt-3 flex items-center gap-2 text-sm text-slate-600">Stars<select className="field w-20" value={f.max ?? 5} onChange={(e) => onChange({ max: Number(e.target.value) })}>{[3, 4, 5, 7, 10].map((n) => <option key={n}>{n}</option>)}</select></p>}
      {f.type === "scale" && <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-600">From<select className="field w-20" value={f.min ?? 1} onChange={(e) => onChange({ min: Number(e.target.value) })}>{[0, 1].map((n) => <option key={n}>{n}</option>)}</select>to<select className="field w-20" value={f.max ?? 10} onChange={(e) => onChange({ max: Number(e.target.value) })}>{[3, 4, 5, 6, 7, 8, 9, 10].map((n) => <option key={n}>{n}</option>)}</select></p>}
      {f.type === "heading" && <textarea className="field mt-3 min-h-16 text-sm" placeholder="Text shown under the heading (optional)" value={f.help ?? ""} onChange={(e) => onChange({ help: e.target.value })} />}

      {more && f.type !== "heading" && <div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-3">
        <input className="field text-sm" placeholder="Help text under the question (optional)" value={f.help ?? ""} onChange={(e) => onChange({ help: e.target.value })} />
        {["short", "long", "number", "multi"].includes(f.type) && <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
          {f.type === "number" ? "Allowed range" : f.type === "multi" ? "Choices allowed" : "Length (characters)"}
          <input className="field w-24" type="number" placeholder="min" value={f.min ?? ""} onChange={(e) => onChange({ min: e.target.value === "" ? undefined : Number(e.target.value) })} />–
          <input className="field w-24" type="number" placeholder="max" value={f.max ?? ""} onChange={(e) => onChange({ max: e.target.value === "" ? undefined : Number(e.target.value) })} />
        </div>}
        {!core && <ShowIf f={f} all={all} tickets={tickets} onChange={onChange} />}
      </div>}

      <div className="mt-4 flex flex-wrap items-center justify-end gap-1 border-t border-slate-100 pt-3">
        <button onClick={onUp} aria-label="Move up" className="flex size-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"><ArrowUp size={16} aria-hidden /></button>
        <button onClick={onDown} aria-label="Move down" className="flex size-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"><ArrowDown size={16} aria-hidden /></button>
        <button onClick={onCopy} aria-label="Duplicate" title="Duplicate" className="flex size-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"><Copy size={16} aria-hidden /></button>
        {f.id !== CORE.email && <button onClick={onDelete} aria-label="Delete question" title="Delete" className="flex size-9 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700"><Trash2 size={16} aria-hidden /></button>}
        {f.type !== "heading" && <><span className="mx-2 h-6 w-px bg-slate-200" />
          {f.id !== CORE.email && <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm">Required<input type="checkbox" role="switch" className="peer sr-only" checked={!!f.required} onChange={(e) => onChange({ required: e.target.checked })} /><span className="relative h-5 w-9 rounded-full bg-slate-300 transition after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-white after:transition peer-checked:bg-brand peer-checked:after:translate-x-4" /></label>}
          <button onClick={() => setMore(!more)} aria-expanded={more} className="ml-1 min-h-9 rounded-lg px-2 text-sm text-slate-600 hover:bg-slate-100">{more ? "Less" : "More"}</button></>}
      </div>
    </div>
  );
}

function ShowIf({ f, all, tickets, onChange }: { f: FormField; all: FormField[]; tickets: FormDef["tickets"]; onChange: (p: Partial<FormField>) => void }) {
  const others = all.filter((x) => x.id !== f.id && x.type !== "heading");
  const src = (id: string) => (id === "__ticket" ? tickets.map((t) => t.id) : all.find((x) => x.id === id)?.options ?? []);
  const rules = f.when ?? [];
  const set = (i: number, p: Partial<NonNullable<FormField["when"]>[number]>) => onChange({ when: rules.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  return (
    <div className="grid gap-2 text-sm">
      {rules.length === 0 ? <button onClick={() => onChange({ when: [{ field: tickets.length ? "__ticket" : others[0]?.id ?? "", op: "equals", value: "" }] })} disabled={!others.length && !tickets.length} className="justify-self-start text-brand hover:underline disabled:text-slate-400">+ Show this question only if…</button> : <p className="font-medium text-slate-700">Show only if</p>}
      {rules.map((c, i) => <div key={i} className="flex flex-wrap items-center gap-1">
        <select className="field max-w-56 flex-1" value={c.field} onChange={(e) => set(i, { field: e.target.value, value: "" })}>{tickets.length > 0 && <option value="__ticket">Ticket chosen</option>}{others.map((o) => <option key={o.id} value={o.id}>{(o.label || "Untitled").slice(0, 40)}</option>)}</select>
        <select className="field w-32" value={c.op} onChange={(e) => set(i, { op: e.target.value as typeof c.op })}><option value="equals">is</option><option value="not">is not</option><option value="contains">contains</option><option value="answered">is answered</option></select>
        {c.op !== "answered" && (src(c.field).length ? <select className="field w-44" value={c.value} onChange={(e) => set(i, { value: e.target.value })}><option value="">Choose…</option>{src(c.field).map((o) => <option key={o} value={o}>{c.field === "__ticket" ? tickets.find((t) => t.id === o)?.name : o}</option>)}</select> : <input className="field w-44" value={c.value} onChange={(e) => set(i, { value: e.target.value })} />)}
        <button aria-label="Remove condition" onClick={() => onChange({ when: rules.filter((_, j) => j !== i) })} className="flex size-9 items-center justify-center rounded hover:bg-slate-200"><X size={14} aria-hidden /></button>
      </div>)}
      {rules.length > 0 && rules.length < 5 && <button onClick={() => onChange({ when: [...rules, { field: rules[0].field, op: "equals", value: "" }] })} className="justify-self-start text-xs text-brand hover:underline">+ and also…</button>}
    </div>
  );
}
