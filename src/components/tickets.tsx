"use client";

// Support tickets: startups raise them, only SRIIF admins answer and close them.
// A startup sees only its own tickets; admins see every startup's tickets.
import { ArrowLeft, Search } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { spacesOf } from "@/lib/facilities";
import { fieldsFor } from "@/lib/custom";
import { listsOf } from "@/lib/lists";
import { CustomFields } from "./custom-fields";
import { fmtDate, nowStamp, today, uid, useStore } from "@/lib/store";
import type { Ticket } from "@/lib/types";
import { Badge, Button, Card, cx, Empty, Field, Modal } from "./ui";

const STEPS: Ticket["status"][] = ["Open", "Assigned", "In progress", "Resolved", "Closed"];
const ACTIVE = new Set<Ticket["status"]>(["Open", "Assigned", "In progress"]);
type Filter = "Needs reply" | "Active" | "Resolved" | "Closed" | "All";
const CANNED = [
  "Thanks for raising this. We are looking into it and will update you today.",
  "This is fixed now. Please check and confirm, or reply here if it is still not working.",
  "Could you share a photo or screenshot and the exact location / time?",
  "We have assigned this to our facilities team. Expect a visit within one working day.",
];

/** Days since a "YYYY-MM-DD…" stamp (0 = today). */
const ageDays = (at: string) => Math.max(0, Math.floor((Date.now() - Date.parse(at.slice(0, 10))) / 864e5));

