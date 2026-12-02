// Staff actions on one registration: confirm (from waitlist / approval), mark paid, refund, cancel, check in, note.
import { nowStamp } from "@/lib/store-utils";
import type { Registration } from "@/lib/forms";
import { currentUser } from "@/server/auth";
import { getForm, listRegs, saveReg } from "@/server/forms";
import { sameOrigin } from "@/server/session";
import { serialWrite } from "@/server/write-queue";

const ACCOUNTS = new Set(["paid", "refund"]);

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return Response.json({ error: "Cross-site request blocked." }, { status: 403 });
  const u = await currentUser();
  const body = await req.json().catch(() => ({})) as { regId?: string; action?: string; note?: string };
  const action = String(body.action ?? "");
  if (!(u?.role === "admin" || (u?.role === "accountant" && ACCOUNTS.has(action)))) return Response.json({ error: "Not allowed." }, { status: 403 });
  const formId = (await params).id;
  return serialWrite(async () => {
    const def = await getForm(formId);
    const r = (await listRegs(formId)).find((x) => x.id === body.regId);
    if (!def || !r) return Response.json({ error: "Not found." }, { status: 404 });
    const at = nowStamp();
    const next: Registration = { ...r };
    if (action === "confirm") next.status = "Confirmed";
    else if (action === "cancel") next.status = "Cancelled";
    else if (action === "paid") { if (next.amount > 0) next.payStatus = "Paid"; }
    else if (action === "refund") { if (r.payStatus === "Paid") next.payStatus = "Refunded"; }
    else if (action === "checkin") { if (r.status !== "Confirmed") return Response.json({ error: "Only confirmed registrations can check in." }, { status: 409 }); next.checkedInAt = r.checkedInAt ?? at; next.checkedInBy = r.checkedInBy ?? u!.name; }
    else if (action === "undo-checkin") { next.checkedInAt = undefined; next.checkedInBy = undefined; }
    else if (action === "note") next.note = String(body.note ?? "").slice(0, 1000);
    else return Response.json({ error: "Unknown action." }, { status: 400 });
    await saveReg(next);
    const { code: _c, ...out } = next; void _c;
    return Response.json({ reg: out });
  });
}
