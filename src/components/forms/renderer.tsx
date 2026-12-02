"use client";

// Fills in a form: sections with a progress bar, conditional questions, inline validation, ticket choice and
// a saved draft. Used by the public page and by the builder's live preview (no submit there).
import { Check, ChevronLeft, ChevronRight, Star, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { checkAnswer, CORE, type FormDef, type FormField, ticketTotal, visible } from "@/lib/forms";
import { inr } from "@/lib/store";
import { Button, cx } from "../ui";
import { uploadFormFile } from "./api";

type Ticket = FormDef["tickets"][number] & { left?: number | null };
export type Answers = Record<string, unknown>;

export function FormRenderer({ def, preview, initial, onSubmit, busy, serverErrors }: {
  def: Pick<FormDef, "slug" | "sections" | "theme" | "payment"> & { tickets: Ticket[] };
  preview?: boolean; initial?: Answers; busy?: boolean; serverErrors?: Record<string, string>;
  onSubmit?: (a: Answers, ticketId: string | undefined, qty: number) => void;
}) {
  const key = `sriif-form-draft-${def.slug}`;
  const [a, setA] = useState<Answers>(initial ?? {});
  const [step, setStep] = useState(0);
  const [ticket, setTicket] = useState<string | undefined>(def.tickets.find((t) => t.left !== 0)?.id);
  const [qty, setQty] = useState(1);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState(false);
  useEffect(() => { if (preview) return; try { const d = JSON.parse(localStorage.getItem(key) ?? "null"); if (d) setA((x) => ({ ...d, ...x })); } catch { /* none */ } }, [key, preview]);  
  useEffect(() => { if (preview || !touched) return; try { const { [CORE.email]: _e, ...rest } = a; void _e; localStorage.setItem(key, JSON.stringify(rest)); } catch { /* storage blocked */ } }, [a, key, preview, touched]);
  useEffect(() => { if (serverErrors) setErrs(serverErrors); }, [serverErrors]);  

  const sections = def.sections;
  const ctx = { ...a, __ticket: ticket };
  const hasTickets = def.tickets.length > 0;
  const last = step === sections.length - 1 + (hasTickets ? 1 : 0);
  const onTicketStep = hasTickets && step === sections.length;
  const cur = onTicketStep ? null : sections[step];
  const set = (id: string, v: unknown) => { setA({ ...a, [id]: v }); setTouched(true); if (errs[id]) setErrs({ ...errs, [id]: "" }); };
  const check = (fields: FormField[]) => { const e: Record<string, string> = {}; fields.filter((f) => visible(f, ctx)).forEach((f) => { const m = checkAnswer(f, a[f.id]); if (m) e[f.id] = m; }); setErrs(e); return !Object.keys(e).length; };
  const next = () => { if (cur && !preview && !check(cur.fields)) return; setStep(step + 1); window.scrollTo?.({ top: 0, behavior: "smooth" }); };
  const submit = () => {
    if (preview) return;
    if (cur && !check(cur.fields)) return;
    if (!sections.every((sec) => check(sec.fields) || (setStep(sections.indexOf(sec)), false))) return;
    try { localStorage.removeItem(key); } catch { /* ignore */ }
    onSubmit?.(a, ticket, qty);
  };
  const steps = sections.length + (hasTickets ? 1 : 0);
  const picked = def.tickets.find((t) => t.id === ticket);

  return (
    <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); if (last) submit(); else next(); }} noValidate>
      {steps > 1 && <div>
        <div className="mb-1 flex justify-between text-xs text-slate-500"><span>Step {step + 1} of {steps}</span><span>{onTicketStep ? "Tickets" : cur?.title}</span></div>
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full transition-all" style={{ width: `${((step + 1) / steps) * 100}%`, background: def.theme }} /></div>
      </div>}
      {cur && <>
        {(cur.title || cur.desc) && <div>{cur.title && <h2 className="text-lg font-bold text-slate-900">{cur.title}</h2>}{cur.desc && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{cur.desc}</p>}</div>}
        {cur.fields.filter((f) => visible(f, ctx)).map((f) => <Question key={f.id} f={f} v={a[f.id]} err={errs[f.id]} theme={def.theme} slug={def.slug} preview={preview} onChange={(v) => set(f.id, v)} />)}
      </>}
      {onTicketStep && <div className="grid gap-3">
        <h2 className="text-lg font-bold text-slate-900">Choose your ticket</h2>
        {def.tickets.map((t) => { const soldOut = t.left === 0; return (
          <label key={t.id} className={cx("flex cursor-pointer items-start gap-3 rounded-xl border p-4", ticket === t.id ? "border-2" : "border-slate-200", soldOut && "opacity-60")} style={ticket === t.id ? { borderColor: def.theme } : undefined}>
            <input type="radio" name="ticket" className="mt-1" checked={ticket === t.id} onChange={() => setTicket(t.id)} />
            <span className="flex-1"><b className="block">{t.name}</b>{t.desc && <span className="block text-sm text-slate-600">{t.desc}</span>}<span className="text-xs text-slate-500">{t.left === null || t.left === undefined ? "" : soldOut ? "Sold out · join the waitlist" : `${t.left} left`}{t.salesEnd ? ` · sales end ${t.salesEnd}` : ""}</span></span>
            <b className="whitespace-nowrap">{t.price ? `${inr(t.price)}${t.gst ? ` + ${t.gst}% GST` : ""}` : "Free"}</b>
          </label>); })}
        {picked && picked.price > 0 && <label className="flex items-center gap-3 text-sm">Quantity<select className="field w-24" value={qty} onChange={(e) => setQty(Number(e.target.value))}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select><span className="ml-auto text-base">Total <b>{inr(ticketTotal(picked, qty))}</b></span></label>}
        {picked && picked.price > 0 && <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">After you register, pay by UPI from your ticket page and enter the reference. Your ticket is confirmed once SRIIF verifies the payment.</p>}
      </div>}
      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
        {step > 0 && <Button type="button" variant="outline" onClick={() => setStep(step - 1)}><ChevronLeft size={16} aria-hidden />Back</Button>}
        <Button type="submit" disabled={busy || (preview && last)} className="ml-auto" style={{ background: def.theme }}>{last ? (busy ? "Submitting…" : preview ? "Submit (preview)" : "Submit") : <>Next<ChevronRight size={16} aria-hidden /></>}</Button>
      </div>
      {!preview && touched && <p className="text-right text-[11px] text-slate-400">Draft saved on this device</p>}
    </form>
  );
}

