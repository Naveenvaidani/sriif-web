// One form with its registrations (admin, accounts) and delete (admin).
import { currentUser } from "@/server/auth";
import { deleteForm, doorCode, getForm, listRegs, ticketToken } from "@/server/forms";
import { sameOrigin } from "@/server/session";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  if (u?.role !== "admin" && u?.role !== "accountant") return Response.json({ error: "Not allowed." }, { status: 403 });
  const def = await getForm((await params).id);
  if (!def) return Response.json({ error: "Not found." }, { status: 404 });
  const regs = (await listRegs(def.id)).map(({ code, ...r }) => ({ ...r, door: doorCode({ code }), token: u.role === "admin" ? ticketToken({ id: r.id, code }) : undefined }));
  return Response.json({ def, regs });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return Response.json({ error: "Cross-site request blocked." }, { status: 403 });
  const u = await currentUser();
  if (u?.role !== "admin") return Response.json({ error: "Only SRIIF admins can delete forms." }, { status: 403 });
  await deleteForm((await params).id).catch(() => null);
  return Response.json({ ok: true });
}
