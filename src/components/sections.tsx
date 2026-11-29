"use client";

import { ArrowRight, BadgeCheck, ChevronLeft, ChevronRight, ExternalLink, Pause, Play, Building2, CheckCircle2, FlaskConical, Handshake, Lightbulb, Rocket, UserRoundCheck, XCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { about, asset, brand, facilities, journey, partneredServices, programs, team, why } from "@/lib/site";
import { seed } from "@/lib/seed";
import { useStore } from "@/lib/store";
import type { Showcase } from "@/lib/types";

export { EventsBlock, FaqBlock, ImpactBlock, JoinBlock, PartnersBlock, TestimonialsBlock } from "./cms-blocks";
import { Container, SectionHead } from "./site-chrome";
import { cx, LinkButton } from "./ui";

/** Section background: muted looping video when admin sets one, else the image. */
function BgMedia({ video, img, className }: { video?: string; img: string; className?: string }) {
  return video
    ? <video src={video} poster={img} autoPlay muted loop playsInline preload="metadata" aria-hidden className={cx("absolute inset-0 -z-10 h-full w-full object-cover", className)} />
    : <Image src={img} alt="" fill sizes="100vw" className={cx("-z-10 object-cover", className)} />;
}

/** Auto-rotating hero banner. Slides are managed in Admin → Website → Hero slider. */
export function Hero() {
  const { db } = useStore();
  const slides = db.cms.slides.filter((x) => x.show);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = slides.length;
  const cur = n ? i % n : 0;
  useEffect(() => {
    if (paused || n < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setI((v) => v + 1), 6000);
    return () => clearTimeout(t);
  }, [i, paused, n]);
  if (!n) return null;
  const go = (d: number) => setI((v) => (v + d + n) % n);
  return (
    <section aria-roledescription="carousel" aria-label="Highlights" className="relative isolate overflow-hidden bg-brand-dark text-white"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div className="aurora mix-blend-screen" aria-hidden><i /><i /><i /></div>
      <div className="relative min-h-[36rem] md:min-h-[42rem]">
        {slides.map((s, k) => (
          <div key={s.id} role="group" aria-roledescription="slide" aria-label={`${k + 1} of ${n}`} inert={k !== cur}
            className={cx("absolute inset-0 transition-opacity duration-700", k === cur ? "opacity-100" : "pointer-events-none opacity-0")}>
            {(s.video ?? seed.cms.slides.find((x) => x.id === s.id)?.video)
              ? <video className="absolute inset-0 -z-10 h-full w-full object-cover" src={s.video ?? seed.cms.slides.find((x) => x.id === s.id)?.video} poster={s.img || undefined} autoPlay muted loop playsInline preload={k === 0 ? "auto" : "none"} aria-hidden />
              : s.img && <Image src={s.img} alt="" fill priority={k === 0} loading={k === 0 ? undefined : "lazy"} sizes="100vw" className={cx("-z-10 object-cover", k === cur && "kenburns")} />}
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#120c3a]/95 via-brand-dark/70 to-transparent" aria-hidden />
            <div className="mx-auto flex h-full max-w-7xl flex-col justify-center px-4 py-20">
              <p className="inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.15em] text-accent backdrop-blur">
                <span className="h-2 w-2 rounded-full bg-accent" aria-hidden />SRIIF · SRIHER, Chennai
              </p>
              {k === 0 ? <h1 className="display mt-5 max-w-3xl text-5xl sm:text-6xl lg:text-7xl">{s.title}</h1> : <h2 className="display mt-5 max-w-3xl text-5xl sm:text-6xl lg:text-7xl">{s.title}</h2>}
              <p className="mt-5 max-w-xl text-lg text-white/85">{s.sub}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                {s.ctaHref && <LinkButton href={s.ctaHref} variant="accent" className="min-h-12 bg-gradient-to-r from-violet to-teal px-6 text-base text-white hover:opacity-90">{s.ctaLabel}</LinkButton>}
                <LinkButton href="/login" variant="outline" className="min-h-12 border-white/40 bg-transparent px-6 text-base text-white hover:bg-white/10">Portal login</LinkButton>
              </div>
            </div>
          </div>
        ))}
      </div>
      {n > 1 && (
        <div className="absolute inset-x-0 bottom-5 mx-auto flex max-w-7xl items-center gap-3 px-4">
          <button onClick={() => go(-1)} aria-label="Previous slide" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"><ChevronLeft size={20} aria-hidden /></button>
          <div className="flex gap-2">
            {slides.map((s, k) => <button key={s.id} onClick={() => setI(k)} aria-label={`Go to slide ${k + 1}`} aria-current={k === cur} className="flex h-11 min-w-8 items-center justify-center"><span className={cx("block h-1.5 rounded-full transition-all", k === cur ? "w-10 bg-accent" : "w-5 bg-white/40")} /></button>)}
          </div>
          <button onClick={() => go(1)} aria-label="Next slide" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"><ChevronRight size={20} aria-hidden /></button>
          <button onClick={() => setPaused((v) => !v)} aria-label={paused ? "Play slides" : "Pause slides"} className="ml-auto flex h-11 w-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20">{paused ? <Play size={18} aria-hidden /> : <Pause size={18} aria-hidden />}</button>
        </div>
      )}
    </section>
  );
}

const DECK = [
  { src: "/img/sriif1.webp", label: "SRIIF incubation centre" },
  { src: "/img/sriher/lab-01.webp", label: "Research laboratory" },
  { src: "/img/sriher/about-01.webp", label: "Our founders and team" },
  { src: "/img/sriher/lab-06.webp", label: "Co-working space" },
  { src: "/img/sriher/hospital-01.webp", label: "Sri Ramachandra Hospital" },
];

/** Stack of photos fanned behind each other; the front card flies to the back every few seconds. Tilts with the mouse. */
function PhotoDeck() {
  const [top, setTop] = useState(0);
  const [hover, setHover] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const n = DECK.length;
  useEffect(() => {
    if (hover || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setTop((v) => (v + 1) % n), 3500);
    return () => clearTimeout(t);
  }, [top, hover, n]);
  return (
    <div className="relative aspect-[18/13] w-full [perspective:1200px]"
      onMouseEnter={() => setHover(true)} onMouseLeave={() => { setHover(false); setTilt({ x: 0, y: 0 }); }}
      onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setTilt({ x: ((e.clientY - r.top) / r.height - 0.5) * -10, y: ((e.clientX - r.left) / r.width - 0.5) * 12 }); }}
      onClick={() => setTop((v) => (v + 1) % n)} role="button" tabIndex={0} aria-label="Next photo" onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setTop((v) => (v + 1) % n); } }}>
      <div className="relative h-full w-full transition-transform duration-300 ease-out [transform-style:preserve-3d]" style={{ transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)` }}>
        {DECK.map((d, k) => {
          const pos = (k - top + n) % n; // 0 = front
          const leaving = pos === n - 1;
          return (
            <figure key={d.src} className="absolute inset-0 overflow-hidden rounded-[1.75rem] bg-white shadow-2xl ring-4 ring-white transition-all duration-700 ease-[cubic-bezier(.22,1,.36,1)]"
              style={{
                zIndex: n - pos,
                transform: leaving ? "translate(-8%, 6%) rotate(-10deg) scale(.9)" : `translate(${pos * 3}%, ${-pos * 3.5}%) rotate(${pos * 2.5}deg) scale(${1 - pos * 0.04})`,
                opacity: pos > 3 ? 0 : 1 - pos * 0.12,
                filter: pos ? `brightness(${1 - pos * 0.12})` : "none",
              }}>
              <Image src={asset(d.src)} alt={pos === 0 ? d.label : ""} fill sizes="(min-width:1024px) 45vw, 90vw" className={cx("object-cover transition-transform duration-[4s] ease-out", pos === 0 && "scale-110")} />
              <figcaption className={cx("absolute right-4 top-4 rounded-full bg-black/55 px-3 py-1 text-sm font-medium text-white backdrop-blur transition-opacity duration-500", pos === 0 ? "opacity-100" : "opacity-0")}>{d.label}</figcaption>
            </figure>
          );
        })}
      </div>
      <div className="absolute -bottom-10 right-2 flex gap-1.5" aria-hidden>{DECK.map((d, k) => <span key={d.src} className={cx("h-1.5 rounded-full transition-all duration-500", k === top ? "w-8 bg-violet" : "w-2 bg-slate-300")} />)}</div>
    </div>
  );
}

export function AboutBlock() {
  const { db } = useStore();
  return (
    <Container>
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <div className="relative">
          {db.cms.media?.about
            ? <video src={db.cms.media.about} poster={asset("/img/sriif1.webp")} autoPlay muted loop playsInline className="aspect-[18/13] w-full rounded-2xl object-cover shadow-lg" aria-label="Inside SRIIF" />
            : <PhotoDeck />}
          <span className="absolute -bottom-4 left-6 z-20 rounded-full bg-gradient-to-r from-violet to-teal px-4 py-2 text-sm font-bold text-white shadow-lg">{brand.since}</span>
        </div>
        <div className="rv-right">
          <SectionHead label="About us" title="Building the next generation of founders" sub={about.intro} />
          <ul className="grid gap-3 sm:grid-cols-2">
            {about.points.map((p) => <li key={p} className="flex gap-2 text-sm text-slate-700"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden />{p}</li>)}
          </ul>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-lilac p-4"><p className="font-semibold text-brand">Vision</p><p className="mt-1 text-sm text-slate-600">{about.vision}</p></div>
            <div className="rounded-xl bg-mint p-4"><p className="font-semibold text-brand">Mission</p><p className="mt-1 text-sm text-slate-600">{about.mission}</p></div>
          </div>
        </div>
      </div>
    </Container>
  );
}

const WHY_ICONS = ["mentors", "money", "market", "space", "talent", "compliance"];

const PASTELS = ["bg-lilac", "bg-brand-dark", "bg-peach", "bg-mint", "bg-sky", "bg-rose"];

function WhyTile({ w, i, className }: { w: (typeof why)[number]; i: number; className?: string }) {
  const dark = i === 1;
  return (
    <div className={cx("rv-up wobble group flex min-h-[19rem] flex-col items-start rounded-3xl p-7 transition duration-300 hover:-translate-y-1 hover:shadow-xl", PASTELS[i], dark ? "text-white" : "text-brand-dark", className)}>
      <span className={cx("flex h-28 w-28 items-center justify-center rounded-3xl", dark ? "bg-white" : "bg-white/70")}><Image src={asset(`/img/ai/ic-${WHY_ICONS[i]}.webp`)} alt="" width={128} height={128} className="wob h-24 w-24" /></span>
      <div className="mt-auto pt-6">
        <h3 className="display text-3xl">{w.title}</h3>
        <p className={cx("mt-2 text-sm", dark ? "text-white/75" : "text-brand-dark/75")}>{w.desc}</p>
      </div>
    </div>
  );
}


export function WhyBlock() {
  const [mentorsW, money, market, space, talent, compliance] = why;
  return (
    <Container>
      <SectionHead label="Why SRIIF" title="Built for" mark="founders" sub="Six things every startup asks for. We bring them together on one campus." />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[mentorsW, money, market, space, talent, compliance].map((w, i) => <WhyTile key={w.title} w={w} i={i} />)}
      </div>
    </Container>
  );
}


/** Stand-out section: dark aurora stage, glowing rotating borders, cursor spotlight and 3D tilt. */
export function ProgramsBlock() {
  const { db } = useStore();
  const move = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = e.currentTarget, r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--mx", `${x * 100}%`); el.style.setProperty("--my", `${y * 100}%`);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) el.style.transform = `perspective(1000px) rotateY(${(x - 0.5) * 8}deg) rotateX(${(0.5 - y) * 8}deg)`;
  };
  const leave = (e: React.MouseEvent<HTMLDivElement>) => { e.currentTarget.style.transform = ""; };
  return (
    <section className="relative isolate overflow-hidden bg-[#0a1024] text-white">
      <BgMedia video={db.cms.media?.programs} img={asset("/img/ai/programs-bg.webp")} className="opacity-50" />
      <div className="aurora" aria-hidden><i /><i /><i /></div>
      <div className="relative mx-auto max-w-7xl px-4 py-24">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#7ef0e2]"><span className="h-0.5 w-6 bg-[#7ef0e2]" aria-hidden />Programs</p>
        <h2 className="display rv-blur mt-3 max-w-3xl text-5xl md:text-7xl">Two tracks. <span className="grad-text-light">One launchpad.</span></h2>
        <p className="mt-4 max-w-xl text-white/70">Start with an idea in Pre-Incubation, or scale a working product in Incubation.</p>
        <div className="mt-14 grid gap-8 md:grid-cols-2">
          {programs.map((p, i) => (
            <div key={p.slug} onMouseMove={move} onMouseLeave={leave} className={cx("glow-card", i === 0 ? "rv-left" : "rv-right")} style={{ animationDelay: `${i * -3}s` }}>
              <div className="inner flex flex-col">
                <div className="relative h-60"><Image src={asset(`/img/ai/${p.slug}.webp`)} alt="" fill className="object-cover" sizes="(min-width: 768px) 50vw, 100vw" /><div className="absolute inset-0 bg-gradient-to-t from-[#0d1630] via-transparent to-transparent" /></div>
                <div className="relative flex flex-1 flex-col p-7">
                  <span className="w-fit rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#ffd166]">{p.duration} · {p.stage}</span>
                  <h3 className="display mt-3 text-4xl">{p.title}</h3>
                  <p className="mt-2 text-white/75">{p.desc}</p>
                  <ul className="mt-5 flex-1 space-y-2">{p.bullets.map((b) => <li key={b} className="flex gap-2 text-sm text-white/85"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#7ef0e2]" aria-hidden />{b}</li>)}</ul>
                  <div className="mt-7 flex gap-3">
                    <LinkButton href="/incubation#apply" className="bg-gradient-to-r from-violet to-teal text-white hover:opacity-90">Apply now</LinkButton>
                    <LinkButton href={`/incubation#${p.slug}`} variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white/10">Details</LinkButton>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function JourneyBlock() {
  return (
    <section className="bg-gradient-to-br from-lilac via-sky to-mint text-brand-dark">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 lg:grid-cols-[1fr_1.6fr]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet">The journey</p>
          <h2 className="display mt-3 text-6xl md:text-7xl">How it<br />works</h2>
          <span className="rv-line mt-6 block h-1.5 w-40 rounded-full bg-gradient-to-r from-violet via-teal to-coral" aria-hidden />
          <p className="mt-4 max-w-sm text-brand-dark/75">Joining SRIIF is by selection. Our team reviews every request and onboards selected teams on the portal.</p>
        </div>
        <ol className="grid gap-8">
          {journey.map((j, i) => (
            <li key={j.title} className="rv-left flex items-center gap-6 rounded-3xl bg-white/70 p-6 shadow-sm backdrop-blur">
              <span className="relative shrink-0"><Image src={asset(`/img/ai/step-${i + 1}.webp`)} alt="" width={96} height={96} className="h-20 w-20 drop-shadow-md sm:h-24 sm:w-24" /><span className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full bg-violet text-xs font-bold text-white">{i + 1}</span></span>
              <div>
                <h3 className="display text-2xl">{j.title}</h3>
                <p className="mt-1 text-brand-dark/70">{j.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function FacilitiesBlock({ all }: { all?: boolean }) {
  const list = all ? facilities : facilities.slice(0, 5);
  return (
    <Container>
      <SectionHead label="Facilities" title="Spaces built for making things" sub="Co-working, labs, meeting rooms, clinical facilities and shared equipment." />
      <div className="grid auto-rows-[15rem] gap-4 md:grid-cols-3">
        {list.map((f, i) => (
          <div key={f.title} className={cx("rv-zoom group relative overflow-hidden rounded-3xl", i === 0 && "md:col-span-2 md:row-span-2")}>
            <Image src={f.img} alt={f.title} fill className="object-cover transition duration-500 group-hover:scale-105" sizes="(min-width: 768px) 50vw, 100vw" />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-dark/90 to-transparent" />
            <div className="absolute bottom-0 p-5 text-white">
              <span className="rounded-full bg-butter px-2 py-0.5 text-xs font-semibold text-brand-dark">{f.tag}</span>
              <h3 className="mt-2 text-lg font-bold">{f.title}</h3>
              <p className="text-sm text-white/80">{f.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </Container>
  );
}


const TEAM_TONES = [
  { card: "from-[#efe9ff] to-[#e3f4ff]", ring: "from-violet via-teal to-[#ffd166]", chip: "bg-violet text-white" },
  { card: "from-[#e4fbf1] to-[#eef6ff]", ring: "from-teal via-[#7ef0e2] to-violet", chip: "bg-teal text-white" },
  { card: "from-[#fff0e6] to-[#ffe8f1]", ring: "from-coral via-[#ffd166] to-[#ff8fb6]", chip: "bg-coral text-white" },
  { card: "from-[#e8f1ff] to-[#f4ecff]", ring: "from-[#4f8cff] via-violet to-[#ff8fb6]", chip: "bg-[#4f8cff] text-white" },
];
const initialsOf = (name: string) => name.replace(/^(Dr\.|Mr\.|Ms\.)\s*/, "").split(" ").filter((x) => x.length > 1).map((x) => x[0]).slice(0, 2).join("");

/** Program team: gradient cards, photo inside a spinning colour ring, staggered reveal. */
export function TeamBlock() {
  return (
    <Container>
      <SectionHead label="Our team" title="The people behind" mark="SRIIF" sub="The program team that runs SRIIF day to day." />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {team.map((t, i) => {
          const tone = TEAM_TONES[i % TEAM_TONES.length];
          return (
            <article key={t.name} className={cx("rv-up group relative flex flex-col items-center overflow-hidden rounded-[2rem] bg-gradient-to-br p-7 text-center shadow-sm ring-1 ring-white transition duration-500 hover:-translate-y-2 hover:shadow-2xl", tone.card)} style={{ animationDelay: `${i * 80}ms` }}>
              <span className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/50 blur-2xl transition duration-700 group-hover:scale-150" aria-hidden />
              <div className="relative h-36 w-36">
                <span className={cx("absolute inset-0 rounded-full bg-gradient-to-tr opacity-90 [animation:spin_8s_linear_infinite] motion-reduce:animate-none", tone.ring)} aria-hidden />
                <div className="absolute inset-[5px] overflow-hidden rounded-full bg-white">
                  {t.img
                    ? <Image src={t.img} alt={t.name} fill sizes="144px" className="object-cover transition duration-700 group-hover:scale-110" />
                    : <span className="display flex h-full w-full items-center justify-center bg-gradient-to-br from-white to-[#f3efff] text-5xl text-brand-dark/80" aria-hidden>{initialsOf(t.name)}</span>}
                </div>
              </div>
              <h3 className="mt-5 text-lg font-bold text-brand-dark">{t.name}</h3>
              <span className={cx("mt-2 rounded-full px-3 py-1 text-xs font-semibold", tone.chip)}>{t.role}</span>
              <p className="mt-3 text-sm text-slate-600">{t.desc}</p>
            </article>
          );
        })}
      </div>
    </Container>
  );
}

export function MentorsBlock() {
  const { db } = useStore();
  const list = db.users.filter((u) => u.role === "mentor" && u.active);
  return (
    <Container>
      <SectionHead label="Mentors" title="Learn from people who have done it" sub="Domain experts who review SRIIF startups and guide founders." />
      {list.length === 0 ? <p className="text-slate-600">The mentor panel is being updated.</p> : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((m) => {
            const tags = (m.expertise ?? "").split(",").map((t) => t.trim()).filter(Boolean);
            return (
              <div key={m.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-lg font-semibold text-brand-dark">{m.name}</p>
                <p className="text-sm font-medium text-brand">{tags[0] ?? "Mentor"}{m.designation && <span className="font-normal text-slate-500"> · {m.designation}</span>}</p>
                {tags.length > 0 && <div className="mt-3 flex flex-wrap gap-1">{tags.map((t) => <span key={t} className="rounded-full bg-surface px-2 py-0.5 text-xs text-brand">{t}</span>)}</div>}
              </div>
            );
          })}
        </div>
      )}
      <div className="mt-8 rounded-xl bg-surface p-5 text-sm text-slate-700">
        Want to mentor SRIIF startups? <Link className="font-semibold text-brand underline" href="/join?role=Mentor">Express interest on the Join Us page</Link>.
      </div>
    </Container>
  );
}

const MONO = ["from-violet to-teal", "from-coral to-[#ffd166]", "from-[#4f8cff] to-violet", "from-teal to-[#7ef0e2]"];
/** Startup logo on a white tile; gradient monogram when no logo is uploaded. */
function Logo({ s }: { s: Showcase }) {
  return s.logo
    ? <span className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-white ring-1 ring-slate-200"><Image src={s.logo} alt={`${s.name} logo`} fill sizes="112px" unoptimized className="object-contain p-1.5" /></span>
    : <span className={cx("display flex h-20 w-28 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-2xl text-white", MONO[s.name.length % MONO.length])} aria-hidden>{/^([A-Z]\.){2,}/.test(s.name) ? s.name.split(/\s/)[0].replace(/\./g, "") : s.name.split(/\s+/).filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).slice(0, 2).join("")}</span>;
}

/** Startups chosen by admin (Website → Startup showcase). Each card opens the startup's own website. */
export function StartupsBlock({ limit }: { limit?: number }) {
  const { db } = useStore();
  const shown = db.cms.showcase.filter((s) => s.show);
  const sectors = ["All", ...Array.from(new Set(shown.map((s) => s.sector)))];
  const [f, setF] = useState("All");
  const [q, setQ] = useState("");
  const list = shown.filter((s) => (f === "All" || s.sector === f) && s.name.toLowerCase().includes(q.toLowerCase()));
  const Card = ({ s }: { s: Showcase }) => (
    <a href={s.website || undefined} target="_blank" rel="noopener noreferrer" className="group flex h-full gap-4 rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-brand">
      <Logo s={s} />
      <span className="min-w-0">
        <span className="flex items-center gap-1 font-semibold text-brand-dark group-hover:text-brand">{s.name}{s.website && <ExternalLink size={14} aria-hidden />}</span>
        <span className="block text-sm text-slate-600">{s.desc}</span>
        <span className="mt-1 block text-xs text-slate-500">{s.sector} · {s.stage} · {s.year}</span>
        {s.website && <span className="sr-only">(opens website in new tab)</span>}
      </span>
    </a>
  );
  if (limit) {
    // Home page: continuous auto-scrolling strip (pauses on hover; static when reduced motion is on).
    const loop = [...shown, ...shown];
    return (
      <Container>
        <SectionHead label="Our startups" title="Startups incubated at SRIIF" sub="Click a startup to visit its website." />
        <div className="marquee group relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_6%,black_94%,transparent)]">
          <ul className="marquee-track flex w-max items-stretch gap-5 py-2 group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]" style={{ animationDuration: `${Math.max(20, shown.length * 6)}s` }}>
            {loop.map((s, k) => (
              <li key={s.id + k} className="w-72 shrink-0" aria-hidden={k >= shown.length}>
                <a href={s.website || undefined} target="_blank" rel="noopener noreferrer" tabIndex={k >= shown.length ? -1 : undefined} className="group flex h-full flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-violet hover:shadow-xl">
                  <Logo s={s} />
                  <span className="mt-5 flex items-center gap-1 text-lg font-semibold leading-snug text-brand-dark group-hover:text-violet">{s.name}{s.website && <ExternalLink size={14} aria-hidden />}</span>
                  <span className="mt-2 line-clamp-3 text-sm text-slate-600">{s.desc}</span>
                  <span className="mt-auto pt-4 text-xs font-semibold uppercase tracking-wide text-slate-400">{s.sector} · {s.year}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-6"><LinkButton href="/startups" variant="outline">See all startups</LinkButton></div>
      </Container>
    );
  }
  return (
    <Container>
      <SectionHead label="Our startups" title="Startups incubated at SRIIF" sub="Only public details are shown. Click a startup to visit its website." />
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <input className="field max-w-xs" placeholder="Search startups" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search startups" />
        {sectors.map((s) => <button key={s} onClick={() => setF(s)} className={cx("min-h-10 rounded-full px-3 text-sm", f === s ? "bg-brand text-white" : "bg-surface text-slate-700")}>{s}</button>)}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {list.map((s) => <Card key={s.id} s={s} />)}
      </div>
      {list.length === 0 && <p className="text-sm text-slate-500">No startups match.</p>}
    </Container>
  );
}

type Cta = { title?: string; sub?: string; label?: string; href?: string; label2?: string; href2?: string };

/** Closing call to action. Each page passes its own lines; defaults suit the home page. */
export function CtaBlock({ title = "Ready to turn your idea into a company?", sub = "Send us your idea. Our team replies and, if selected, onboards your whole team on the SRIIF portal.", label = "Apply for incubation", href = "/incubation#apply", label2 = "Talk to us", href2 = "/contact" }: Cta = {}) {
  const { db } = useStore();
  return (
    <section className="relative isolate overflow-hidden bg-rose text-brand-dark">
      <BgMedia video={db.cms.media?.cta} img={asset("/img/ai/cta-bg.webp")} />
      <span className="display pointer-events-none absolute -left-4 top-2 select-none text-[9rem] text-brand-dark/10 md:text-[14rem]" aria-hidden>SRIIF</span>
      <span className="display pointer-events-none absolute -bottom-10 -right-4 select-none text-[9rem] text-brand-dark/10 md:text-[14rem]" aria-hidden>SRIIF</span>
      <div className="relative mx-auto max-w-4xl px-4 py-24 text-center">
        <h2 className="display rv-zoom text-balance text-5xl md:text-7xl">{title}</h2>
        <p className="mx-auto mt-5 max-w-xl text-brand-dark/80">{sub}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <LinkButton href={href} className="min-h-12 bg-brand-dark px-6 text-base uppercase tracking-wide hover:bg-brand">{label}</LinkButton>
          <LinkButton href={href2} variant="outline" className="min-h-12 border-brand-dark/40 px-6 text-base text-brand-dark hover:bg-brand-dark/5">{label2}</LinkButton>
        </div>
      </div>
    </section>
  );
}

const PATHS = [
  { img: "founder", icon: Rocket, who: "I am a founder", desc: "Incubation, seats, labs and mentors for your startup.", href: "/apply", cta: "Apply for incubation" },
  { img: "student", icon: Lightbulb, who: "I am a student or faculty", desc: "Turn research or a campus idea into a venture with Pre-Incubation.", href: "/incubation/pre-incubation", cta: "See Pre-Incubation" },
  { img: "mentors", icon: UserRoundCheck, who: "I want to mentor", desc: "Guide healthcare and deep-tech founders in your domain.", href: "/join?role=Mentor", cta: "Become a mentor" },
  { img: "partner", icon: Handshake, who: "I represent a partner", desc: "Labs, hospital pilots, CSR challenges and services.", href: "/join?role=Corporate%20partner", cta: "Partner with SRIIF" },
];

/** Enterprise-gateway path selection: one clear entry per audience. */
export function GatewayBlock() {
  return (
    <Container className="py-12">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PATHS.map(({ img, who, desc, href, cta }, k) => (
          <Link key={who} href={href} className={cx("rv-up wobble group flex flex-col rounded-3xl p-6 transition duration-300 hover:-translate-y-1.5 hover:shadow-xl", ["bg-lilac", "bg-mint", "bg-peach", "bg-sky"][k])}>
            <Image src={asset(`/img/ai/ic-${img}.webp`)} alt="" width={112} height={112} className="wob -mt-2 h-24 w-24 drop-shadow-lg" />
            <p className="mt-4 text-lg font-bold text-brand-dark">{who}</p>
            <p className="mt-1 flex-1 text-sm text-slate-600">{desc}</p>
            <span className="mt-4 flex items-center gap-1 text-sm font-semibold text-brand">{cta}<ArrowRight size={16} className="transition group-hover:translate-x-1" aria-hidden /></span>
          </Link>
        ))}
      </div>
    </Container>
  );
}

const TRUST = [
  { icon: BadgeCheck, label: "BIRAC BioNEST supported" },
  { icon: BadgeCheck, label: "Startup TN recognised" },
  { icon: Building2, label: "Tertiary care hospital on campus" },
  { icon: FlaskConical, label: "GLP & CDSCO-approved facilities" },
];

const BACKERS = [
  { name: "Sri Ramachandra Institute of Higher Education and Research", tag: "Host institution", logo: "sriher.png", url: "https://sriramachandra.edu", w: 200, h: 35 },
  { name: "BIRAC BioNEST", tag: "Supported by", logo: "birac.png", url: "https://birac.nic.in", w: 62, h: 54 },
  { name: "StartupTN", tag: "Supported by", logo: "startuptn.png", url: "https://startuptn.in", w: 180, h: 44 },
  { name: "Startup India", tag: "Scheme", logo: "startup-india.png", url: "https://www.startupindia.gov.in", w: 140, h: 38 },
  { name: "DST NIDHI", tag: "Scheme", logo: "nidhi.jpg", url: "https://nidhi.dst.gov.in", w: 112, h: 41 },
];

/** Backers: logos glide in an endless loop (pauses on hover), with a glow card per logo. */
export function TrustStrip() {
  const loop = [...BACKERS, ...BACKERS, ...BACKERS];
  return (
    <section aria-labelledby="backers-h" className="relative overflow-hidden bg-gradient-to-b from-[#fffaf0] to-[#fff3dc] py-12">
      <div className="mx-auto max-w-7xl px-4 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-violet">Backed by</p>
        <h2 id="backers-h" className="display mt-2 text-3xl text-brand-dark md:text-4xl">Supported by government and <span className="grad-text">academia</span></h2>
      </div>
      <div className="marquee group mt-8 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
        <ul className="marquee-track flex w-max items-center gap-6 py-4 group-hover:[animation-play-state:paused]" style={{ animationDuration: "40s" }}>
          {loop.map((x, k) => (
            <li key={x.name + k} aria-hidden={k >= BACKERS.length}>
              <a href={x.url} target="_blank" rel="noopener noreferrer" tabIndex={k >= BACKERS.length ? -1 : 0} aria-label={`${x.name} (opens in new tab)`}
                className="relative flex h-28 w-64 flex-col items-center justify-center gap-2 rounded-3xl bg-white/80 px-6 shadow-[0_10px_30px_-12px_rgb(124_92_255/0.35)] ring-1 ring-white backdrop-blur transition duration-500 hover:-translate-y-2 hover:rotate-[-1deg] hover:shadow-[0_20px_40px_-12px_rgb(124_92_255/0.55)]">
                <span className="flex h-14 items-center gap-2">
                  <Image src={asset(`/img/logos/${x.logo}`)} alt="" width={x.w} height={x.h} style={{ width: x.w, height: x.h }} className="object-contain" />
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">{x.tag}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <ul className="mx-auto mt-6 flex max-w-7xl flex-wrap items-center justify-center gap-3 px-4 text-sm font-medium text-slate-700">
        {TRUST.map(({ icon: I, label }) => <li key={label} className="flex items-center gap-2 rounded-full bg-white/70 px-4 py-2 ring-1 ring-amber-100"><I size={16} className="text-violet" aria-hidden />{label}</li>)}
      </ul>
    </section>
  );
}

const OLD_WAY = [
  { t: "Building alone", d: "No lab, no clinical access, no one to test the idea with." },
  { t: "Compliance maze", d: "Incorporation, GST, DPIIT, IP and ethics approvals figured out by trial and error." },
  { t: "Cold investor emails", d: "Pitching without warm introductions or a track record." },
];
const SRIIF_WAY = [
  { t: "Labs & hospital on campus", d: "Wet lab, instrumentation, GLP animal facility and a 1200-bed hospital." },
  { t: "Compliance desk", d: "Legal, IP, GST and regulatory help through partnered services." },
  { t: "Demo Days & grants", d: "BIRAC BioNEST, Startup TN and investor connects every cohort." },
];

/** Editorial "old way vs SRIIF way" comparison. */
export function CompareBlock() {
  return (
    <section className="bg-brand-dark text-white">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-20 md:grid-cols-2">
        <div className="p-2 md:p-6">
          <h2 className="display text-4xl text-white/40 md:text-5xl">Without an incubator</h2>
          <ul className="mt-8 grid gap-6">
            {OLD_WAY.map((x) => (
              <li key={x.t} className="flex gap-3"><XCircle size={22} className="mt-0.5 shrink-0 text-red-400/80" aria-hidden /><div><p className="font-semibold text-white/80">{x.t}</p><p className="text-sm text-white/50">{x.d}</p></div></li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6 md:p-8">
          <h2 className="display border-l-4 border-accent pl-4 text-4xl md:text-5xl">The SRIIF way</h2>
          <ul className="mt-8 grid gap-6">
            {SRIIF_WAY.map((x) => (
              <li key={x.t} className="flex gap-3"><CheckCircle2 size={22} className="mt-0.5 shrink-0 text-accent" aria-hidden /><div><p className="font-semibold">{x.t}</p><p className="text-sm text-white/65">{x.d}</p></div></li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

const CAMPUS = [
  { src: "building", label: "SRIHER campus" }, { src: "incubation-entrance", label: "Incubation centre" }, { src: "lab-floor", label: "Open wet lab" },
  { src: "clinical-research", label: "Faculty of Clinical Research" }, { src: "lab-bench", label: "Instrument benches" }, { src: "lab-aisle", label: "Lab aisle" }, { src: "lab-wide", label: "Shared lab" },
  { src: "../sriher/lab-01", label: "Research laboratory" }, { src: "../sriher/lab-05", label: "Board room" }, { src: "../sriher/lab-06", label: "Co-working cubicles" },
  { src: "../sriher/hospital-03", label: "Cath lab, Sri Ramachandra Hospital" }, { src: "../sriher/hospital-01", label: "Hospital wards" },
];

/** Real SRIIF photos in a 3D coverflow: centre slide large, neighbours angled back. Autoplays, swipe/arrow keys, pauses on hover. */
export function CampusStrip() {
  const n = CAMPUS.length;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [x0, setX0] = useState<number | null>(null);
  const go = (d: number) => setI((v) => (v + d + n) % n);
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setI((v) => (v + 1) % n), 4500);
    return () => clearTimeout(t);
  }, [i, paused, n]);
  return (
    <section className="relative isolate overflow-hidden bg-[#0f0b24] py-20 text-white" aria-roledescription="carousel" aria-labelledby="campus-h"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      {/* blurred copy of the active photo tints the whole section */}
      <Image key={i} src={asset(`/img/campus/${CAMPUS[i].src}.webp`)} alt="" fill sizes="100vw" className="-z-10 scale-110 object-cover opacity-30 blur-3xl transition-opacity duration-700" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#0f0b24]/60 via-transparent to-[#0f0b24]" aria-hidden />
      <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-4 px-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#ffd166]">Inside SRIIF</p>
          <h2 id="campus-h" className="display mt-2 text-4xl md:text-6xl">Take a <span className="grad-text-light">walk around</span></h2>
        </div>
        <div className="flex gap-2">
          <button onClick={() => go(-1)} aria-label="Previous photo" className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-white/5 backdrop-blur transition hover:bg-white hover:text-[#0f0b24]"><ChevronLeft size={22} aria-hidden /></button>
          <button onClick={() => go(1)} aria-label="Next photo" className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-white/5 backdrop-blur transition hover:bg-white hover:text-[#0f0b24]"><ChevronRight size={22} aria-hidden /></button>
        </div>
      </div>
      <div className="relative mt-12 h-[19rem] select-none [perspective:1400px] sm:h-[26rem]" tabIndex={0} aria-label="Campus photos"
        onKeyDown={(e) => { if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); }}
        onPointerDown={(e) => setX0(e.clientX)} onPointerUp={(e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 40) go(e.clientX < x0 ? 1 : -1); setX0(null); }}>
        {CAMPUS.map((c, k) => {
          let d = k - i; if (d > n / 2) d -= n; if (d < -n / 2) d += n;
          const a = Math.abs(d);
          return (
            <button key={c.src} type="button" onClick={() => setI(k)} aria-label={c.label} aria-current={d === 0} tabIndex={-1}
              className="absolute left-1/2 top-0 h-full w-[78vw] max-w-[40rem] overflow-hidden rounded-[2rem] shadow-[0_30px_80px_-20px_rgb(0_0_0/0.7)] ring-1 ring-white/15 transition-all duration-700 ease-[cubic-bezier(.22,1,.36,1)]"
              style={{ transform: `translateX(calc(-50% + ${d * 62}%)) translateZ(${-a * 220}px) rotateY(${d * -28}deg)`, zIndex: 10 - a, opacity: a > 2 ? 0 : 1 - a * 0.25, filter: a ? "brightness(.55) saturate(.8)" : "none", pointerEvents: a > 2 ? "none" : "auto" }}>
              <Image src={asset(`/img/campus/${c.src}.webp`)} alt="" fill sizes="(min-width:640px) 640px, 78vw" className={cx("object-cover transition-transform duration-[6s] ease-out", d === 0 && "scale-110")} />
              <span className={cx("absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/75 to-transparent p-6 text-left transition-opacity duration-500", d === 0 ? "opacity-100" : "opacity-0")}>
                <span><span className="block text-xs font-semibold uppercase tracking-widest text-[#7ef0e2]">{String(k + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</span><span className="display mt-1 block text-2xl sm:text-3xl">{c.label}</span></span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="mx-auto mt-10 flex max-w-md justify-center gap-2 px-4" role="group" aria-label="Choose photo">
        {CAMPUS.map((c, k) => (
          <button key={c.src} onClick={() => setI(k)} aria-label={`Show ${c.label}`} aria-current={k === i} className="flex h-10 flex-1 items-center">
            <span className="relative block h-1 w-full overflow-hidden rounded-full bg-white/20">
              {k === i && <span key={`${i}-${paused}`} className={cx("absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-violet to-[#7ef0e2]", paused ? "w-full" : "campus-progress")} />}
              {k < i && <span className="absolute inset-0 bg-white/50" />}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

/** Lab equipment (Admin → Website → Equipment): one row that steps one card at a time. Arrows, swipe, pauses on hover. */
export function EquipmentBlock() {
  const { db } = useStore();
  const list = (db.cms.equipment ?? seed.cms.equipment ?? []).filter((e) => e.show);
  const track = useRef<HTMLUListElement>(null);
  const [paused, setPaused] = useState(false);
  const step = (d: number) => {
    const t = track.current; if (!t) return;
    const card = t.querySelector("li"); const w = card ? card.getBoundingClientRect().width + 24 : 300;
    const end = t.scrollLeft + t.clientWidth >= t.scrollWidth - 4;
    if (d > 0 && end) t.scrollTo({ left: 0, behavior: "smooth" });
    else if (d < 0 && t.scrollLeft <= 4) t.scrollTo({ left: t.scrollWidth, behavior: "smooth" });
    else t.scrollBy({ left: d * w, behavior: "smooth" });
  };
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => step(1), 2600);
    return () => clearInterval(id);
  }, [paused]);
  if (!list.length) return null;
  return (
    <section id="equipment" className="scroll-mt-32 overflow-hidden bg-gradient-to-br from-[#eef6ff] to-[#f3ecff] py-16" aria-roledescription="carousel" aria-label="Lab equipment">
      <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-4 px-4">
        <SectionHead label="Equipment" title="Instruments you can" mark="use" sub={`Shared instruments for incubated startups. Book through the startup portal.`} />
        <div className="mb-12 flex items-center gap-3">
          <button onClick={() => step(-1)} aria-label="Previous instrument" className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-brand-dark shadow-sm ring-1 ring-slate-200 transition hover:bg-violet hover:text-white"><ChevronLeft size={22} aria-hidden /></button>
          <button onClick={() => step(1)} aria-label="Next instrument" className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-brand-dark shadow-sm ring-1 ring-slate-200 transition hover:bg-violet hover:text-white"><ChevronRight size={22} aria-hidden /></button>
        </div>
      </div>
      <ul ref={track} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
        className="flex snap-x snap-mandatory scroll-px-4 gap-6 overflow-x-auto scroll-smooth px-4 pb-6 pt-2 md:scroll-px-[max(1rem,calc((100vw-80rem)/2+1rem))] [scrollbar-width:none] md:px-[max(1rem,calc((100vw-80rem)/2+1rem))] [&::-webkit-scrollbar]:hidden">
        {list.map((e, k) => (
          <li key={e.id} className="group w-[78vw] shrink-0 snap-start overflow-hidden rounded-3xl bg-white shadow-[0_12px_30px_-14px_rgb(124_92_255/0.35)] ring-1 ring-white transition duration-500 hover:-translate-y-2 hover:shadow-[0_24px_40px_-14px_rgb(124_92_255/0.55)] sm:w-72">
            <div className="relative h-52 bg-gradient-to-br from-[#f1ecfb] to-[#ebe5f8]">
              {e.img ? <Image src={e.img} alt={e.name} fill sizes="288px" unoptimized={e.img.startsWith("data:")} className="object-contain p-3 transition duration-500 group-hover:scale-110" /> : <FlaskConical size={48} className="absolute inset-0 m-auto text-violet/60" aria-hidden />}
              <span className="absolute left-4 top-4 rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold tabular-nums text-violet">{String(k + 1).padStart(2, "0")}</span>
            </div>
            <div className="p-5">
              <h3 className="font-bold text-brand-dark">{e.name}</h3>
              <p className="mt-1 text-sm text-slate-600">{e.desc}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Partnered services as photo cards with a sliding description panel. */
export function ServicesBlock() {
  return (
    <Container>
      <SectionHead label="What is included" title="Services through our" mark="partners" sub="Professional help at incubatee rates, arranged by the SRIIF team." />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {partneredServices.map((x, i) => (
          <article key={x.title} className="rv-up group relative h-80 overflow-hidden rounded-[2rem] shadow-sm" style={{ animationDelay: `${i * 60}ms` }}>
            <Image src={x.img} alt="" fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="object-cover transition duration-700 group-hover:scale-110" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0d1226] via-[#0d1226]/30 to-transparent transition duration-500 group-hover:via-[#0d1226]/70" />
            <span className="absolute left-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-sm font-bold text-violet" aria-hidden>{String(i + 1).padStart(2, "0")}</span>
            <div className="absolute inset-x-0 bottom-0 p-6 text-white">
              <h3 className="display text-2xl">{x.title}</h3>
              <p className="mt-2 text-sm text-white/85 transition-all duration-500 sm:max-h-0 sm:opacity-0 sm:group-hover:max-h-24 sm:group-hover:opacity-100 sm:group-focus-within:max-h-24 sm:group-focus-within:opacity-100">{x.desc}</p>
            </div>
          </article>
        ))}
      </div>
    </Container>
  );
}