function Question({ f, v, err, theme, slug, preview, onChange }: { f: FormField; v: unknown; err?: string; theme: string; slug: string; preview?: boolean; onChange: (v: unknown) => void }) {
  const [up, setUp] = useState(""); const [upErr, setUpErr] = useState("");
  const id = `q-${f.id}`;
  if (f.type === "heading") return <div className="border-l-4 pl-3" style={{ borderColor: theme }}><p className="font-semibold text-slate-900">{f.label}</p>{f.help && <p className="whitespace-pre-wrap text-sm text-slate-600">{f.help}</p>}</div>;
  const label = <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-800">{f.label}{f.required && <span className="text-red-600"> *</span>}</label>;
  const help = f.help && <p className="mb-1.5 text-xs text-slate-500">{f.help}</p>;
  const cls = cx("field", err && "border-red-400");
  const str = v === undefined || v === null ? "" : String(v);
  const body = (() => {
    switch (f.type) {
      case "long": return <textarea id={id} className={cx(cls, "min-h-28")} maxLength={f.max ?? 4000} placeholder={f.placeholder} value={str} onChange={(e) => onChange(e.target.value)} />;
      case "single": return <div className="grid gap-1.5" role="radiogroup" aria-labelledby={id}>{(f.options ?? []).map((o) => <label key={o} className={cx("flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 text-sm", str === o ? "border-2 bg-slate-50" : "border-slate-200")} style={str === o ? { borderColor: theme } : undefined}><input type="radio" name={id} checked={str === o} onChange={() => onChange(o)} />{o}</label>)}</div>;
      case "multi": { const list = Array.isArray(v) ? (v as string[]) : []; return <div className="grid gap-1.5">{(f.options ?? []).map((o) => <label key={o} className={cx("flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 text-sm", list.includes(o) ? "border-2 bg-slate-50" : "border-slate-200")} style={list.includes(o) ? { borderColor: theme } : undefined}><input type="checkbox" checked={list.includes(o)} onChange={() => onChange(list.includes(o) ? list.filter((x) => x !== o) : [...list, o])} />{o}</label>)}</div>; }
      case "dropdown": return <select id={id} className={cls} value={str} onChange={(e) => onChange(e.target.value)}><option value="">Choose…</option>{(f.options ?? []).map((o) => <option key={o}>{o}</option>)}</select>;
      case "rating": return <div className="flex gap-1" role="radiogroup" aria-label={f.label}>{Array.from({ length: f.max ?? 5 }, (_, i) => i + 1).map((n) => <button type="button" key={n} role="radio" aria-checked={Number(v) === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => onChange(n)} className="flex size-11 items-center justify-center rounded-lg hover:bg-slate-50"><Star size={26} fill={Number(v) >= n ? "#F5A623" : "none"} className={Number(v) >= n ? "text-amber-500" : "text-slate-300"} aria-hidden /></button>)}</div>;
      case "scale": { const lo = f.min ?? 1, hi = f.max ?? 10; return <div className="flex flex-wrap gap-1" role="radiogroup" aria-label={f.label}>{Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map((n) => <button type="button" key={n} role="radio" aria-checked={Number(v) === n} onClick={() => onChange(n)} className={cx("flex size-11 items-center justify-center rounded-lg border text-sm font-semibold", Number(v) === n ? "text-white" : "border-slate-200 text-slate-700 hover:bg-slate-50")} style={Number(v) === n ? { background: theme, borderColor: theme } : undefined}>{n}</button>)}</div>; }
      case "consent": return <label className="flex cursor-pointer items-start gap-3 text-sm"><input id={id} type="checkbox" className="mt-1" checked={v === true} onChange={(e) => onChange(e.target.checked)} /><span>{f.label}{f.required && <span className="text-red-600"> *</span>}</span></label>;
      case "file": return <div>
        <label className={cx("inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 px-4 text-sm hover:bg-slate-50", preview && "pointer-events-none opacity-60")}><Upload size={16} aria-hidden />{up || (v && typeof v === "object" ? (v as { name: string }).name : "Choose file (PDF, JPG, PNG · 5 MB)")}
          <input type="file" className="sr-only" accept=".pdf,.png,.jpg,.jpeg" disabled={preview} onChange={async (e) => { const file = e.target.files?.[0]; e.target.value = ""; if (!file) return; setUp("Uploading…"); setUpErr(""); try { const r = await uploadFormFile(slug, file); onChange(r); setUp(""); } catch (x) { setUp(""); setUpErr(x instanceof Error ? x.message : "Upload failed."); } }} /></label>
        {v && typeof v === "object" ? <Check size={16} className="ml-2 inline text-emerald-600" aria-label="Uploaded" /> : null}
        {upErr && <p className="mt-1 text-xs text-red-700">{upErr}</p>}
      </div>;
      default: {
        const type = f.type === "email" ? "email" : f.type === "phone" ? "tel" : f.type === "number" ? "number" : f.type === "date" ? "date" : f.type === "time" ? "time" : f.type === "url" ? "url" : "text";
        return <input id={id} className={cls} type={type} inputMode={f.type === "phone" ? "tel" : undefined} autoComplete={f.id === CORE.name ? "name" : f.id === CORE.email ? "email" : f.id === CORE.phone ? "tel" : undefined} min={f.min} max={f.max} maxLength={f.type === "short" ? f.max ?? 200 : undefined} placeholder={f.placeholder} value={str} onChange={(e) => onChange(f.type === "number" && e.target.value !== "" ? Number(e.target.value) : e.target.value)} />;
      }
    }
  })();
  return <div>{f.type !== "consent" && label}{help}{body}{err && <p className="mt-1 text-xs font-medium text-red-700" role="alert">{err}</p>}</div>;
}
