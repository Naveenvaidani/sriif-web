"use client";

import { ArrowRight, ChevronDown, Lock, Mail, MapPin, Menu, Phone, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { siInstagram, siX, siYoutube } from "simple-icons";
import { asset, brand, nav } from "@/lib/site";
import { sectionText, type TextPart } from "@/lib/section-text";
import { homeFor, useStore } from "@/lib/store";
import { cx } from "./ui";

export function Logo({ light }: { light?: boolean }) {
  return (
    <Link href="/" className="flex min-w-0 items-center gap-2 sm:gap-3 xl:shrink-0 xl:gap-[clamp(8px,0.8vw,14px)]">
      <Image src={asset("/img/logo-c.png")} alt="" width={64} height={64} className="h-10 w-10 shrink-0 rounded-full bg-white shadow-md ring-2 ring-brand/10 sm:h-14 sm:w-14 xl:size-[clamp(40px,4vw_-_12px,64px)]" priority />
      <span className="min-w-0">
        <span className={cx("block whitespace-nowrap text-[9.5px] font-bold leading-[1.3] min-[420px]:text-[10.5px] sm:hidden", light ? "text-white" : "text-brand")}>Sri Ramachandra<br />Innovation Incubation<br />Foundation</span>
        <span className={cx("hidden max-w-none text-balance text-[15px] font-bold leading-[1.3] tracking-[-0.01em] sm:block xl:w-[15.5em] xl:text-[clamp(11.5px,0.75vw_+_2px,16px)]", light ? "text-white" : "text-brand")}>{brand.fullName}</span>
      </span>
    </Link>
  );
}

/** Login link for the dark top strip (iTNT-style). */
function StripAuth() {
  const { user, ready } = useStore();
  const href = ready && user ? homeFor(user.role) : "/login";
  return <Link href={href} className="flex min-h-9 items-center gap-1.5 whitespace-nowrap px-2 text-[15px] font-medium text-slate-700 transition hover:text-accent xl:text-[clamp(13.5px,0.6vw_+_6px,17px)]"><Lock size={15} aria-hidden />{ready && user ? "My portal" : "Login"}</Link>;
}

export function SiteHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState("");
  const [scrolled, setScrolled] = useState(false);
  // Lock page scroll behind the open mobile menu; close it with Escape or when the route changes.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", k); };
  }, [open]);
  const [lastPath, setLastPath] = useState(path);
  if (path !== lastPath) { setLastPath(path); setOpen(false); }
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className={cx("sticky top-0 z-40 bg-white transition-shadow", scrolled ? "shadow-md" : "")}>
      <div className="bg-[#f1f3f2]">
      <div className="mx-auto flex max-w-[90rem] items-stretch justify-between gap-3 px-4 py-2.5 sm:px-6 xl:gap-6 xl:px-8 xl:py-0">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3 xl:flex-1 xl:py-2.5">
          <Logo />
        </div>
        <nav className="hidden shrink-0 items-stretch justify-center xl:flex" aria-label="Main">
          {nav.map((n) => (
            <div key={n.label} className="group relative flex items-center">
              <Link href={n.href} aria-current={path === n.href ? "page" : undefined} className={cx("relative flex h-full min-h-[4.5rem] items-center gap-1 whitespace-nowrap px-2 font-medium transition-colors hover:text-accent xl:px-[clamp(6px,1vw_-_7px,14px)] xl:text-[clamp(13.5px,0.6vw_+_6px,17px)]", (path === n.href || (n.href !== "/" && path.startsWith(n.href)) || !!n.children?.some((c) => path.startsWith(c.href))) ? "text-accent" : "text-slate-800")}>
                {n.label}{n.children && <ChevronDown size={14} className="transition group-hover:rotate-180" aria-hidden />}
              </Link>
              {n.children && (
                <div className="invisible absolute left-0 top-full min-w-56 rounded-lg border border-slate-200 bg-white p-2 opacity-0 shadow-lg transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                  {n.children.map((c) => (
                    <Link key={c.href} href={c.href} className="block rounded-md px-3 py-2.5 text-sm text-slate-700 transition-colors hover:bg-brand-50 hover:text-brand">{c.label}</Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>
        <div className="hidden items-center justify-end gap-3 xl:flex xl:flex-1">
          <StripAuth />
          <Link href="/incubation#apply" className="group flex items-center gap-2 whitespace-nowrap rounded-full bg-accent py-1 pl-4 pr-1 text-[14px] font-semibold text-white xl:text-[clamp(13px,0.4vw_+_8px,15px)] transition hover:brightness-95">
            Apply<span className="grid size-7 place-items-center rounded-full bg-white text-accent"><ArrowRight size={14} aria-hidden /></span>
          </Link>
        </div>
        <button className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent sm:h-11 sm:w-11 text-white shadow-md transition hover:brightness-95 xl:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}><Menu size={22} aria-hidden /></button>
      </div>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 xl:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" aria-label="Close menu" onClick={() => setOpen(false)} />
          <nav aria-label="Mobile" className="drawer-in absolute inset-y-0 left-0 flex w-[92vw] max-w-sm flex-col overflow-y-auto overscroll-contain bg-[#f1f3f2] shadow-2xl">
            <div className="flex items-center gap-2 py-4 pl-4 pr-3">
              <Image src={asset("/img/logo-c.png")} alt="" width={48} height={48} className="h-9 w-9 shrink-0 rounded-full bg-white shadow" />
              <span className="whitespace-nowrap text-[10px] font-bold leading-[1.3] text-brand">Sri Ramachandra<br />Innovation Incubation<br />Foundation</span>
              <button onClick={() => setOpen(false)} aria-label="Close menu" className="ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent text-white"><X size={18} aria-hidden /></button>
            </div>
            <ul className="border-t border-dashed border-slate-300">
              {nav.map((n) => {
                const on = path === n.href || (n.href !== "/" && path.startsWith(n.href)) || !!n.children?.some((c) => path.startsWith(c.href));
                return (
                  <li key={n.label} className="border-b border-dashed border-slate-300">
                    <div className="flex items-center">
                      <Link href={n.href} onClick={() => setOpen(false)} className={cx("flex min-h-[3.4rem] flex-1 items-center px-4 text-[17px]", on ? "text-accent" : "text-slate-900")}>{n.label}</Link>
                      {n.children && (
                        <button aria-label={`${sub === n.label ? "Hide" : "Show"} ${n.label} pages`} aria-expanded={sub === n.label} onClick={() => setSub(sub === n.label ? "" : n.label)} className="flex h-12 w-12 items-center justify-center text-slate-500">
                          <ChevronDown size={18} className={cx("transition-transform", sub === n.label && "rotate-180")} aria-hidden />
                        </button>
                      )}
                    </div>
                    {n.children && sub === n.label && (
                      <div className="pb-2">{n.children.map((c) => <Link key={c.href} href={c.href} onClick={() => setOpen(false)} className="flex min-h-11 items-center pl-8 text-[15px] text-slate-600">{c.label}</Link>)}</div>
                    )}
                  </li>
                );
              })}
              <li className="border-b border-dashed border-slate-300"><Link href="/login" onClick={() => setOpen(false)} className="flex min-h-[3.4rem] items-center px-4 text-[17px] text-slate-900">Login</Link></li>
              <li className="border-b border-dashed border-slate-300"><Link href="/incubation#apply" onClick={() => setOpen(false)} className="flex min-h-[3.4rem] items-center px-4 text-[17px] font-semibold text-accent">Apply for Incubation</Link></li>
            </ul>
            <div className="mt-auto space-y-4 px-4 pb-8 pt-8 text-sm text-slate-600">
              <p className="flex gap-3"><MapPin size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden />{brand.address}</p>
              <a href={`mailto:${brand.email}`} className="flex items-center gap-3 hover:text-brand"><Mail size={18} className="shrink-0 text-brand" aria-hidden />{brand.email}</a>
              <a href={`tel:${brand.phone.replace(/\s/g, "")}`} className="flex items-center gap-3 hover:text-brand"><Phone size={18} className="shrink-0 text-brand" aria-hidden />{brand.phone}</a>
              <div className="pt-2"><p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Follow SRIIF</p><SocialBadges /></div>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

const LINKEDIN = "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z";
const SOCIAL = [
  { key: "linkedin", label: "LinkedIn", path: LINKEDIN },
  { key: "x", label: "X (Twitter)", path: siX.path },
  { key: "instagram", label: "Instagram", path: siInstagram.path },
  { key: "youtube", label: "YouTube", path: siYoutube.path },
] as const;

/** Official social media badges. Links are set in Admin → Website content. */
export function SocialBadges({ dark }: { dark?: boolean }) {
  const { db } = useStore();
  return (
    <ul className="flex flex-wrap gap-2" aria-label="SRIIF on social media">
      {SOCIAL.map((x) => {
        const href = db.cms.social[x.key];
        const cls = cx("flex h-11 w-11 items-center justify-center rounded-full transition", dark ? "bg-white/10 text-white hover:bg-accent hover:text-brand-dark" : "bg-brand-50 text-brand hover:bg-brand hover:text-white");
        const icon = <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden><path d={x.path} /></svg>;
        return (
          <li key={x.key}>
            {href ? <a href={href} target="_blank" rel="noreferrer" aria-label={`SRIIF on ${x.label}`} className={cls}>{icon}</a>
              : <span role="img" aria-label={`${x.label} (link coming soon)`} title={`${x.label}: link coming soon`} className={cx(cls, "opacity-50")}>{icon}</span>}
          </li>
        );
      })}
    </ul>
  );
}

const FOOT: [string, [string, string][]][] = [
  ["About", [["About SRIIF", "/about"], ["Our team", "/about/team"], ["Board & advisors", "/about/board"], ["Partners", "/services/partners"], ["Portfolio startups", "/startups"], ["FAQs", "/faq"]]],
  ["Programs", [["Pre-Incubation", "/incubation#pre-incubation"], ["Incubation", "/incubation#incubation"], ["Facilities", "/facilities"], ["Funding support", "/incubation#funding"], ["Government schemes", "/schemes"], ["Apply for Incubation", "/incubation#apply"]]],
  ["Get involved", [["Events & Calendar", "/events"], ["Media & Gallery", "/media"], ["Join Us", "/join"], ["Contact Us", "/contact"], ["Portal login", "/login"]]],
];

const HASHTAGS = ["#InnovateAtSRIIF", "#HealthTechIndia", "#ResearchToVenture"] as const;

/** Inline footer typewriter cycling 3 SRIIF hashtags with a blinking cursor. */
function FooterHashtags() {
  const [state, setState] = useState<{ idx: number; len: number; phase: "in" | "hold" | "out" }>({
    idx: 0,
    len: HASHTAGS[0].length,
    phase: "hold",
  });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const delay = state.phase === "hold" ? 1600 : state.phase === "in" ? 75 : 42;
    const t = setTimeout(() => {
      setState((s) => {
        const w = HASHTAGS[s.idx];
        if (s.phase === "hold") return { ...s, phase: "out" };
        if (s.phase === "out") {
          if (s.len > 0) return { ...s, len: s.len - 1 };
          return { idx: (s.idx + 1) % HASHTAGS.length, len: 0, phase: "in" };
        }
        if (s.len < w.length) return { ...s, len: s.len + 1 };
        return { ...s, phase: "hold" };
      });
    }, delay);
    return () => clearTimeout(t);
  }, [state]);

  const text = HASHTAGS[state.idx].slice(0, state.len);

  return (
    <span className="inline-flex min-h-10 items-center justify-center sm:min-h-12 md:min-h-14">
      <span className="sr-only">{HASHTAGS.join(" · ")}</span>
      <span className="display inline-flex items-center whitespace-nowrap text-2xl italic tracking-wide text-white sm:text-3xl md:text-4xl lg:text-5xl" aria-hidden="true">
        <span>{text || "\u200B"}</span>
        <span className="ml-1 inline-block h-[0.95em] w-[2.5px] bg-white animate-pulse md:ml-1.5 md:w-[3px]" />
      </span>
    </span>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-brand-dark text-white/80">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 pb-6 pt-12 md:grid-cols-2 md:gap-10 md:pb-8 md:pt-14 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-sm text-sm">{brand.address}</p>
          <p className="mt-3 text-sm">
            <a className="hover:text-white" href={`mailto:${brand.email}`}>{brand.email}</a><br /><a className="hover:text-white" href={`tel:${brand.phone.replace(/\s/g, "")}`}>{brand.phone}</a>
          </p>
          <div className="mt-5"><SocialBadges dark /></div>
          <p className="mt-4 text-xs text-white/60">Supported under BIRAC BioNEST and Startup TN.</p>
        </div>
        {FOOT.map(([h, items]) => (
          <div key={h}>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-accent">{h}</h2>
            {items.map(([l, href]) => <Link key={href} href={href} className="block py-1.5 text-sm hover:text-white">{l}</Link>)}
          </div>
        ))}
      </div>
      <div className="mx-auto flex max-w-7xl justify-center px-4 pb-6 pt-1 md:pb-8 md:pt-2">
        <FooterHashtags />
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-white/60">
          <span>© {brand.fullName}</span>
          <Link href="/about" className="inline-flex min-h-10 items-center hover:text-white">SRIHER – About SRIIC</Link>
        </div>
      </div>
    </footer>
  );
}

export function PageHero({ eyebrow, title, sub, img, children }: { eyebrow?: string; title: string; sub?: string; img?: string; children?: ReactNode }) {
  return (
    <section className="grid-paper relative isolate overflow-hidden border-b border-slate-200">
      <span className="fluid-blob -left-24 -top-32 size-[26rem] bg-brand/25" aria-hidden />
      <span className="fluid-blob fluid-blob-2 -bottom-40 right-[-6rem] size-[30rem] bg-accent/20" aria-hidden />
      <div className={cx("mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 md:py-20", img && "lg:grid-cols-[1.2fr_1fr]")}>
        <div className="hero-in">
          {eyebrow && <p className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.15em] text-brand"><span className="h-2 w-2 rounded-full bg-accent" aria-hidden />{eyebrow}</p>}
          <h1 className="display mt-5 max-w-3xl text-5xl text-brand-dark md:text-6xl lg:text-7xl">{title}</h1>
          {sub && <p className="mt-5 max-w-2xl text-lg text-slate-600">{sub}</p>}
          {children && <div className="mt-7 flex flex-wrap gap-3">{children}</div>}
        </div>
        {img && (
          <div className="hero-in-img float-soft relative hidden aspect-[4/3] overflow-hidden rounded-2xl border border-white shadow-2xl shadow-brand/20 lg:block">
            <Image src={asset(img)} alt="" fill className="kenburns object-cover" sizes="40vw" priority />
          </div>
        )}
      </div>
    </section>
  );
}

/** Editorial section heading: Anton title with an optional amber-marked word. */
export function SectionHead({ id, center, ...d }: { id?: string; label: string; title: string; mark?: string; after?: string; sub?: string; center?: boolean }) {
  const { db } = useStore();
  const t = (p: TextPart) => (id ? sectionText(db.cms, id, p, d[p]) : d[p]);
  const label = t("label") ?? "", title = t("title") ?? "", mark = t("mark"), after = t("after"), sub = t("sub");
  return (
    <div className={cx("mb-12", center && "text-center")}>
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-brand"><span className="h-0.5 w-6 bg-accent" aria-hidden />{label}</p>
      <h2 className="display mt-3 text-4xl text-brand-dark md:text-6xl">
        {title}{mark && <> <span className="mark">{mark}</span></>}{after && <> {after}</>}
      </h2>
      {sub && <p className={cx("mt-4 max-w-2xl text-slate-600", center && "mx-auto")}>{sub}</p>}
    </div>
  );
}

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("mx-auto max-w-7xl overflow-x-clip px-4 py-16", className)}>{children}</div>;
}
