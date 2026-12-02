// Custom fields (Setup → Custom fields): definitions, and server-side cleaning of submitted values.
import type { Cms, CustomField } from "./types";

export const ENTITIES = ["Startup", "Onboarding request", "Quarterly report", "Ticket"] as const;
export const FIELD_TYPES = ["Text", "Long text", "Number", "Date", "Select", "Multi-select", "Checkbox", "File", "Link"] as const;

export const fieldsFor = (cms: Cms, entity: CustomField["entity"]) => (cms.fields ?? []).filter((f) => f.entity === entity);

/**
 * Keep only known fields of the entity, coerce each value to its type and cap sizes.
 * byTeam: values from a startup or visitor; "SRIIF only" fields keep the stored value (prev).
 * ownFile: checks a file id belongs to the sender (File fields).
 */
export function cleanCustom(cms: Cms, entity: CustomField["entity"], next: unknown, prev: Record<string, unknown> | undefined, byTeam: boolean, ownFile: (id: unknown) => string | undefined): Record<string, unknown> | undefined {
  const defs = fieldsFor(cms, entity);
  if (!defs.length) return prev;
  const n = (next && typeof next === "object" ? next : {}) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const f of defs) {
    if (byTeam && f.editableBy === "SRIIF only") { if (prev?.[f.id] !== undefined) out[f.id] = prev[f.id]; continue; }
    const v = n[f.id];
    if (v === undefined || v === null || v === "") continue;
    const opts = f.options.split(",").map((o) => o.trim()).filter(Boolean);
    switch (f.type) {
      case "Number": if (Number.isFinite(Number(v))) out[f.id] = Number(v); break;
      case "Checkbox": out[f.id] = !!v; break;
      case "Date": if (/^\d{4}-\d{2}-\d{2}$/.test(String(v))) out[f.id] = String(v); break;
      case "Select": if (opts.includes(String(v))) out[f.id] = String(v); break;
      case "Multi-select": if (Array.isArray(v)) out[f.id] = v.map(String).filter((x) => opts.includes(x)).slice(0, 50); break;
      case "File": {
        const r = v as { fileId?: unknown; name?: unknown };
        const prevRef = prev?.[f.id] as { fileId?: string } | undefined;
        const id = ownFile(r.fileId) ?? (prevRef?.fileId === r.fileId ? prevRef?.fileId : undefined);
        if (id) out[f.id] = { fileId: id, name: String(r.name ?? "").slice(0, 200) };
        break;
      }
      case "Link": if (/^https?:\/\//.test(String(v))) out[f.id] = String(v).slice(0, 500); break;
      default: out[f.id] = String(v).slice(0, f.type === "Long text" ? 4000 : 300);
    }
  }
  return out;
}
