// Forms & events: definitions, answer validation, conditional logic, tickets/capacity and analytics.
// Shared by the builder, the public pages and the server (which re-checks everything).

export type FieldType =
  | "short" | "long" | "email" | "phone" | "number" | "date" | "time" | "url"
  | "single" | "multi" | "dropdown" | "rating" | "scale" | "file" | "consent" | "heading";

export type Condition = { field: string; op: "equals" | "not" | "contains" | "answered"; value: string };

export type FormField = {
  id: string; type: FieldType; label: string; help?: string; required?: boolean;
  options?: string[]; min?: number; max?: number; placeholder?: string;
  /** Show this field only when every condition holds. */
  when?: Condition[];
};
export type FormSection = { id: string; title: string; desc?: string; fields: FormField[] };
export type TicketType = { id: string; name: string; price: number; gst: number; qty: number; desc?: string; salesEnd?: string };

export type EventInfo = {
  start: string; end: string; venue: string; mode: "In person" | "Online" | "Hybrid"; link: string; organiser: string;
  agenda: { time: string; title: string }[]; speakers: { name: string; role: string }[]; faqs: { q: string; a: string }[];
  prizes: string; eligibility: string; tags: string[];
};

export type FormStatus = "Draft" | "Open" | "Closed";

/** Where a share goes inside SRIIF. */
export type Targets = { groups: string[]; startups: string[]; allStartups: boolean; notice: boolean };
/** A post to send later. at = local "YYYY-MM-DDTHH:MM". */
export type Schedule = { id: string; at: string; text: string; targets: Targets; label: string };
/** Automatic posts, turned into schedules by date. */
export type Automation = { onPublish: boolean; reminderHours: number; lastCall: boolean; targets: Targets };
export const NO_TARGETS: Targets = { groups: [], startups: [], allStartups: false, notice: false };
export type Audience = "public" | "startups" | "staff";
export type PayMode = "free" | "upi" | "online";

export type FormDef = {
  id: string; slug: string; kind: "form" | "event"; status: FormStatus; audience: Audience;
  /** listed = shown on the website's events & forms page; link = private, only people with the link. Events are always listed. */
  visibility: "listed" | "link";
  /** Events: also show on the website's Events page (with a Register button to this form). */
  onSite: boolean; siteCategory: string;
  title: string; desc: string; cover: string; theme: string;
  event?: EventInfo; sections: FormSection[]; tickets: TicketType[];
  rules: { capacity: number; waitlist: boolean; onePerEmail: boolean; deadline: string; approval: boolean };
  payment: PayMode; confirmation: string; createdBy: string; createdAt: string; updatedAt: string;
  /** Short link code: /r/<short>. */
  short: string;
  schedules: Schedule[]; auto: Automation;
  /** Set by the server only: ids of schedules/automations already posted, and short-link clicks per channel. */
  sent: Record<string, string>; clicks: Record<string, number>;
  views: number; starts: number;
};

export type PayStatus = "Free" | "Pending" | "Verifying" | "Paid" | "Refunded";
export type RegStatus = "Confirmed" | "Waitlist" | "Pending approval" | "Cancelled";
export type Registration = {
  id: string; formId: string; answers: Record<string, unknown>; name: string; email: string; phone: string;
  startupId?: string; ticketId?: string; qty: number; amount: number; payStatus: PayStatus; utr?: string;
  status: RegStatus; code: string; checkedInAt?: string; checkedInBy?: string; at: string; note?: string;
};

export const FIELD_TYPES: { type: FieldType; label: string; group: "Text" | "Choice" | "Other" }[] = [
  { type: "short", label: "Short answer", group: "Text" }, { type: "long", label: "Paragraph", group: "Text" },
  { type: "email", label: "Email", group: "Text" }, { type: "phone", label: "Phone", group: "Text" },
  { type: "number", label: "Number", group: "Text" }, { type: "url", label: "Website link", group: "Text" },
  { type: "date", label: "Date", group: "Text" }, { type: "time", label: "Time", group: "Text" },
  { type: "single", label: "Multiple choice", group: "Choice" }, { type: "multi", label: "Checkboxes", group: "Choice" },
  { type: "dropdown", label: "Dropdown", group: "Choice" }, { type: "rating", label: "Star rating", group: "Choice" },
  { type: "scale", label: "Linear scale", group: "Choice" },
  { type: "file", label: "File upload", group: "Other" }, { type: "consent", label: "Consent checkbox", group: "Other" },
  { type: "heading", label: "Heading / text", group: "Other" },
];
export const SITE_CATEGORIES = ["Workshop", "Meetup", "Hackathon", "Demo Day", "Investor Connect", "Clinic", "Conference", "Programme"];
export const CHOICE = new Set<FieldType>(["single", "multi", "dropdown"]);
/** Built-in identity fields every form has (ids are fixed so registrations can index them). */
export const CORE = { name: "f_name", email: "f_email", phone: "f_phone" } as const;

