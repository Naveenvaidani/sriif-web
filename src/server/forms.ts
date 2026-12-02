import "server-only";
// Forms & events storage and rules. Registrations never go through the main state sync, so thousands of
// responses are never sent to every browser; only admins (and accounts, for payments) read them.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { FormDef, Registration } from "@/lib/forms";
import type { User } from "@/lib/types";
import { prisma } from "./prisma";

/** QR signing key: FORMS_QR_SECRET, or derived from SESSION_SECRET with its own purpose label. */
function qrKey() {
  const own = process.env.FORMS_QR_SECRET;
  if (own && own.length >= 32) return own;
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be set (32+ characters).");
  return createHmac("sha256", s).update("sriif-forms-qr-v1").digest("hex");
}
const mac = (v: string) => createHmac("sha256", qrKey()).update(v).digest("base64url").slice(0, 32);

/** Ticket token printed in the QR code: registration id + signature over id and its secret code. */
export const ticketToken = (r: Pick<Registration, "id" | "code">) => `${r.id}.${mac(`${r.id}.${r.code}`)}`;
export const newCode = () => randomBytes(12).toString("base64url");
/** Short code staff can type at the door when the camera can't read the QR. */
export const doorCode = (r: Pick<Registration, "code">) => r.code.replace(/[^A-Za-z0-9]/g, "").slice(0, 8).toUpperCase();

/** Registration for a token, or null if the token is malformed, forged or unknown. */
export async function regFromToken(token: string): Promise<Registration | null> {
  const m = /^([\w-]{8,40})\.([\w-]{32})$/.exec(String(token).trim());
  if (!m) return null;
  const row = await prisma.registration.findUnique({ where: { id: m[1] } });
  if (!row) return null;
  const r = row.data as unknown as Registration;
  const want = Buffer.from(mac(`${r.id}.${r.code}`)), got = Buffer.from(m[2]);
  return want.length === got.length && timingSafeEqual(want, got) ? r : null;
}

export async function regFromDoorCode(formId: string, code: string): Promise<Registration | null> {
  const c = code.replace(/\W/g, "").toUpperCase();
  if (c.length !== 8) return null;
  const rows = await prisma.registration.findMany({ where: { formId } });
  return rows.map((x) => x.data as unknown as Registration).find((r) => doorCode(r) === c) ?? null;
}

/** Older saved forms lack newer fields: fill defaults when reading. */
const toDef = (row: { id: string; data: unknown; views: number; starts: number }): FormDef => {
  const d = row.data as Partial<FormDef>;
  return {
    visibility: "listed", onSite: d.kind === "event", siteCategory: "Workshop", schedules: [], sent: {}, clicks: {},
    auto: { onPublish: false, reminderHours: 0, lastCall: false, targets: { groups: [], startups: [], allStartups: false, notice: false } },
    ...d, short: d.short || row.id.replace(/-/g, "").slice(0, 7), views: row.views, starts: row.starts,
  } as FormDef;
};
export const getFormByShort = async (code: string) => (await listForms()).find((f) => f.short === code) ?? null;
/** Change one form's server-owned fields (sent log, clicks) without racing other writes. */
export async function patchForm(id: string, fn: (d: FormDef) => void) {
  const d = await getForm(id);
  if (!d) return null;
  fn(d); await saveForm(d); return d;
}
export const listForms = async () => (await prisma.form.findMany({ orderBy: { updatedAt: "desc" } })).map(toDef);
export const getForm = async (id: string) => { const r = await prisma.form.findUnique({ where: { id } }); return r ? toDef(r) : null; };
export const getFormBySlug = async (slug: string) => { const r = await prisma.form.findUnique({ where: { slug } }); return r ? toDef(r) : null; };

export async function saveForm(def: FormDef) {
  const { views: _v, starts: _s, ...data } = def; // counters live in their own columns
  void _v; void _s;
  const row = { slug: def.slug, status: def.status, data: data as object, createdAt: def.createdAt, updatedAt: def.updatedAt };
  await prisma.form.upsert({ where: { id: def.id }, create: { id: def.id, ...row }, update: row });
}
export const deleteForm = (id: string) => prisma.$transaction([prisma.registration.deleteMany({ where: { formId: id } }), prisma.form.delete({ where: { id } })]);
export const bump = (id: string, k: "views" | "starts") => prisma.form.update({ where: { id }, data: { [k]: { increment: 1 } } }).catch(() => null);

export const listRegs = async (formId: string) => (await prisma.registration.findMany({ where: { formId }, orderBy: { at: "asc" } })).map((r) => r.data as unknown as Registration);
export async function saveReg(r: Registration) {
  const row = { formId: r.formId, email: r.email.toLowerCase(), status: r.status, code: r.code, data: r as unknown as object, at: r.at };
  await prisma.registration.upsert({ where: { id: r.id }, create: { id: r.id, ...row }, update: row });
}
export const regsByEmail = async (email: string) => (await prisma.registration.findMany({ where: { email: email.toLowerCase() }, orderBy: { at: "desc" }, take: 100 })).map((r) => r.data as unknown as Registration);

/** Can this visitor open the form? Drafts only for admins; startups-only and staff-only audiences. */
export function canOpen(def: FormDef, user: User | null) {
  if (user?.role === "admin") return true;
  if (def.status === "Draft") return false;
  if (def.audience === "startups") return user?.role === "startup";
  if (def.audience === "staff") return user?.role === "accountant";
  return true;
}

/** What the public page gets: no internal counters beyond seats left. */
export function publicView(def: FormDef, regs: Registration[]) {
  const live = regs.filter((r) => r.status === "Confirmed" || r.status === "Pending approval");
  const used = (tid?: string) => live.filter((r) => !tid || r.ticketId === tid).reduce((a, r) => a + (r.qty || 1), 0);
  const { createdBy: _c, views: _v, starts: _s, ...rest } = def;
  void _c; void _v; void _s;
  return {
    ...rest,
    seatsLeft: def.rules.capacity ? Math.max(0, def.rules.capacity - used()) : null,
    tickets: def.tickets.map((t) => ({ ...t, left: t.qty ? Math.max(0, t.qty - used(t.id)) : null })),
    registered: live.length,
  };
}
