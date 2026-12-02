// Editable section headings for the public site. Admins override these in Admin → Website → Section text;
// anything left empty falls back to the default below. Length limits keep the layout intact.
import type { Cms } from "./types";

export type SectionTextDef = { id: string; name: string; label: string; title: string; mark?: string; after?: string; sub?: string };

/** Character limits for website text. Chosen so text fits the card/heading at all screen sizes. */
export const LIMITS = {
  label: 32, title: 48, mark: 18, after: 18, sub: 160,
  heroEyebrow: 32, heroTitle: 60, heroSub: 150, button: 22,
  kpiValue: 8, kpiLabel: 34, kpiNote: 60,
  personName: 28, personRole: 26, personBio: 80,
} as const;

export const SECTION_TEXT: SectionTextDef[] = [
  { id: "impact", name: "Impact numbers (home)", label: "Ecosystem impact", title: "Numbers that show the work", sub: "What SRIIF founders, students and partners have achieved since the centre opened." },
  { id: "team", name: "Our team", label: "Our team", title: "The people behind", mark: "SRIIF", sub: "The program team that runs SRIIF day to day." },
  { id: "why", name: "Why SRIIF", label: "Why SRIIF", title: "Built for", mark: "founders", sub: "Six things every startup asks for. We bring them together on one campus." },
  { id: "facilities", name: "Facilities", label: "Facilities", title: "Spaces built for making things", sub: "Co-working, labs, meeting rooms, clinical facilities and shared equipment." },
  { id: "equipment", name: "Equipment", label: "Equipment", title: "Instruments you can", mark: "use", sub: "Shared instruments for incubated startups. Book through the startup portal." },
  { id: "startups", name: "Our startups", label: "Our startups", title: "Startups incubated at SRIIF", sub: "Click a startup to visit its website." },
  { id: "mentors", name: "Mentors", label: "Mentors", title: "Learn from people who have done it", sub: "Domain experts who review SRIIF startups and guide founders." },
  { id: "events", name: "Events", label: "What's happening at SRIIF", title: "Events &", mark: "calendar", sub: "Workshops, clinics, demo days and investor connects." },
  { id: "testimonials", name: "Testimonials", label: "Testimonials", title: "Don't take our", mark: "word", after: "for it" },
  { id: "focusTech", name: "Focus technologies", label: "Focus technologies", title: "What our startups", mark: "build with" },
  { id: "focusAreas", name: "Focus areas", label: "Focus areas", title: "Where we", mark: "help most", sub: "Healthcare first, matched to the hospital, labs and faculties on campus." },
  { id: "services", name: "Partner services", label: "What is included", title: "Services through our", mark: "partners", sub: "Professional help at incubatee rates, arranged by the SRIIF team." },
];

export const TEXT_PARTS = ["label", "title", "mark", "after", "sub"] as const;
export type TextPart = (typeof TEXT_PARTS)[number];

/** Admin override if set (and within the limit), otherwise the given default. */
export function sectionText(cms: Pick<Cms, "text">, id: string, part: TextPart, fallback?: string) {
  const v = cms.text?.[`${id}.${part}`]?.trim();
  return v ? v.slice(0, LIMITS[part]) : fallback;
}
