"use client";

// One-screen setup for the common cases. Pick Event or Form, fill a few boxes, publish.
// Everything else (more questions, tickets tiers, agenda…) can be added later in the builder.
import { CalendarDays, ClipboardList, LayoutTemplate } from "lucide-react";
import { useState } from "react";
import { CORE, SITE_CATEGORIES, syncSiteEvent, template, type FormDef, type FormField } from "@/lib/forms";
import { useStore } from "@/lib/store";
import { Button, cx, Field, Modal } from "../ui";
import { call } from "./api";

const EXTRA: { id: string; label: string; f: FormField }[] = [
  { id: "phone", label: "Phone", f: { id: CORE.phone, type: "phone", label: "Phone", required: true } },
  { id: "org", label: "Organisation / startup", f: { id: "q-org", type: "short", label: "Organisation / startup" } },
  { id: "college", label: "College", f: { id: "q-college", type: "short", label: "College" } },
  { id: "role", label: "I am a…", f: { id: "q-role", type: "single", label: "You are a", options: ["Founder", "Student", "Researcher", "Investor", "Other"] } },
  { id: "city", label: "City", f: { id: "q-city", type: "short", label: "City" } },
  { id: "msg", label: "Message / question", f: { id: "q-msg", type: "long", label: "Anything you'd like to ask?" } },
];
const TEMPLATES = [
  ["workshop", "Paid workshop"], ["hackathon", "Hackathon"], ["nomination", "Internal nomination"], ["feedback", "Feedback survey"],
] as const;

