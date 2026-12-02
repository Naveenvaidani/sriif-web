// Data model for the SRIIF portal (demo, stored in the browser).
// Sections follow the "startup login" sheet of SRIIF_website_VR_AT.xlsx.

/** accountant: SRIIF accounts staff, billing only. */
export type Role = "admin" | "startup" | "mentor" | "accountant";

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  designation: string;
  startupId?: string; // startup team members only
  expertise?: string; // mentors only
  active: boolean;
  kyc?: KycDoc[]; // e-verification documents for startup team members
};

/** Team member e-verification (KYC). Only file names are kept in this demo. */
export type KycDoc = { type: string; name: string; uploadedOn: string; status: "Pending" | "Verified" | "Rejected"; fileId?: string; note?: string; verifiedBy?: string };

/** A stored upload. Records made before file storage have only a name. */
export type FileRef = { fileId?: string; name: string };
/** Admin review of an uploaded document (SRS: status, verified_by, remarks). */
export type Review = { status?: "Pending" | "Verified" | "Rejected"; note?: string; verifiedBy?: string };

/** A startup proposes a team member; only a SRIIF admin can approve and create the login. */
export type MemberRequest = {
  id: string;
  name: string;
  email: string;
  phone: string;
  designation: string;
  kyc: KycDoc[];
  requestedBy: string;
  on: string;
  status: "Pending" | "Approved" | "Rejected";
  note: string;
};

export type DocFile = {
  id: string;
  type: string;
  name: string;
  version: number;
  uploadedOn: string;
  expiry?: string;
  financial: boolean; // mentors cannot see financial documents
  fileId?: string;
} & Review;

export type Founder = { name: string; designation: string; equity: number; din: string };
export type Holding = { holder: string; category: "Founder" | "ESOP pool" | "Investor" | "SRIIF" | "Other"; pct: number };

export type FundingEntry = {
  id: string;
  amount: number;
  currency: "INR" | "USD";
  type: "Grant" | "Angel" | "VC" | "Debt" | "CSR" | "Bootstrapped";
  source: string;
  date: string;
  round: "Pre-seed" | "Seed" | "Series A" | "Series B+" | "Not applicable";
  proof?: string;
  proofId?: string;
};

export type Award = {
  id: string;
  kind: "Award" | "Achievement" | "Media" | "Association";
  title: string;
  org: string;
  year: string;
  category: string;
  link?: string;
};

export type ProgressReport = {
  id: string;
  period: string; // e.g. "Q3 2026"
  milestones: string;
  users: number;
  revenue: number;
  pilots: number;
  partnerships: number;
  challenges: string;
  support: string;
  submittedOn: string;
  submittedBy: string;
  custom?: Record<string, unknown>;
};

export type Scorecard = { team: number; product: number; market: number; execution: number; compliance: number; note: string; by: string };

export type AnnualReview = {
  year: string;
  files: { type: string; name: string; uploadedOn: string; fileId?: string }[];
  score?: Scorecard;
  decision?: "Continue" | "Extend" | "Graduate" | "Exit";
};

export type Meeting = {
  id: string;
  mentorId: string;
  date: string;
  time: string;
  agenda: string;
  status: "Requested" | "Confirmed" | "Done" | "Cancelled";
  notes: string;
};

export type Booking = {
  id: string;
  facility: string;
  date: string;
  slot: string;
  purpose: string;
  status: "Pending" | "Approved" | "Rejected" | "Cancelled";
  byAdmin?: boolean; // allocated by SRIIF on the startup's behalf
};

/** Admin hold on a facility slot: maintenance, an external event or an internal block. */
export type FacilityBlock = { id: string; facility: string; date: string; slot: string; kind: "Blocked" | "External event" | "Maintenance"; reason: string };

/** amount = qty x rate (pre-tax). sac = GST service accounting code. */
export type InvoiceLine = { label: string; amount: number; sac?: string; qty?: number; rate?: number; gst?: number /* GST % for this line; default from Billing */ };

