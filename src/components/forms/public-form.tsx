"use client";

// Public page for a form or event (/e?s=slug). Events get an Unstop/Luma-style page; plain forms a clean card.
import { CalendarDays, Clock, MapPin, Mic2, Trophy, Users, Video } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { FormDef } from "@/lib/forms";
import { inr } from "@/lib/store";
import { cx } from "../ui";
import { call } from "./api";
import { type Answers, FormRenderer } from "./renderer";

type Pub = Omit<FormDef, "createdBy" | "views" | "starts" | "tickets"> & { tickets: (FormDef["tickets"][number] & { left: number | null })[]; seatsLeft: number | null; registered: number };
const when = (iso: string) => (iso ? new Date(iso).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "");

export function Countdown({ to }: { to: string }) {
  const [now, setNow] = useState(0);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []); // eslint-disable-line react-hooks/set-state-in-effect
  const ms = Date.parse(to) - now;
  if (!now || !to || ms <= 0) return null;
  const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
  return <div className="flex gap-2" aria-label="Time until the event">{[[d, "days"], [h, "hrs"], [m, "min"], [s, "sec"]].map(([v, l]) => <span key={l} className="min-w-14 rounded-lg bg-white/15 px-2 py-1.5 text-center"><b className="block text-xl tabular-nums">{v}</b><span className="text-[10px] uppercase tracking-wide opacity-80">{l}</span></span>)}</div>;
}

type Listed = { slug: string; title: string; kind: string; desc: string; cover: string; theme: string; event: { start: string; venue: string; mode: string; tags: string[] } | null; deadline: string; price: number; seatsLeft: number | null };

/** Public events & forms (only listed ones; private link-only forms never appear). */
function Listing() {
  const [list, setList] = useState<Listed[] | null>(null);
  const [k, setK] = useState<"All" | "Events" | "Forms">("All");
  useEffect(() => { call<{ forms: Listed[] }>("/listed").then((r) => setList(r.forms ?? [])); }, []);
  const shown = (list ?? []).filter((f) => k === "All" || (k === "Events" ? f.kind === "event" : f.kind !== "event"));
  return (
    <div className="bg-slate-50 px-4 py-12">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-3xl font-bold text-slate-900 md:text-4xl">Events & registrations</h1>
        <p className="mt-2 text-slate-600">Workshops, meetups, hackathons and open calls from SRIIF.</p>
        <div className="my-6 flex gap-2">{(["All", "Events", "Forms"] as const).map((x) => <button key={x} onClick={() => setK(x)} aria-pressed={k === x} className={cx("min-h-10 rounded-full px-4 text-sm font-medium ring-1", k === x ? "bg-brand text-white ring-brand" : "bg-white text-slate-700 ring-slate-200")}>{x}</button>)}</div>
        {!list ? <p className="text-slate-500">Loading…</p> : shown.length === 0 ? <p className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">Nothing open right now. Check back soon.</p> : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{shown.map((f) => (
            <li key={f.slug}><a href={`/e?s=${f.slug}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="relative h-32" style={{ background: `linear-gradient(135deg, ${f.theme}, #071F3A)` }}>{f.cover && <img src={f.cover} alt="" className="h-full w-full object-cover opacity-70" />}{/* eslint-disable-line @next/next/no-img-element */}
                <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold uppercase text-slate-800">{f.kind === "event" ? "Event" : "Form"}</span></div>
              <div className="flex flex-1 flex-col p-4">
                <b className="text-lg text-slate-900 group-hover:text-brand">{f.title}</b>
                {f.event?.start && <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600"><CalendarDays size={14} aria-hidden />{when(f.event.start)}</p>}
                {f.event && <p className="flex items-center gap-1.5 text-sm text-slate-600"><MapPin size={14} aria-hidden />{f.event.mode === "Online" ? "Online" : f.event.venue}</p>}
                <p className="mt-2 line-clamp-2 flex-1 text-sm text-slate-500">{f.desc}</p>
                <p className="mt-3 flex items-center justify-between text-sm"><b>{f.price ? `From ${inr(f.price)}` : "Free"}</b><span className="text-slate-500">{f.seatsLeft !== null ? `${f.seatsLeft} seats left` : f.deadline ? `Closes ${f.deadline}` : ""}</span></p>
              </div>
            </a></li>
          ))}</ul>
        )}
      </div>
    </div>
  );
}

