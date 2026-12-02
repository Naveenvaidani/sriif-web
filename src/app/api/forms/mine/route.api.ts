// Startup portal: open forms for startups/public, and this user's own registrations with their tickets.
import { currentUser } from "@/server/auth";
import { doorCode, listForms, regsByEmail, ticketToken } from "@/server/forms";

export async function GET() {
  const u = await currentUser();
  if (!u) return Response.json({ error: "Please log in." }, { status: 401 });
  const forms = (await listForms()).filter((f) => f.status === "Open" && (f.audience === "public" || (f.audience === "startups" && u.role === "startup")));
  const all = await listForms();
  const mine = (await regsByEmail(u.email)).map((r) => ({ id: r.id, form: all.find((f) => f.id === r.formId)?.title ?? "Form", kind: all.find((f) => f.id === r.formId)?.kind ?? "form", event: all.find((f) => f.id === r.formId)?.event ?? null, status: r.status, payStatus: r.payStatus, amount: r.amount, at: r.at, checkedInAt: r.checkedInAt ?? null, door: doorCode(r), token: ticketToken(r) }));
  return Response.json({ forms: forms.map((f) => ({ id: f.id, slug: f.slug, title: f.title, kind: f.kind, desc: f.desc.slice(0, 200), event: f.event ?? null, deadline: f.rules.deadline, audience: f.audience })), mine });
}
