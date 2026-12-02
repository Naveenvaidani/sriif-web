// YOUPI PG payment webhook (https://github.com/youpi-pg/YouPI-PG, docs/MERCHANT_INTEGRATION.md).
//
// Security rules, following the gateway's own contract:
// - The body is verified with HMAC-SHA256 over "<timestamp>.<raw body>" (X-Gateway-Signature-V2), constant-time compare.
// - Deliveries older than 2 hours are rejected (the gateway retries for up to 1 hour); each delivery id is processed once.
// - Browser callbacks never mark anything paid. Only this webhook does, and only for:
//     OBSERVED_SUCCESS → "Verifying" (a bank alert was seen; SRIIF still checks it), or
//     RECONCILED with settlementState RECONCILED and method UPI → paid, tax invoice + receipt issued.
// - The amount must equal the balance the server computes for that invoice, to the paisa.
// - The secret lives only in the server environment (YOUPI_WEBHOOK_SECRET), never in the database or the browser.
import { parseOrderId, paidSoFar, recordPayment } from "@/lib/billing";
import { totalsFor } from "@/lib/gst";
import { nowStamp } from "@/lib/store-utils";
import { loadDb, persist } from "@/server/data";
import { cacheAfterWrite } from "@/server/redis";
import { serialWrite } from "@/server/write-queue";
import { checkDelivery, eventKind } from "@/server/youpi";
import { listRegs, saveReg } from "@/server/forms";
import { prisma } from "@/server/prisma";

/** Ticket payment: same signature/amount rules; RECONCILED UPI marks it paid, an alert marks it verifying. */
async function formPayment(regId: string, e: { event?: string; settlementState?: string; method?: string; amountPaise?: number; utr?: string }, delivery: string) {
  const kind = eventKind(e);
  if (kind === "ignore" || !delivery) return Response.json({ ok: true, ignored: true });
  return serialWrite(async () => {
    const row = await prisma.registration.findUnique({ where: { id: regId } });
    if (!row) return Response.json({ error: "Registration not found." }, { status: 404 });
    const r = (await listRegs(row.formId)).find((x) => x.id === regId)!;
    if (r.payStatus === "Paid") return Response.json({ ok: true, duplicate: true });
    if (Number(e.amountPaise) !== Math.round(r.amount * 100)) return Response.json({ error: "Amount does not match the ticket." }, { status: 409 });
    const utr = String(e.utr ?? "").replace(/\W/g, "").slice(0, 40);
    await saveReg({ ...r, payStatus: kind === "reconciled" ? "Paid" : "Verifying", utr: r.utr || utr || delivery });
    return Response.json({ ok: true });
  });
}

export async function POST(req: Request) {
  const secret = process.env.YOUPI_WEBHOOK_SECRET;
  if (!secret || secret.length < 32) return Response.json({ error: "Payment webhook is not configured." }, { status: 503 });

  const raw = await req.text();
  if (raw.length > 20_000) return Response.json({ error: "Body too large." }, { status: 413 });
  const ts = req.headers.get("x-gateway-timestamp") ?? "";
  const sig = req.headers.get("x-gateway-signature-v2") ?? "";
  const bad = checkDelivery(secret, raw, ts, sig);
  if (bad) return Response.json({ error: bad }, { status: 401 });

  let e: { event?: string; settlementState?: string; method?: string; orderId?: string; amountPaise?: number; utr?: string; deliveryId?: string };
  try { e = JSON.parse(raw); } catch { return Response.json({ error: "Invalid JSON." }, { status: 400 }); }
  // Event / form tickets: order id "FORM.<registration id>".
  const formReg = /^FORM\.([\w-]{8,40})$/.exec(String(e.orderId ?? ""));
  if (formReg) return formPayment(formReg[1], e, String(e.deliveryId ?? req.headers.get("x-gateway-delivery-id") ?? "").slice(0, 64));
  const ref = parseOrderId(String(e.orderId ?? ""));
  const delivery = String(e.deliveryId ?? req.headers.get("x-gateway-delivery-id") ?? "").slice(0, 64);
  const utr = String(e.utr ?? "").replace(/\W/g, "").slice(0, 40);
  if (!ref || !delivery) return Response.json({ error: "Unknown order." }, { status: 400 });
  const kind = eventKind(e);
  if (kind === "ignore") return Response.json({ ok: true, ignored: String(e.event ?? "unknown").slice(0, 40) });
  const reconciled = kind === "reconciled";

  const run = serialWrite(async () => {
    {
      const cur = await loadDb();
      const next = structuredClone(cur);
      const s = next.startups.find((x) => x.id === ref.sid), i = s?.invoices.find((x) => x.id === ref.iid);
      if (!s || !i) return { status: 404, body: { error: "Invoice not found." } };
      if (i.gateway?.deliveries?.includes(delivery)) return { status: 200, body: { ok: true, duplicate: true } };
      if (i.status !== "Due") return { status: 200, body: { ok: true, note: "Invoice is no longer due." } };
      const balancePaise = Math.round((totalsFor(next.cms.billing, s, i).total - paidSoFar(i)) * 100);
      if (Number(e.amountPaise) !== balancePaise) return { status: 409, body: { error: "Amount does not match the invoice balance." } };

      const at = nowStamp();
      const deliveries = [...(i.gateway?.deliveries ?? []), delivery].slice(-20);
      if (reconciled) {
        recordPayment(next, s.id, i.id, { amount: balancePaise / 100, on: at.slice(0, 10), ref: utr || delivery, mode: "UPI (online)" });
        i.gateway = { orderId: String(e.orderId), status: "Reconciled", utr, at, deliveries };
      } else {
        i.gateway = { orderId: String(e.orderId), status: "Observed", utr, at, deliveries };
        if (!i.utr && utr) i.utr = utr;
      }
      next.audit.unshift({ at, by: "Payment gateway", action: `${reconciled ? "Payment reconciled" : "Payment alert"} for ${s.name}, ${i.period}${utr ? `, UTR ${utr}` : ""}` });
      await persist(cur, next);
      await cacheAfterWrite(JSON.stringify(await loadDb()));
      return { status: 200, body: { ok: true } };
    }
  });
  try {
    const r = await run;
    return Response.json(r.body, { status: r.status });
  } catch (err) {
    console.error("[payments/youpi] failed", err);
    return Response.json({ error: "Could not record the payment." }, { status: 500 });
  }
}