export function QuickCreate({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string, edit: boolean) => void }) {
  const { update } = useStore();
  const [kind, setKind] = useState<"event" | "form">("event");
  const [f, setF] = useState({ title: "", desc: "", date: "", from: "10:00", to: "13:00", mode: "In person" as "In person" | "Online", venue: "SRIIF Event Hall", link: "", price: 0, seats: 0, onSite: true, category: "Workshop", audience: "public" as FormDef["audience"], visibility: "listed" as FormDef["visibility"], deadline: "" });
  const [extra, setExtra] = useState<string[]>(["phone", "org"]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const set = (p: Partial<typeof f>) => setF({ ...f, ...p });
  const ok = f.title.trim() && (kind === "form" || f.date);

  const build = (): Partial<FormDef> => {
    const fields: FormField[] = [{ id: CORE.name, type: "short", label: "Full name", required: true }, { id: CORE.email, type: "email", label: "Email", required: true }, ...EXTRA.filter((x) => extra.includes(x.id)).map((x) => x.f)];
    const base = { title: f.title.trim(), desc: f.desc, audience: f.audience, sections: [{ id: "sec-1", title: kind === "event" ? "Your details" : "", fields }], rules: { capacity: f.seats, waitlist: f.seats > 0, onePerEmail: true, deadline: f.deadline, approval: false }, confirmation: kind === "event" ? "You're registered! Show the QR ticket at the entrance." : "Thank you! Your response has been recorded." };
    if (kind === "form") return { ...template("blank"), ...base, kind: "form", visibility: f.visibility, tickets: [], payment: "free" };
    return {
      ...template("blank"), ...base, kind: "event", onSite: f.onSite, siteCategory: f.category, payment: f.price > 0 ? "upi" : "free",
      tickets: [{ id: "t-1", name: f.price > 0 ? "Entry" : "General entry", price: f.price, gst: f.price > 0 ? 18 : 0, qty: 0 }],
      event: { start: `${f.date}T${f.from}`, end: `${f.date}T${f.to}`, venue: f.mode === "Online" ? "" : f.venue, mode: f.mode, link: f.link, organiser: "SRIIF", agenda: [], speakers: [], faqs: [], prizes: "", eligibility: "", tags: [f.category] },
    };
  };
  const create = async (publish: boolean) => {
    setBusy(true); setErr("");
    const r = await call<{ def: FormDef }>("", { body: { def: { ...build(), status: publish ? "Open" : "Draft" } } });
    setBusy(false);
    if (r.error) return setErr(r.error);
    update((db) => { syncSiteEvent(db.cms.events, r.def); }, `Created ${r.def.kind} ${r.def.title}`);
    onCreated(r.def.id, !publish);
  };
  const applyTemplate = async (k: (typeof TEMPLATES)[number][0]) => {
    const r = await call<{ def: FormDef }>("", { body: { def: template(k) } });
    if (r.error) return setErr(r.error);
    onCreated(r.def.id, true);
  };

  return (
    <Modal wide open={open} onClose={onClose} title="Create">
      <div className="grid gap-5">
        <div className="grid grid-cols-2 gap-2">
          {([["event", CalendarDays, "Event", "Event page, registration and QR tickets"], ["form", ClipboardList, "Form", "Simple form, like Google Forms"]] as const).map(([k, I, t, d]) => (
            <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k} className={cx("flex items-start gap-3 rounded-xl border-2 p-4 text-left transition", kind === k ? "border-brand bg-brand-50/50" : "border-slate-200 hover:border-slate-300")}>
              <I size={22} className={kind === k ? "text-brand" : "text-slate-400"} aria-hidden /><span><b className="block">{t}</b><span className="text-xs text-slate-500">{d}</span></span>
            </button>))}
        </div>

        <Field label={kind === "event" ? "Event name" : "Form title"}><input className="field text-base" autoFocus maxLength={200} placeholder={kind === "event" ? "e.g. Founder meetup: December" : "e.g. Mentor session request"} value={f.title} onChange={(e) => set({ title: e.target.value })} /></Field>
        <Field label="Short description (optional)"><textarea className="field min-h-16" maxLength={2000} value={f.desc} onChange={(e) => set({ desc: e.target.value })} /></Field>

        {kind === "event" && <>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Date"><input className="field" type="date" required value={f.date} onChange={(e) => set({ date: e.target.value })} /></Field>
            <Field label="From"><input className="field" type="time" value={f.from} onChange={(e) => set({ from: e.target.value })} /></Field>
            <Field label="To"><input className="field" type="time" value={f.to} onChange={(e) => set({ to: e.target.value })} /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-[auto_1fr]">
            <div className="flex h-11 self-end rounded-lg bg-slate-100 p-1 text-sm">{(["In person", "Online"] as const).map((m) => <button key={m} type="button" onClick={() => set({ mode: m })} className={cx("rounded-md px-3", f.mode === m && "bg-white font-semibold shadow-sm")}>{m}</button>)}</div>
            {f.mode === "In person" ? <Field label="Venue"><input className="field" value={f.venue} onChange={(e) => set({ venue: e.target.value })} /></Field> : <Field label="Meeting link"><input className="field" type="url" placeholder="https://meet.google.com/…" value={f.link} onChange={(e) => set({ link: e.target.value })} /></Field>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Entry fee ₹ (0 = free)" hint={f.price > 0 ? "+18% GST · paid by UPI, verified by SRIIF" : undefined}><input className="field" type="number" min={0} value={f.price} onChange={(e) => set({ price: Number(e.target.value) })} /></Field>
            <Field label="Seats (0 = no limit)" hint={f.seats > 0 ? "Waitlist opens when full" : undefined}><input className="field" type="number" min={0} value={f.seats} onChange={(e) => set({ seats: Number(e.target.value) })} /></Field>
          </div>
          <label className="flex flex-wrap items-center gap-2 rounded-xl bg-brand-50/50 p-3 text-sm"><input type="checkbox" checked={f.onSite} onChange={(e) => set({ onSite: e.target.checked })} />Also show on the website&apos;s <b>Events page</b>{f.onSite && <select className="field ml-auto w-44" aria-label="Category" value={f.category} onChange={(e) => set({ category: e.target.value })}>{SITE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>}</label>
        </>}

        {kind === "form" && <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Who can fill it"><select className="field" value={f.audience} onChange={(e) => set({ audience: e.target.value as FormDef["audience"] })}><option value="public">Anyone</option><option value="startups">Only SRIIF startups (logged in)</option><option value="staff">Only SRIIF staff</option></select></Field>
          <Field label="Visibility"><select className="field" value={f.visibility} onChange={(e) => set({ visibility: e.target.value as FormDef["visibility"] })}><option value="listed">Public: listed on the website</option><option value="link">Private: only people with the link</option></select></Field>
          <Field label="Closes after (optional)"><input className="field" type="date" value={f.deadline} onChange={(e) => set({ deadline: e.target.value })} /></Field>
        </div>}

        <div>
          <p className="mb-2 text-sm font-medium text-slate-700">Ask for <span className="font-normal text-slate-500">(name and email are always asked)</span></p>
          <div className="flex flex-wrap gap-2">{EXTRA.map((x) => { const on = extra.includes(x.id); return <button key={x.id} type="button" onClick={() => setExtra(on ? extra.filter((y) => y !== x.id) : [...extra, x.id])} aria-pressed={on} className={cx("min-h-9 rounded-full px-3 text-sm ring-1", on ? "bg-brand text-white ring-brand" : "bg-white text-slate-700 ring-slate-200")}>{on ? "✓ " : "+ "}{x.label}</button>; })}</div>
        </div>

        {err && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800" role="alert">{err}</p>}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          <Button disabled={!ok || busy} onClick={() => create(true)}>{busy ? "Creating…" : "Create & publish"}</Button>
          <Button variant="outline" disabled={!ok || busy} onClick={() => create(false)}>Create & customise</Button>
          <details className="ml-auto text-sm">
            <summary className="flex cursor-pointer items-center gap-1 text-slate-600"><LayoutTemplate size={14} aria-hidden />Templates</summary>
            <div className="absolute z-10 mt-1 grid gap-1 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">{TEMPLATES.map(([k, t]) => <button key={k} onClick={() => applyTemplate(k)} className="min-h-9 rounded-lg px-3 text-left hover:bg-slate-50">{t}</button>)}</div>
          </details>
        </div>
      </div>
    </Modal>
  );
}