const s = (v: unknown, max: number) => String(v ?? "").slice(0, max);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
export const EMAIL = /^[^\s@<>()]{1,64}@[^\s@<>()]{1,190}\.[a-z]{2,24}$/i;
export const slugify = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "form";

export const allFields = (f: Pick<FormDef, "sections">) => f.sections.flatMap((x) => x.fields);

/** Is a field visible given the answers so far? */
export function visible(field: FormField, answers: Record<string, unknown>): boolean {
  return (field.when ?? []).every((c) => {
    const v = answers[c.field];
    const list = Array.isArray(v) ? v.map(String) : v === undefined || v === null || v === "" ? [] : [String(v)];
    if (c.op === "answered") return list.length > 0 && list.some((x) => x !== "false");
    if (c.op === "equals") return list.includes(c.value);
    if (c.op === "not") return !list.includes(c.value);
    return list.some((x) => x.toLowerCase().includes(c.value.toLowerCase()));
  });
}

/** Check one answer. Returns an error message or "". */
export function checkAnswer(f: FormField, v: unknown): string {
  const empty = v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length) || (f.type === "consent" && v !== true);
  if (f.type === "heading") return "";
  if (empty) return f.required ? (f.type === "consent" ? "Please tick to agree." : "This question is required.") : "";
  const t = String(v);
  switch (f.type) {
    case "short": case "long": {
      const max = f.max ?? (f.type === "short" ? 200 : 4000);
      if (t.length > max) return `Keep it under ${max} characters.`;
      if (f.min && t.length < f.min) return `At least ${f.min} characters.`;
      return "";
    }
    case "email": return EMAIL.test(t) ? "" : "Enter a valid email address.";
    case "phone": return /^\+?[\d\s-]{8,16}$/.test(t) ? "" : "Enter a valid phone number.";
    case "url": return /^https?:\/\/[^\s<>"']+\.[^\s<>"']+$/i.test(t) ? "" : "Enter a full link starting with https://";
    case "date": return DATE.test(t) ? "" : "Pick a date.";
    case "time": return /^\d{2}:\d{2}$/.test(t) ? "" : "Pick a time.";
    case "number": { const n = Number(t); if (!Number.isFinite(n)) return "Enter a number."; if (f.min !== undefined && n < f.min) return `Minimum ${f.min}.`; if (f.max !== undefined && n > f.max) return `Maximum ${f.max}.`; return ""; }
    case "single": case "dropdown": return (f.options ?? []).includes(t) ? "" : "Choose one of the options.";
    case "multi": {
      if (!Array.isArray(v) || !v.every((x) => (f.options ?? []).includes(String(x)))) return "Choose from the options.";
      if (f.min && v.length < f.min) return `Choose at least ${f.min}.`;
      if (f.max && v.length > f.max) return `Choose at most ${f.max}.`;
      return "";
    }
    case "rating": { const n = Number(t); return Number.isInteger(n) && n >= 1 && n <= (f.max ?? 5) ? "" : "Pick a rating."; }
    case "scale": { const n = Number(t); return Number.isInteger(n) && n >= (f.min ?? 1) && n <= (f.max ?? 10) ? "" : "Pick a value."; }
    case "file": return typeof v === "object" && v && "fileId" in v ? "" : "Upload a file.";
    case "consent": return "";
  }
}

/** Clean answers to exactly the visible fields of the form, with errors per field id. */
export function validate(def: Pick<FormDef, "sections">, raw: Record<string, unknown>) {
  const answers: Record<string, unknown> = {}, errors: Record<string, string> = {};
  for (const f of allFields(def)) {
    if (f.type === "heading") continue;
    let v = raw[f.id];
    if (typeof v === "string") v = v.trim().slice(0, 4000);
    if (Array.isArray(v)) v = v.slice(0, 50).map((x) => s(x, 200));
    if (f.type === "file" && v && typeof v === "object") v = { fileId: s((v as { fileId?: unknown }).fileId, 80), name: s((v as { name?: unknown }).name, 200) };
    if (!visible(f, { ...answers, ...raw })) continue;
    const e = checkAnswer(f, v);
    if (e) errors[f.id] = e;
    else if (v !== undefined && v !== "" && !(Array.isArray(v) && !v.length)) answers[f.id] = v;
  }
  return { answers, errors };
}

