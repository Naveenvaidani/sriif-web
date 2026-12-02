// Admin-editable lists (Admin → Settings → Lists). Every screen reads these instead of constants.
// Missing lists fall back to the defaults below, which match what the portal shipped with.
import type { Cms } from "./types";

export type DocTypeItem = { id: string; name: string; mandatory: boolean; financial: boolean };
export type KycItem = { id: string; name: string; mandatory: boolean };
export type TicketCatItem = { id: string; name: string; asks: "Nothing extra" | "Mentor details" | "Which facility" };
export type NameItem = { id: string; name: string };
export type SlotItem = { id: string; name: string; hours: number };
export type ProgramItem = { id: string; name: string; months: number; desc: string };
export type Lists = { docs: DocTypeItem[]; kyc: KycItem[]; tickets: TicketCatItem[]; sectors: NameItem[]; slots: SlotItem[]; programs: ProgramItem[]; cohort: string };

const ids = <T extends object>(p: string, l: T[]) => l.map((x, i) => ({ id: `${p}${i + 1}`, ...x }));

export const DEFAULT_LISTS: Lists = {
  docs: ids("dt", [
    { name: "Certificate of Incorporation / Registration", mandatory: true, financial: false },
    { name: "MOA", mandatory: true, financial: false },
    { name: "AOA", mandatory: true, financial: false },
    { name: "PAN", mandatory: false, financial: true },
    { name: "GST Certificate", mandatory: false, financial: true },
    { name: "Founder ID proof", mandatory: false, financial: false },
    { name: "Board resolution / authorization letter", mandatory: false, financial: false },
    { name: "Startup India / DPIIT certificate", mandatory: true, financial: false },
    { name: "NDA / Incubation Agreement (signed)", mandatory: true, financial: false },
    { name: "IP document (patent / trademark)", mandatory: false, financial: false },
    { name: "Regulatory approval", mandatory: false, financial: false },
  ]),
  kyc: ids("ky", [
    { name: "Aadhaar / government photo ID", mandatory: true },
    { name: "PAN card", mandatory: true },
    { name: "Passport-size photo", mandatory: false },
    { name: "Address proof", mandatory: false },
  ]),
  tickets: ids("tc", [
    { name: "Mentor Request", asks: "Mentor details" as const }, { name: "Facilities", asks: "Which facility" as const },
    ...["Billing", "Technical / IT", "Legal / IP", "Funding", "Compliance", "Documents", "Admin query", "Other"].map((name) => ({ name, asks: "Nothing extra" as const })),
  ]),
  sectors: ids("sc", ["HealthTech", "MedTech", "BioTech", "EdTech", "AgriTech", "CleanTech", "SportsTech", "AssistiveTech", "AI/ML", "Other"].map((name) => ({ name }))),
  slots: ids("sl", [
    { name: "09:00–10:00", hours: 1 }, { name: "10:00–12:00", hours: 2 }, { name: "12:00–14:00", hours: 2 }, { name: "14:00–17:00", hours: 3 }, { name: "Full day", hours: 8 },
  ]),
  programs: ids("pg", [
    { name: "Pre-Incubation", months: 3, desc: "Validate the idea and build a first prototype." },
    { name: "Incubation", months: 6, desc: "Build, pilot and raise with full access to labs and mentors." },
  ]),
  cohort: "Cohort 2027-A",
};

export const listsOf = (cms: Cms): Lists => ({ ...DEFAULT_LISTS, ...(cms.lists ?? {}) });

export const LIST_KEYS = ["docs", "kyc", "tickets", "sectors", "slots", "programs"] as const;
export type ListKey = (typeof LIST_KEYS)[number];

export const mandatoryKyc = (cms: Cms) => listsOf(cms).kyc.filter((k) => k.mandatory).map((k) => k.name);