export function PublicForm() {
  const slug = useSearchParams().get("s") ?? "";
  return slug ? <OneForm slug={slug} /> : <Listing />;
}

function OneForm({ slug }: { slug: string }) {
  const router = useRouter();
  const [f, setF] = useState<Pub | null>(null);
  const [me, setMe] = useState<{ name: string; email: string; phone: string } | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>();
  const [open, setOpen] = useState(false);
  const started = useRef(false);
  const formRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!slug) return; call<{ form: Pub; me: typeof me }>(`/public/${encodeURIComponent(slug)}`).then((r) => { if (r.error) setErr(r.error); else { setF(r.form); setMe(r.me); } }); }, [slug]);

  const start = () => { if (!started.current && f) { started.current = true; void call(`/public/${encodeURIComponent(f.slug)}`, { body: { start: true } }); } };
  const submit = async (answers: Answers, ticketId: string | undefined, qty: number) => {
    setBusy(true); setErr("");
    const r = await call<{ token: string }>(`/public/${encodeURIComponent(slug)}`, { body: { answers, ticketId, qty } });
    setBusy(false);
    if (r.error) { setErr(r.error); setFieldErrs(r.errors); return; }
    router.push(`/ticket?t=${encodeURIComponent(r.token)}&new=1`);
  };

  if (err && !f) return <div className="mx-auto max-w-xl px-4 py-20 text-center"><h1 className="text-2xl font-bold text-slate-900">{err}</h1><p className="mt-2 text-slate-600">Check the link, or contact SRIIF.</p></div>;
  if (!f) return <div className="p-10 text-center text-slate-500">Loading…</div>;
  const closed = f.status !== "Open" || (!!f.rules.deadline && new Date().toISOString().slice(0, 10) > f.rules.deadline);
  const initial = me ? { f_name: me.name, f_email: me.email, f_phone: me.phone } : undefined;
  const form = (
    <div ref={formRef} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7" onFocus={start}>
      {closed ? <p className="text-center text-slate-600">{f.status === "Draft" ? "This form is a draft (only admins can see it)." : "Registrations are closed."}</p>
        : <>{err && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800" role="alert">{err}</p>}<FormRenderer def={f} initial={initial} busy={busy} serverErrors={fieldErrs} onSubmit={submit} /></>}
    </div>
  );
  const ev = f.event;
  const minPrice = f.tickets.length ? Math.min(...f.tickets.map((t) => t.price)) : 0;

  if (f.kind !== "event" || !ev) return (
    <div className="min-h-[70vh] bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-4 overflow-hidden rounded-2xl bg-white shadow-sm"><div className="h-2.5" style={{ background: f.theme }} />
          {f.cover && <img src={f.cover} alt="" className="max-h-56 w-full object-cover" />}{/* eslint-disable-line @next/next/no-img-element */}
          <div className="p-6"><h1 className="text-2xl font-bold text-slate-900 md:text-3xl">{f.title}</h1>{f.desc && <p className="mt-2 whitespace-pre-wrap text-slate-600">{f.desc}</p>}{f.rules.deadline && <p className="mt-3 text-sm text-slate-500">Closes {f.rules.deadline}</p>}</div>
        </div>
        {form}
      </div>
    </div>
  );

  return (
    <div className="bg-slate-50 pb-16">
      <section className="relative overflow-hidden text-white" style={{ background: `linear-gradient(135deg, ${f.theme}, #071F3A)` }}>
        {f.cover && <img src={f.cover} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />}{/* eslint-disable-line @next/next/no-img-element */}
        <div className="relative mx-auto grid max-w-6xl gap-6 px-4 py-12 md:grid-cols-[1fr_auto] md:py-16">
          <div>
            <div className="mb-3 flex flex-wrap gap-2">{ev.tags.map((t) => <span key={t} className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">{t}</span>)}<span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">{ev.mode}</span></div>
            <h1 className="text-3xl font-bold leading-tight md:text-5xl">{f.title}</h1>
            <p className="mt-2 text-white/80">by {ev.organiser || "SRIIF"}</p>
            <div className="mt-5 grid gap-2 text-sm sm:grid-cols-2">
              {ev.start && <p className="flex items-center gap-2"><CalendarDays size={16} aria-hidden />{when(ev.start)}</p>}
              {ev.end && <p className="flex items-center gap-2"><Clock size={16} aria-hidden />Ends {when(ev.end)}</p>}
              {ev.mode !== "Online" && ev.venue && <p className="flex items-center gap-2"><MapPin size={16} aria-hidden />{ev.venue}</p>}
              {ev.mode !== "In person" && <p className="flex items-center gap-2"><Video size={16} aria-hidden />Online link shared after registering</p>}
              <p className="flex items-center gap-2"><Users size={16} aria-hidden />{f.registered} registered{f.seatsLeft !== null && ` · ${f.seatsLeft} seats left`}</p>
            </div>
          </div>
          <div className="grid content-end gap-3">{ev.start && <Countdown to={ev.start} />}
            <button onClick={() => { setOpen(true); setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth" }), 50); }} disabled={closed} className="min-h-12 rounded-xl bg-white px-6 font-bold disabled:opacity-60" style={{ color: f.theme }}>{closed ? "Registrations closed" : `Register${minPrice ? ` · from ${inr(minPrice)}` : " · Free"}`}</button>
          </div>
        </div>
      </section>
      <div className="mx-auto grid max-w-6xl gap-6 px-4 pt-8 lg:grid-cols-[1fr_380px]">
        <div className="grid content-start gap-6">
          {f.desc && <Block title="About"><p className="whitespace-pre-wrap text-slate-700">{f.desc}</p></Block>}
          {ev.eligibility && <Block title="Who can join"><p className="whitespace-pre-wrap text-slate-700">{ev.eligibility}</p></Block>}
          {ev.prizes && <Block title={<span className="flex items-center gap-2"><Trophy size={18} className="text-amber-500" aria-hidden />Prizes</span>}><p className="whitespace-pre-wrap text-slate-700">{ev.prizes}</p></Block>}
          {ev.agenda.length > 0 && <Block title="Agenda"><ol className="relative border-l-2 border-slate-200 pl-5">{ev.agenda.map((x, i) => <li key={i} className="mb-4 last:mb-0"><span className="absolute -left-[7px] mt-1.5 size-3 rounded-full" style={{ background: f.theme }} /><b className="text-sm" style={{ color: f.theme }}>{x.time}</b><p className="text-slate-800">{x.title}</p></li>)}</ol></Block>}
          {ev.speakers.length > 0 && <Block title={<span className="flex items-center gap-2"><Mic2 size={18} aria-hidden />Speakers</span>}><ul className="grid gap-3 sm:grid-cols-2">{ev.speakers.map((x, i) => <li key={i} className="flex items-center gap-3 rounded-xl bg-slate-50 p-3"><span className="flex size-11 items-center justify-center rounded-full font-bold text-white" style={{ background: f.theme }}>{x.name[0]}</span><span><b className="block text-sm">{x.name}</b><span className="text-xs text-slate-500">{x.role}</span></span></li>)}</ul></Block>}
          {ev.faqs.length > 0 && <Block title="FAQs"><div className="grid gap-2">{ev.faqs.map((x, i) => <details key={i} className="rounded-lg bg-slate-50 p-3"><summary className="cursor-pointer font-medium">{x.q}</summary><p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{x.a}</p></details>)}</div></Block>}
        </div>
        <div className={cx("lg:sticky lg:top-24 lg:self-start", !open && "max-lg:order-first")}>
          {f.tickets.length > 0 && <div className="mb-4 grid gap-2">{f.tickets.map((t) => <div key={t.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 text-sm"><span><b>{t.name}</b>{t.left !== null && <span className="block text-xs text-slate-500">{t.left ? `${t.left} left` : "Sold out"}</span>}</span><b>{t.price ? inr(t.price) : "Free"}</b></div>)}</div>}
          {form}
        </div>
      </div>
    </div>
  );
}

function Block({ title, children }: { title: React.ReactNode; children: React.ReactNode }) {
  return <section className="rounded-2xl border border-slate-200 bg-white p-6"><h2 className="mb-3 text-lg font-bold text-slate-900">{title}</h2>{children}</section>;
}