/** Seats taken by confirmed or pending registrations (optionally for one ticket type). */
export const taken = (regs: Registration[], ticketId?: string) =>
  regs.filter((r) => (r.status === "Confirmed" || r.status === "Pending approval") && (!ticketId || r.ticketId === ticketId)).reduce((a, r) => a + (r.qty || 1), 0);

/** Where a new registration lands: Confirmed, Pending approval, Waitlist, or an error. */
export function placement(def: FormDef, regs: Registration[], email: string, ticketId: string | undefined, qty: number, today: string):
  { ok: true; status: RegStatus; ticket?: TicketType } | { ok: false; error: string } {
  if (def.status !== "Open") return { ok: false, error: "This form is not accepting responses." };
  if (def.rules.deadline && today > def.rules.deadline) return { ok: false, error: "Registrations have closed." };
  if (def.rules.onePerEmail && regs.some((r) => r.email.toLowerCase() === email.toLowerCase() && r.status !== "Cancelled")) return { ok: false, error: "This email is already registered." };
  let ticket: TicketType | undefined;
  if (def.tickets.length) {
    ticket = def.tickets.find((t) => t.id === ticketId);
    if (!ticket) return { ok: false, error: "Choose a ticket." };
    if (ticket.salesEnd && today > ticket.salesEnd) return { ok: false, error: `${ticket.name} sales have ended.` };
  }
  const full = (def.rules.capacity > 0 && taken(regs) + qty > def.rules.capacity) || (!!ticket?.qty && taken(regs, ticket.id) + qty > ticket.qty);
  if (full) return def.rules.waitlist ? { ok: true, status: "Waitlist", ticket } : { ok: false, error: "Sorry, this is full." };
  return { ok: true, status: def.rules.approval ? "Pending approval" : "Confirmed", ticket };
}

/** Amount payable including GST, in rupees (2 decimals). */
export const ticketTotal = (t: TicketType | undefined, qty: number) => (t ? Math.round(t.price * qty * (1 + (t.gst || 0) / 100) * 100) / 100 : 0);

/** Text value of an answer for tables and exports. */
export function answerText(f: FormField, v: unknown): string {
  if (v === undefined || v === null || v === "") return "";
  if (Array.isArray(v)) return v.join(", ");
  if (f.type === "consent") return v === true ? "Yes" : "";
  if (f.type === "file" && typeof v === "object") return (v as { name?: string }).name ?? "file";
  return String(v);
}

/** Per-question summary for analytics. */
export function summarize(f: FormField, regs: Pick<Registration, "answers">[]) {
  const vals = regs.map((r) => r.answers[f.id]).filter((v) => v !== undefined && v !== "");
  if (CHOICE.has(f.type)) {
    const counts = new Map((f.options ?? []).map((o) => [o, 0]));
    vals.forEach((v) => (Array.isArray(v) ? v : [v]).forEach((x) => counts.set(String(x), (counts.get(String(x)) ?? 0) + 1)));
    return { kind: "choice" as const, answered: vals.length, data: [...counts].map(([label, value]) => ({ label, value })) };
  }
  if (f.type === "rating" || f.type === "scale" || f.type === "number") {
    const nums = vals.map(Number).filter(Number.isFinite);
    const avg = nums.length ? Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10 : 0;
    const lo = f.type === "number" ? Math.min(...nums, 0) : f.type === "rating" ? 1 : f.min ?? 1, hi = f.type === "number" ? Math.max(...nums, 0) : f.max ?? (f.type === "rating" ? 5 : 10);
    const data = f.type === "number" ? [] : Array.from({ length: hi - lo + 1 }, (_, i) => ({ label: String(lo + i), value: nums.filter((n) => n === lo + i).length }));
    return { kind: "number" as const, answered: nums.length, avg, data };
  }
  return { kind: "text" as const, answered: vals.length, samples: vals.slice(-5).reverse().map((v) => answerText(f, v)) };
}

/** Registrations per day, oldest first. */
export function perDay(regs: Pick<Registration, "at">[]) {
  const m = new Map<string, number>();
  [...regs].sort((a, b) => a.at.localeCompare(b.at)).forEach((r) => m.set(r.at.slice(0, 10), (m.get(r.at.slice(0, 10)) ?? 0) + 1));
  return [...m].map(([x, y]) => ({ x: x.slice(5), y }));
}

