import { nowStamp } from "@/lib/store-utils";
import type { DB } from "@/lib/types";
import { currentUser } from "@/server/auth";
import { cachedDb, loadDb, persist } from "@/server/data";
import { prisma } from "@/server/prisma";
import { cacheAfterWrite } from "@/server/redis";
import { serialWrite } from "@/server/write-queue";
import { rateLimited, sameOrigin } from "@/server/session";
import { apply, scope } from "@/server/sync";


export async function GET() {
  const user = await currentUser();
  const db = await cachedDb();
  return Response.json({ userId: user?.id ?? null, db: scope(db, user) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: "Cross-site request blocked." }, { status: 403 });
  let body: { base?: DB; next?: DB };
  try { body = await req.json(); } catch { return Response.json({ error: "Invalid JSON." }, { status: 400 }); }
  if (!body.base || !body.next) return Response.json({ error: "base and next are required." }, { status: 400 });
  const user = await currentUser();
  // Visitors can only send website forms: 5 per 10 minutes per IP.
  if (!user && await rateLimited(req, "public", 5, 10 * 60_000)) return Response.json({ error: "Too many messages. Try again later." }, { status: 429 });
  const run = serialWrite(async () => {
    {
      // Writes always start from Postgres, never from the cache.
      const cur = await loadDb();
      // Files a startup may attach: only its own uploads.
      const owned = user?.role === "startup" && user.startupId ? new Set((await prisma.storedFile.findMany({ where: { startupId: user.startupId }, select: { id: true } })).map((f) => f.id)) : new Set<string>();
      const merged = apply(cur, body.base!, body.next!, user, nowStamp(), owned);
      await persist(cur, merged);
      const fresh = await loadDb();
      await cacheAfterWrite(JSON.stringify(fresh));
      return scope(fresh, user);
    }
  });
  try {
    return Response.json({ userId: user?.id ?? null, db: await run }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[api/state] save failed", e);
    return Response.json({ error: "Could not save. Try again." }, { status: 500 });
  }
}
