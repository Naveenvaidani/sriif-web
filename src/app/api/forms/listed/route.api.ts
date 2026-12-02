// Website listing: open, public-audience forms marked "listed" (events are always listed). Private forms never appear.
import { listForms, listRegs } from "@/server/forms";

export async function GET() {
  const forms = (await listForms()).filter((f) => f.status === "Open" && f.audience === "public" && (f.kind === "event" || f.visibility !== "link"));
  const out = await Promise.all(forms.map(async (f) => {
    const regs = (await listRegs(f.id)).filter((r) => r.status === "Confirmed" || r.status === "Pending approval");
    const price = f.tickets.length ? Math.min(...f.tickets.map((t) => t.price)) : 0;
    return { slug: f.slug, title: f.title, kind: f.kind, desc: f.desc.slice(0, 220), cover: f.cover, theme: f.theme, event: f.event ? { start: f.event.start, venue: f.event.venue, mode: f.event.mode, tags: f.event.tags } : null, deadline: f.rules.deadline, price, seatsLeft: f.rules.capacity ? Math.max(0, f.rules.capacity - regs.length) : null };
  }));
  return Response.json({ forms: out.sort((a, b) => (a.event?.start || "9").localeCompare(b.event?.start || "9")) });
}
