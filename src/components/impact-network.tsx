"use client";

import { Award, CalendarDays, FileBadge, IndianRupee, Lightbulb, Rocket, Users, Venus } from "lucide-react";
import { CountUp } from "./count-up";
import { useKpis } from "./cms-blocks";
import { LIMITS, sectionText } from "@/lib/section-text";
import { seed } from "@/lib/seed";
import { useStore } from "@/lib/store";

/** Card icons, in card order (left column top→bottom, then right column). */
const ICONS = [Users, IndianRupee, Rocket, Venus, FileBadge, Lightbulb, Award, CalendarDays];

/** Ecosystem impact: an animated node network with KPI cards around it. Numbers count up on scroll. */

// Points of a two-ring network around the centre (viewBox 0..400).
const C = 200;
const ring = (r: number, k: number, off = 0) => Array.from({ length: k }, (_, i) => {
  const a = (i / k) * Math.PI * 2 + off;
  return [C + r * Math.cos(a), C + r * Math.sin(a)] as const;
});
const OUTER = ring(170, 12, -Math.PI / 2);
const MID = ring(115, 12, -Math.PI / 2 + Math.PI / 12);
const INNER = ring(60, 6, -Math.PI / 2);
const LINES: [readonly [number, number], readonly [number, number], "o" | "a"][] = [];
OUTER.forEach((p, i) => { LINES.push([p, OUTER[(i + 1) % 12], "o"]); LINES.push([p, MID[i], "o"]); LINES.push([p, MID[(i + 11) % 12], "a"]); });
MID.forEach((p, i) => { LINES.push([p, MID[(i + 2) % 12], "a"]); LINES.push([p, INNER[Math.floor(i / 2)], "o"]); });
INNER.forEach((p, i) => { LINES.push([p, INNER[(i + 2) % 6], "a"]); });

export function ImpactNetwork() {
  const kpis = useKpis();
  const { db } = useStore();
  const txt = (part: "label" | "title" | "sub", d: string) => sectionText(db.cms, "impact", part, d) ?? d;
  // Eight cards around the network: the first seven manual numbers in admin order, the live events count last.
  // Missing entries fall back to the defaults so the layout always stays 4 + 4.
  const manual = kpis.filter((x) => !x.auto);
  const live = kpis.find((x) => x.auto === "events");
  const defaults = seed.cms.kpis.filter((x) => !x.auto);
  const items = ICONS.map((icon, i) => {
    const src = i === 7 ? (live ?? seed.cms.kpis.find((x) => x.auto === "events")) : (manual[i] ?? defaults[i]);
    return { icon, id: src?.id ?? `k-${i}`, value: (src?.value ?? "").slice(0, LIMITS.kpiValue), label: (src?.label ?? "").slice(0, LIMITS.kpiLabel) };
  });
  return (
    <section aria-labelledby="impact-h" className="relative overflow-hidden bg-[#070f22] py-20 text-white">
      <div className="absolute inset-0 opacity-[0.15] [background-image:linear-gradient(#1b60b1_1px,transparent_1px),linear-gradient(90deg,#1b60b1_1px,transparent_1px)] [background-size:48px_48px]" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-4">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-accent">{txt("label", "Ecosystem impact")}</p>
          <h2 id="impact-h" className="display mt-3 text-4xl md:text-5xl">{txt("title", "Numbers that show the work")}</h2>
          <p className="mx-auto mt-3 max-w-2xl text-white/70">{txt("sub", "What SRIIF founders, students and partners have achieved since the centre opened.")}</p>
        </div>

        <div className="mt-12 grid items-center gap-8 lg:grid-cols-[1fr_minmax(0,460px)_1fr]">
          {/* Network (centre column on desktop, top on phones) */}
          <div className="relative mx-auto aspect-square w-full max-w-[420px] lg:order-2 lg:max-w-none">
            <div className="absolute inset-[18%] rounded-full bg-brand/40 blur-3xl" aria-hidden />
            <svg viewBox="0 0 400 400" className="net-spin relative h-full w-full" aria-hidden>
              <circle cx={C} cy={C} r="190" fill="none" stroke="#1b60b1" strokeOpacity=".35" strokeDasharray="2 8" />
              <ellipse cx={C} cy={C} rx="196" ry="70" fill="none" stroke="#3d7fd6" strokeOpacity=".25" className="net-orbit" />
              {LINES.map(([a, b, t], i) => (
                <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={t === "o" ? "#c0202a" : "#e0424a"} strokeWidth="2" strokeLinecap="round" className="net-line" style={{ animationDelay: `${(i % 12) * 0.25}s` }} />
              ))}
              {[...OUTER, ...MID, ...INNER].map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r={i < 12 ? 6 : 5} fill="#0a1630" stroke="#3d7fd6" strokeWidth="2.5" className="net-node" style={{ animationDelay: `${(i % 8) * 0.3}s` }} />
              ))}
              <circle cx={C} cy={C} r="12" fill="#3d7fd6" className="net-core" />
            </svg>
          </div>
          {[items.slice(0, 4), items.slice(4)].map((col, c) => (
            <ul key={c} className={`grid grid-cols-2 gap-4 lg:grid-cols-1 ${c === 0 ? "lg:order-1" : "lg:order-3"}`}>
              {col.map((x, i) => (
                <li key={x.id} className={c === 0 ? "rv-left" : "rv-right"} style={{ animationDelay: `${i * 80}ms` }}>
                  <div className={`group relative flex h-full min-h-[6.5rem] flex-col justify-center rounded-xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur transition hover:border-accent/60 hover:bg-white/[0.08] ${c === 0 ? "lg:items-end lg:text-right" : ""}`}>
                    <div className={`flex items-center gap-3 ${c === 0 ? "lg:flex-row-reverse" : ""}`}>
                      <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-accent to-[#e0424a] text-white shadow-lg shadow-accent/20"><x.icon size={20} aria-hidden /></span>
                      <CountUp value={x.value} className="display whitespace-nowrap text-2xl tabular-nums sm:text-3xl md:text-4xl" />
                    </div>
                    <p className="mt-2 line-clamp-2 break-words text-sm text-white/75">{x.label}</p>
                    <span className={`absolute bottom-0 h-1 w-14 rounded-t bg-[repeating-linear-gradient(90deg,#e0424a_0_6px,transparent_6px_10px)] ${c === 0 ? "left-4 lg:left-auto lg:right-4" : "left-4"}`} aria-hidden />
                  </div>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}
