"use client";

// Form & event builder: question palette, sections canvas (drag or arrows to reorder), field settings with
// conditional logic, tickets, event page details, rules and sharing. Saves through the admin API.
import { Eye, Save, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { SITE_CATEGORIES, syncSiteEvent, type FormDef, type FormSection } from "@/lib/forms";
import { useStore } from "@/lib/store";
import { Badge, Button, Card, cx, Field, Modal } from "../ui";
import { call } from "./api";
import { FormRenderer } from "./renderer";
import { ShareButton, ShareHub } from "./share-hub";
import { QuestionsEditor } from "./questions-editor";

const rid = (p: string) => `${p}${Math.random().toString(36).slice(2, 8)}`;
type Tab = "Questions" | "Details" | "Share";

export function Builder({ initial, onSaved }: { initial: FormDef; onSaved: (d: FormDef) => void }) {
  const { update } = useStore();
  const [d, setD] = useState<FormDef>(initial);
  const [tab, setTab] = useState<Tab>("Questions");
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [dirty, setDirty] = useState(false);
  const up = (p: Partial<FormDef>) => { setD({ ...d, ...p }); setDirty(true); };
  const setSections = (sections: FormSection[]) => up({ sections });
  const save = async (status?: FormDef["status"]) => {
    setSaving(true); setMsg("");
    const r = await call<{ def: FormDef }>("", { body: { def: { ...d, ...(status ? { status } : {}) } } });
    setSaving(false);
    if (r.error) return setMsg(r.error);
    update((db) => { syncSiteEvent(db.cms.events, r.def); }, `Updated website listing for ${r.def.title}`);
    setD(r.def); setDirty(false); setMsg(status === "Open" ? "Published" : "Saved"); onSaved(r.def); setTimeout(() => setMsg(""), 2500);
  };
  useEffect(() => { const h = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); }; window.addEventListener("beforeunload", h); return () => window.removeEventListener("beforeunload", h); }, [dirty]);

  return (
    <div className="grid gap-4">
      <div className="sticky top-16 z-20 -mx-4 flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2 md:-mx-8 md:px-8">
        <input className="min-w-0 flex-1 rounded-lg bg-transparent px-2 py-1 text-xl font-bold text-slate-900 hover:bg-white focus:bg-white" aria-label="Form title" value={d.title} onChange={(e) => up({ title: e.target.value })} />
        <Badge tone={d.status === "Open" ? "green" : d.status === "Closed" ? "slate" : "amber"}>{d.status}</Badge>
        {msg && <span className="text-sm text-emerald-700" role="status">{msg}</span>}
        <Button size="sm" variant="outline" onClick={() => setPreview(true)}><Eye size={14} aria-hidden />Preview</Button>
        <ShareButton d={d} onChange={(x) => { setD(x); setDirty(false); onSaved(x); }} />
        <Button size="sm" variant="outline" disabled={saving} onClick={() => save()}><Save size={14} aria-hidden />{dirty ? "Save" : "Saved"}</Button>
        {d.status !== "Open" ? <Button size="sm" disabled={saving} onClick={() => save("Open")}>Publish</Button> : <Button size="sm" variant="outline" disabled={saving} onClick={() => save("Closed")}>Close responses</Button>}
      </div>
      <nav className="flex gap-1 overflow-x-auto border-b border-slate-200" aria-label="Builder sections">{(["Questions", "Details", "Share"] as Tab[]).map((t) => <button key={t} onClick={() => setTab(t)} aria-current={tab === t ? "page" : undefined} className={cx("min-h-11 whitespace-nowrap border-b-2 px-4 text-sm", tab === t ? "border-brand font-semibold text-brand" : "border-transparent text-slate-500")}>{t}</button>)}</nav>

      {tab === "Questions" && <QuestionsEditor d={d} setSections={setSections} />}

      {tab === "Details" && <div className="grid gap-4">
        <Card title="Basics"><div className="grid gap-4 sm:grid-cols-2">
          <Field label="Description" className="sm:col-span-2"><textarea className="field min-h-24" value={d.desc} onChange={(e) => up({ desc: e.target.value })} /></Field>
          <Field label="Type"><select className="field" value={d.kind} onChange={(e) => up({ kind: e.target.value as FormDef["kind"], event: e.target.value === "event" ? d.event ?? { start: "", end: "", venue: "SRIIF, SRIHER, Porur, Chennai", mode: "In person", link: "", organiser: "SRIIF", agenda: [], speakers: [], faqs: [], prizes: "", eligibility: "", tags: [] } : d.event })}><option value="form">Simple form (Google Forms style)</option><option value="event">Event (event page + tickets)</option></select></Field>
          <Field label="Who can fill it"><select className="field" value={d.audience} onChange={(e) => up({ audience: e.target.value as FormDef["audience"] })}><option value="public">Anyone with the link</option><option value="startups">Only logged-in SRIIF startups (internal)</option><option value="staff">Only SRIIF staff</option></select></Field>
          {d.kind === "event" ? <div className="grid gap-2 rounded-xl bg-brand-50/50 p-3 sm:col-span-2">
            <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={d.onSite} onChange={(e) => up({ onSite: e.target.checked })} />Show on the website&apos;s Events page (with a Register button)</label>
            {d.onSite && <div className="flex flex-wrap items-center gap-2 text-sm"><span className="text-slate-600">Category</span><select className="field w-48" value={d.siteCategory} onChange={(e) => up({ siteCategory: e.target.value })}>{SITE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>{d.audience !== "public" && <span className="text-amber-700">Only events open to anyone are shown on the website.</span>}</div>}
          </div> : <Field label="Visibility" hint={d.visibility === "link" ? "Not listed anywhere. The link gets a random ending when you save." : "Shown on the website's Events & forms page."}><select className="field" value={d.visibility} onChange={(e) => up({ visibility: e.target.value as FormDef["visibility"] })}><option value="listed">Public (listed on the website)</option><option value="link">Private (only people with the link)</option></select></Field>}
          <Field label="Closes after (optional)"><input className="field" type="date" value={d.rules.deadline} onChange={(e) => up({ rules: { ...d.rules, deadline: e.target.value } })} /></Field>
          <Field label="Total capacity (0 = no limit)"><input className="field" type="number" min={0} value={d.rules.capacity} onChange={(e) => up({ rules: { ...d.rules, capacity: Number(e.target.value) } })} /></Field>
        </div></Card>
        {d.event && <EventWhen d={d} up={up} />}
        <Card title="Tickets & payment">
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <Field label="Payment" hint={d.payment === "online" ? "Uses the YouPI gateway once SRIIF configures it; until then attendees pay by UPI." : undefined}><select className="field" value={d.payment} onChange={(e) => up({ payment: e.target.value as FormDef["payment"] })}><option value="free">Free</option><option value="upi">UPI / bank transfer with reference (verified by SRIIF)</option><option value="online">Online gateway (YouPI)</option></select></Field>
        </div>
        {d.tickets.length === 0 && <p className="mb-3 text-sm text-slate-500">No tickets: everyone simply registers. Add ticket types for tiers, paid entry or limited seats per type.</p>}
        <div className="grid gap-2">{d.tickets.map((t, i) => (
          <div key={t.id} className="grid items-end gap-2 rounded-xl border border-slate-200 p-3 sm:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto]">
            <Field label="Ticket name"><input className="field" value={t.name} onChange={(e) => up({ tickets: d.tickets.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} /></Field>
            <Field label="Price ₹"><input className="field" type="number" min={0} disabled={d.payment === "free"} value={d.payment === "free" ? 0 : t.price} onChange={(e) => up({ tickets: d.tickets.map((x, j) => (j === i ? { ...x, price: Number(e.target.value) } : x)) })} /></Field>
            <Field label="GST %"><select className="field" value={t.gst} onChange={(e) => up({ tickets: d.tickets.map((x, j) => (j === i ? { ...x, gst: Number(e.target.value) } : x)) })}>{[0, 5, 12, 18, 28].map((g) => <option key={g} value={g}>{g}</option>)}</select></Field>
            <Field label="Seats (0 = no limit)"><input className="field" type="number" min={0} value={t.qty} onChange={(e) => up({ tickets: d.tickets.map((x, j) => (j === i ? { ...x, qty: Number(e.target.value) } : x)) })} /></Field>
            <Field label="Sales end"><input className="field" type="date" value={t.salesEnd ?? ""} onChange={(e) => up({ tickets: d.tickets.map((x, j) => (j === i ? { ...x, salesEnd: e.target.value || undefined } : x)) })} /></Field>
            <button aria-label="Remove ticket" onClick={() => up({ tickets: d.tickets.filter((_, j) => j !== i) })} className="flex size-11 items-center justify-center rounded-lg hover:bg-red-50 hover:text-red-700"><Trash2 size={16} aria-hidden /></button>
            <Field label="Description (optional)" className="sm:col-span-6"><input className="field" value={t.desc ?? ""} onChange={(e) => up({ tickets: d.tickets.map((x, j) => (j === i ? { ...x, desc: e.target.value } : x)) })} /></Field>
          </div>
        ))}</div>
        <Button size="sm" variant="outline" className="mt-3" onClick={() => up({ tickets: [...d.tickets, { id: rid("t-"), name: d.tickets.length ? "VIP" : "General entry", price: 0, gst: d.payment === "free" ? 0 : 18, qty: 0 }] })}>+ Add ticket type</Button>
      </Card>
        <details className="rounded-2xl border border-slate-200 bg-white p-5">
          <summary className="cursor-pointer font-semibold text-slate-900">More options <span className="text-sm font-normal text-slate-500">· look, link, confirmation, waitlist, approval{d.event ? ", agenda, speakers, FAQs, prizes" : ""}</span></summary>
          <div className="mt-4 grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Theme colour"><input className="field h-11" type="color" value={d.theme} onChange={(e) => up({ theme: e.target.value })} /></Field>
              <Field label="Link name" hint={`/e?s=${d.slug}`}><input className="field" value={d.slug} onChange={(e) => up({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} /></Field>
              <Field label="Cover image link (optional)" hint="https:// image, or /img/... from the website" className="sm:col-span-2"><input className="field" value={d.cover} onChange={(e) => up({ cover: e.target.value })} /></Field>
              <Field label="Confirmation message" className="sm:col-span-2"><textarea className="field" value={d.confirmation} onChange={(e) => up({ confirmation: e.target.value })} /></Field>
            </div>
            <div className="mt-4 grid gap-2 rounded-xl bg-slate-50 p-4 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={d.rules.onePerEmail} onChange={(e) => up({ rules: { ...d.rules, onePerEmail: e.target.checked } })} />One response per email</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={d.rules.waitlist} onChange={(e) => up({ rules: { ...d.rules, waitlist: e.target.checked } })} />Waitlist when full</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={d.rules.approval} onChange={(e) => up({ rules: { ...d.rules, approval: e.target.checked } })} />SRIIF approves each registration (shortlisting)</label>
        </div>
            {d.event && <EventExtras d={d} up={up} />}
          </div>
        </details>
      </div>}

      {tab === "Share" && <ShareHub d={d} onChange={(x) => { setD(x); setDirty(false); onSaved(x); }} />}

      <Modal wide open={preview} onClose={() => setPreview(false)} title={`Preview: ${d.title}`}>
        <div className="mx-auto max-w-xl">{d.desc && <p className="mb-4 whitespace-pre-wrap text-sm text-slate-600">{d.desc}</p>}<FormRenderer def={{ ...d, tickets: d.tickets.map((t) => ({ ...t, left: t.qty || null })) }} preview /></div>
      </Modal>
    </div>
  );
}

function EventWhen({ d, up }: { d: FormDef; up: (p: Partial<FormDef>) => void }) {
  const e = d.event!;
  const set = (p: Partial<typeof e>) => up({ event: { ...e, ...p } });
  return (
      <Card title="When & where"><div className="grid gap-3 sm:grid-cols-2">
        <Field label="Starts"><input className="field" type="datetime-local" value={e.start} onChange={(x) => set({ start: x.target.value })} /></Field>
        <Field label="Ends"><input className="field" type="datetime-local" value={e.end} onChange={(x) => set({ end: x.target.value })} /></Field>
        <Field label="Format"><select className="field" value={e.mode} onChange={(x) => set({ mode: x.target.value as typeof e.mode })}><option>In person</option><option>Online</option><option>Hybrid</option></select></Field>
        <Field label="Organiser"><input className="field" value={e.organiser} onChange={(x) => set({ organiser: x.target.value })} /></Field>
        {e.mode !== "Online" && <Field label="Venue" className="sm:col-span-2"><input className="field" value={e.venue} onChange={(x) => set({ venue: x.target.value })} /></Field>}
        {e.mode !== "In person" && <Field label="Online link (shown on tickets only)" className="sm:col-span-2"><input className="field" type="url" placeholder="https://…" value={e.link} onChange={(x) => set({ link: x.target.value })} /></Field>}
        <Field label="Tags (comma separated)" className="sm:col-span-2"><input className="field" value={e.tags.join(", ")} onChange={(x) => set({ tags: x.target.value.split(",").map((t) => t.trim()).filter(Boolean) })} /></Field>
      </div></Card>
  );
}

function EventExtras({ d, up }: { d: FormDef; up: (p: Partial<FormDef>) => void }) {
  const e = d.event!;
  const set = (p: Partial<typeof e>) => up({ event: { ...e, ...p } });
  return (
    <div className="grid gap-4">
      <Card title="Who can join & prizes"><div className="grid gap-3 sm:grid-cols-2">
        <Field label="Eligibility"><textarea className="field min-h-20" value={e.eligibility} onChange={(x) => set({ eligibility: x.target.value })} /></Field>
        <Field label="Prizes / rewards"><textarea className="field min-h-20" value={e.prizes} onChange={(x) => set({ prizes: x.target.value })} /></Field>
      </div></Card>
      <ListEditor title="Agenda" items={e.agenda} blank={{ time: "10:00", title: "" }} cols={[["time", "Time", "w-28"], ["title", "Session", "flex-1"]]} onChange={(agenda) => set({ agenda })} />
      <ListEditor title="Speakers" items={e.speakers} blank={{ name: "", role: "" }} cols={[["name", "Name", "flex-1"], ["role", "Role / organisation", "flex-1"]]} onChange={(speakers) => set({ speakers })} />
      <ListEditor title="FAQs" items={e.faqs} blank={{ q: "", a: "" }} cols={[["q", "Question", "flex-1"], ["a", "Answer", "flex-[2]"]]} onChange={(faqs) => set({ faqs })} />
    </div>
  );
}

function ListEditor<T extends Record<string, string>>({ title, items, blank, cols, onChange }: { title: string; items: T[]; blank: T; cols: [keyof T & string, string, string][]; onChange: (v: T[]) => void }) {
  return <Card title={title}>
    {items.map((it, i) => <div key={i} className="mb-2 flex flex-wrap gap-2 sm:flex-nowrap">{cols.map(([k, l, w]) => <input key={k} aria-label={l} placeholder={l} className={cx("field", w)} value={it[k]} onChange={(e) => onChange(items.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))} />)}<button aria-label="Remove" onClick={() => onChange(items.filter((_, j) => j !== i))} className="flex size-11 shrink-0 items-center justify-center rounded hover:bg-red-50"><Trash2 size={14} aria-hidden /></button></div>)}
    <Button size="sm" variant="outline" onClick={() => onChange([...items, { ...blank }])}>+ Add</Button>
  </Card>;
}
