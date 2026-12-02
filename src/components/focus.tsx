"use client";

import { Brain } from "lucide-react";
import { FOCUS_ICONS } from "@/lib/focus-icons";
import { useStore } from "@/lib/store";
import { Container, SectionHead } from "./site-chrome";

/** Focus technologies and areas: edited in Admin → Website. */
export function FocusTechBlock() {
  const tech = useStore().db.cms.focusTech ?? [];
  if (!tech.length) return null;
  return (
    <Container className="pt-0">
      <SectionHead id="focusTech" label="Focus technologies" title="What our startups" mark="build with" />
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {tech.map(({ id, label, icon }) => { const I = FOCUS_ICONS[icon] ?? Brain; return (
          <li key={id} className="rv-up group relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand/30 to-accent/30 p-px transition duration-300 hover:-translate-y-1 hover:shadow-[0_14px_40px_-12px_rgba(200,30,40,0.35)]">
            <span className="absolute inset-[-150%] bg-[conic-gradient(from_0deg,var(--color-brand),var(--color-accent),var(--color-brand))] opacity-0 transition-opacity duration-300 [animation:spin_4s_linear_infinite] group-hover:opacity-100 motion-reduce:animate-none" aria-hidden />
            <span className="relative flex h-full flex-col items-center gap-4 rounded-[calc(1rem-1px)] bg-white px-4 py-7 text-center">
              <span className="relative">
                <I size={44} strokeWidth={1.25} className="text-brand transition duration-300 group-hover:scale-110 group-hover:text-accent" aria-hidden />
                <span className="absolute -right-1 -top-1 size-2 rounded-full bg-accent opacity-0 transition group-hover:animate-ping group-hover:opacity-100" aria-hidden />
              </span>
              <span className="line-clamp-2 break-words text-sm font-medium text-brand-dark">{label}</span>
            </span>
          </li>
        ); })}
      </ul>
    </Container>
  );
}

/** Circle icons on a staggered timeline: odd items sit lower, each drops a line to its label. */
export function FocusAreasBlock() {
  const areas = useStore().db.cms.focusAreas ?? [];
  if (!areas.length) return null;
  return (
    <Container className="pt-0">
      <SectionHead id="focusAreas" label="Focus areas" title="Where we" mark="help most" sub="Healthcare first, matched to the hospital, labs and faculties on campus." />
      <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-4 lg:grid-cols-8">
        {areas.map(({ id, label, icon }, i) => { const I = FOCUS_ICONS[icon] ?? Brain; return (
          <li key={id} className={`rv-up group flex flex-col items-center text-center ${i % 2 ? "lg:pt-10" : ""}`}>
            <span className="relative grid size-24 place-items-center transition duration-300 group-hover:-translate-y-1">
              <span className="absolute inset-0 rounded-full bg-[conic-gradient(var(--color-brand),var(--color-accent),transparent_70%,var(--color-brand))] opacity-70 [animation:spin_6s_linear_infinite] group-hover:opacity-100 motion-reduce:animate-none" style={{ animationDelay: `${-i * 0.7}s` }} aria-hidden />
              <span className="absolute inset-[3px] rounded-full bg-white shadow-[0_8px_30px_rgba(15,40,90,0.12)]" aria-hidden />
              <I size={36} strokeWidth={1.25} className="relative text-brand transition duration-300 group-hover:scale-110 group-hover:text-accent" aria-hidden />
            </span>
            <span className={`relative w-px overflow-hidden bg-brand/25 ${i % 2 ? "h-10 lg:h-16" : "h-10 lg:h-24"}`} aria-hidden>
              <span className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-transparent via-accent to-transparent [animation:focus-drop_2.4s_ease-in-out_infinite] motion-reduce:hidden" style={{ animationDelay: `${i * 0.3}s` }} />
            </span>
            <span className="relative size-2 rounded-full bg-accent" aria-hidden><span className="absolute inset-0 rounded-full bg-accent [animation:ping_2s_cubic-bezier(0,0,0.2,1)_infinite] motion-reduce:hidden" /></span>
            <span className="mt-3 line-clamp-2 break-words text-sm font-semibold text-brand-dark">{label}</span>
          </li>
        ); })}
      </ul>
    </Container>
  );
}