/** SRIIF's GST registration and invoice settings, edited by admins in Billing → Settings. */
export type Billing = {
  legalName: string; gstin: string; pan: string; state: string /* GST state code, e.g. "33" */; address: string;
  prefix: string; defaultGst: number; reverseCharge: boolean; terms: string;
  bank: { name: string; account: string; ifsc: string; branch: string; upi: string };
  /** How often the billing run raises invoices. Missing = Monthly (older settings). */
  cycle?: "Monthly" | "Quarterly";
  /** Invoice reference style: Simple = SRIIF-1, SRIIF-2…; FY = SRIIF/26-27/0001 (restarts each April). Missing = Simple. */
  numbering?: "Simple" | "FY";
  /** Startups that join after this day of the month start paying from the next month. Missing = 15. */
  joinCutoff?: number;
  /** Monthly dues are payable by this day of the month. Missing = 10. */
  dueDay?: number;
  /** First month (YYYY-MM) the automatic dues tracker raises dues for. Earlier months are not back-billed. */
  duesFrom?: string;
  /** Older on/off switch for automatic dues; replaced by `automation`. */
  autoDues?: boolean;
  /**
   * Each automation is a separate module. Auto = runs by itself when billing staff open the desk;
   * Review = the system prepares the items and staff approve (and can change) them; Off = manual only.
   */
  automation?: { dues?: AutoMode; reminders?: AutoMode };
  /** Online payment gateway. YouPI = self-hosted YOUPI PG checkout (https://github.com/youpi-pg/YouPI-PG). */
  gateway?: { provider: "None" | "YouPI"; url: string; key: string };
  /** Late fee, % of the overdue amount per quarter (pro-rated by day). 0 = off. Shown to the accountant, raised only on request. */
  lateFeePct?: number;
  /** Charge catalogue. Missing = the default catalogue (seat rent + facility usage). */
  charges?: ChargeType[];
};

export type AutoMode = "Auto" | "Review" | "Off";

/**
 * One item in SRIIF's charge catalogue (Billing → Charges). Recurring = billed every `every` months in advance;
 * Usage = metered (approved facility hours) and billed the month after; One-time = billed once in its start month.
 * Per seat = quantity comes from the startup's seat allocation (Facility control); Per hour = from bookings.
 */
export type ChargeType = {
  id: string; name: string; kind: "Recurring" | "Usage" | "One-time"; basis: "Per seat" | "Flat" | "Per hour" | "Per unit";
  rate: number; sac: string; gst?: number; every: 1 | 3 | 6 | 12; prorate: boolean; active: boolean; desc?: string;
  /** Built-in items that read seats or bookings; they cannot be deleted. */
  system?: "seats" | "usage";
};
/** A charge applied to one startup (add-on), with its own quantity, optional rate and dates. */
export type StartupCharge = { id: string; chargeId: string; qty: number; rate?: number; start: string; end?: string; note?: string };
/** Seat allocation history: each change with the date it takes effect. Billing pro-rates mid-month changes. */
export type SeatChange = { from: string; type: string; count: number; rate: number; by?: string; note?: string };

/** Startup's optional autopay set-up. Collected on each due date once SRIIF activates it with the bank/gateway mandate. */
export type Autopay = {
  on: boolean; vpa: string; max: number; since: string;
  status: "Requested" | "Active" | "Paused" | "Off";
  note?: string; // SRIIF's note to the startup, e.g. why it was paused
};

/** One space SRIIF offers. The single source for the public site, bookings, seats and billing. */
export type Facility = {
  id: string;
  name: string; // bookings refer to a facility by this name
  kind: "Seat" | "Room" | "Lab" | "Hospital";
  tiers: string; // "All tiers" or one program name (older data: "<program> only")
  rate: number; // per seat per month (Seat) or per hour (others); 0 = free
  capacity: number; // seats available (Seat) or people (rooms)
  desc: string;
  img: string;
  tag: string; // short label on the public card
  show: boolean; // on the public Facilities page
  bookable: boolean; // startups can book slots (rooms, labs)
};

