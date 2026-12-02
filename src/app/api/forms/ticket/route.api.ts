// A registrant's own ticket, opened with the signed token from the confirmation page or QR (GET),
// and submitting a UPI/bank reference for a paid ticket (POST). Payment is confirmed only by SRIIF staff.
import { upiUri } from "@/lib/billing";
import { loadDb } from "@/server/data";
import { doorCode, getForm, regFromToken, saveReg } from "@/server/forms";
import { rateLimited, sameOrigin } from "@/server/session";

async function view(token: string) {
  const r = await regFromToken(token);
  if (!r) return null;
  const def = await getForm(r.formId);
  if (!def) return null;
  const t = def.tickets.find((x) => x.id === r.ticketId);
  const b = (await loadDb()).cms.billing;
  const upi = r.amount > 0 && r.payStatus === "Pending" && b.bank.upi ? upiUri(b, r.amount, def.title.slice(0, 40), `F${r.id.slice(0, 20)}`) : "";
  return { r, def, body: { name: r.name, email: r.email, status: r.status, payStatus: r.payStatus, amount: r.amount, qty: r.qty, ticket: t?.name ?? "", at: r.at, checkedInAt: r.checkedInAt ?? null, door: doorCode(r),
    form: { title: def.title, kind: def.kind, slug: def.slug, event: def.event ?? null, confirmation: def.confirmation, theme: def.theme }, upi, payee: b.legalName, utr: r.utr ?? "" } };
}

export async function GET(req: Request) {
  if (await rateLimited(req, "ticket", 60, 60_000)) return Response.json({ error: "Too many requests." }, { status: 429 });
  const v = await view(new URL(req.url).searchParams.get("t") ?? "");
  return v ? Response.json(v.body) : Response.json({ error: "Ticket not found." }, { status: 404 });
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: "Cross-site request blocked." }, { status: 403 });
  if (await rateLimited(req, "ticket-utr", 10, 10 * 60_000)) return Response.json({ error: "Too many requests." }, { status: 429 });
  const body = await req.json().catch(() => ({})) as { t?: string; utr?: string };
  const v = await view(String(body.t ?? ""));
  if (!v) return Response.json({ error: "Ticket not found." }, { status: 404 });
  const utr = String(body.utr ?? "").replace(/\s/g, "");
  if (!/^[A-Za-z0-9]{6,30}$/.test(utr)) return Response.json({ error: "Enter the 12-digit UPI reference or bank UTR." }, { status: 422 });
  if (v.r.payStatus !== "Pending") return Response.json({ error: "No payment is pending for this ticket." }, { status: 409 });
  await saveReg({ ...v.r, utr, payStatus: "Verifying" });
  return Response.json({ ok: true });
}
