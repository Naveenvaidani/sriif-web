// File answers on forms (also for visitors without an account): PDF/JPG/PNG up to 5 MB, tied to the form.
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { currentUser } from "@/server/auth";
import { canOpen, getFormBySlug } from "@/server/forms";
import { prisma } from "@/server/prisma";
import { rateLimited, sameOriginUpload } from "@/server/session";
import { DOC_TYPES_ALLOWED, FILES_DIR } from "@/server/uploads";

const OK = new Set(["pdf", "png", "jpg", "jpeg"]);
const MAX = 5 * 1024 * 1024;

export async function POST(req: Request) {
  if (!sameOriginUpload(req)) return Response.json({ error: "Cross-site request blocked." }, { status: 403 });
  if (await rateLimited(req, "form-upload", 10, 10 * 60_000)) return Response.json({ error: "Too many uploads. Try again later." }, { status: 429 });
  const fd = await req.formData();
  const file = fd.get("file");
  const def = await getFormBySlug(String(fd.get("slug") ?? ""));
  if (!def || def.status !== "Open" || !canOpen(def, await currentUser())) return Response.json({ error: "Form not found." }, { status: 404 });
  if (!(file instanceof File)) return Response.json({ error: "No file sent." }, { status: 400 });
  if (file.size > MAX) return Response.json({ error: "File must be under 5 MB." }, { status: 413 });
  const ext = (file.name.split(".").pop() ?? "").toLowerCase();
  const kind = DOC_TYPES_ALLOWED[ext];
  if (!OK.has(ext) || !kind) return Response.json({ error: "Allowed: PDF, JPG, PNG." }, { status: 415 });
  const buf = Buffer.from(await file.arrayBuffer());
  if (!kind.magic.every((b, i) => buf[i] === b)) return Response.json({ error: "The file content does not match its type." }, { status: 415 });
  const id = randomUUID(), name = file.name.replace(/[\r\n"\\/]/g, "_").slice(0, 200);
  await mkdir(FILES_DIR(), { recursive: true });
  await writeFile(path.join(FILES_DIR(), id), buf);
  // Owned by SRIIF (admins only can open it); `by` ties it to the form so it can't be attached elsewhere.
  await prisma.storedFile.create({ data: { id, startupId: null, name, mime: kind.mime, size: file.size, by: `form:${def.id}` } });
  return Response.json({ fileId: id, name });
}
