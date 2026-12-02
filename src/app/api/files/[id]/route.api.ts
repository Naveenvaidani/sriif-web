import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { currentUser } from "@/server/auth";
import { prisma } from "@/server/prisma";
import { FILES_DIR, safeFileId } from "@/server/uploads";

const INLINE = new Set(["application/pdf", "image/png", "image/jpeg", "image/webp", "audio/webm", "audio/ogg"]);

/** A startup may also open a file someone shared in a group chat it belongs to. */
async function sharedWith(startupId: string, fileId: string) {
  const groups = await prisma.channel.findMany({ where: { members: { array_contains: [startupId] } }, select: { id: true } });
  if (!groups.length) return false;
  const hit = await prisma.message.findFirst({ where: { channelId: { in: groups.map((g) => g.id) }, OR: [{ extra: { path: ["file", "fileId"], equals: fileId } }, { extra: { path: ["voice", "fileId"], equals: fileId } }] }, select: { id: true } });
  return !!hit;
}

/** Read a document: admins any; startup users their own startup's files and files shared in their groups. ?download=1 forces a download. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await currentUser();
  if (!u) return new Response("Please log in.", { status: 401 });
  if (!safeFileId(id)) return new Response("Not found", { status: 404 });
  const f = await prisma.storedFile.findUnique({ where: { id } });
  // Same answer for "missing" and "not yours", so ids cannot be probed.
  const allowed = !!f && (u.role === "admin" || (u.role === "startup" && !!u.startupId && (f.startupId === u.startupId || (await sharedWith(u.startupId, id)))));
  if (!f || !allowed) return new Response("Not found", { status: 404 });
  const p = path.join(FILES_DIR(), id);
  const size = await stat(p).then((s) => s.size, () => -1);
  if (size < 0) return new Response("Not found", { status: 404 });
  const download = new URL(req.url).searchParams.has("download") || !INLINE.has(f.mime);
  return new Response(Readable.toWeb(createReadStream(p)) as ReadableStream, {
    headers: {
      "Content-Type": f.mime,
      "Content-Length": String(size),
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(f.name)}`,
      "X-Content-Type-Options": "nosniff",
      // Chrome will not render a PDF under a sandbox CSP; PDFs open in the browser's own viewer instead.
      ...(f.mime === "application/pdf" ? {} : { "Content-Security-Policy": "sandbox; default-src 'none'; img-src 'self'" }),
      "Cache-Control": "private, no-store",
    },
  });
}
