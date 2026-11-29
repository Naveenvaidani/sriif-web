"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { PAGE_FAQS } from "@/lib/page-faqs";
import { Container } from "./site-chrome";
import { cx } from "./ui";

const THEMES = {
  violet: { bg: "bg-[#eef2fb]", dot: "bg-violet", open: "ring-violet/40" },
  teal: { bg: "bg-[#f4f7fc]", dot: "bg-teal", open: "ring-teal/40" },
  peach: { bg: "bg-[#fff4ea]", dot: "bg-[#f1931d]", open: "ring-[#f1931d]/40" },
  sky: { bg: "bg-[#eaf4ff]", dot: "bg-[#1b60b1]", open: "ring-[#1b60b1]/40" },
  rose: { bg: "bg-[#fdf1ec]", dot: "bg-[#ff6a13]", open: "ring-[#ff6a13]/40" },
} as const;

/** FAQs for one page, in a two-column layout: heading on the left, accordion on the right. */
export function PageFaq({ page, theme = "violet" }: { page: keyof typeof PAGE_FAQS; theme?: keyof typeof THEMES }) {
  const data = PAGE_FAQS[page];
  const t = THEMES[theme];
  const [open, setOpen] = useState(0);
  if (!data) return null;
  return (
    <section id="faq" aria-labelledby={`faq-${page}`} className={cx("scroll-mt-28", t.bg)}>
      <Container className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">FAQs</p>
          <h2 id={`faq-${page}`} className="display mt-2 text-4xl text-brand-dark md:text-5xl">{data.title}: your questions</h2>
          <p className="mt-4 text-slate-600">Can&apos;t find your answer? Write to the SRIIF team from the Contact page.</p>
        </div>
        <ul className="grid gap-3">
          {data.items.map((x, i) => {
            const on = open === i;
            return (
              <li key={x.q} className={cx("rv-up rounded-2xl bg-white shadow-sm ring-1 ring-black/5 transition", on && cx("shadow-lg ring-2", t.open))} style={{ animationDelay: `${i * 50}ms` }}>
                <button type="button" aria-expanded={on} onClick={() => setOpen(on ? -1 : i)} className="flex w-full items-center gap-4 p-5 text-left">
                  <span className={cx("size-2.5 shrink-0 rounded-full", t.dot)} aria-hidden />
                  <span className="flex-1 font-semibold text-brand-dark">{x.q}</span>
                  <Plus size={20} className={cx("shrink-0 text-slate-500 transition-transform duration-300", on && "rotate-45")} aria-hidden />
                </button>
                <div className={cx("grid transition-[grid-template-rows] duration-300 ease-out", on ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                  <p className="overflow-hidden px-5 pl-11 text-sm leading-relaxed text-slate-600"><span className="block pb-5">{x.a}</span></p>
                </div>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
