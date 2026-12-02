import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/** Deliveries older than this are refused (the gateway retries for up to 1 hour). */
export const MAX_AGE_MS = 2 * 60 * 60 * 1000;

/** HMAC-SHA256 over "<timestamp>.<raw body>" (X-Gateway-Signature-V2), compared in constant time. */
export function validSignature(secret: string, raw: string, ts: string, header: string) {
  const got = header.replace(/^sha256=/, "");
  if (!/^[0-9a-f]{64}$/.test(got)) return false;
  const want = createHmac("sha256", secret).update(`${ts}.${raw}`).digest("hex");
  return timingSafeEqual(Buffer.from(want, "hex"), Buffer.from(got, "hex"));
}

/** Signature, timestamp format and freshness. */
export function checkDelivery(secret: string, raw: string, ts: string, sig: string, now = Date.now()) {
  if (!/^\d{10,14}$/.test(ts) || !validSignature(secret, raw, ts, sig)) return "Invalid signature.";
  if (Math.abs(now - Number(ts)) > MAX_AGE_MS) return "Stale delivery.";
  return "";
}

/** What an event means for an invoice. Only a reconciled UPI payment marks it paid. */
export function eventKind(e: { event?: string; settlementState?: string; method?: string }) {
  if (e.event === "RECONCILED" && e.settlementState === "RECONCILED" && e.method === "UPI") return "reconciled" as const;
  if (e.event === "OBSERVED_SUCCESS") return "observed" as const;
  return "ignore" as const;
}
