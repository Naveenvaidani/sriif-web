import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { currentUser } from "@/server/auth";
import { sameOriginUpload } from "@/server/session";
import { MAX_VIDEO, UPLOAD_DIR, VIDEO_TYPES } from "@/server/uploads";

/** Admin uploads a hero/section video. Returns the URL it is served at. */
export async function POST(req: Request) {
  if (!sameOriginUpload(req)) return Response.json({ error: "Cross-site request blocked." }, { status: 403 });
  const u = await currentUser();
  if (u?.role !== "admin") return Response.json({ error: "Only SRIIF admins can upload media." }, { status: 403 });
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) return Response.json({ error: "No file sent." }, { status: 400 });
  const ext = VIDEO_TYPES[file.type];
  if (!ext) return Response.json({ error: "Video must be MP4 or WebM." }, { status: 415 });
  if (file.size > MAX_VIDEO) return Response.json({ error: "Video must be under 50 MB." }, { status: 413 });
  const name = randomUUID() + ext;
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return Response.json({ url: `/api/media/${name}` });
}