/** Clean a whole definition coming from the builder (admin input is still bounded). */
const cleanTargets = (t: Partial<Targets> | undefined): Targets => ({
  groups: (Array.isArray(t?.groups) ? t!.groups : []).slice(0, 50).map((g) => s(g, 40)),
  startups: (Array.isArray(t?.startups) ? t!.startups : []).slice(0, 500).map((g) => s(g, 40)),
  allStartups: !!t?.allStartups, notice: !!t?.notice,
});
export const hasTargets = (t: Targets) => t.groups.length > 0 || t.startups.length > 0 || t.allStartups || t.notice;

/** Automatic posts as dated jobs (id is stable so each is sent once). */
export function autoJobs(def: Pick<FormDef, "auto" | "event" | "rules" | "status" | "updatedAt" | "title">): Schedule[] {
  const a = def.auto, out: Schedule[] = [];
  if (!a || !hasTargets(a.targets)) return out;
  if (a.onPublish && def.status === "Open") out.push({ id: "auto-publish", at: "", text: "", targets: a.targets, label: "When published" });
  if (a.reminderHours > 0 && def.event?.start) {
    const t = new Date(Date.parse(def.event.start) - a.reminderHours * 3600_000);
    out.push({ id: `auto-remind-${def.event.start}-${a.reminderHours}`, at: localIso(t), text: `Reminder: ${def.title} starts ${a.reminderHours >= 24 ? `in ${Math.round(a.reminderHours / 24)} day(s)` : `in ${a.reminderHours} hours`}.`, targets: a.targets, label: "Reminder before the event" });
  }
  if (a.lastCall && def.rules.deadline) out.push({ id: `auto-last-${def.rules.deadline}`, at: `${def.rules.deadline}T09:00`, text: `Last day to register for ${def.title}!`, targets: a.targets, label: "Last call on the closing day" });
  return out;
}
/** Local time as "YYYY-MM-DDTHH:MM". */
export const localIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

