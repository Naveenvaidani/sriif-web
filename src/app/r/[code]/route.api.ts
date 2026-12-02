// Short links: /r/<code>?via=wa → the form/event page. Counts clicks per channel for Analytics.
import { getFormByShort, patchForm } from "@/server/forms";
import { rateLimited } from "@/server/session";
import { serialWrite } from "@/server/write-queue";

const CHANNELS = new Set(["wa", "li", "x", "fb", "tg", "email", "qr", "chat", "notice", "web", "copy"]);

export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.replace(/[^a-z0-9]/gi, "").slice(0, 12);
  const f = code ? await getFormByShort(code) : null;
  const to = new URL(f ? `/e?s=${f.slug}` : "/e", req.url);
  if (f && !(await rateLimited(req, "short", 30, 60_000))) {
    const via = new URL(req.url).searchParams.get("via") ?? "";
    const k = CHANNELS.has(via) ? via : "direct";
    void serialWrite(() => patchForm(f.id, (d) => { d.clicks[k] = (d.clicks[k] ?? 0) + 1; }));
  }
  return Response.redirect(to, 302);
}
