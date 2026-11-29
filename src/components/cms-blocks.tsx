"use client";

// Public-site blocks whose content is managed from Admin → Website content (db.cms).
import { ArrowRight, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Clock, MapPin, Quote } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { JOIN_ROLES } from "@/lib/seed";
import { asset, faqCategories, faqs, partners } from "@/lib/site";
import { fmtDate, MONTHS, upcomingEvents, useStore } from "@/lib/store";
import type { SiteEvent } from "@/lib/types";
import { Container, SectionHead } from "./site-chrome";
import { cx, LinkButton } from "./ui";

/** KPIs with auto-computed values filled in. */
export function useKpis() {
  const { db, day } = useStore();
  const upcoming = upcomingEvents(db.cms.events, day).length;
  return db.cms.kpis.map((k) => (k.auto === "events" ? { ...k, value: String(upcoming) } : k));
}

/** Upcoming = today or later; Recent = last 90 days; Past = older. */
export function eventWhen(e: SiteEvent, t: string): "Upcoming" | "Recent" | "Past" {
  if (!t || e.date >= t) return "Upcoming";
  const days = (new Date(t).getTime() - new Date(e.date).getTime()) / 864e5;
  return days <= 90 ? "Recent" : "Past";
}

export function DateTile({ iso, dark }: { iso: string; dark?: boolean }) {
  return (
    <span className={cx("flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl", dark ? "bg-white/10 text-white" : "bg-brand-dark text-white")}>
      <span className="display text-2xl leading-none">{Number(iso.slice(8, 10))}</span>
      <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">{MONTHS[Number(iso.slice(5, 7)) - 1]}</span>
    </span>
  );
}

