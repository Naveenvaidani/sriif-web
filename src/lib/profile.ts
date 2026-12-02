// Startup profile rules: statutory formats, derived values and the completeness meter.
import { listsOf } from "./lists";
import type { Cms, Compliance, Pitch, Startup, User } from "./types";

export const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
export const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;
export const CIN_RE = /^([LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}|[A-Z]{3}-[0-9]{4})$/; // CIN or LLPIN

/** GSTIN carries the PAN in characters 3–12, so the PAN never needs typing twice. */
export const panFromGstin = (g: string) => (g.length === 15 ? g.slice(2, 12).toUpperCase() : "");

export const EMPTY_COMPLIANCE: Compliance = { pan: "", cin: "", dpiit: "", bankName: "", bankAccount: "", ifsc: "" };
export const EMPTY_PITCH: Pitch = { problem: "", solution: "", market: "", model: "", traction: "", ask: "", video: "" };

/** Problems with statutory values; empty list = fine. Empty fields are allowed (filled later). */
export function complianceErrors(c: Partial<Compliance> & { gstin?: string }) {
  const e: string[] = [];
  if (c.pan && !PAN_RE.test(c.pan)) e.push("PAN must look like ABCDE1234F.");
  if (c.gstin && c.pan && panFromGstin(c.gstin) !== c.pan) e.push("PAN does not match the PAN inside the GSTIN.");
  if (c.ifsc && !IFSC_RE.test(c.ifsc)) e.push("IFSC must look like HDFC0001234.");
  if (c.cin && !CIN_RE.test(c.cin)) e.push("CIN must be 21 characters (or LLPIN like AAA-1234).");
  if (c.bankAccount && !/^[0-9]{9,18}$/.test(c.bankAccount)) e.push("Bank account number must be 9–18 digits.");
  return e;
}

/** What is still missing from a startup's record, and the share done (FR-PRO-010). */
export function completeness(s: Startup, team: User[], cms: Cms) {
  const L = listsOf(cms), mand = L.kyc.filter((k) => k.mandatory).map((k) => k.name);
  const c = s.compliance ?? EMPTY_COMPLIANCE, p = s.pitch ?? EMPTY_PITCH;
  const checks: [string, boolean][] = [
    ["Logo", !!s.logo],
    ["One-line description", !!s.oneLiner],
    ["Website", !!s.website],
    ["Registered address", !!s.regAddress],
    ["Pitch: problem and solution", !!p.problem && !!p.solution],
    ["Pitch: market and business model", !!p.market && !!p.model],
    ["Pitch deck", !!s.pitchDeck],
    ["PAN", !!c.pan || !!panFromGstin(s.gstin)],
    ["Bank details", !!c.bankAccount && !!c.ifsc],
    ...L.docs.filter((d) => d.mandatory).map((d): [string, boolean] => [d.name, s.docs.some((x) => x.type === d.name)]),
    ["Team KYC", team.length > 0 && team.every((u) => mand.every((k) => (u.kyc ?? []).some((x) => x.type === k)))],
  ];
  const done = checks.filter(([, ok]) => ok).length;
  return { pct: Math.round((done / checks.length) * 100), missing: checks.filter(([, ok]) => !ok).map(([l]) => l) };
}
