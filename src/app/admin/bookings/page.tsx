"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Badge, Button, Card, cx, Field, Modal, PageTitle, Table } from "@/components/ui";
import { slotConflict } from "@/lib/facility";
import { Editor, type Row } from "@/components/cms-editor";
import { allows, byName, FACILITY_KINDS, SEED_SPACES, seatTypes, spacesOf, bookable, tierOptions } from "@/lib/facilities";
import { listsOf } from "@/lib/lists";
import { fmtDate, inr, today, uid, useStore } from "@/lib/store";
import type { Booking, FacilityBlock, Startup } from "@/lib/types";
import { bookingCharge, changeSeats, dueLines, monthlyRun, seatLogOf, seatsOn } from "@/lib/charges";
import { addMonths, monthLabel } from "@/lib/months";
import { invoiceTotals, isInter } from "@/lib/gst";

const TABS = ["Schedule", "Requests", "Seating", "Usage & billing", "Spaces & rates"] as const;
// UTC date maths so the week grid does not shift with the browser timezone.
const addDays = (iso: string, n: number) => { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const monday = (iso: string) => addDays(iso, -((new Date(iso + "T00:00:00Z").getUTCDay() + 6) % 7));
const overlaps = (a: string, b: string) => a === b || a === "Full day" || b === "Full day";

/** Master schedule: approve, block, override or allocate rooms, labs and seats. */
export default function FacilityControl() {
  const { db, update, user } = useStore();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Schedule");
  const [week, setWeek] = useState(() => monday(today()));
  const [cell, setCell] = useState<{ facility: string; date: string } | null>(null);
  const [view, setView] = useState<"Agenda" | "Week grid">("Agenda");
  const [fac, setFac] = useState("");
  const [pick, setPick] = useState<{ facility: string; date: string } | null>(null);
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const bookings = db.startups.flatMap((s) => s.bookings.map((b) => ({ s, b })));
  const pending = bookings.filter((x) => x.b.status === "Pending").sort((a, b) => a.b.date.localeCompare(b.b.date));
  const seatReqs = db.startups.flatMap((s) => (s.seatRequests ?? []).filter((r) => r.status === "Pending").map((r) => ({ s, r })));
  const decideSeat = (sid: string, rid: string, ok: boolean) => update((d) => {
    const st = d.startups.find((x) => x.id === sid)!, r = (st.seatRequests ?? []).find((x) => x.id === rid)!;
    r.status = ok ? "Approved" : "Rejected";
    // Approved changes take effect today and are pro-rated on the next due.
    if (ok) changeSeats(d.cms, st, { type: r.type, count: r.count, from: today(), by: user?.name, note: "Seat request approved" }, today());
  }, `${ok ? "Approved" : "Rejected"} seat request`);

  const setStatus = (sid: string, bid: string, status: Booking["status"], why: string) =>
    update((d) => { d.startups.find((x) => x.id === sid)!.bookings.find((x) => x.id === bid)!.status = status; }, why);

  return (
    <>
      <PageTitle title="Facility control" sub="Master schedule for rooms, labs and seating across all startups and external events." />
      <div className="mb-6 flex gap-1 border-b border-slate-200" role="tablist">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cx("min-h-11 border-b-2 px-4 text-sm", tab === t ? "border-brand font-semibold text-brand" : "border-transparent text-slate-500 hover:text-slate-800")}>
            {t}{t === "Requests" && pending.length + seatReqs.length > 0 && <span className="ml-1.5 rounded-full bg-accent px-1.5 text-[11px] font-bold text-white">{pending.length + seatReqs.length}</span>}
          </button>
        ))}
      </div>

      {tab === "Schedule" && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg bg-slate-100 p-1 text-sm" role="tablist" aria-label="Schedule view">
            {(["Agenda", "Week grid"] as const).map((v) => <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={cx("min-h-9 rounded-md px-3", view === v && "bg-white font-semibold shadow-sm")}>{v}</button>)}
          </div>
          <select className="field max-w-60" aria-label="Facility" value={fac} onChange={(e) => setFac(e.target.value)}><option value="">All facilities</option>{bookable(db.cms).map((x) => <option key={x.id}>{x.name}</option>)}</select>
          <Button size="sm" className="ml-auto" onClick={() => setPick({ facility: fac || bookable(db.cms)[0]?.name || "", date: today() })}>+ Allocate or block a slot</Button>
        </div>
      )}
      {tab === "Schedule" && view === "Agenda" && (() => {
        const from = today(), to = addDays(from, 13);
        const items = [
          ...bookings.filter(({ b }) => (b.status === "Approved" || b.status === "Pending") && b.date >= from && b.date <= to && (!fac || b.facility === fac)).map(({ s, b }) => ({ key: b.id, date: b.date, slot: b.slot, facility: b.facility, who: s.name, what: b.purpose, status: b.status as string, s, b })),
          ...db.blocks.filter((x) => x.date >= from && x.date <= to && (!fac || x.facility === fac)).map((x) => ({ key: x.id, date: x.date, slot: x.slot, facility: x.facility, who: x.kind, what: x.reason ?? "", status: "Blocked", s: null, b: null })),
        ].sort((a, b) => a.date.localeCompare(b.date) || a.slot.localeCompare(b.slot));
        const dates = Array.from(new Set(items.map((x) => x.date)));
        return (
          <Card title={`Next 14 days · ${items.length} booking${items.length === 1 ? "" : "s"}`}>
            {dates.length === 0 ? <p className="text-sm text-slate-500">Nothing booked or blocked in the next 14 days.</p> : (
              <div className="grid gap-5">
                {dates.map((d) => (
                  <section key={d}>
                    <h3 className={cx("mb-2 text-sm font-semibold", d === from ? "text-brand" : "text-slate-700")}>{d === from ? "Today · " : ""}{new Date(d + "T00:00:00Z").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" })}</h3>
                    <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                      {items.filter((x) => x.date === d).map((x) => (
                        <li key={x.key} className="flex flex-wrap items-center gap-3 p-3 text-sm">
                          <span className="w-28 shrink-0 font-mono text-xs text-slate-600">{x.slot}</span>
                          <span className="min-w-0 flex-1"><b className="text-slate-900">{x.facility}</b><span className="block truncate text-xs text-slate-500">{x.who}{x.what ? ` · ${x.what}` : ""}</span></span>
                          <Badge tone={x.status === "Blocked" ? "slate" : undefined}>{x.status}</Badge>
                          {x.b && x.s && x.status === "Pending" && <span className="flex gap-1"><Button size="sm" disabled={!!slotConflict(db, x.b.facility, x.b.date, x.b.slot, x.b.id)} onClick={() => setStatus(x.s!.id, x.b!.id, "Approved", `Approved ${x.facility} for ${x.who}`)}>Approve</Button><Button size="sm" variant="outline" onClick={() => setStatus(x.s!.id, x.b!.id, "Rejected", `Rejected ${x.facility} for ${x.who}`)}>Reject</Button></span>}
                          <Button size="sm" variant="ghost" onClick={() => setCell({ facility: x.facility, date: x.date })}>Manage</Button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            )}
          </Card>
        );
      })()}
      <Modal open={!!pick} onClose={() => setPick(null)} title="Allocate or block a slot">
        {pick && <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); setCell(pick); setPick(null); }}>
          <Field label="Facility"><select className="field" value={pick.facility} onChange={(e) => setPick({ ...pick, facility: e.target.value })}>{bookable(db.cms).map((x) => <option key={x.id}>{x.name}</option>)}</select></Field>
          <Field label="Date"><input className="field" type="date" required value={pick.date} onChange={(e) => setPick({ ...pick, date: e.target.value })} /></Field>
          <Button type="submit">Continue</Button>
        </form>}
      </Modal>
      {tab === "Schedule" && view === "Week grid" && (
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1">
              <button onClick={() => setWeek(addDays(week, -7))} aria-label="Previous week" className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-slate-100"><ChevronLeft size={18} aria-hidden /></button>
              <p className="min-w-52 text-center font-semibold">{fmtDate(days[0])} – {fmtDate(days[6])}</p>
              <button onClick={() => setWeek(addDays(week, 7))} aria-label="Next week" className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-slate-100"><ChevronRight size={18} aria-hidden /></button>
              <Button size="sm" variant="outline" onClick={() => setWeek(monday(today()))}>This week</Button>
            </div>
            <p className="flex flex-wrap gap-3 text-xs text-slate-600">
              <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-emerald-200" />Approved</span>
              <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-amber-200" />Pending</span>
              <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-slate-300" />Blocked / event</span>
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[56rem] table-fixed border-collapse text-xs">
              <thead>
                <tr><th className="w-44 p-2 text-left font-semibold text-slate-500">Facility</th>{days.map((d) => <th key={d} className={cx("p-2 text-left font-semibold", d === today() ? "text-brand" : "text-slate-500")}>{new Date(d).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</th>)}</tr>
              </thead>
              <tbody>
                {bookable(db.cms).map((x) => x.name).filter((f) => !fac || f === fac).map((f) => (
                  <tr key={f} className="border-t border-slate-100">
                    <th className="p-2 text-left align-top text-sm font-medium text-slate-800">{f}</th>
                    {days.map((d) => {
                      const bs = bookings.filter((x) => x.b.facility === f && x.b.date === d && (x.b.status === "Approved" || x.b.status === "Pending"));
                      const bl = db.blocks.filter((x) => x.facility === f && x.date === d);
                      return (
                        <td key={d} className="p-1 align-top">
                          <button onClick={() => setCell({ facility: f, date: d })} aria-label={`${f}, ${fmtDate(d)}: ${bs.length + bl.length} entries. Manage`} className={cx("flex min-h-16 w-full flex-col gap-1 rounded-lg border p-1 text-left transition hover:border-brand", d < today() ? "border-slate-100 bg-slate-50/60" : "border-slate-200 bg-white")}>
                            {bl.map((x) => <span key={x.id} className="truncate rounded bg-slate-300 px-1.5 py-0.5 font-medium text-slate-800">{x.slot === "Full day" ? "All day" : x.slot.slice(0, 5)} {x.kind}</span>)}
                            {bs.map(({ s, b }) => <span key={b.id} className={cx("truncate rounded px-1.5 py-0.5 font-medium", b.status === "Approved" ? "bg-emerald-200 text-emerald-950" : "bg-amber-200 text-amber-950")}>{b.slot === "Full day" ? "All day" : b.slot.slice(0, 5)} {s.name.split(" ")[0]}</span>)}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-slate-500">Select a cell to approve requests, allocate a slot to a startup, block it for an external event or maintenance, or override an existing booking.</p>
        </Card>
      )}

      {tab === "Requests" && (
        <Card title="Pending booking requests">
          <Table empty="No pending requests." head={["Date", "Slot", "Facility", "Startup", "Purpose", "Charge", "Clash", ""]} rows={pending.map(({ s, b }) => {
            const clash = slotConflict(db, b.facility, b.date, b.slot, b.id);
            const ch = bookingCharge(db.cms, b);
            return [fmtDate(b.date), b.slot, b.facility, s.name, b.purpose, ch.amount ? <span key="ch" className="text-xs"><b>{inr(ch.amount)}</b> + GST<span className="block text-slate-500">{ch.hours} h × {inr(ch.rate)} · {monthLabel(ch.billedIn)} dues</span></span> : <span key="ch" className="text-xs text-slate-500">Free</span>, clash ? <span key="c" className="text-xs text-red-700">{clash}</span> : <span key="c" className="text-xs text-emerald-700">Free</span>,
              <span key="a" className="flex gap-1"><Button size="sm" disabled={!!clash} onClick={() => setStatus(s.id, b.id, "Approved", `Approved ${b.facility} for ${s.name}`)}>Approve</Button><Button size="sm" variant="outline" onClick={() => setStatus(s.id, b.id, "Rejected", `Rejected ${b.facility} for ${s.name}`)}>Reject</Button></span>];
          })} />
        </Card>
      )}
      {tab === "Requests" && (
        <Card title="Seat change requests" className="mt-6">
          <Table empty="No pending seat requests." head={["Startup", "Now", "Asked for", "New monthly rent (from today, pro-rated)", "Note", ""]} rows={seatReqs.map(({ s, r }) => [
            <span key="n" className="font-medium">{s.name}<span className="block text-xs text-slate-500">{r.by} · {fmtDate(r.on)}</span></span>, `${s.seat.type} × ${s.seat.count}`, `${r.type} × ${r.count}`,
            inr((byName(db.cms, r.type)?.rate ?? 0) * r.count), r.note || "—",
            <span key="a" className="flex gap-1"><Button size="sm" onClick={() => decideSeat(s.id, r.id, true)}>Approve</Button><Button size="sm" variant="outline" onClick={() => decideSeat(s.id, r.id, false)}>Reject</Button></span>,
          ])} />
        </Card>
      )}

      {tab === "Seating" && <Seating />}
      {tab === "Usage & billing" && <UsageBilling />}
      {tab === "Spaces & rates" && <Spaces />}

      {cell && <CellModal key={cell.facility + cell.date} {...cell} onClose={() => setCell(null)} />}
    </>
  );
}

function CellModal({ facility, date, onClose }: { facility: string; date: string; onClose: () => void }) {
  const { db, update } = useStore();
  const fac = byName(db.cms, facility);
  const eligible = db.startups.filter((s) => (s.status === "Active" || s.status === "Onboarded") && !!fac && allows(fac, s.program));
  const [mode, setMode] = useState<"allocate" | "block">("allocate");
  const [a, setA] = useState({ sid: eligible[0]?.id ?? "", slot: listsOf(db.cms).slots[1]?.name ?? listsOf(db.cms).slots[0]?.name ?? "", purpose: "" });
  const [bk, setBk] = useState<{ slot: string; kind: FacilityBlock["kind"]; reason: string }>({ slot: "Full day", kind: "External event", reason: "" });
  const entries = db.startups.flatMap((s) => s.bookings.filter((b) => b.facility === facility && b.date === date).map((b) => ({ s, b })));
  const blocks = db.blocks.filter((b) => b.facility === facility && b.date === date);
  const allocClash = slotConflict(db, facility, date, a.slot);
  const overridden = entries.filter(({ b }) => (b.status === "Approved" || b.status === "Pending") && overlaps(b.slot, bk.slot));
  const set = (s: Startup, b: Booking, status: Booking["status"], why: string) => update((d) => { d.startups.find((x) => x.id === s.id)!.bookings.find((x) => x.id === b.id)!.status = status; }, why);

  return (
    <Modal wide open onClose={onClose} title={`${facility} · ${fmtDate(date)}`}>
      <div className="grid gap-5">
        <Table empty="Nothing scheduled." head={["Slot", "Who", "Status", ""]} rows={[
          ...blocks.map((x) => [x.slot, <span key="w">{x.kind}<span className="block text-xs text-slate-500">{x.reason}</span></span>, <Badge key="s" tone="slate">Blocked</Badge>,
            <button key="r" className="min-h-10 text-xs text-red-700 underline" onClick={() => update((d) => { d.blocks = d.blocks.filter((y) => y.id !== x.id); }, `Removed block on ${facility} ${date}`)}>Remove block</button>]),
          ...entries.map(({ s, b }) => [b.slot, <span key="w">{s.name}<span className="block text-xs text-slate-500">{b.purpose}{b.byAdmin ? " · allocated by SRIIF" : ""}</span></span>, <Badge key="s">{b.status}</Badge>,
            <span key="a" className="flex flex-wrap gap-1">
              {b.status === "Pending" && <Button size="sm" disabled={!!slotConflict(db, facility, date, b.slot, b.id)} onClick={() => set(s, b, "Approved", `Approved ${facility} for ${s.name}`)}>Approve</Button>}
              {b.status === "Pending" && <Button size="sm" variant="outline" onClick={() => set(s, b, "Rejected", `Rejected ${facility} for ${s.name}`)}>Reject</Button>}
              {b.status === "Approved" && <Button size="sm" variant="outline" onClick={() => set(s, b, "Cancelled", `Override: cancelled ${facility} booking of ${s.name}`)}>Override (cancel)</Button>}
            </span>]),
        ]} />

        <div className="rounded-xl border border-slate-200 p-4">
          <div className="mb-3 flex gap-1" role="tablist">
            {(["allocate", "block"] as const).map((m) => <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={cx("min-h-10 rounded-full px-4 text-sm font-medium", mode === m ? "bg-brand-dark text-white" : "bg-slate-100 text-slate-700")}>{m === "allocate" ? "Allocate to a startup" : "Block / external event"}</button>)}
          </div>
          {mode === "allocate" ? (
            <form className="grid gap-3 sm:grid-cols-3" onSubmit={(e) => {
              e.preventDefault();
              if (allocClash || !a.sid) return;
              const s = db.startups.find((x) => x.id === a.sid)!;
              update((d) => { d.startups.find((x) => x.id === a.sid)!.bookings.push({ id: uid(), facility, date, slot: a.slot, purpose: a.purpose, status: "Approved", byAdmin: true }); }, `Allocated ${facility} ${date} to ${s.name}`);
              setA({ ...a, purpose: "" });
            }}>
              <Field label="Startup" hint={eligible.length === 0 ? "No eligible startup for this facility" : `Who can book: ${fac?.tiers ?? "—"}`}><select className="field" value={a.sid} onChange={(e) => setA({ ...a, sid: e.target.value })}>{eligible.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
              <Field label="Slot"><select className="field" value={a.slot} onChange={(e) => setA({ ...a, slot: e.target.value })}>{listsOf(db.cms).slots.map((y) => y.name).map((x) => <option key={x}>{x}</option>)}</select></Field>
              <Field label="Purpose"><input className="field" required value={a.purpose} onChange={(e) => setA({ ...a, purpose: e.target.value })} /></Field>
              {allocClash && <p className="text-sm text-red-700 sm:col-span-3" role="alert">Slot not free: {allocClash}. Override the existing booking first.</p>}
              <Button type="submit" className="sm:col-span-3 sm:justify-self-start" disabled={!!allocClash || !a.sid}>Allocate (approved)</Button>
            </form>
          ) : (
            <form className="grid gap-3 sm:grid-cols-3" onSubmit={(e) => {
              e.preventDefault();
              update((d) => {
                d.blocks.push({ id: uid(), facility, date, ...bk });
                for (const { s, b } of overridden) d.startups.find((x) => x.id === s.id)!.bookings.find((x) => x.id === b.id)!.status = "Cancelled";
              }, `Blocked ${facility} ${date} (${bk.kind})${overridden.length ? `, overriding ${overridden.length} booking(s)` : ""}`);
              setBk({ ...bk, reason: "" });
            }}>
              <Field label="Type"><select className="field" value={bk.kind} onChange={(e) => setBk({ ...bk, kind: e.target.value as FacilityBlock["kind"] })}>{["External event", "Maintenance", "Blocked"].map((x) => <option key={x}>{x}</option>)}</select></Field>
              <Field label="Slot"><select className="field" value={bk.slot} onChange={(e) => setBk({ ...bk, slot: e.target.value })}>{listsOf(db.cms).slots.map((y) => y.name).map((x) => <option key={x}>{x}</option>)}</select></Field>
              <Field label="Reason"><input className="field" required value={bk.reason} onChange={(e) => setBk({ ...bk, reason: e.target.value })} /></Field>
              {overridden.length > 0 && <p className="text-sm text-amber-800 sm:col-span-3" role="alert">This overrides {overridden.length} booking(s): {overridden.map(({ s }) => s.name).join(", ")}. They will be cancelled.</p>}
              <Button type="submit" variant={overridden.length ? "danger" : "primary"} className="sm:col-span-3 sm:justify-self-start">{overridden.length ? "Block and override" : "Block slot"}</Button>
            </form>
          )}
        </div>
      </div>
    </Modal>
  );
}

/** Seat allocation with an effective date. Changes are kept as history and pro-rated on the next due. */
function Seating() {
  const { db, update, user, day } = useStore();
  const types = seatTypes(db.cms);
  const [draft, setDraft] = useState(() => Object.fromEntries(db.startups.map((s) => [s.id, { type: s.seat.type, count: s.seat.count, from: today() }])));
  const [hist, setHist] = useState<Startup | null>(null);
  const live = db.startups.filter((s) => s.status === "Active" || s.status === "Onboarded");
  const cap = types.reduce((a, t) => a + t.capacity, 0);
  const used = live.reduce((a, s) => a + s.seat.count, 0);
  return (
    <Card title={`Seat allocation · ${used} of ${cap} seats in use`}>
      <div className="mb-4 flex flex-wrap gap-2">{types.map((t) => { const u = live.filter((s) => s.seat.type === t.name).reduce((a, s) => a + s.seat.count, 0); return <Badge key={t.id} tone={u > t.capacity ? "red" : u === t.capacity ? "amber" : "green"}>{t.name}: {u}/{t.capacity}</Badge>; })}</div>
      <Table head={["Startup", "Seat type", "Seats", "From", "Billing impact", ""]} rows={db.startups.map((s) => {
        const d = draft[s.id] ?? { type: s.seat.type, count: s.seat.count, from: today() };
        const rate = byName(db.cms, d.type)?.rate ?? s.seat.rate;
        const was = seatsOn(db.cms, s, d.from);
        const changed = d.type !== was.type || d.count !== was.count;
        const set = (p: Partial<typeof d>) => setDraft({ ...draft, [s.id]: { ...d, ...p } });
        const t = types.find((x) => x.name === d.type);
        const over = t && live.filter((x) => x.id !== s.id && x.seat.type === d.type).reduce((a, x) => a + x.seat.count, 0) + d.count > t.capacity;
        const delta = d.count * rate - was.count * was.rate;
        const badDate = !/^\d{4}-\d{2}-\d{2}$/.test(d.from) || d.from < s.onboardedOn.slice(0, 10);
        return [
          <span key="n" className="font-medium">{s.name}<span className="block text-xs text-slate-500">{s.status} · {s.program.replace(" Incubation", "")}</span></span>,
          <select key="t" aria-label={`Seat type for ${s.name}`} className="field min-w-36" value={d.type} onChange={(e) => set({ type: e.target.value })}>{types.filter((x) => allows(x, s.program) || x.name === d.type).map((x) => <option key={x.id} value={x.name}>{x.name} · {inr(x.rate)}</option>)}</select>,
          <input key="c" aria-label={`Seats for ${s.name}`} className="field w-20" type="number" min={0} max={100} value={d.count} onChange={(e) => set({ count: Math.max(0, Math.min(100, Math.round(Number(e.target.value) || 0))) })} />,
          <input key="f" aria-label={`Change from for ${s.name}`} className="field w-40" type="date" min={s.onboardedOn.slice(0, 10)} value={d.from} onChange={(e) => set({ from: e.target.value })} />,
          <span key="i" className="text-xs">{changed ? <>{inr(d.count * rate)}/month <span className={delta >= 0 ? "text-amber-700" : "text-emerald-700"}>({delta >= 0 ? "+" : "−"}{inr(Math.abs(delta))})</span>{Number(d.from.slice(8, 10)) > 1 && <span className="block text-slate-500">pro-rated for {monthLabel(d.from.slice(0, 7))} on the {monthLabel(addMonths(d.from.slice(0, 7), 1))} due</span>}</> : <span className="text-slate-500">{inr(was.count * was.rate)}/month</span>}{over && <span className="block font-semibold text-red-700">Over capacity for {d.type}</span>}</span>,
          <span key="s" className="flex gap-1">
            <Button size="sm" disabled={!changed || badDate} onClick={() => { if (over && !window.confirm(`${d.type} will be over capacity. Save anyway?`)) return; update((x) => { changeSeats(x.cms, x.startups.find((y) => y.id === s.id)!, { ...d, by: user?.name }, day || today()); }, `Seat allocation for ${s.name}: ${d.type} × ${d.count} from ${d.from}`); }}>Save</Button>
            <Button size="sm" variant="ghost" onClick={() => setHist(s)}>History</Button>
          </span>,
        ];
      })} />
      <p className="mt-3 text-xs text-slate-500">Rates come from Spaces &amp; rates. A change from the 1st applies to that month&apos;s due; a mid-month change adds a pro-rated charge or credit line to the next due (Billing → Charges shows the preview). Dues already paid are never changed.</p>
      {hist && <Modal open onClose={() => setHist(null)} title={`Seat history · ${hist.name}`}>
        <Table head={["From", "Seats", "Rate", "Changed by"]} rows={seatLogOf(hist).slice().reverse().map((x) => [fmtDate(x.from), x.count ? `${x.type} × ${x.count}` : "None", inr(byName(db.cms, x.type)?.rate ?? x.rate), <span key="b" className="text-xs">{x.by ?? "—"}{x.note && <span className="block text-slate-500">{x.note}</span>}</span>])} />
      </Modal>}
    </Card>
  );
}

/** What facilities each startup is being billed for: seats, this and last month's usage, and the next due. */
function UsageBilling() {
  const { db, day } = useStore();
  if (!day) return null;
  const b = db.cms.billing, now = day.slice(0, 7), last = addMonths(now, -1), next = addMonths(now, 1);
  const usage = (s: Startup, ym: string) => s.bookings.filter((x) => x.status === "Approved" && x.date.startsWith(ym)).map((x) => ({ x, ch: bookingCharge(db.cms, x) })).filter((u) => u.ch.amount > 0);
  const live = db.startups.filter((s) => s.status === "Active" || s.status === "Onboarded");
  return (
    <Card title="Usage & billing">
      <Table head={["Startup", "Seats now", "Monthly (before GST)", `Usage ${monthLabel(last).slice(0, 3)}`, `Usage ${monthLabel(now).slice(0, 3)} so far`, `${monthLabel(next)} due (est.)`]} rows={live.map((s) => {
        const seats = seatsOn(db.cms, s, day);
        const u1 = usage(s, last), u2 = usage(s, now);
        const sum = (u: typeof u1) => u.reduce((a, y) => a + y.ch.amount, 0);
        const lines = dueLines(db.cms, s, next);
        return [<b key="n">{s.name}</b>, seats.count ? `${seats.type} × ${seats.count}` : "None", inr(monthlyRun(db.cms, s, day)),
          u1.length ? <span key="a" className="text-xs">{inr(sum(u1))}<span className="block text-slate-500">{u1.reduce((a, y) => a + y.ch.hours, 0)} h, on this month&apos;s due</span></span> : "—",
          u2.length ? <span key="b" className="text-xs">{inr(sum(u2))}<span className="block text-slate-500">{u2.reduce((a, y) => a + y.ch.hours, 0)} h, billed next month</span></span> : "—",
          <span key="c" className="text-xs"><b>{inr(invoiceTotals(lines, b.defaultGst, 0, isInter(b, s)).total)}</b><span className="block text-slate-500">{lines.length} line(s) with GST</span></span>];
      })} empty="No active startups." />
      <p className="mt-3 text-xs text-slate-500">Approved bookings of charged labs and rooms are billed with the next month&apos;s dues, at the hourly rate in Spaces &amp; rates. Add-ons such as internet or membership are set in Billing → Charges.</p>
    </Card>
  );
}

/** Facilities master: the single list behind the public page, bookings, seats and billing. */
function Spaces() {
  const { db, update } = useStore();
  const rows = spacesOf(db.cms) as unknown as Row[];
  const edit = (fn: (l: Row[]) => void, why: string) => update((d) => { d.cms.spaces ??= structuredClone(SEED_SPACES); fn(d.cms.spaces as unknown as Row[]); }, why);
  return (
    <>
      <Editor title="Spaces & rates" rows={rows} head={["Facility", "Type", "Who can use", "Rate", "Capacity", "Website", "Booking"]}
        onMove={(id, dir) => edit((l) => { const i = l.findIndex((x) => x.id === id), j = i + dir; if (i >= 0 && j >= 0 && j < l.length) [l[i], l[j]] = [l[j], l[i]]; }, "Reordered facilities")}
        cells={(r) => [<b key="n">{String(r.name)}</b>, String(r.kind), String(r.tiers), Number(r.rate) ? `${inr(Number(r.rate))} / ${r.kind === "Seat" ? "seat / month" : "hour"}` : "Free", String(r.capacity || "—"),
          r.show ? <Badge key="w" tone="green">Shown</Badge> : <Badge key="w">Hidden</Badge>, r.bookable ? <Badge key="b" tone="blue">Bookable</Badge> : <Badge key="b">—</Badge>]}
        fields={[
          { key: "name", label: "Name", required: true, hint: "Bookings refer to this name; rename with care." },
          { key: "kind", label: "Type", type: "select", options: FACILITY_KINDS, hint: "Seat = rented monthly per seat. Others are booked by slot." },
          { key: "tiers", label: "Who can use it", type: "select", options: tierOptions(db.cms), hint: "One program, or all of them" },
          { key: "rate", label: "Rate (₹)", hint: "Seat: per seat per month. Others: per hour of booking. 0 = free." },
          { key: "capacity", label: "Capacity", hint: "Seats available, or people the room holds" },
          { key: "tag", label: "Short label on website card", hint: "e.g. Wet lab, Meetings" },
          { key: "desc", label: "Description", type: "textarea" },
          { key: "img", label: "Photo", type: "image" },
          { key: "show", label: "Show on the public Facilities page", type: "checkbox" },
          { key: "bookable", label: "Startups can book slots", type: "checkbox" },
        ]}
        blank={() => ({ id: uid(), name: "", kind: "Lab", tiers: "All tiers", rate: 0, capacity: 0, tag: "", desc: "", img: "", show: true, bookable: true })}
        onSave={(r) => edit((l) => { const x = { ...r, rate: Number(r.rate) || 0, capacity: Number(r.capacity) || 0 }; const i = l.findIndex((y) => y.id === r.id); if (i >= 0) l[i] = x; else l.push(x); }, `Facilities: saved ${String(r.name)}`)}
        onDelete={(id) => edit((l) => { const i = l.findIndex((y) => y.id === id); if (i >= 0) l.splice(i, 1); }, "Facilities: deleted a facility")} />
      <p className="mt-3 text-sm text-slate-500">One list for everything: the website Facilities page, what each tier can book, seat types at onboarding, and the rates used by the billing run.</p>
    </>
  );
}
