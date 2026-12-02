import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { currentUser } from "@/server/auth";
import { prisma } from "@/server/prisma";
import { sameOriginUpload } from "@/server/session";
import { DOC_TYPES_ALLOWED, FILES_DIR, MAX_DOC } from "@/server/uploads";

/** Upload one document. Startup users: owned by their startup. Admins: by the startupId sent, or SRIIF's own. */
export async function POST(req: Request) {
  if (!sameOriginUpload(req)) return Response.json({ error: "Cross-site request blocked." }, { status: 403 });
  const u = await currentUser();
  if (!u) return Response.json({ error: "Please log in." }, { status: 401 });
  const fd = await req.formData();
  const file = fd.get("file");
  if (!(file instanceof File)) return Response.json({ error: "No file sent." }, { status: 400 });
  if (file.size > MAX_DOC) return Response.json({ error: "File must be under 10 MB." }, { status: 413 });
  const ext = (file.name.split(".").pop() ?? "").toLowerCase();
  const kind = DOC_TYPES_ALLOWED[ext];
  if (!kind) return Response.json({ error: "Allowed: PDF, JPG, PNG, WEBP, DOCX, PPTX, XLSX, CSV and voice notes." }, { status: 415 });
  const buf = Buffer.from(await file.arrayBuffer());
  if (kind.magic.length && !kind.magic.every((b, i) => buf[i] === b)) return Response.json({ error: "The file content does not match its type." }, { status: 415 });
  let startupId: string | null = null;
  if (u.role === "startup") startupId = u.startupId ?? null;
  else if (u.role === "admin") {
    const sid = String(fd.get("startupId") ?? "");
    startupId = sid && (await prisma.startup.findUnique({ where: { id: sid }, select: { id: true } })) ? sid : null;
  } else return Response.json({ error: "Not allowed." }, { status: 403 });
  const id = randomUUID();
  const name = file.name.replace(/[\r\n"\\/]/g, "_").slice(0, 200);
  await mkdir(FILES_DIR(), { recursive: true });
  await writeFile(path.join(FILES_DIR(), id), buf);
  await prisma.storedFile.create({ data: { id, startupId, name, mime: kind.mime, size: file.size, by: u.name } });
  return Response.json({ id, name, size: file.size, mime: kind.mime });
}
