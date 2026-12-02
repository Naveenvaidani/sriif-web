// Public form/event page data (GET) and submissions (POST). Every answer is re-checked here against the form.
import { randomUUID } from "node:crypto";
import { CORE, EMAIL, placement, ticketTotal, validate, type Registration } from "@/lib/forms";
import { nowStamp } from "@/lib/store-utils";
import { currentUser } from "@/server/auth";
import { bump, canOpen, getFormBySlug, listRegs, newCode, publicView, saveReg, ticketToken } from "@/server/forms";
import { prisma } from "@/server/prisma";
import { rateLimited, sameOrigin } from "@/server/session";
import { serialWrite } from "@/server/write-queue";

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const def = await getFormBySlug((await params).slug);
  const u = await currentUser();
  if (!def || !canOpen(def, u)) return Response.json({ error: def?.audience === "startups" && !u ? "Please log in with your startup account to open this form." : "Form not found." }, { status: 404 });
  if (!(await rateLimited(req, "form-view", 60, 60_000))) await bump(def.id, "views");
  return Response.json({ form: publicView(def, await listRegs(def.id)), me: u ? { name: u.name, email: u.email, phone: u.phone } : null });
}

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!sameOrigin(req)) return Response.json({ error: "Cross-site request blocked." }, { status: 403 });
  const body = await req.json().catch(() => null) as { start?: boolean; answers?: Record<string, unknown>; ticketId?: string; qty?: number } | null;
  if (!body || JSON.stringify(body).length > 60_000) return Response.json({ error: "Response is too large." }, { status: 413 });
  const def = await getFormBySlug((await params).slug);
  const u = await currentUser();
  if (!def || !canOpen(def, u)) return Response.json({ error: "Form not found." }, { status: 404 });
  if (body.start) { if (!(await rateLimited(req, "form-start", 30, 60_000))) await bump(def.id, "starts"); return Response.json({ ok: true }); }
  if (await rateLimited(req, "form-submit", 10, 10 * 60_000)) return Response.json({ error: "Too many submissions. Try again in a few minutes." }, { status: 429 });

  const ticketId = body.ticketId ? String(body.ticketId).slice(0, 40) : undefined;
  const qty = Math.max(1, Math.min(10, Math.round(Number(body.qty) || 1)));
  const { answers, errors } = validate(def, { ...(body.answers ?? {}), __ticket: ticketId });
  if (Object.keys(errors).length) return Response.json({ error: "Please fix the highlighted answers.", errors }, { status: 422 });
  const email = String(answers[CORE.email] ?? u?.email ?? "").trim().toLowerCase();
  if (!EMAIL.test(email)) return Response.json({ error: "An email address is needed for your confirmation.", errors: { [CORE.email]: "Enter a valid email address." } }, { status: 422 });
  // Uploaded files must be ones uploaded for this form.
  for (const [k, v] of Object.entries(answers)) {
    if (v && typeof v === "object" && "fileId" in v) {
      const f = await prisma.storedFile.findUnique({ where: { id: String((v as { fileId: string }).fileId) } });
      if (!f || f.by !== `form:${def.id}`) return Response.json({ error: "Please upload the file again.", errors: { [k]: "Upload failed. Please try again." } }, { status: 422 });
    }
  }

  return serialWrite(async () => {
    const regs = await listRegs(def.id);
    const today = nowStamp().slice(0, 10);
    const p = placement(def, regs, email, ticketId, qty, today);
    if (!p.ok) return Response.json({ error: p.error }, { status: 409 });
    const amount = ticketTotal(p.ticket, qty);
    const r: Registration = {
      id: randomUUID(), formId: def.id, answers, email, name: String(answers[CORE.name] ?? u?.name ?? "").slice(0, 120), phone: String(answers[CORE.phone] ?? "").slice(0, 20),
      startupId: u?.role === "startup" ? u.startupId : undefined, ticketId: p.ticket?.id, qty, amount,
      payStatus: amount > 0 ? "Pending" : "Free", status: p.status, code: newCode(), at: nowStamp(),
    };
    await saveReg(r);
    return Response.json({ token: ticketToken(r), status: r.status, amount, payStatus: r.payStatus });
  });
}
