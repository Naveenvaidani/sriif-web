// Door check-in: scan a QR token or type the 8-character door code. Admins only. Marks check-in once.
import { nowStamp } from "@/lib/store-utils";
import { currentUser } from "@/server/auth";
import { getForm, regFromDoorCode, regFromToken, saveReg } from "@/server/forms";
import { sameOrigin } from "@/server/session";
import { serialWrite } from "@/server/write-queue";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: "Cross-site request blocked." }, { status: 403 });
  const u = await currentUser();
  if (u?.role !== "admin") return Response.json({ error: "Only SRIIF staff can check people in." }, { status: 403 });
  const body = await req.json().catch(() => ({})) as { token?: string; code?: string; formId?: string; dryRun?: boolean };
  return serialWrite(async () => {
    const raw = String(body.token ?? "").trim();
    // A scanned QR holds the ticket link; take the token from it.
    const token = raw.includes("t=") ? new URL(raw, "http://x").searchParams.get("t") ?? "" : raw;
    const r = token ? await regFromToken(token) : body.formId && body.code ? await regFromDoorCode(String(body.formId), String(body.code)) : null;
    if (!r) return Response.json({ result: "Invalid", message: "Not a valid ticket." });
    const def = await getForm(r.formId);
    const who = { name: r.name, email: r.email, ticket: def?.tickets.find((t) => t.id === r.ticketId)?.name ?? "", qty: r.qty, form: def?.title ?? "", payStatus: r.payStatus };
    if (body.formId && r.formId !== body.formId) return Response.json({ result: "Wrong event", message: `This ticket is for "${who.form}".`, who });
    if (r.status === "Cancelled") return Response.json({ result: "Cancelled", message: "This registration was cancelled.", who });
    if (r.status !== "Confirmed") return Response.json({ result: "Not confirmed", message: `Registration is ${r.status.toLowerCase()}.`, who });
    if (r.amount > 0 && r.payStatus !== "Paid") return Response.json({ result: "Unpaid", message: `Payment is ${r.payStatus.toLowerCase()}.`, who });
    if (r.checkedInAt) return Response.json({ result: "Already checked in", message: `Checked in at ${r.checkedInAt} by ${r.checkedInBy}.`, who });
    if (!body.dryRun) await saveReg({ ...r, checkedInAt: nowStamp(), checkedInBy: u.name });
    return Response.json({ result: "Valid", message: "Checked in.", who });
  });
}