export function Tickets({ mode }: { mode: "startup" | "admin" }) {
  const { db, user, update } = useStore();
  const params = useSearchParams();
  const [sel, setSel] = useState<string | null>(params.get("t"));
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<Filter>("Active");
  const [q, setQ] = useState("");
  const [reply, setReply] = useState("");
  const cats = listsOf(db.cms).tickets;
  const [f, setF] = useState({ category: cats[0]?.name ?? "Other", subject: "", body: "", priority: "Normal" as Ticket["priority"], expertise: "", slots: "", facility: "" });
  const [fb, setFb] = useState({ rating: 0, note: "" });
  const [tc, setTc] = useState<Record<string, unknown>>({});

  if (!user) return null;
  const mine = mode === "startup" ? db.tickets.filter((t) => t.startupId === user.startupId) : db.tickets;
  const other = mode === "startup" ? "admin" : "startup";
  const needsReply = (t: Ticket) => t.status !== "Closed" && t.messages.at(-1)?.role === other;
  const match: Record<Filter, (t: Ticket) => boolean> = { "Needs reply": needsReply, Active: (t) => ACTIVE.has(t.status), Resolved: (t) => t.status === "Resolved", Closed: (t) => t.status === "Closed", All: () => true };
  const needle = q.trim().toLowerCase();
  const list = mine.filter(match[filter]).filter((t) => !needle || `${t.no} ${t.subject} ${t.category} ${t.raisedBy} ${mode === "admin" ? db.startups.find((s) => s.id === t.startupId)?.name ?? "" : ""}`.toLowerCase().includes(needle))
    .sort((a, b) => (b.messages.at(-1)?.at ?? b.created).localeCompare(a.messages.at(-1)?.at ?? a.created));
  const t = mine.find((x) => x.id === sel) ?? null;
  const startupName = (id: string) => db.startups.find((s) => s.id === id)?.name ?? "—";

  const mentors = db.users.filter((u) => u.role === "mentor" && u.active);
  const staff = db.users.filter((u) => u.role === "admin" && u.active);
  const fac = spacesOf(db.cms);
  const create = () => {
    // The server gives the final number (a startup only sees its own tickets).
    const no = `TCK-${1000 + db.tickets.length + 1}`;
    const asks = cats.find((c) => c.name === f.category)?.asks;
    const meta = asks === "Mentor details" ? { expertise: f.expertise, slots: f.slots } : asks === "Which facility" && f.facility ? { facility: f.facility } : undefined;
    update((d) => {
      d.tickets.push({ id: uid(), no, startupId: user.startupId!, raisedBy: user.name, category: f.category, subject: f.subject, priority: f.priority, status: "Open", created: today(), meta, custom: tc, messages: [{ by: user.name, role: "startup", text: f.body, at: nowStamp() }] });
    }, `Raised ticket (${f.category})`);
    setF({ ...f, subject: "", body: "", expertise: "", slots: "", facility: "" });
    setTc({});
    setOpen(false);
  };

  const patch = (fn: (x: Ticket) => void, audit?: string) => update((d) => { const x = d.tickets.find((y) => y.id === sel); if (x) fn(x); }, audit);

  const send = () => {
    if (!reply.trim()) return;
    patch((x) => {
      x.messages.push({ by: user.name, role: user.role, text: reply.trim(), at: nowStamp() });
      if (mode === "admin" && (x.status === "Open" || x.status === "Assigned")) x.status = "In progress";
      if (mode === "startup" && x.status === "Resolved") x.status = "Open"; // reply re-opens
    }, mode === "admin" ? `Replied on ${t?.no}` : undefined);
    setReply("");
  };

  return (
    <div className="grid gap-6">
      <div className="grid gap-3 sm:grid-cols-4">
        {(["Needs reply", "Active", "Resolved", "Closed"] as const).map((x) => {
          const c = mine.filter(match[x]).length;
          return <button key={x} onClick={() => { setFilter(x); setSel(null); }} aria-pressed={filter === x} className={cx("rounded-xl border bg-white p-3 text-left transition", filter === x ? "border-brand ring-2 ring-brand/20" : "border-slate-200 hover:border-brand")}>
            <span className="block text-xs text-slate-500">{x === "Needs reply" ? (mode === "startup" ? "Awaiting your reply" : "Awaiting SRIIF reply") : x}</span>
            <b className={cx("text-2xl", x === "Needs reply" && c ? "text-red-600" : "text-slate-900")}>{c}</b>
          </button>;
        })}
      </div>
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <div className={cx("grid content-start gap-3", t && "hidden lg:grid")}>
        <div className="flex items-center gap-2">
          <label className="relative flex-1"><span className="sr-only">Search tickets</span><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden /><input className="field pl-9" placeholder="Search tickets" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          {mode === "startup" && <Button size="sm" onClick={() => setOpen(true)}>+ New</Button>}
        </div>
        <div className="flex flex-wrap gap-1 text-xs">{(["Active", "Needs reply", "Resolved", "Closed", "All"] as const).map((x) => <button key={x} aria-pressed={filter === x} onClick={() => setFilter(x)} className={cx("min-h-9 rounded-full px-3 ring-1", filter === x ? "bg-brand text-white ring-brand" : "bg-white text-slate-600 ring-slate-200")}>{x}</button>)}</div>
        {list.length === 0 ? <Empty>{mine.length ? "No tickets match." : mode === "startup" ? "No tickets yet. Raise one when you need help from SRIIF." : "No tickets."}</Empty> : list.map((x) => {
          const last = x.messages.at(-1);
          const waiting = needsReply(x);
          return (
          <button key={x.id} onClick={() => setSel(x.id)} className={cx("rounded-xl border bg-white p-3 text-left", sel === x.id ? "border-brand ring-2 ring-brand/20" : "border-slate-200 hover:border-slate-300")}>
            <div className="flex items-center justify-between gap-2"><span className="text-xs text-slate-500">{x.no} · {x.category}</span><span className="flex gap-1">{x.priority === "High" && <Badge>High</Badge>}<Badge>{x.status}</Badge></span></div>
            <p className="mt-1 font-medium">{x.subject}</p>
            <p className="line-clamp-1 text-xs text-slate-500">{last ? `${last.role === "admin" ? "SRIIF" : last.by}: ${last.text}` : ""}</p>
            <p className="mt-1 flex items-center gap-2 text-xs text-slate-500">{mode === "admin" && <>{startupName(x.startupId)} · </>}{fmtDate(x.created)}{waiting && <span className="rounded-full bg-red-50 px-2 font-semibold text-red-700">{mode === "startup" ? "Your reply needed" : `Waiting ${ageDays(last!.at)}d`}</span>}</p>
          </button>
        ); })}
      </div>
      {t ? (
        <Card title={<span className="flex items-center gap-2"><button onClick={() => setSel(null)} aria-label="Back to tickets" className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-slate-100 lg:hidden"><ArrowLeft size={18} aria-hidden /></button>{t.no} · {t.subject}</span>} action={<Badge>{t.status}</Badge>}>
          <ol className="mb-4 flex items-center gap-1 overflow-x-auto text-[11px]" aria-label="Ticket progress">
            {STEPS.map((st, i) => { const at = STEPS.indexOf(t.status); return <li key={st} className="flex flex-1 items-center gap-1"><span className={cx("flex size-6 shrink-0 items-center justify-center rounded-full font-bold", i <= at ? "bg-brand text-white" : "bg-slate-100 text-slate-400")}>{i + 1}</span><span className={cx("whitespace-nowrap", i === at ? "font-semibold text-brand" : "text-slate-500")}>{st}</span>{i < STEPS.length - 1 && <span className={cx("h-0.5 min-w-3 flex-1", i < at ? "bg-brand" : "bg-slate-200")} />}</li>; })}
          </ol>
          <p className="mb-2 text-xs text-slate-500">{startupName(t.startupId)} · {t.category} · priority {t.priority} · raised by {t.raisedBy} on {fmtDate(t.created)}</p>
          {(t.meta?.expertise || t.meta?.slots || t.meta?.facility) && (
            <dl className="mb-3 grid gap-1 rounded-lg bg-slate-50 p-3 text-xs sm:grid-cols-3">
              {t.meta.expertise && <div><dt className="text-slate-500">Expertise needed</dt><dd className="font-medium">{t.meta.expertise}</dd></div>}
              {t.meta.slots && <div><dt className="text-slate-500">Preferred slots</dt><dd className="font-medium">{t.meta.slots}</dd></div>}
              {t.meta.facility && <div><dt className="text-slate-500">Facility</dt><dd className="font-medium">{t.meta.facility}</dd></div>}
            </dl>
          )}
          {mode === "admin" ? (
            <div className="mb-4 flex flex-wrap items-end gap-2">
              <Field label="Assigned to" className="min-w-56">
                <select className="field" value={t.assignee ?? ""} onChange={(e) => patch((x) => { x.assignee = e.target.value; if (x.assignee && x.status === "Open") x.status = "Assigned"; if (!x.assignee && x.status === "Assigned") x.status = "Open"; }, `Assigned ${t.no} to ${e.target.value || "nobody"}`)}>
                  <option value="">Not assigned</option>
                  <optgroup label="SRIIF staff">{staff.map((u) => <option key={u.id} value={u.name}>{u.name}</option>)}</optgroup>
                  <optgroup label="Mentors">{mentors.map((u) => <option key={u.id} value={`${u.name} (mentor)`}>{u.name}{u.expertise ? ` · ${u.expertise}` : ""}</option>)}</optgroup>
                </select>
              </Field>
              <Field label="Status"><select className="field" value={t.status} onChange={(e) => patch((x) => { x.status = e.target.value as Ticket["status"]; }, `${t.no}: ${e.target.value}`)}>{["Open", "Assigned", "In progress", "Resolved", "Closed"].map((x) => <option key={x}>{x}</option>)}</select></Field>
            </div>
          ) : t.assignee && <p className="mb-4 text-sm text-slate-700">Handled by <b>{t.assignee}</b></p>}
          {fieldsFor(db.cms, "Ticket").length > 0 && (
            <TicketDetails key={t.id} values={t.custom} editable={mode === "admin"} onSave={(v) => patch((x) => { x.custom = v; }, `Updated details on ${t.no}`)} />
          )}
          {t.feedback && <p className="mb-4 text-sm text-slate-700">Feedback: {"★".repeat(t.feedback.rating)}{"☆".repeat(5 - t.feedback.rating)} {t.feedback.note && `· ${t.feedback.note}`}</p>}
          <div className="grid gap-3">
            {t.messages.map((m, i) => (
              <div key={i} className={cx("max-w-[85%] rounded-xl p-3 text-sm", m.role === "admin" ? "justify-self-end bg-brand text-white" : "bg-slate-100")}>
                <p className={cx("mb-1 text-xs", m.role === "admin" ? "text-white/70" : "text-slate-500")}>{m.by}{m.role === "admin" && " (SRIIF)"} · {m.at}</p>
                <p className="whitespace-pre-wrap">{m.text}</p>
              </div>
            ))}
          </div>
          {t.status !== "Closed" ? (
            <div className="mt-4 grid gap-2">
              {mode === "admin" && <div className="flex flex-wrap gap-1.5" aria-label="Quick replies">{CANNED.map((c) => <button key={c} type="button" onClick={() => setReply(c)} className="min-h-9 max-w-xs truncate rounded-full bg-slate-100 px-3 text-xs text-slate-700 hover:bg-brand-50" title={c}>{c}</button>)}</div>}
              <textarea className="field min-h-20" placeholder="Write a reply…" value={reply} onChange={(e) => setReply(e.target.value)} />
              <div className="flex flex-wrap gap-2">
                <Button onClick={send} disabled={!reply.trim()}>Send</Button>
                {mode === "admin" && t.status !== "Resolved" && <Button variant="outline" onClick={() => patch((x) => { x.status = "Resolved"; }, `Resolved ${t.no}`)}>Mark resolved</Button>}
                {mode === "admin" && <Button variant="outline" onClick={() => patch((x) => { x.status = "Closed"; }, `Closed ${t.no}`)}>Close</Button>}
                {mode === "startup" && t.status === "Resolved" && <Button variant="outline" onClick={() => patch((x) => { x.status = "Closed"; })}>Confirm & close</Button>}
              </div>
            </div>
          ) : <p className="mt-4 flex flex-wrap items-center gap-3 text-sm text-slate-500">This ticket is closed.{mode === "startup" && <Button size="sm" variant="outline" onClick={() => patch((x) => { x.status = "Open"; x.messages.push({ by: user.name, role: user.role, text: "Re-opened: the issue is back.", at: nowStamp() }); })}>Re-open</Button>}</p>}
          {mode === "startup" && !t.feedback && (t.status === "Resolved" || t.status === "Closed") && (
            <form className="mt-4 grid gap-2 rounded-lg border border-slate-200 p-3" onSubmit={(e) => { e.preventDefault(); if (!fb.rating) return; patch((x) => { x.feedback = fb; }); setFb({ rating: 0, note: "" }); }}>
              <p className="text-sm font-semibold">How was the help?</p>
              <div className="flex gap-1" role="radiogroup" aria-label="Rating">{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} role="radio" aria-checked={fb.rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setFb({ ...fb, rating: n })} className={cx("grid size-10 place-items-center rounded-lg text-xl", n <= fb.rating ? "text-amber-500" : "text-slate-300")}>★</button>)}</div>
              <input className="field" placeholder="Comment (optional)" value={fb.note} onChange={(e) => setFb({ ...fb, note: e.target.value })} />
              <Button type="submit" size="sm" disabled={!fb.rating} className="justify-self-start">Send feedback</Button>
            </form>
          )}
        </Card>
      ) : <div className="hidden lg:block"><Empty>Select a ticket to see the conversation.</Empty></div>}
    </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Raise a ticket to SRIIF">
        <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); create(); }}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category"><select className="field" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{cats.map((c) => <option key={c.id}>{c.name}</option>)}</select></Field>
            <Field label="Priority"><select className="field" value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value as Ticket["priority"] })}>{["Low", "Normal", "High"].map((c) => <option key={c}>{c}</option>)}</select></Field>
          </div>
          {cats.find((c) => c.name === f.category)?.asks === "Mentor details" && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Expertise needed"><input className="field" required placeholder="e.g. regulatory, fundraising" value={f.expertise} onChange={(e) => setF({ ...f, expertise: e.target.value })} /></Field>
              <Field label="Preferred time slots"><input className="field" required placeholder="e.g. Tue/Thu after 3 pm" value={f.slots} onChange={(e) => setF({ ...f, slots: e.target.value })} /></Field>
            </div>
          )}
          {cats.find((c) => c.name === f.category)?.asks === "Which facility" && <Field label="Which facility"><select className="field" value={f.facility} onChange={(e) => setF({ ...f, facility: e.target.value })}><option value="">General / not listed</option>{fac.map((x) => <option key={x.id}>{x.name}</option>)}</select></Field>}
          <Field label="Subject"><input className="field" required value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /></Field>
          <Field label="Details"><textarea className="field min-h-28" required value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></Field>
          <CustomFields entity="Ticket" values={tc} onChange={setTc} who="startup" startupId={user.startupId} className="grid gap-3 sm:grid-cols-2" />
          <Button type="submit">Submit ticket</Button>
          <p className="text-xs text-slate-500">SRIIF reads every ticket and assigns it to staff or a mentor. You are told when it moves.</p>
        </form>
      </Modal>
    </div>
  );
}

/** Custom ticket fields: admins edit and save; startups read. */
function TicketDetails({ values, editable, onSave }: { values?: Record<string, unknown>; editable: boolean; onSave: (v: Record<string, unknown>) => void }) {
  const [v, setV] = useState(values ?? {});
  const [ok, setOk] = useState(false);
  return (
    <form className="mb-4 rounded-lg border border-slate-200 p-3" onSubmit={(e) => { e.preventDefault(); onSave(v); setOk(true); }}>
      <CustomFields entity="Ticket" values={v} who={editable ? "admin" : "mentor"} onChange={(x) => { setV(x); setOk(false); }} className="grid gap-3 sm:grid-cols-2" />
      {editable && <div className="mt-3 flex items-center gap-2"><Button size="sm" type="submit">Save details</Button>{ok && <span className="text-xs text-emerald-700">Saved</span>}</div>}
    </form>
  );
}