export function cleanDef(x: Partial<FormDef>, prev?: FormDef): Omit<FormDef, "id" | "createdBy" | "createdAt" | "updatedAt" | "views" | "starts" | "short" | "sent" | "clicks"> {
  const field = (f: Partial<FormField>, i: number): FormField => ({
    id: /^[\w-]{1,40}$/.test(String(f.id)) ? String(f.id) : `q${i}`, type: FIELD_TYPES.some((t) => t.type === f.type) ? f.type! : "short",
    label: s(f.label, 300) || "Untitled question", help: f.help ? s(f.help, 500) : undefined, required: !!f.required,
    options: Array.isArray(f.options) ? f.options.slice(0, 50).map((o) => s(o, 200)).filter(Boolean) : undefined,
    min: Number.isFinite(Number(f.min)) && f.min !== undefined && f.min !== null && String(f.min) !== "" ? Number(f.min) : undefined,
    max: Number.isFinite(Number(f.max)) && f.max !== undefined && f.max !== null && String(f.max) !== "" ? Number(f.max) : undefined,
    placeholder: f.placeholder ? s(f.placeholder, 120) : undefined,
    when: Array.isArray(f.when) ? f.when.slice(0, 5).map((c) => ({ field: s(c.field, 40), op: (["equals", "not", "contains", "answered"].includes(c.op) ? c.op : "equals") as Condition["op"], value: s(c.value, 200) })) : undefined,
  });
  let n = 0;
  const sections = (Array.isArray(x.sections) ? x.sections : prev?.sections ?? []).slice(0, 20).map((sec, i) => ({
    id: s(sec.id, 40) || `sec${i}`, title: s(sec.title, 200), desc: sec.desc ? s(sec.desc, 1000) : undefined,
    fields: (Array.isArray(sec.fields) ? sec.fields : []).slice(0, 80).map((f) => field(f, n++)),
  }));
  const ev = x.event;
  return {
    slug: slugify(String(x.slug || x.title || "form")), kind: x.kind === "event" ? "event" : "form",
    visibility: x.kind === "event" || x.visibility !== "link" ? "listed" : "link",
    onSite: x.kind === "event" && x.onSite !== false,
    siteCategory: SITE_CATEGORIES.includes(String(x.siteCategory)) ? String(x.siteCategory) : "Workshop",
    status: x.status === "Open" || x.status === "Closed" ? x.status : "Draft",
    audience: x.audience === "startups" || x.audience === "staff" ? x.audience : "public",
    title: s(x.title, 200) || "Untitled form", desc: s(x.desc, 5000), cover: /^(https:\/\/|\/)[^\s<>"']*$/.test(String(x.cover ?? "")) ? s(x.cover, 500) : "",
    theme: /^#[0-9a-f]{6}$/i.test(String(x.theme)) ? String(x.theme) : "#0B3C6F",
    event: ev ? {
      start: s(ev.start, 16), end: s(ev.end, 16), venue: s(ev.venue, 300), mode: ev.mode === "Online" || ev.mode === "Hybrid" ? ev.mode : "In person",
      link: /^https:\/\/\S+$/.test(String(ev.link ?? "")) ? s(ev.link, 300) : "", organiser: s(ev.organiser, 200),
      agenda: (ev.agenda ?? []).slice(0, 40).map((a) => ({ time: s(a.time, 20), title: s(a.title, 200) })),
      speakers: (ev.speakers ?? []).slice(0, 40).map((a) => ({ name: s(a.name, 120), role: s(a.role, 200) })),
      faqs: (ev.faqs ?? []).slice(0, 30).map((a) => ({ q: s(a.q, 300), a: s(a.a, 2000) })),
      prizes: s(ev.prizes, 2000), eligibility: s(ev.eligibility, 2000), tags: (ev.tags ?? []).slice(0, 10).map((t) => s(t, 40)),
    } : undefined,
    sections,
    tickets: (Array.isArray(x.tickets) ? x.tickets : []).slice(0, 10).map((t, i) => ({ id: s(t.id, 40) || `t${i}`, name: s(t.name, 120) || "Ticket", price: Math.max(0, Math.min(1e6, Number(t.price) || 0)), gst: [0, 5, 12, 18, 28].includes(Number(t.gst)) ? Number(t.gst) : 0, qty: Math.max(0, Math.min(1e5, Math.round(Number(t.qty) || 0))), desc: t.desc ? s(t.desc, 300) : undefined, salesEnd: DATE.test(String(t.salesEnd)) ? t.salesEnd : undefined })),
    rules: { capacity: Math.max(0, Math.min(1e5, Math.round(Number(x.rules?.capacity) || 0))), waitlist: !!x.rules?.waitlist, onePerEmail: x.rules?.onePerEmail !== false, deadline: DATE.test(String(x.rules?.deadline)) ? String(x.rules?.deadline) : "", approval: !!x.rules?.approval },
    payment: x.payment === "upi" || x.payment === "online" ? x.payment : "free",
    confirmation: s(x.confirmation, 2000),
    schedules: (Array.isArray(x.schedules) ? x.schedules : []).slice(0, 30).filter((j) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(String(j.at))).map((j) => ({ id: s(j.id, 40) || `job-${Math.random().toString(36).slice(2, 8)}`, at: String(j.at), text: s(j.text, 2000), targets: cleanTargets(j.targets), label: s(j.label, 80) || "Scheduled post" })),
    auto: { onPublish: !!x.auto?.onPublish, reminderHours: [0, 1, 2, 3, 24, 48, 72, 168].includes(Number(x.auto?.reminderHours)) ? Number(x.auto?.reminderHours) : 0, lastCall: !!x.auto?.lastCall, targets: cleanTargets(x.auto?.targets) },
  };
}

/** Starter templates for the builder. */
export function template(kind: "event" | "workshop" | "feedback" | "nomination" | "hackathon" | "blank"): Partial<FormDef> {
  const core: FormField[] = [
    { id: CORE.name, type: "short", label: "Full name", required: true },
    { id: CORE.email, type: "email", label: "Email", required: true },
    { id: CORE.phone, type: "phone", label: "Phone", required: false },
  ];
  const sec = (title: string, fields: FormField[]): FormSection => ({ id: `sec-${title.toLowerCase().replace(/\W+/g, "-")}`, title, fields });
  const evt = (title: string): EventInfo => ({ start: "", end: "", venue: "SRIIF, Dental Basement, SRIHER, Porur, Chennai", mode: "In person", link: "", organiser: "SRIIF", agenda: [], speakers: [], faqs: [], prizes: "", eligibility: "", tags: [title] });
  const base = { rules: { capacity: 0, waitlist: false, onePerEmail: true, deadline: "", approval: false }, payment: "free" as PayMode, tickets: [], confirmation: "Thank you! Your response has been recorded." };
  switch (kind) {
    case "event": return { ...base, kind: "event", title: "Startup meetup", event: evt("Meetup"), tickets: [{ id: "t-free", name: "General entry", price: 0, gst: 0, qty: 0 }], sections: [sec("Your details", [...core, { id: "q-org", type: "short", label: "Organisation / startup" }, { id: "q-role", type: "single", label: "You are a", options: ["Founder", "Student", "Researcher", "Investor", "Other"], required: true }])], confirmation: "You're registered! Show the QR ticket at the entrance." };
    case "workshop": return { ...base, kind: "event", title: "Workshop", payment: "upi", event: evt("Workshop"), tickets: [{ id: "t-std", name: "Standard", price: 500, gst: 18, qty: 40 }, { id: "t-student", name: "Student", price: 200, gst: 18, qty: 20 }], rules: { ...base.rules, capacity: 60, waitlist: true }, sections: [sec("Attendee", [...core, { id: "q-college", type: "short", label: "College / company", required: true }, { id: "q-id", type: "file", label: "Student ID (for student ticket)", when: [{ field: "__ticket", op: "equals", value: "t-student" }] }])] };
    case "feedback": return { ...base, title: "Event feedback", sections: [sec("Feedback", [{ id: CORE.name, type: "short", label: "Name (optional)" }, { id: CORE.email, type: "email", label: "Email (optional)" }, { id: "q-rate", type: "rating", label: "Overall rating", required: true, max: 5 }, { id: "q-nps", type: "scale", label: "How likely are you to recommend SRIIF events?", min: 0, max: 10, required: true }, { id: "q-best", type: "long", label: "What did you like most?" }, { id: "q-improve", type: "long", label: "What should we improve?" }])], rules: { ...base.rules, onePerEmail: false } };
    case "nomination": return { ...base, title: "Internal nomination", audience: "startups", sections: [sec("Nomination", [...core, { id: "q-cat", type: "dropdown", label: "Category", options: ["Best innovation", "Women-led startup", "Social impact"], required: true }, { id: "q-why", type: "long", label: "Why should you win?", required: true, max: 1500 }, { id: "q-deck", type: "file", label: "Supporting document (PDF)" }])] };
    case "hackathon": return { ...base, kind: "event", title: "HealthTech hackathon", event: { ...evt("Hackathon"), prizes: "1st ₹50,000 · 2nd ₹25,000 · 3rd ₹10,000", eligibility: "Teams of 2–4 students or early-stage founders." }, rules: { ...base.rules, capacity: 100, waitlist: true, approval: true }, sections: [sec("Team lead", core), sec("Team", [{ id: "q-team", type: "short", label: "Team name", required: true }, { id: "q-size", type: "number", label: "Team size", min: 2, max: 4, required: true }, { id: "q-track", type: "single", label: "Track", options: ["Diagnostics", "Assistive tech", "Hospital ops", "Open"], required: true }, { id: "q-idea", type: "long", label: "Idea in brief", required: true, max: 1500 }, { id: "q-consent", type: "consent", label: "I agree to the hackathon rules and code of conduct.", required: true }])] };
    default: return { ...base, title: "Untitled form", sections: [sec("Section 1", core)] };
  }
}

/** Website Events page entry for an event form (id "form-<form id>"), or null when it should not be shown. */
export function siteEventFor(def: FormDef) {
  if (def.kind !== "event" || !def.onSite || def.status === "Draft" || def.audience !== "public" || !def.event?.start) return null;
  const e = def.event, t = (iso: string) => iso.slice(11, 16);
  return {
    id: `form-${def.id}`, title: def.title, date: e.start.slice(0, 10), time: e.end ? `${t(e.start)}–${t(e.end)}` : t(e.start),
    place: e.mode === "Online" ? "Online" : e.venue, category: def.siteCategory as never, summary: def.desc.slice(0, 200), details: def.desc,
    registerUrl: def.status === "Open" ? `/e?s=${def.slug}` : "", ...(def.cover ? { img: def.cover } : {}),
  };
}

/** Add, update or remove the website event that mirrors this form. */
export function syncSiteEvent(events: { id: string }[], def: FormDef | { id: string; deleted: true }) {
  const id = `form-${def.id}`;
  const next = "deleted" in def ? null : siteEventFor(def);
  const i = events.findIndex((e) => e.id === id);
  if (!next) { if (i >= 0) events.splice(i, 1); return; }
  if (i >= 0) events[i] = { ...events[i], ...next }; else events.push(next);
}
