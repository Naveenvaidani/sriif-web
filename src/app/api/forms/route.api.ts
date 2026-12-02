// Forms list (admin, accounts) and create/update (admin).
import { randomUUID } from "node:crypto";
import { cleanDef, type FormDef } from "@/lib/forms";
import { nowStamp } from "@/lib/store-utils";
import { currentUser } from "@/server/auth";
import { getForm, getFormBySlug, listForms, listRegs, saveForm } from "@/server/forms";
import { sameOrigin } from "@/server/session";
import { serialWrite } from "@/server/write-queue";

export async function GET() {
  const u = await currentUser();
  if (u?.role !== "admin" && u?.role !== "accountant") return Response.json({ error: "Not allowed." }, { status: 403 });
  const forms = await listForms();
  const counts = await Promise.all(forms.map(async (f) => { const r = await listRegs(f.id); return { total: r.filter((x) => x.status !== "Cancelled").length, checkedIn: r.filter((x) => x.checkedInAt).length, paid: r.filter((x) => x.payStatus === "Paid").reduce((a, x) => a + x.amount, 0) }; }));
  return Response.json({ forms: forms.map((f, i) => ({ ...f, stats: counts[i] })) });
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: "Cross-site request blocked." }, { status: 403 });
  const u = await currentUser();
  if (u?.role !== "admin") return Response.json({ error: "Only SRIIF admins can edit forms." }, { status: 403 });
  const body = await req.json().catch(() => null) as { def?: Partial<FormDef> } | null;
  if (!body?.def || JSON.stringify(body.def).length > 300_000) return Response.json({ error: "Form is too large." }, { status: 413 });
  // Same write queue as the scheduler and short-link counters, so server-owned fields are never lost.
  const input = body.def;
  return serialWrite(async () => {
    const prev = input.id ? await getForm(String(input.id)) : null;
    const clean = cleanDef(input, prev ?? undefined);
    // Slugs are unique: add a suffix if another form already uses it.
    // Private (link-only) forms get an unguessable suffix so the link can't be found by trying names.
    if (clean.visibility === "link" && !/-[a-z0-9]{8}$/.test(clean.slug)) clean.slug = `${clean.slug.slice(0, 50)}-${randomUUID().replace(/-/g, "").slice(0, 8)}`;
    let slug = clean.slug, n = 1;
    for (let other = await getFormBySlug(slug); other && other.id !== prev?.id; other = await getFormBySlug(slug)) slug = `${clean.slug}-${++n}`;
    const now = nowStamp();
    // Short code, sent-post log and click counts are server-owned: never taken from the browser.
    const def: FormDef = { ...clean, slug, id: prev?.id ?? randomUUID(), createdBy: prev?.createdBy ?? u.name, createdAt: prev?.createdAt ?? now, updatedAt: now, views: prev?.views ?? 0, starts: prev?.starts ?? 0,
      short: prev?.short || randomUUID().replace(/-/g, "").slice(0, 7), sent: prev?.sent ?? {}, clicks: prev?.clicks ?? {} };
    await saveForm(def);
    return Response.json({ def });
  });
}
