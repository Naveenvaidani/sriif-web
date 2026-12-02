"use client";

import { createPortal } from "react-dom";

import Image from "next/image";

// "What's happening at SRIIF": an entry pop-up on the home page and a side panel on every public page.
import { CalendarDays, ChevronLeft, ChevronRight, Megaphone, X } from "lucide-react";
import Link from "next/link";
import { asset } from "@/lib/site";
import { useEffect, useState } from "react";
import { popupsOf } from "@/lib/popups";
import { fmtDate, upcomingEvents, useStore } from "@/lib/store";
import { DateTile } from "./cms-blocks";
import { LinkButton } from "./ui";


export function WhatsOnPopup() {
  const { db, ready, day } = useStore();
  const items = popupsOf(db.cms).filter((x) => x.show);
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!ready || items.length === 0) return;
    // Shown on every load of the home page, like a launch announcement.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- opens after data is ready
    setOpen(true);
  }, [ready, items.length]);
  const n = items.length;
  const go = (d: number) => setI((k) => (k + d + n) % n);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });
  if (!open || n === 0) return null;
  const p = items[i % n];
  const close = () => setOpen(false);
  const ev = p.kind === "Event" ? db.cms.events.find((e) => e.id === p.eventId) : undefined;
  const side = p.list === "Past events"
    ? db.cms.events.filter((e) => e.date < day).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3)
    : p.list === "Upcoming events" ? upcomingEvents(db.cms.events, day).slice(0, 3) : [];
  const href = (h: string) => (h === "/apply" ? "/incubation#apply" : h);
  const title = p.title || ev?.title || "";
  const body = p.body || ev?.summary || "";
  const cta = p.ctaHref ? { label: p.ctaLabel || "Learn more", href: href(p.ctaHref) } : ev ? { label: ev.date >= day ? "View & register" : "See highlights", href: `/events/view?id=${ev.id}` } : null;
  const media = p.kind === "Image" || p.kind === "Video";

  const nav = n > 1 && (
    <div className="flex items-center gap-2">
      <button onClick={() => go(-1)} aria-label="Previous announcement" className="grid size-10 place-items-center rounded-full border border-slate-200 bg-white text-brand-dark hover:border-brand"><ChevronLeft size={18} aria-hidden /></button>
      <span className="flex gap-1.5" aria-hidden>{items.map((x, k) => <span key={x.id} className={`h-1.5 rounded-full transition-all ${k === i % n ? "w-5 bg-accent" : "w-1.5 bg-slate-300"}`} />)}</span>
      <button onClick={() => go(1)} aria-label="Next announcement" className="grid size-10 place-items-center rounded-full border border-slate-200 bg-white text-brand-dark hover:border-brand"><ChevronRight size={18} aria-hidden /></button>
      <span className="sr-only" aria-live="polite">{i % n + 1} of {n}</span>
    </div>
  );

  // Rendered into <body> so no page wrapper or header can sit above it.
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 p-4" onClick={close}>
      <div key={p.id} role="dialog" aria-modal="true" aria-labelledby="whatson-h" className={`pop-in relative max-h-[88dvh] w-full overflow-y-auto rounded-3xl bg-white shadow-2xl ${media ? "max-w-3xl" : "grid max-w-4xl md:grid-cols-[1.05fr_1fr] md:overflow-hidden"}`} onClick={(e) => e.stopPropagation()}>
        <button onClick={close} aria-label="Close announcement" className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-brand-dark shadow hover:bg-white"><X size={20} aria-hidden /></button>
        {media ? (
          <>
            <div className="relative bg-black">
              {p.kind === "Video" && p.video
                ? <video src={p.video} poster={p.img || undefined} autoPlay muted loop playsInline controls className="max-h-[65dvh] w-full object-contain" />
                : p.img && (cta ? <Link href={cta.href} onClick={close}><img src={p.img} alt={title} className="max-h-[65dvh] w-full object-contain" /></Link> : <img src={p.img} alt={title} className="max-h-[65dvh] w-full object-contain" />)}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 p-5 md:px-7">
              <div className="min-w-0">
                {title && <h2 id="whatson-h" className="display text-2xl text-brand-dark">{title}</h2>}
                {body && <p className="mt-1 text-sm text-slate-600">{body}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-3">{nav}{cta && <LinkButton href={cta.href} variant="accent" className="min-h-11">{cta.label}</LinkButton>}</div>
            </div>
          </>
        ) : (
          <>
            <div className="relative flex flex-col justify-end overflow-hidden bg-brand-dark p-7 text-white md:p-9">
              <Image src={p.img || asset("/img/sriif1.webp")} alt="" fill sizes="(min-width:768px) 450px, 100vw" unoptimized={p.img.startsWith("data:")} className="object-cover opacity-40" />
              <span className="absolute inset-0 bg-gradient-to-t from-brand-dark via-brand-dark/70 to-brand-dark/20" aria-hidden />
              <div className="relative pt-10 md:pt-40">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-accent">
                  {ev ? <><CalendarDays size={15} aria-hidden />{ev.date >= day ? "Upcoming event" : "Past event"}</> : <><Megaphone size={15} aria-hidden />What&apos;s happening at SRIIF</>}
                </p>
                <h2 id="whatson-h" className="display mt-3 text-3xl md:text-4xl">{title}</h2>
                {ev && <p className="mt-3 text-sm font-semibold text-white/90">{fmtDate(ev.date)} · {ev.time} · {ev.place}</p>}
                <p className="mt-3 text-sm text-white/80 md:text-base">{body}</p>
              </div>
            </div>
            <div className="flex flex-col p-6 md:p-8">
              {side.length > 0 && <>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">{p.list === "Past events" ? "Recent events" : "Coming up"}</p>
                <ul className="mt-3 divide-y divide-slate-100">
                  {side.map((e) => (
                    <li key={e.id}><Link href={`/events/view?id=${e.id}`} onClick={close} className="flex items-center gap-4 py-4 hover:text-brand"><DateTile iso={e.date} /><span><span className="block font-semibold text-brand-dark">{e.title}</span><span className="text-sm text-slate-500">{e.place}</span></span></Link></li>
                  ))}
                </ul>
              </>}
              <div className="mt-auto flex flex-wrap items-center gap-2 pt-6">
                {cta && <LinkButton href={cta.href} variant="accent" className="min-h-11">{cta.label}</LinkButton>}
                <LinkButton href="/events" variant="outline" className="min-h-11">See all events</LinkButton>
                {nav && <span className="ml-auto">{nav}</span>}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
    , document.body,
  );
}

/** Persistent side panel with upcoming events, opened from a tab on the right edge. */
export function WhatsOnRail() {
  const { db, day } = useStore();
  const [open, setOpen] = useState(false);
  const list = upcomingEvents(db.cms.events, day).slice(0, 5);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);
  return (
    <>
      <button onClick={() => setOpen(true)} aria-expanded={open} aria-controls="whatson-panel"
        className="no-print fixed bottom-4 right-4 z-30 flex min-h-10 items-center gap-1.5 rounded-full bg-brand px-3.5 text-[11px] font-semibold uppercase tracking-wider text-white shadow-lg ring-1 ring-white/20 transition hover:bg-brand-dark md:bottom-auto md:right-0 md:top-1/2 md:min-h-0 md:-translate-y-1/2 md:rounded-l-lg md:rounded-r-none md:px-1.5 md:py-2.5 md:text-[10px] md:[writing-mode:vertical-rl]">
        <CalendarDays size={13} className="text-white/90 md:rotate-90" aria-hidden /><span className="sr-only md:not-sr-only">Upcoming events</span>{list.length > 0 && <span className="rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold text-white [writing-mode:horizontal-tb]">{list.length}</span>}
      </button>
      {open && <div className="fixed inset-0 z-40 bg-slate-900/40" onClick={() => setOpen(false)} aria-hidden />}
      <aside id="whatson-panel" aria-label="Upcoming events" aria-hidden={!open}
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col bg-white shadow-2xl transition-transform duration-200 ${open ? "translate-x-0" : "invisible translate-x-full"}`}>
        <div className="flex items-center justify-between border-b border-slate-200 bg-brand-dark p-5 text-white">
          <p className="display text-2xl">What&apos;s <span className="text-accent">on</span></p>
          <button onClick={() => setOpen(false)} aria-label="Close upcoming events" className="flex h-11 w-11 items-center justify-center rounded-lg text-white/70 hover:bg-white/10"><X size={20} aria-hidden /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          {popupsOf(db.cms).filter((x) => x.show && x.kind === "Announcement").slice(0, 1).map((a) => (
            <div key={a.id} className="mb-5 rounded-xl bg-accent/15 p-4 text-sm">
              <p className="font-semibold text-brand-dark">{a.title}</p>
              <p className="mt-1 text-slate-700">{a.body}</p>
              {a.ctaHref && <Link href={a.ctaHref === "/apply" ? "/incubation#apply" : a.ctaHref} onClick={() => setOpen(false)} className="mt-2 inline-block font-semibold text-brand underline">{a.ctaLabel || "Learn more"}</Link>}
            </div>
          ))}
          <ul className="grid gap-3">
            {list.map((e) => (
              <li key={e.id}>
                <Link href={`/events/view?id=${e.id}`} onClick={() => setOpen(false)} className="flex gap-3 rounded-xl border border-slate-200 p-3 hover:border-brand">
                  <DateTile iso={e.date} />
                  <span className="min-w-0"><span className="text-[11px] font-semibold uppercase tracking-wider text-brand">{e.category}</span><span className="block font-semibold text-brand-dark">{e.title}</span><span className="text-xs text-slate-500">{e.time} · {e.place}</span></span>
                </Link>
              </li>
            ))}
            {list.length === 0 && <li className="text-sm text-slate-500">No upcoming events.</li>}
          </ul>
        </div>
        <div className="border-t border-slate-200 p-5"><LinkButton href="/events" className="w-full min-h-11">Open events calendar</LinkButton></div>
      </aside>
    </>
  );
}
