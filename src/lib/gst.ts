// Indian GST rules for SRIIF invoices: state codes, place of supply, intra vs inter-state split,
// FY-wise invoice numbers and amount in words.
import type { Billing, DB, Invoice, Startup } from "./types";

export const STATES: Record<string, string> = {
  "01": "Jammu and Kashmir", "02": "Himachal Pradesh", "03": "Punjab", "04": "Chandigarh", "05": "Uttarakhand", "06": "Haryana",
  "07": "Delhi", "08": "Rajasthan", "09": "Uttar Pradesh", "10": "Bihar", "11": "Sikkim", "12": "Arunachal Pradesh", "13": "Nagaland",
  "14": "Manipur", "15": "Mizoram", "16": "Tripura", "17": "Meghalaya", "18": "Assam", "19": "West Bengal", "20": "Jharkhand",
  "21": "Odisha", "22": "Chhattisgarh", "23": "Madhya Pradesh", "24": "Gujarat", "26": "Dadra and Nagar Haveli and Daman and Diu",
  "27": "Maharashtra", "29": "Karnataka", "30": "Goa", "31": "Lakshadweep", "32": "Kerala", "33": "Tamil Nadu", "34": "Puducherry",
  "35": "Andaman and Nicobar Islands", "36": "Telangana", "37": "Andhra Pradesh", "38": "Ladakh", "97": "Other Territory",
};
export const stateLabel = (code: string) => (STATES[code] ? `${STATES[code]} (${code})` : "—");

export const GST_RATES = [0, 5, 12, 18, 28];

/** 15-character GSTIN: state code, PAN, entity number, Z, check character. */
export const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const validGstin = (g: string) => GSTIN_RE.test(g) && g.slice(0, 2) in STATES;

/** Place of supply: fixed on the invoice when raised; else the buyer's GSTIN state; else SRIIF's own state. */
export function placeOfSupply(b: Billing, s: Pick<Startup, "gstin">, i?: Pick<Invoice, "pos">) {
  if (i?.pos) return i.pos;
  const g = (s.gstin ?? "").toUpperCase();
  return validGstin(g) ? g.slice(0, 2) : b.state;
}
export const isInter = (b: Billing, s: Pick<Startup, "gstin">, i?: Pick<Invoice, "pos">) => placeOfSupply(b, s, i) !== b.state;

/** Financial year label for a date, e.g. 2026-11-28 → "26-27"; 2027-02-01 → "26-27". */
export function fyOf(iso: string) {
  const y = Number(iso.slice(0, 4)), m = Number(iso.slice(5, 7));
  const start = m >= 4 ? y : y - 1;
  return `${String(start).slice(2)}-${String(start + 1).slice(2)}`;
}

/** Next consecutive number in the FY series, e.g. SRIIF/26-27/0007 (GST rule 46: unique, consecutive, ≤16 chars). */
export function nextInvoiceNo(db: Pick<DB, "startups">, b: Billing, issued: string, taken: string[] = []) {
  const head = `${b.prefix}/${fyOf(issued)}/`;
  const used = [...db.startups.flatMap((s) => s.invoices.map((i) => i.no)), ...taken].filter((n) => n.startsWith(head));
  const max = used.reduce((a, n) => Math.max(a, Number(n.slice(head.length)) || 0), 0);
  return head + String(max + 1).padStart(4, "0");
}

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
function upTo999(n: number): string {
  const h = Math.floor(n / 100), r = n % 100;
  const rest = r < 20 ? ONES[r] : `${TENS[Math.floor(r / 10)]}${r % 10 ? " " + ONES[r % 10] : ""}`;
  return [h ? `${ONES[h]} Hundred` : "", rest].filter(Boolean).join(" ");
}
/** Indian numbering: 123456.5 → "Rupees One Lakh Twenty Three Thousand Four Hundred Fifty Six and Fifty Paise Only". */
export function amountInWords(amount: number) {
  const rupees = Math.floor(amount), paise = Math.round((amount - rupees) * 100);
  const parts: string[] = [];
  let n = rupees;
  for (const [div, name] of [[1e7, "Crore"], [1e5, "Lakh"], [1e3, "Thousand"]] as const) {
    const q = Math.floor(n / div);
    if (q) parts.push(`${q >= 1000 ? amountInWords(q).replace(/^Rupees | Only$/g, "") : upTo999(q)} ${name}`);
    n %= div;
  }
  if (n) parts.push(upTo999(n));
  const words = parts.join(" ") || "Zero";
  return `Rupees ${words}${paise ? ` and ${upTo999(paise)} Paise` : ""} Only`;
}