/** Startup asks for more or fewer seats; SRIIF approves and the allocation changes. */
export type SeatRequest = { id: string; type: string; count: number; note: string; by: string; on: string; status: "Pending" | "Approved" | "Rejected"; reply?: string };

/** Statutory details (FR-PRO-005). Edited by the startup, approved by SRIIF. */
export type Compliance = { pan: string; cin: string; dpiit: string; bankName: string; bankAccount: string; ifsc: string };
/** A startup's edit to sensitive fields waiting for SRIIF approval. */
export type PendingChange = { id: string; fields: Partial<Compliance & { name: string; gstin: string }>; by: string; on: string };

export type Pitch = { problem: string; solution: string; market: string; model: string; traction: string; ask: string; video: string };

export type Milestone = {
  id: string; title: string; desc: string; target: string;
  status: "Not started" | "In progress" | "Completed";
  evidence?: string; // id of a document in the startup's vault
  updatedOn?: string;
  by: string; // admin who set it
};

export type Invoice = {
  id: string;
  no: string;
  period: string;
  issued: string;
  due: string;
  lines: InvoiceLine[];
  status: "Due" | "Paid" | "Waived" | "Cancelled";
  /** Custom invoices: free-form title, discount and notes. */
  kind?: "Monthly" | "Custom";
  title?: string;
  discount?: number; // flat amount off the taxable value
  notes?: string;
  payments?: { id: string; amount: number; on: string; ref: string; mode: string }[];
  paidOn?: string;
  receiptNo?: string;
  utr?: string; // payment reference sent by startup, verified by admin
  /** Fixed when raised: place of supply (state code) and the buyer GSTIN at that time. */
  pos?: string;
  buyerGstin?: string;
  /** Monthly dues: the month billed (YYYY-MM). The tax invoice number is given only when it is paid. */
  month?: string;
  /** Date the tax invoice was generated (on payment for monthly dues; on raising for custom invoices). */
  billDate?: string;
  /** Online payment through the gateway: Observed = bank alert seen, not reconciled; Reconciled = matched to the bank statement. */
  gateway?: { orderId: string; status: "Started" | "Observed" | "Reconciled"; utr?: string; at: string; deliveries?: string[] };
  /** Automatic reminders already sent, so each stage is sent once (e.g. "before", "due", "late-7", "autopay"). */
  reminders?: { stage: string; on: string }[];
};

export type Startup = {
  id: string;
  // 1. Profile
  name: string;
  logo: string; // data URL or ""
  pitchDeck?: { name: string; version: number; uploadedOn: string; fileId?: string; history: { name: string; version: number; uploadedOn: string; fileId?: string }[] };
  gstin: string;
  trl: number;
  sectors: string[];
  stage: "Idea" | "MVP" | "Revenue" | "Scaling";
  program: string; // a program name from Settings → Lists
  cohort: string;
  onboardedOn: string;
  website: string;
  linkedin: string;
  regAddress: string;
  commAddress: string;
  email: string;
  phone: string;
  oneLiner: string;
  status: "Onboarded" | "Active" | "Graduated" | "Exited";
  mentorIds: string[];
  seat: { type: string; count: number; rate: number };
  equityTaken: boolean; // section 3 only when SRIIF takes equity
  // 2. Documents
  docs: DocFile[];
  // 3. Cap table
  founders: Founder[];
  holdings: Holding[];
  shareClasses: string;
  capTableFile?: string;
  capTableFileId?: string;
  // 4-8
  funding: FundingEntry[];
  awards: Award[];
  reports: ProgressReport[];
  annual: AnnualReview[];
  meetings: Meeting[];
  bookings: Booking[];
  invoices: Invoice[];
  memberRequests: MemberRequest[];
  // Added for the SRS (optional so older data loads).
  compliance?: Compliance;
  pending?: PendingChange[];
  pitch?: Pitch;
  milestones?: Milestone[];
  seatRequests?: SeatRequest[];
  custom?: Record<string, unknown>;
  autopay?: Autopay;
  /** Add-on charges for this startup (internet, membership, deposit…). */
  charges?: StartupCharge[];
  /** Seat allocation changes with effective dates (Facility control). Missing = the current seat since joining. */
  seatLog?: SeatChange[];
};

