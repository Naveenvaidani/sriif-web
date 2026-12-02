// SRIIF's billing rules from Billing → Settings, with safe defaults.
import { addMonths } from "./months";
import type { AutoMode, Billing, Startup } from "./types";

const MODES: AutoMode[] = ["Auto", "Review", "Off"];
const mode = (v: unknown, fallback: AutoMode): AutoMode => (MODES.includes(v as AutoMode) ? (v as AutoMode) : fallback);

export const settings = (b: Billing) => ({
  /** Joining (or a charge starting) after this day of the month = billed from the next month. */
  cutoff: Math.min(28, Math.max(1, b.joinCutoff ?? 15)),
  dueDay: Math.min(28, Math.max(1, b.dueDay ?? 10)),
  /** Module modes. Default Review: nothing is raised or sent without staff approval unless switched to Auto. */
  dues: mode(b.automation?.dues, b.autoDues === false ? "Off" : "Review"),
  reminders: mode(b.automation?.reminders, b.autoDues === false ? "Off" : "Review"),
  from: b.duesFrom ?? "",
});

/** First month something starting on `iso` is billed: that month, or the next one after the cut-off day; never before tracking starts. */
export function firstMonthFrom(b: Billing, iso: string) {
  const ym = iso.slice(0, 7);
  const first = Number(iso.slice(8, 10)) > settings(b).cutoff ? addMonths(ym, 1) : ym;
  const from = settings(b).from;
  return from && from > first ? from : first;
}

/** First month a startup pays for: its joining month, or the next month if it joined after the cut-off day. */
export const firstBillableMonth = (b: Billing, s: Pick<Startup, "onboardedOn">) => firstMonthFrom(b, s.onboardedOn);

/** Is a month inside [start, end]? A charge ending on or before the cut-off day is not billed for its last month. */
export function inWindow(b: Billing, start: string, end: string | undefined, ym: string) {
  if (ym < firstMonthFrom(b, start)) return false;
  if (!end) return true;
  const em = end.slice(0, 7);
  return ym < em || (ym === em && Number(end.slice(8, 10)) > settings(b).cutoff);
}
