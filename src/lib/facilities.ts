// Facilities master: one list, edited in Admin → Facilities → Spaces & rates.
// Drives the public Facilities page, booking rules, seat types, billing rates and occupancy.
import { listsOf } from "./lists";
import { BASE } from "./site";
import type { Cms, Facility, Startup } from "./types";

const img = (f: string) => `${BASE}/img/${f}`;

/** Starting list: the facilities, tiers and rates that used to be hard-coded. */
export const SEED_SPACES: Facility[] = [
  { id: "fc-hot", name: "Hot desk", kind: "Seat", tiers: "All tiers", rate: 2000, capacity: 10, tag: "Co-working", desc: "Any free desk, day access.", img: img("cowork1.webp"), show: false, bookable: false },
  { id: "fc-ded", name: "Dedicated desk", kind: "Seat", tiers: "All tiers", rate: 3000, capacity: 16, tag: "Co-working", desc: "Your own desk with 24x7 access.", img: img("cowork1.webp"), show: false, bookable: false },
  { id: "fc-cab", name: "Cabin", kind: "Seat", tiers: "Incubation", rate: 12000, capacity: 4, tag: "Co-working", desc: "Private cabin for 4–6 people.", img: img("cowork.webp"), show: false, bookable: false },
  { id: "fc-cow", name: "Co-working Space", kind: "Room", tiers: "All tiers", rate: 0, capacity: 30, tag: "Co-working", desc: "Desks, cabins and cubicles with internet access.", img: img("cowork1.webp"), show: true, bookable: true },
  { id: "fc-wet", name: "Instrument Facility (wet lab)", kind: "Lab", tiers: "All tiers", rate: 300, capacity: 6, tag: "Wet lab", desc: "RT-PCR, −80 °C freezers and tools.", img: img("lab.webp"), show: true, bookable: true },
  { id: "fc-brd", name: "Board Room", kind: "Room", tiers: "All tiers", rate: 0, capacity: 12, tag: "Meetings", desc: "Bookable room with video-conferencing.", img: img("cowork.webp"), show: true, bookable: true },
  { id: "fc-mr2", name: "Meeting Room 2", kind: "Room", tiers: "All tiers", rate: 0, capacity: 6, tag: "Meetings", desc: "Small meeting room.", img: img("cowork.webp"), show: false, bookable: true },
  { id: "fc-hos", name: "Hospital access (on request)", kind: "Hospital", tiers: "Incubation", rate: 0, capacity: 0, tag: "On request", desc: "1200-bed tertiary hospital for pilots and studies.", img: img("hospital.webp"), show: true, bookable: true },
  { id: "fc-cli", name: "Clinical testing lab", kind: "Lab", tiers: "Incubation", rate: 300, capacity: 4, tag: "Testing lab", desc: "CDSCO-approved clinical trial facility for testing and trials.", img: img("clinical.webp"), show: true, bookable: true },
  { id: "fc-ins", name: "Instrumentation lab", kind: "Lab", tiers: "All tiers", rate: 300, capacity: 6, tag: "Shared", desc: "Shared analytical instruments, billed by usage.", img: img("instrument.webp"), show: true, bookable: true },
];

export const FACILITY_KINDS = ["Seat", "Room", "Lab", "Hospital"] as const;
/** Choices for "who can use it": every program, or one program (from Settings → Lists). */
export const tierOptions = (cms: Cms) => ["All tiers", ...listsOf(cms).programs.map((p) => p.name)];

/** Hours a booking slot counts for when billing hourly facilities (Settings → Lists → Booking slots). */
export const slotHours = (cms: Cms, slot: string) => listsOf(cms).slots.find((x) => x.name === slot)?.hours ?? 0;

export const spacesOf = (cms: Cms): Facility[] => cms.spaces ?? SEED_SPACES;

export const allows = (f: Facility, program: Startup["program"]) =>
  f.tiers === "All tiers" || f.tiers.replace(/ only$/, "") === program;

export const bookable = (cms: Cms) => spacesOf(cms).filter((f) => f.bookable);
export const seatTypes = (cms: Cms) => spacesOf(cms).filter((f) => f.kind === "Seat");
export const byName = (cms: Cms, name: string) => spacesOf(cms).find((f) => f.name === name);

/** Current monthly rate for a seat type; falls back to what the startup was given if the type was removed. */
export const seatRate = (cms: Cms, s: Startup) => byName(cms, s.seat.type)?.rate ?? s.seat.rate;