export type TicketMsg = { by: string; role: Role; text: string; at: string };

export type Ticket = {
  id: string;
  no: string;
  startupId: string;
  raisedBy: string;
  category: string;
  subject: string;
  priority: "Low" | "Normal" | "High";
  status: "Open" | "Assigned" | "In progress" | "Resolved" | "Closed";
  created: string;
  messages: TicketMsg[];
  assignee?: string; // staff or mentor name
  /** Mentor requests: expertise wanted and preferred slots. Facility issues: which facility. */
  meta?: { expertise?: string; slots?: string; facility?: string };
  feedback?: { rating: number; note: string };
  custom?: Record<string, unknown>;
};

// Onboarding requests that arrive by email or the Google form; admin logs and acts on them.
export type JoinRequest = {
  id: string;
  name: string;
  email: string;
  phone: string;
  startupName: string;
  idea: string;
  stage: string;
  via: "Website" | "Email" | "Google Form" | "Walk-in";
  receivedOn: string;
  status: "New" | "In review" | "Onboarded" | "Declined";
  note: string;
  custom?: Record<string, unknown>;
};

export type Notice = { id: string; title: string; body: string; date: string };

/** Direct thread between one startup team and SRIIF admins. */
export type Message = { id: string; startupId?: string; channelId?: string; by: string; role: Role; text: string; at: string; read: boolean; extra?: MsgExtra };

/** Admin-managed group chat. Members are startups; every SRIIF admin can see and post. */
export type Channel = {
  id: string; name: string; desc: string;
  /** announcement = only SRIIF posts; members react, vote and RSVP. */
  kind: "group" | "announcement";
  members: string[]; createdBy: string; createdAt: string; pinned: string[]; archived?: boolean;
};

export type MeetingInfo = {
  title: string; agenda: string; date: string; time: string; end: string;
  repeat: "none" | "weekly" | "monthly";
  mode: "In person" | "Online" | "Hybrid"; room: string; link: string;
  /** startup ids invited; empty = everyone in the chat. */
  attendees: string[]; capacity: number;
  rsvp: Record<string, "Yes" | "Maybe" | "No">;
  status: "Scheduled" | "Cancelled"; seq: number; notes?: string;
  /** legacy */ mins?: number; place?: string;
};

/** Rich chat content. Votes, RSVPs, ticks, reactions and seenBy hold user names; each user changes only their own. */
export type MsgExtra = {
  replyTo?: string;
  file?: FileRef;
  voice?: FileRef;
  poll?: { q: string; options: { text: string; votes: string[] }[]; multi?: boolean; closed?: boolean; anonymous?: boolean; deadline?: string; allowAdd?: boolean };
  meeting?: MeetingInfo;
  checklist?: { title: string; items: { text: string; done: string[] }[] };
  reactions?: Record<string, string[]>;
  mentions?: string[];
  seenBy?: Record<string, string>;
  edited?: string;
  deleted?: boolean;
  forwarded?: boolean;
  /** Shared event/form card (admins only): opens the registration page. */
  share?: { title: string; url: string; kind: "event" | "form"; when?: string; place?: string; price?: string };
};

/** Website submissions: Contact Us form and Join Us (mentor / investor / partner interest). */
export type Inquiry = {
  id: string;
  kind: "Contact" | "Join Us";
  type: string; // inquiry type or supporter role
  name: string;
  email: string;
  phone: string;
  org: string;
  message: string;
  at: string;
  status: "New" | "Replied" | "Closed";
};

