"use client";

import { Building2, FlaskConical, Handshake, Laptop, Microscope } from "lucide-react";
import { useEffect, useState } from "react";
import { cx } from "./ui";

const ICONS = { spaces: Building2, coworking: Laptop, labs: FlaskConical, equipment: Microscope, services: Handshake } as const;

/** Sticky in-page tabs with scroll-spy: the tab for the section in view is highlighted. */
export function SectionTabs({ tabs }: { tabs: readonly (readonly [keyof typeof ICONS, string])[] }) {
  const [active, setActive] = useState<string>(tabs[0][0]);
  useEffect(() => {
    const els = tabs.map(([id]) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => { for (const e of entries) if (e.isIntersecting) setActive(e.target.id); },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [tabs]);
  return (
    <nav aria-label="On this page" className="sticky top-[68px] z-30 border-b border-slate-200 bg-white shadow-[0_8px_24px_-16px_rgba(15,23,42,0.25)] md:top-[76px] 2xl:top-[84px]">
      <div className="mx-auto max-w-7xl px-4 py-3">
        <ul className="flex gap-1 overflow-x-auto rounded-2xl bg-surface p-1.5 [scrollbar-width:none] md:inline-flex">
          {tabs.map(([id, label]) => {
            const Icon = ICONS[id], on = active === id;
            return (
              <li key={id} className="shrink-0">
                <a href={`#${id}`} aria-current={on ? "true" : undefined}
                  className={cx("flex min-h-11 items-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition-all duration-300",
                    on ? "bg-gradient-to-r from-violet to-teal text-white shadow-md" : "text-slate-600 hover:bg-white hover:text-brand-dark")}>
                  <Icon size={16} aria-hidden />{label}
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