/** Single high-impact KPI banner. */
export function ImpactBlock() {
  const kpis = useKpis();
  return (
    <section aria-labelledby="impact-h" className="relative overflow-hidden bg-gradient-to-r from-[#2a1463] via-[#3b1f7a] to-[#0f4c5c] text-white">
      <span className="display pointer-events-none absolute -right-6 -top-8 select-none text-[10rem] text-white/[0.04] md:text-[16rem]" aria-hidden>IMPACT</span>
      <div className="relative mx-auto max-w-7xl px-4 py-14 md:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="impact-h" className="display text-3xl md:text-5xl">Ecosystem <span className="text-accent">impact</span></h2>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-white/60"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400 motion-reduce:animate-none" aria-hidden />Updated by SRIIF</p>
        </div>
        <dl className="mt-8 grid grid-cols-2 gap-y-8 border-t border-white/15 pt-8 lg:grid-cols-4 lg:divide-x lg:divide-white/15">
          {kpis.map((k) => (
            <div key={k.id} className="flex flex-col lg:px-8 lg:first:pl-0">
              <dt className="order-2 mt-2 text-sm font-semibold text-white">{k.label}</dt>
              <dd className="display order-1 text-5xl tabular-nums text-accent md:text-6xl">{k.value}</dd>
              <dd className="order-3 text-xs text-white/60">{k.note}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** Partners: auto-advancing photo carousel. Active card is wide, others are slim panels (accordion style). */
export function PartnersBlock() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = partners.length;
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setI((v) => (v + 1) % n), 5000);
    return () => clearTimeout(t);
  }, [i, paused, n]);
  const go = (d: number) => setI((v) => (v + d + n) % n);
  return (
    <section className="bg-[#0d1226] py-20 text-white" aria-roledescription="carousel" aria-labelledby="partners-h" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7ef0e2]">Partners & ecosystem</p>
            <h2 id="partners-h" className="display mt-2 max-w-3xl text-4xl md:text-6xl">Backed by government, industry and <span className="grad-text-light">academia</span></h2>
          </div>
          <div className="flex gap-2">
            <button onClick={() => go(-1)} aria-label="Previous partner" className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 transition hover:bg-white hover:text-[#0d1226]"><ChevronLeft size={22} aria-hidden /></button>
            <button onClick={() => go(1)} aria-label="Next partner" className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 transition hover:bg-white hover:text-[#0d1226]"><ChevronRight size={22} aria-hidden /></button>
          </div>
        </div>
        <div className="mt-12 grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-stretch">
          {/* Left: partner list with live progress line */}
          <ol className="flex flex-col justify-center" role="tablist" aria-label="Partners">
            {partners.map((p, k) => {
              const on = k === i;
              return (
                <li key={p.title}>
                  <button role="tab" aria-selected={on} onClick={() => setI(k)}
                    className={cx("group relative w-full border-b border-white/10 py-4 pl-6 text-left transition-colors", on ? "text-white" : "text-white/45 hover:text-white/80")}>
                    <span className="absolute left-0 top-0 h-full w-0.5 bg-white/10" aria-hidden>
                      {on && <span key={`${i}-${paused}`} className={cx("absolute left-0 top-0 w-full bg-gradient-to-b from-violet to-[#7ef0e2]", paused ? "h-full" : "partner-progress-v")} />}
                    </span>
                    <span className="flex items-baseline gap-4">
                      <span className="w-6 text-xs tabular-nums text-white/40">{String(k + 1).padStart(2, "0")}</span>
                      <span className={cx("display transition-all duration-500", on ? "text-3xl" : "text-xl")}>{p.title}</span>
                    </span>
                    <span className={cx("grid pl-10 transition-all duration-500", on ? "mt-2 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
                      <span className="overflow-hidden text-sm text-white/70">{p.desc}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          {/* Right: one large photo; new photo wipes in over the old one */}
          <div className="relative h-80 overflow-hidden rounded-[2rem] ring-1 ring-white/10 sm:h-[30rem]">
            {partners.map((p, k) => {
              const on = k === i;
              return (
                <div key={p.title} aria-hidden={!on} className="absolute inset-0 transition-[clip-path] duration-[900ms] ease-[cubic-bezier(.77,0,.18,1)]"
                  style={{ clipPath: on ? "inset(0 0 0 0 round 2rem)" : "inset(0 0 0 100% round 2rem)", zIndex: on ? 2 : 1 }}>
                  <Image src={p.img} alt="" fill sizes="(min-width:1024px) 55vw, 100vw" className={cx("object-cover transition-transform duration-[6s] ease-out", on ? "scale-110" : "scale-100")} />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0d1226]/90 via-transparent to-transparent" />
                  <div className={cx("absolute inset-x-6 bottom-6 flex flex-wrap items-end justify-between gap-4 transition-all delay-300 duration-700", on ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0")}>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-widest text-[#ffd166]">{p.tag}</p>
                      {p.logo && <span className="mt-3 inline-flex h-14 items-center rounded-2xl bg-white px-4 shadow-lg"><Image src={p.logo} alt={p.title} width={140} height={40} style={{ height: 34, width: "auto" }} className="object-contain" /></span>}
                    </div>
                    {p.url && <a href={p.url} target="_blank" rel="noreferrer" tabIndex={on ? 0 : -1} className="inline-flex min-h-11 items-center gap-1 rounded-full bg-white px-5 text-sm font-semibold text-[#0d1226] transition hover:bg-[#7ef0e2]">Visit website<ArrowUpRight size={16} aria-hidden /><span className="sr-only"> for {p.title} (opens in new tab)</span></a>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

const SAMPLE_TESTIMONIALS = ["ts1", "ts2", "ts3", "ts4"];

export function TestimonialsBlock() {
  const { db } = useStore();
  const [kind, setKind] = useState<"All" | "Founder" | "Partner">("All");
  const [i, setI] = useState(0);
  // ts1–ts4 were invented sample quotes; never show them even if an old database still holds them.
  const list = db.cms.testimonials.filter((t) => !SAMPLE_TESTIMONIALS.includes(t.id) && (kind === "All" || t.kind === kind));
  if (list.length === 0) return null;
  const cur = list[i % list.length];
  const go = (d: number) => setI((i + d + list.length) % list.length);
  return (
    <Container>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHead label="Testimonials" title="Don't take our" mark="word" after="for it" />
        <div className="mb-12 flex gap-1 rounded-full bg-surface p-1" role="group" aria-label="Filter testimonials">
          {(["All", "Founder", "Partner"] as const).map((k) => (
            <button key={k} onClick={() => { setKind(k); setI(0); }} aria-pressed={kind === k} className={cx("min-h-10 rounded-full px-4 text-sm font-medium", kind === k ? "bg-brand-dark text-white" : "text-slate-600 hover:text-brand-dark")}>{k === "All" ? "All" : k + "s"}</button>
          ))}
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <figure className="relative flex flex-col rounded-2xl bg-brand-dark p-8 text-white md:p-10" aria-live="polite">
          <Quote size={40} className="text-accent" aria-hidden />
          <p className="display mt-4 text-4xl text-accent">{cur.stat}</p>
          <blockquote className="mt-4 flex-1 text-xl leading-relaxed text-white/90">“{cur.quote}”</blockquote>
          <figcaption className="mt-8 flex items-center justify-between gap-4">
            <span className="text-sm"><b className="block text-base">{cur.name}</b><span className="text-white/60">{cur.role}, {cur.org}</span></span>
            <span className="flex gap-2">
              <button onClick={() => go(-1)} aria-label="Previous testimonial" className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 hover:bg-white/10"><ChevronLeft size={20} aria-hidden /></button>
              <button onClick={() => go(1)} aria-label="Next testimonial" className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-brand-dark hover:brightness-95"><ChevronRight size={20} aria-hidden /></button>
            </span>
          </figcaption>
        </figure>
        <ul className="grid content-start gap-3">
          {list.map((t, k) => (
            <li key={t.id}>
              <button onClick={() => setI(k)} aria-current={k === i % list.length} className={cx("w-full rounded-xl border p-4 text-left transition", k === i % list.length ? "border-brand bg-brand-50" : "border-slate-200 bg-white hover:border-brand")}>
                <span className="flex items-center justify-between gap-2 text-sm"><b className="text-brand-dark">{t.org}</b><span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200">{t.kind}</span></span>
                <span className="mt-1 line-clamp-2 block text-sm text-slate-600">{t.quote}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Container>
  );
}

const EVENT_COVER: Record<string, string> = {
  Workshop: "from-[#6d5bd0] to-[#2bb3a3]",
  Conference: "from-[#e0627a] to-[#f2a65a]",
  Programme: "from-[#2f6fd6] to-[#7c5cff]",
  "Demo Day": "from-[#0b2545] to-[#2bb3a3]",
  Meetup: "from-[#f2a65a] to-[#e0627a]",
  Clinic: "from-[#2bb3a3] to-[#2f6fd6]",
};

export function EventCard({ e }: { e: SiteEvent }) {
  return (
    <Link href={`/events/view?id=${e.id}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-brand hover:shadow-md">
      {e.img ? (
        <span className="relative block aspect-[16/9] overflow-hidden bg-mist">
          <Image src={e.img} alt="" fill sizes="(min-width:640px) 40vw, 100vw" className="object-cover transition duration-500 group-hover:scale-105" />
        </span>
      ) : (
        // Cover for events without a photo: brand gradient with the category, so every card has the same shape.
        <span className={`relative flex aspect-[16/9] items-end overflow-hidden bg-gradient-to-br p-5 ${EVENT_COVER[e.category] ?? "from-violet to-teal"}`}>
          <CalendarDays className="absolute -right-4 -top-4 size-36 text-white/15 transition duration-500 group-hover:rotate-6 group-hover:scale-110" aria-hidden />
          <span className="display relative text-2xl leading-tight text-white drop-shadow">{e.category}</span>
        </span>
      )}
      <span className="flex gap-4 p-4">
      <DateTile iso={e.date} />
      <span className="min-w-0">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-brand">{e.category}</span>
        <span className="block text-lg font-bold leading-snug text-brand-dark group-hover:underline">{e.title}</span>
        <span className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-500"><span className="flex items-center gap-1"><Clock size={13} aria-hidden />{e.time}</span><span className="flex items-center gap-1"><MapPin size={13} aria-hidden />{e.place}</span></span>
      </span>
      </span>
    </Link>
  );
}

/** Home: upcoming events and recent highlights. */
export function EventsBlock() {
  const { db, day } = useStore();
  const up = upcomingEvents(db.cms.events, day).slice(0, 4);
  const recent = db.cms.events.filter((e) => eventWhen(e, day) !== "Upcoming").sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  return (
    <Container>
      <SectionHead label="What's happening at SRIIF" title="Events &" mark="calendar" sub="Workshops, clinics, demo days and investor connects." />
      <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
        <div className="grid content-start gap-3 sm:grid-cols-2">
          {up.map((e) => <EventCard key={e.id} e={e} />)}
          {up.length === 0 && <p className="text-sm text-slate-500">No upcoming events. Check back soon.</p>}
        </div>
        <div className="rounded-2xl bg-surface p-5">
          <p className="font-semibold text-brand-dark">Recent highlights</p>
          <ul className="mt-2 divide-y divide-slate-200">
            {recent.map((e) => (
              <li key={e.id}><Link href={`/events/view?id=${e.id}`} className="block py-3 hover:text-brand"><span className="text-xs text-slate-500">{fmtDate(e.date)}</span><span className="block font-medium">{e.title}</span></Link></li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <LinkButton href="/events" size="sm"><CalendarDays size={16} aria-hidden />Full calendar</LinkButton>
            <LinkButton href="/events#gallery" size="sm" variant="outline">Gallery</LinkButton>
          </div>
        </div>
      </div>
    </Container>
  );
}

/** Categorised FAQ accordion. `preview` shows two per category with a link to the full page. */
export function FaqBlock({ preview }: { preview?: boolean }) {
  const [cat, setCat] = useState<string>(faqCategories[0]);
  const list = faqs.filter((f) => f.cat === cat).slice(0, preview ? 3 : undefined);
  return (
    <div>
      <Container className="max-w-4xl">
        <SectionHead center label="FAQs" title="Quick answers" />
        <div className="mb-6 flex flex-wrap justify-center gap-2" role="tablist" aria-label="FAQ categories">
          {faqCategories.map((c) => (
            <button key={c} role="tab" aria-selected={cat === c} onClick={() => setCat(c)} className={cx("min-h-10 rounded-full px-4 text-sm font-medium", cat === c ? "bg-brand-dark text-white" : "bg-white text-slate-700 ring-1 ring-slate-200 hover:ring-brand")}>{c}</button>
          ))}
        </div>
        <div className="space-y-3" role="tabpanel" aria-label={cat}>
          {list.map((f) => (
            <details key={f.q} className="group rounded-xl bg-white p-4 shadow-sm">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-brand-dark">{f.q}<span className="text-xl leading-none transition group-open:rotate-45" aria-hidden>+</span></summary>
              <p className="mt-2 text-sm text-slate-600">{f.a}</p>
            </details>
          ))}
        </div>
        {preview && <p className="mt-6 text-center"><Link href="/faq" className="inline-flex min-h-11 items-center gap-1 font-semibold text-brand underline">All FAQs<ArrowRight size={16} aria-hidden /></Link></p>}
      </Container>
    </div>
  );
}

/** Cover photo per Join Us role (home page; the Join page uses its own photos). */
const JOIN_ART = ["/img/ai/svc-pharma.webp", "/img/ai/join-investor.webp"];

/** Join Us: ecosystem supporters (kept separate from the startup portal). */
export function JoinBlock() {
  return (
    <section className="">
      <Container>
        <SectionHead label="Join us" title="Support SRIIF" mark="founders" sub="Mentors and investors can express interest. The SRIIF team follows up with you." />
        <div className="grid gap-6 md:grid-cols-2">
          {JOIN_ROLES.map((r, i) => (
            <Link key={r.role} href={`/join?role=${encodeURIComponent(r.role)}`} className="rv-up group relative isolate flex min-h-[22rem] flex-col justify-end overflow-hidden rounded-[2rem] p-8 text-white shadow-lg transition duration-500 hover:-translate-y-1.5 hover:shadow-2xl">
              <Image src={asset(JOIN_ART[i] ?? JOIN_ART[0])} alt="" fill sizes="(min-width:768px) 50vw, 100vw" className="-z-10 object-cover transition duration-700 group-hover:scale-110" />
              <span className={`absolute inset-0 -z-10 bg-gradient-to-t ${i % 2 ? "from-[#3b1d6e]/95 via-[#3b1d6e]/40" : "from-[#0b3b4f]/95 via-[#0b3b4f]/40"} to-transparent`} />
              <span className="mb-auto w-fit rounded-full bg-white/90 px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-dark">{i ? "For investors" : "For experts"}</span>
              <span className="display text-3xl md:text-4xl">{r.role}</span>
              <span className="mt-2 max-w-md text-white/85">{r.desc}</span>
              <span className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-brand-dark transition group-hover:gap-3">Express interest<ArrowRight size={16} aria-hidden /></span>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}