// ── Website content managed from Admin → Website content ──
export type EventCategory = "Demo Day" | "Workshop" | "Investor Connect" | "Meetup" | "Hackathon" | "Clinic" | "Conference" | "Programme";
export type SiteEvent = {
  id: string;
  title: string;
  date: string; // ISO
  time: string;
  place: string;
  category: EventCategory;
  summary: string;
  details: string;
  registerUrl: string;
  img?: string; // event photo
  brochure?: { name: string; data: string }; // uploaded PDF (data URL); otherwise a printable brochure is generated
};
export type GalleryCategory = "Demo days" | "Workshops" | "MoU signings" | "Visitor delegations" | "Press";
export type GalleryItem = { id: string; title: string; date: string; category: GalleryCategory; img: string; caption: string; link: string };
export type Testimonial = { id: string; kind: "Founder" | "Partner"; name: string; role: string; org: string; quote: string; stat: string };
export type Kpi = { id: string; label: string; value: string; note: string; auto?: "events" | "startups" };
export type Popup = { enabled: boolean; title: string; body: string; ctaLabel: string; ctaHref: string; version: number };
export type PopupKind = "Announcement" | "Event" | "Image" | "Video";
export type PopupList = "Upcoming events" | "Past events" | "None";
/** One entry pop-up. Several shown ones open as a slideshow. */
export type PopupItem = { id: string; show: boolean; kind: PopupKind; title: string; body: string; ctaLabel: string; ctaHref: string; img: string; video: string; eventId: string; list: PopupList };
/** Admin-defined extra field on a form (Settings → Custom fields). Values live in `custom` on the record. */
export type CustomField = {
  id: string;
  entity: "Startup" | "Onboarding request" | "Quarterly report" | "Ticket";
  label: string;
  type: "Text" | "Long text" | "Number" | "Date" | "Select" | "Multi-select" | "Checkbox" | "File" | "Link";
  options: string; // comma-separated, for Select / Multi-select
  required: boolean;
  editableBy: "Startup and SRIIF" | "SRIIF only";
  showInList: boolean;
  help: string;
};
export type FocusItem = { id: string; label: string; icon: string };
export type Person = { id: string; name: string; role: string; bio: string; img: string };
export type Social = { linkedin: string; x: string; instagram: string; youtube: string };
/** Hero slide: background is the video when set, otherwise the image. */
export type Slide = {
  id: string; title: string; sub: string; img: string; video?: string; ctaLabel: string; ctaHref: string; show: boolean;
  /** Optional styling and second button (older slides have none of these). */
  eyebrow?: string; cta2Label?: string; cta2Href?: string;
  align?: "Left" | "Center"; overlay?: "Dark" | "Brand" | "Light" | "None";
};
/** Optional background videos for home sections (links to .mp4 files). */
export type SectionMedia = { about?: string; programs?: string; cta?: string };
/** Lab equipment shown on the Facilities page (name, short description, photo). */
export type Equipment = { id: string; name: string; desc: string; img: string; show: boolean };
/** Startup shown on the home page; clicking opens its own website. */
export type Showcase = { id: string; name: string; sector: string; desc: string; stage: string; year: string; logo: string; website: string; show: boolean };
export type Cms = { lists?: Partial<import("./lists").Lists>; fields?: CustomField[]; spaces?: Facility[]; popup: Popup; kpis: Kpi[]; events: SiteEvent[]; gallery: GalleryItem[]; testimonials: Testimonial[]; board: Person[]; team?: Person[]; popups?: PopupItem[]; focusTech?: FocusItem[]; focusAreas?: FocusItem[]; social: Social; slides: Slide[]; showcase: Showcase[]; equipment?: Equipment[]; media?: SectionMedia; billing: Billing; /** Section heading overrides, key "<section>.<part>" */ text?: Record<string, string> };
export type AuditEntry = { at: string; by: string; action: string };

export type DB = {
  users: User[];
  startups: Startup[];
  tickets: Ticket[];
  requests: JoinRequest[];
  notices: Notice[];
  audit: AuditEntry[];
  facilities: string[];
  blocks: FacilityBlock[];
  messages: Message[];
  channels: Channel[];
  inquiries: Inquiry[];
  cms: Cms;
};
