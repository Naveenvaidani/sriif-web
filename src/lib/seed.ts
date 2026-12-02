import type { Cms, DB, Startup } from "./types";
import { SEED_SPACES } from "./facilities";
import { BASE } from "./site";

// Document types, KYC types, sectors, ticket categories, slots and programs live in src/lib/lists.ts (admin-editable).

export const INQUIRY_TYPES: { type: string; desk: string }[] = [
  { type: "Startup application", desk: "Incubation desk" },
  { type: "Corporate partnership", desk: "Partnerships team" },
  { type: "Facility inquiry", desk: "Facilities office" },
  { type: "General", desk: "SRIIF office" },
];

export const JOIN_ROLES = [
  { role: "Mentor", desc: "Share domain expertise with founders through 1:1 sessions and reviews." },
  { role: "Investor", desc: "Meet SRIIF startups at Demo Day and Investor Connect." },
];

const careloop: Startup = {
  id: "s1",
  name: "CareLoop Health Pvt Ltd",
  logo: "",
  pitchDeck: { name: "CareLoop_Pitch_v3.pdf", version: 3, uploadedOn: "2026-10-12", history: [{ name: "CareLoop_Pitch_v2.pdf", version: 2, uploadedOn: "2026-06-02" }, { name: "CareLoop_Pitch.pdf", version: 1, uploadedOn: "2026-02-10" }] },
  gstin: "33AABCC1234D1Z5",
  trl: 5,
  sectors: ["HealthTech", "AI/ML"],
  stage: "MVP",
  program: "Incubation",
  cohort: "Cohort 2026-A",
  onboardedOn: "2026-02-10",
  website: "https://careloop.example.in",
  linkedin: "https://linkedin.com/company/careloop",
  regAddress: "12, Gandhi Road, Porur, Chennai 600116",
  commAddress: "SRIIF, Dental Basement, SRIHER, Porur, Chennai 600116",
  email: "hello@careloop.example.in",
  phone: "9876543210",
  oneLiner: "Remote patient monitoring platform for post-discharge cardiac care.",
  status: "Active",
  mentorIds: ["u-m1"],
  seat: { type: "Dedicated desk", count: 3, rate: 3000 },
  equityTaken: true,
  docs: [
    { id: "d1", type: "Certificate of Incorporation / Registration", name: "COI_CareLoop.pdf", version: 1, uploadedOn: "2026-02-10", financial: false },
    { id: "d2", type: "MOA", name: "MOA_CareLoop.pdf", version: 1, uploadedOn: "2026-02-10", financial: false },
    { id: "d3", type: "AOA", name: "AOA_CareLoop.pdf", version: 1, uploadedOn: "2026-02-10", financial: false },
    { id: "d4", type: "GST Certificate", name: "GST_CareLoop_v2.pdf", version: 2, uploadedOn: "2026-06-01", expiry: "2026-12-15", financial: true },
    { id: "d5", type: "NDA / Incubation Agreement (signed)", name: "Agreement_signed.pdf", version: 1, uploadedOn: "2026-02-12", financial: false },
  ],
  founders: [
    { name: "Priya Raman", designation: "CEO & Co-founder", equity: 45, din: "09876543" },
    { name: "Arjun Das", designation: "CTO & Co-founder", equity: 35, din: "09876544" },
  ],
  holdings: [
    { holder: "Priya Raman", category: "Founder", pct: 45 },
    { holder: "Arjun Das", category: "Founder", pct: 35 },
    { holder: "ESOP pool", category: "ESOP pool", pct: 10 },
    { holder: "SRIIF", category: "SRIIF", pct: 3 },
    { holder: "Chennai Angels", category: "Investor", pct: 7 },
  ],
  shareClasses: "Equity shares of ₹10 each. No preference shares.",
  funding: [
    { id: "f1", amount: 1000000, currency: "INR", type: "Grant", source: "BIRAC BIG", date: "2026-04-15", round: "Not applicable" },
    { id: "f2", amount: 5000000, currency: "INR", type: "Angel", source: "Chennai Angels", date: "2026-08-20", round: "Pre-seed" },
  ],
  awards: [
    { id: "a1", kind: "Award", title: "Best HealthTech Startup", org: "Startup TN", year: "2026", category: "Healthcare" },
    { id: "a2", kind: "Achievement", title: "Clinical pilot at SRMC cardiology", org: "SRIHER", year: "2026", category: "Clinical pilot" },
    { id: "a3", kind: "Media", title: "Featured in The Hindu", org: "The Hindu", year: "2026", category: "Press", link: "https://thehindu.com" },
    { id: "a4", kind: "Association", title: "StartupTN registered", org: "Startup TN", year: "2026", category: "Association" },
  ],
  reports: [
    { id: "r1", period: "Q2 2026", milestones: "MVP built; ethics approval received.", users: 40, revenue: 0, pilots: 1, partnerships: 1, challenges: "Hospital IT integration slow.", support: "Intro to hospital IT head.", submittedOn: "2026-07-05", submittedBy: "Priya Raman" },
    { id: "r2", period: "Q3 2026", milestones: "Pilot with 120 patients live.", users: 120, revenue: 150000, pilots: 2, partnerships: 2, challenges: "Device supply delays.", support: "Vendor connects for wearables.", submittedOn: "2026-10-06", submittedBy: "Priya Raman" },
  ],
  annual: [],
  meetings: [
    { id: "m1", mentorId: "u-m1", date: "2026-11-05", time: "11:00", agenda: "Clinical validation plan", status: "Done", notes: "Add 2nd site; define endpoints with cardiology." },
    { id: "m2", mentorId: "u-m1", date: "2026-12-03", time: "15:00", agenda: "Regulatory pathway (CDSCO)", status: "Confirmed", notes: "" },
  ],
  bookings: [
    { id: "b1", facility: "Board Room", date: "2026-12-02", slot: "10:00–12:00", purpose: "Investor meeting", status: "Approved" },
    { id: "b2", facility: "Instrument Facility (wet lab)", date: "2026-12-08", slot: "14:00–17:00", purpose: "Sensor calibration", status: "Pending" },
  ],
  invoices: [
    { id: "i1", no: "SRIIF/26-27/0101", period: "Oct 2026", issued: "2026-10-01", due: "2026-10-10", lines: [{ label: "Dedicated desk", sac: "997212", qty: 3, rate: 3000, amount: 9000 }, { label: "Lab usage (hours)", sac: "998346", qty: 6, rate: 300, amount: 1800 }], status: "Paid", paidOn: "2026-10-08", receiptNo: "RCPT-0101", utr: "UTR88213" },
    { id: "i2", no: "SRIIF/26-27/0134", period: "Nov 2026", issued: "2026-11-01", due: "2026-11-10", lines: [{ label: "Dedicated desk", sac: "997212", qty: 3, rate: 3000, amount: 9000 }], status: "Due" },
  ],
  memberRequests: [
    {
      id: "mr1", name: "Nisha Varghese", email: "nisha@careloop.example.in", phone: "9876511111", designation: "Clinical Lead", requestedBy: "Priya Raman", on: "2026-11-22", status: "Pending", note: "",
      kyc: [
        { type: "Aadhaar / government photo ID", name: "Nisha_Aadhaar.pdf", uploadedOn: "2026-11-22", status: "Pending" },
        { type: "PAN card", name: "Nisha_PAN.pdf", uploadedOn: "2026-11-22", status: "Pending" },
      ],
    },
  ],
};

const greenleaf: Startup = {
  ...careloop,
  id: "s2",
  name: "GreenLeaf Agritech LLP",
  sectors: ["AgriTech"],
  stage: "Revenue",
  trl: 8,
  program: "Incubation",
  cohort: "Cohort 2025-B",
  onboardedOn: "2025-08-01",
  website: "https://greenleaf.example.in",
  email: "team@greenleaf.example.in",
  phone: "9845012345",
  oneLiner: "Soil-health IoT sensors for small farmers.",
  mentorIds: ["u-m1"],
  seat: { type: "Hot desk", count: 1, rate: 2000 },
  equityTaken: false,
  docs: [{ id: "d9", type: "Certificate of Incorporation / Registration", name: "LLP_cert.pdf", version: 1, uploadedOn: "2025-08-01", financial: false }],
  founders: [{ name: "Karthik N", designation: "Founder", equity: 100, din: "" }],
  holdings: [],
  funding: [{ id: "f9", amount: 2500000, currency: "INR", type: "CSR", source: "Tech Corp India CSR", date: "2026-01-10", round: "Not applicable" }],
  awards: [],
  pitchDeck: undefined,
  gstin: "",
  reports: [
    { id: "r5", period: "Q1 2026", milestones: "Sensors installed at 600 farms.", users: 600, revenue: 900000, pilots: 3, partnerships: 2, challenges: "Monsoon logistics.", support: "FPO introductions.", submittedOn: "2026-04-06", submittedBy: "Karthik N" },
    { id: "r6", period: "Q2 2026", milestones: "1,400 farms; state agri dept pilot.", users: 1400, revenue: 1600000, pilots: 4, partnerships: 3, challenges: "Working capital.", support: "Debt funding connects.", submittedOn: "2026-07-04", submittedBy: "Karthik N" },
    { id: "r7", period: "Q3 2026", milestones: "2,000 farms; break-even month.", users: 2000, revenue: 2100000, pilots: 4, partnerships: 4, challenges: "Hiring field staff.", support: "Intern pipeline.", submittedOn: "2026-10-03", submittedBy: "Karthik N" },
  ],
  meetings: [],
  bookings: [{ id: "b9", facility: "Instrumentation lab", date: "2026-12-02", slot: "14:00–17:00", purpose: "Sensor casing tests", status: "Pending" }],
  invoices: [{ id: "i9", no: "SRIIF/26-27/0135", period: "Nov 2026", issued: "2026-11-01", due: "2026-11-10", lines: [{ label: "Hot desk", sac: "997212", qty: 1, rate: 2000, amount: 2000 }], status: "Due" }],
  memberRequests: [],
};

const voice: Startup = {
  ...greenleaf,
  id: "s3",
  name: "VoiceBridge AI",
  sectors: ["AI/ML", "AssistiveTech"],
  stage: "Idea",
  trl: 2,
  program: "Pre-Incubation",
  cohort: "Cohort 2026-B",
  onboardedOn: "2026-09-01",
  oneLiner: "Regional-language voice assistants for people with low vision.",
  email: "founders@voicebridge.example.in",
  mentorIds: [],
  seat: { type: "Hot desk", count: 2, rate: 1500 },
  docs: [],
  founders: [{ name: "Meena S", designation: "Founder (student)", equity: 100, din: "" }],
  funding: [],
  reports: [{ id: "r9", period: "Q3 2026", milestones: "Prototype voice model in Tamil.", users: 15, revenue: 0, pilots: 0, partnerships: 1, challenges: "Speech data collection.", support: "Ethics approval guidance.", submittedOn: "2026-10-08", submittedBy: "Meena S" }],
  bookings: [],
  invoices: [],
};


const img = (f: string) => `${BASE}/img/${f}`;
const vid = (f: string) => `${BASE}/video/${f}`;

const cms: Cms = {
  popup: {
    enabled: true,
    title: "Applications open: SRIIF Startup Incubation Programme 2026",
    body: "Healthcare, life sciences, assistive technology, sports science and climate innovators across India can apply. Deadline: 10 December 2026. Also: hands-on HPLC workshop on 11 December.",
    ctaLabel: "Apply for incubation",
    ctaHref: "/apply",
    version: 3,
  },
  kpis: [
    { id: "k1", label: "Entrepreneurs supported", value: "70+", note: "Since the centre opened" },
    { id: "k2", label: "Raised by our startups", value: "₹20 Cr+", note: "Grants and investment" },
    { id: "k3", label: "Startups still active", value: "85%", note: "Of all startups incubated" },
    { id: "k5", label: "Startups with a woman founder", value: "55%", note: "At least one woman founder" },
    { id: "k6", label: "Patents filed", value: "10+", note: "By SRIIF startups" },
    { id: "k7", label: "Prototypes at Innovations Demo Day", value: "30+", note: "Demo Day 2024" },
    { id: "k8", label: "Student teams in SVDP 2.0", value: "28", note: "Student Venture Development Programme" },
    { id: "k4", label: "Upcoming events", value: "4", note: "Counted live from the events calendar", auto: "events" },
  ],
  events: [
    { id: "e-apply26", title: "Incubation applications close", date: "2026-12-10", time: "11:59 PM", place: "Online", category: "Workshop", summary: "Last day to apply to the SRIIF Startup Incubation Programme 2026.", details: "Students, researchers, faculty, innovators and early-stage startups across India working in healthcare, life sciences, assistive technology, sports science or climate and sustainability can apply.", registerUrl: "/apply", img: img("apply-india.jpg") },
    { id: "e-hplc", title: "Hands-on HPLC workshop", date: "2026-12-11", time: "10:00–13:00", place: "SRIIF Lab, SRIHER (in person)", category: "Workshop", summary: "Practical HPLC training with Inger Therapeutics.", details: "SRIIF and Inger Therapeutics Private Limited invite students, research scholars, faculty and research professionals to a hands-on workshop on High-Performance Liquid Chromatography: instrument operation, sample handling, chromatogram analysis and data interpretation.", registerUrl: "https://lnkd.in/dx5mKsbz", img: img("sriher/lab-01.webp") },
    { id: "e-cghh", title: "CGHH Conference: SRIIF startups showcase", date: "2026-10-09", time: "9–11 October", place: "CGHH Conference", category: "Conference", summary: "Asphear Technologies and H.E.A. Research showcased their hearing technologies.", details: "Two SRIIF-incubated startups presented at the CGHH Conference, 9–11 October 2026: Asphear Technologies & Services (HearKids, smartphone-based hearing screening for children) and H.E.A. Research Pvt. Ltd. (affordable hearing aids and auditory technologies).", registerUrl: "", img: img("sriher/about-01.webp") },
    { id: "e-svdp-bmc", title: "SVDP 2.0 Session 2: Business Model Canvas", date: "2026-10-24", time: "Session", place: "SRIIF, SRIHER", category: "Workshop", summary: "Business Model Canvas session for the 28 SVDP 2.0 student teams.", details: "Second session of the Student Venture Development Programme 2.0, led by Ms. Lavanya G, on building a business model with the Business Model Canvas.", registerUrl: "", img: img("sriher/event-04.webp") },
    { id: "e-svdp", title: "Student Venture Development Programme 2.0 launch", date: "2026-10-03", time: "One-year programme", place: "SRIIF, SRIHER", category: "Programme", summary: "28 student teams selected from Ideathon 2.0 begin a one-year venture programme.", details: "SVDP 2.0 runs for one year with mentorship, prototype guidance, IP awareness and industry and investor connect. 28 teams were selected from 33 that took part in Ideathon 2.0; the top three Ideathon teams receive the Sri Ramachandra Ignite Grant.", registerUrl: "", img: img("sriher/event-07.webp") },
    { id: "e-svdp-review", title: "SVDP review meeting", date: "2026-04-04", time: "Review", place: "SRIIF, SRIHER", category: "Programme", summary: "Progress review of Student Venture Development Programme teams.", details: "Student teams presented progress to the SRIIF team and mentors. SVDP students also visited TANCAM and TANSAM during the programme.", registerUrl: "", img: img("sriher/lab-05.webp") },
    { id: "e-summit24", title: "Tamil Nadu Startup Incubators Summit", date: "2024-09-03", time: "Summit", place: "Chennai", category: "Conference", summary: "SRIIC at the StartupTN incubators summit.", details: "SRIIC (now SRIIF) took part in the Tamil Nadu Startup Incubators Summit organised by StartupTN.", registerUrl: "", img: img("sriher/about-02.webp") },
    { id: "e-demo24", title: "Innovations Demo Day", date: "2024-08-28", time: "Demo Day", place: "SRIHER", category: "Demo Day", summary: "30+ products and prototypes shown by 50+ participants.", details: "Innovators and startups from SRIHER presented more than 30 products and prototypes to clinicians, faculty and partners.", registerUrl: "", img: img("sriher/event-05.webp") },
    { id: "e-ctc24", title: "Clinical Trials Consultation", date: "2024-08-22", time: "Session", place: "SRIHER", category: "Clinic", summary: "Consultation on running clinical trials for health products.", details: "Startups and innovators met clinical trial experts to plan studies for their products.", registerUrl: "", img: img("sriher/event-06.webp") },
    { id: "e-ttc24", title: "Tech Transfer Awareness with C-CAMP", date: "2024-07-22", time: "Session", place: "SRIHER", category: "Workshop", summary: "Panels on stakeholders and incubators in technology transfer.", details: "A technology transfer awareness programme with C-CAMP covering how research moves from lab to market and the role of incubators.", registerUrl: "", img: img("sriher/event-03.webp") },
    { id: "e-cc24", title: "Clinicians Connect 2.0", date: "2024-07-09", time: "Session", place: "SRIHER", category: "Meetup", summary: "Clinicians mentored 10+ healthcare and medtech startups.", details: "Clinicians from Sri Ramachandra met healthcare and medtech startups to share clinical needs and feedback.", registerUrl: "", img: img("sriher/event-08.webp") },
    { id: "e-fund24", title: "Funding Opportunities in Healthcare", date: "2024-06-12", time: "Session", place: "SRIHER", category: "Workshop", summary: "Funding session for students.", details: "An entrepreneurship session on grants and funding routes for healthcare ideas.", registerUrl: "", img: img("sriher/event-02.webp") },
    { id: "e-innov24", title: "Innovation Opportunities in Healthcare", date: "2024-06-11", time: "Session", place: "SRIHER", category: "Workshop", summary: "Entrepreneurship awareness session for students.", details: "An awareness session on spotting innovation opportunities in healthcare and starting up.", registerUrl: "", img: img("sriher/event-01.webp") },
  ],
  gallery: [
    { id: "g-sum", title: "Tamil Nadu Startup Incubators Summit", date: "2024-09-03", category: "Press", img: img("sriher/about-02.webp"), caption: "SRIIC at the StartupTN incubators summit.", link: "" },
    { id: "g-team", title: "SRIIC team and incubatees", date: "2024-09-03", category: "Visitor delegations", img: img("sriher/about-01.webp"), caption: "Incubation centre team with founders and guests.", link: "" },
    { id: "g-ev1", title: "Innovation Opportunities in Healthcare", date: "2024-06-11", category: "Workshops", img: img("sriher/event-01.webp"), caption: "Entrepreneurship awareness session for Bachelor of Trauma Care students.", link: "" },
    { id: "g-ev2", title: "Funding Opportunities in Healthcare", date: "2024-06-12", category: "Workshops", img: img("sriher/event-02.webp"), caption: "Session for Bachelor of Applied Psychology students.", link: "" },
    { id: "g-ev3", title: "Clinicians Connect 2.0", date: "2024-07-09", category: "Workshops", img: img("sriher/event-08.webp"), caption: "Clinicians mentored 10+ healthcare and medtech startups.", link: "" },
    { id: "g-ev4", title: "Innovations Demo Day", date: "2024-08-28", category: "Demo days", img: img("sriher/event-05.webp"), caption: "30+ products and prototypes shown by 50+ participants.", link: "" },
    { id: "g-ev5", title: "Tech Transfer Awareness with C-CAMP", date: "2024-07-22", category: "Workshops", img: img("sriher/event-03.webp"), caption: "Panels on stakeholders and incubators in technology transfer.", link: "" },
    { id: "g-ev6", title: "Prototype review", date: "2024-08-20", category: "Visitor delegations", img: img("sriher/event-06.webp"), caption: "Visitors review a startup prototype.", link: "" },
    { id: "g1", title: "Demo Day 2026", date: "2026-01-20", category: "Demo days", img: img("herohome.webp"), caption: "Cohort 2025 startups pitch to investors.", link: "" },
    { id: "g2", title: "Regulatory Pathways Workshop", date: "2026-10-17", category: "Workshops", img: img("cowork.webp"), caption: "CDSCO and ethics approvals workshop.", link: "" },
    { id: "g3", title: "MoU with Startup TN", date: "2026-10-05", category: "MoU signings", img: img("sriif1.webp"), caption: "SRIIF and Startup TN sign an ecosystem MoU.", link: "" },
    { id: "g4", title: "Delegation visit to the labs", date: "2026-09-12", category: "Visitor delegations", img: img("lab.webp"), caption: "Visiting delegation tours the instrument facility.", link: "" },
    { id: "g5", title: "HealthTech Hackathon", date: "2026-11-08", category: "Workshops", img: img("cowork1.webp"), caption: "Teams at work during the 36-hour hackathon.", link: "" },
    { id: "g6", title: "Clinical facility tour", date: "2026-08-22", category: "Visitor delegations", img: img("clinical.webp"), caption: "Industry partners visit the clinical trial facility.", link: "" },
    { id: "g7", title: "GreenLeaf seed round in the news", date: "2026-11-02", category: "Press", img: img("incubation.webp"), caption: "Press coverage of GreenLeaf Agritech's seed round.", link: "" },
    { id: "g8", title: "Instrumentation lab opening", date: "2026-07-01", category: "MoU signings", img: img("instrument.webp"), caption: "New shared instrumentation lab opened for incubatees.", link: "" },
  ],
  testimonials: [
  ],
  board: [
    { id: "bd1", name: "To be announced", role: "Chairperson, Board of Directors", bio: "Senior SRIHER leadership.", img: "" },
    { id: "bd2", name: "To be announced", role: "Academic advisor", bio: "Faculty representative from SRIHER research.", img: "" },
    { id: "bd3", name: "To be announced", role: "Industry advisor", bio: "Healthcare and medtech industry leader.", img: "" },
    { id: "bd4", name: "To be announced", role: "Investment advisor", bio: "Angel and venture investment expertise.", img: "" },
  ],
  team: [
    { id: "tm1", name: "Dr. Vidya Ramkumar", role: "Faculty Incharge", bio: "Leads the incubation centre.", img: img("vidya.webp") },
    { id: "tm2", name: "Mr. Ganesh Saravanan", role: "Manager", bio: "Manages the incubation centre.", img: "" },
    { id: "tm3", name: "Mr. S. Venkat", role: "Head – Mentor Network", bio: "Connects startups with domain mentors.", img: "" },
    { id: "tm4", name: "Ms. P. Harish", role: "Community Lead", bio: "Events, founder meetups and outreach.", img: "" },
  ],
  focusTech: [
    { id: "ft1", label: "AI / ML", icon: "Brain" },
    { id: "ft2", label: "Medical electronics", icon: "Cpu" },
    { id: "ft3", label: "IoT & wearables", icon: "Watch" },
    { id: "ft4", label: "Biotechnology", icon: "Dna" },
    { id: "ft5", label: "3D printing", icon: "Printer" },
    { id: "ft6", label: "Digital platforms", icon: "Smartphone" },
  ],
  focusAreas: [
    { id: "fa1", label: "Medical devices", icon: "Stethoscope" },
    { id: "fa2", label: "Diagnostics", icon: "Microscope" },
    { id: "fa3", label: "Drug discovery", icon: "FlaskConical" },
    { id: "fa4", label: "Digital health", icon: "Activity" },
    { id: "fa5", label: "Vaccines & AMR", icon: "Syringe" },
    { id: "fa6", label: "Assistive technology", icon: "Accessibility" },
    { id: "fa7", label: "Sports science", icon: "Dumbbell" },
    { id: "fa8", label: "Climate & sustainability", icon: "Leaf" },
  ],
  social: { linkedin: "", x: "", instagram: "", youtube: "" },
  equipment: [
    { id: "eq-ult", name: "Ultra-low temperature freezer (−80 °C)", desc: "Long-term storage of cells, enzymes and biological samples.", img: img("equip/ult.webp"), show: true },
    { id: "eq-freezer", name: "Freezers (−20 °C and 5 °C)", desc: "Reagent, kit and sample storage at controlled temperatures.", img: img("equip/freezer.webp"), show: true },
    { id: "eq-fridge", name: "Laboratory refrigerator", desc: "Cold storage for buffers, media and consumables.", img: img("equip/fridge.webp"), show: true },
    { id: "eq-pcr", name: "Gradient thermal cycler (PCR)", desc: "96-well Veriti PCR for DNA amplification and assay development.", img: img("equip/pcr.webp"), show: true },
    { id: "eq-qpcr", name: "Real-time PCR (QuantStudio 5)", desc: "Quantitative PCR for gene expression and diagnostics work.", img: img("equip/qpcr.webp"), show: true },
    { id: "eq-spectro", name: "Nano spectrophotometer", desc: "Measures DNA, RNA and protein concentration from a 1 µl drop.", img: img("equip/spectro.webp"), show: true },
    { id: "eq-thermomixer", name: "Eppendorf ThermoMixer", desc: "Heats, cools and mixes samples in tubes and plates.", img: img("equip/thermomixer.webp"), show: true },
    { id: "eq-uv", name: "UV transilluminator", desc: "Views and documents DNA bands in gels.", img: img("equip/uv.webp"), show: true },
    { id: "eq-electro", name: "Electrophoresis power supply", desc: "Runs agarose and protein gels for separation.", img: img("equip/electro.webp"), show: true },
    { id: "eq-gamma", name: "Immucor Gamma", desc: "Blood bank and immunohaematology testing.", img: img("equip/gamma.webp"), show: true },
    { id: "eq-laminar", name: "Laminar airflow cabinet", desc: "Sterile work area for cell culture and microbiology.", img: img("equip/laminar.webp"), show: true },
    { id: "eq-fumehood", name: "Fume hood", desc: "Safe handling of chemicals and volatile solvents.", img: img("equip/fumehood.webp"), show: true },
    { id: "eq-autoclave", name: "Autoclave", desc: "Sterilises media, glassware and lab waste.", img: img("equip/autoclave.webp"), show: true },
    { id: "eq-centrifuge", name: "Centrifuges (REMI R8C, Eppendorf 5424)", desc: "Separates samples by spinning, from tubes to microtubes.", img: img("equip/centrifuge.webp"), show: true },
    { id: "eq-minicentrifuge", name: "Mini centrifuge", desc: "Quick spin-downs of microtubes at the bench.", img: img("equip/minicentrifuge.webp"), show: true },
    { id: "eq-rocker", name: "Gel rocker", desc: "Gentle rocking for staining and washing gels and blots.", img: img("equip/rocker.webp"), show: true },
    { id: "eq-stirrer", name: "Magnetic stirrer", desc: "Mixes solutions and buffers evenly.", img: img("equip/stirrer.webp"), show: true },
    { id: "eq-incubator", name: "Incubator", desc: "Controlled temperature for culture and assays.", img: img("equip/incubator.webp"), show: true },
    { id: "eq-waterbath", name: "Water bath", desc: "Warms samples and reagents to set temperatures.", img: img("equip/waterbath.webp"), show: true },
    { id: "eq-ph", name: "pH meter", desc: "Accurate pH measurement for buffers and media.", img: img("equip/ph.webp"), show: true },
    { id: "eq-balance", name: "Weighing balance", desc: "Precise weighing of reagents and samples.", img: img("equip/balance.webp"), show: true },
    { id: "eq-microscope", name: "Microscope (Labomed)", desc: "Examines cells, tissues and microorganisms.", img: img("equip/microscope.webp"), show: true },
    { id: "eq-microwave", name: "Microwave oven", desc: "Prepares agarose gels and media.", img: img("equip/microwave.webp"), show: true },
    { id: "eq-stabilizer", name: "Voltage stabilizer", desc: "Protects sensitive instruments from power fluctuations.", img: img("equip/stabilizer.webp"), show: true },
  ],
  slides: [
    { id: "sl1", title: "Turning research into ventures", sub: "Labs, hospital access and co-working on one campus at SRIHER, Chennai.", img: img("sriher/lab-01.webp"), video: vid("hero-1.mp4"), ctaLabel: "Apply for incubation", ctaHref: "/apply", show: true },
    { id: "sl2", title: "Applications close 10 December", sub: "SRIIF Startup Incubation Programme 2026: healthcare, life sciences, assistive tech, sports science and climate innovators across India.", img: img("sriher/about-01.webp"), video: vid("hero-2.mp4"), ctaLabel: "See programs", ctaHref: "/incubation", show: true },
    { id: "sl3", title: "Book labs and instruments", sub: "Wet lab, clinical testing and instrumentation labs for incubated startups.", img: img("lab.webp"), ctaLabel: "Tour facilities", ctaHref: "/facilities", show: true },
    { id: "sl4", title: "Demo Day 2027 on 15 January", sub: "Startups pitch to investors, hospital leaders and corporate partners.", img: img("cowork.webp"), ctaLabel: "Events calendar", ctaHref: "/events", show: true },
  ],
  // Real SRIIF incubatees from public sources (SRIIC incubatees page, SRIIF LinkedIn), Nov 2026. Admin can edit in Website → Startup showcase.
  showcase: [
    { id: "sc-inger", name: "Inger Therapeutics", sector: "BioTech", desc: "Suprabodies: synthetic high-affinity ligands for therapeutics and diagnostics.", year: "2023", stage: "Incubated", logo: img("startups/inger.png"), website: "", show: true },
    { id: "sc-vak", name: "Vakminay", sector: "HealthTech", desc: "Natural-material wound-healing powders, creams and dressings for deep wounds.", year: "2023", stage: "Incubated", logo: img("startups/vakminay.png"), website: "", show: true },
    { id: "sc-asphear", name: "Asphear Technologies & Services", sector: "Assistive tech", desc: "HearKids: smartphone hearing screening for children. Rs 5 lakh Mphasis AT Hub seed grant.", year: "2026", stage: "Co-incubated", logo: img("startups/asphear.png"), website: "", show: true },
    { id: "sc-hea", name: "H.E.A. Research", sector: "Assistive tech", desc: "Affordable hearing aids and auditory technologies.", year: "2026", stage: "Incubated", logo: img("startups/hea.png"), website: "", show: true },
  ],
  // GSTIN, PAN and bank details are blank until an admin fills them in Billing → Settings.
  billing: {
    // DUMMY GSTIN, PAN and bank/UPI details for the demo. Replace with SRIIF's real ones in Billing → Settings.
    legalName: "Sri Ramachandra Innovation Incubation Foundation", gstin: "33AAATS1234A1Z5", pan: "AAATS1234A", state: "33",
    address: "SRIIF, Dental Basement, Sri Ramachandra Institute of Higher Education and Research, Porur, Chennai – 600116",
    prefix: "SRIIF", defaultGst: 18, reverseCharge: false, terms: "Monthly dues are payable by the 10th of the month. The tax invoice is issued on payment.",
    bank: { name: "Demo Bank", account: "000123456789", ifsc: "DEMO0001234", branch: "Porur", upi: "sriif.demo@okbank" },
    cycle: "Monthly", numbering: "Simple", joinCutoff: 15, dueDay: 10, duesFrom: "2026-11", automation: { dues: "Review", reminders: "Review" }, lateFeePct: 0,
    gateway: { provider: "None", url: "", key: "" },
  },
};

export const seed: DB = {
  users: [
    { id: "u-a1", name: "Lakshmi", email: "admin@sriif.in", phone: "9000000001", role: "admin", designation: "SRIIF Admin", active: true },
    { id: "u-ac1", name: "Ravi", email: "accounts@sriif.in", phone: "9000000002", role: "accountant", designation: "Accounts", active: true },
    { id: "u-s1", name: "Priya Raman", email: "priya@careloop.example.in", phone: "9876543210", role: "startup", designation: "CEO & Co-founder", startupId: "s1", active: true },
    { id: "u-s2", name: "Arjun Das", email: "arjun@careloop.example.in", phone: "9876500000", role: "startup", designation: "CTO & Co-founder", startupId: "s1", active: true },
    { id: "u-s3", name: "Karthik N", email: "karthik@greenleaf.example.in", phone: "9845012345", role: "startup", designation: "Founder", startupId: "s2", active: true },
    { id: "u-s4", name: "Meena S", email: "meena@voicebridge.example.in", phone: "9845099999", role: "startup", designation: "Founder", startupId: "s3", active: true },
    { id: "u-m1", name: "Dr. Sunita Iyer", email: "mentor@sriif.in", phone: "9000000002", role: "mentor", designation: "Physician & Founder", expertise: "HealthTech, Clinical, Regulatory", active: true },
    { id: "u-m2", name: "Anita Rao", email: "anita@mentor.example.in", phone: "9000000003", role: "mentor", designation: "Venture Partner", expertise: "Fundraising, Valuation", active: true },
    { id: "u-m3", name: "Dr. K. Pugalendhi", email: "pugalendhi@mentor.example.in", phone: "", role: "mentor", designation: "Ex-VP Product", expertise: "Product & Strategy, Product-market fit, Roadmaps", active: true },
    { id: "u-m4", name: "Imran Sheikh", email: "imran@mentor.example.in", phone: "", role: "mentor", designation: "Patent Attorney", expertise: "Legal / IP, Patents, Contracts, Compliance", active: true },
    { id: "u-m5", name: "Divya Menon", email: "divya@mentor.example.in", phone: "", role: "mentor", designation: "Growth Advisor", expertise: "Marketing & Sales, GTM, Pricing", active: true },
    { id: "u-m6", name: "Rahul Verma", email: "rahul@mentor.example.in", phone: "", role: "mentor", designation: "Research Scientist", expertise: "Deep-tech, R&D, Prototyping", active: true },
  ],
  startups: [careloop, greenleaf, voice],
  tickets: [
    {
      id: "t1", no: "TCK-1001", startupId: "s1", raisedBy: "Priya Raman", category: "Facility maintenance", subject: "AC not working in cabin 3", priority: "Normal", status: "In progress", created: "2026-11-18",
      messages: [
        { by: "Priya Raman", role: "startup", text: "AC in cabin 3 stopped working since morning.", at: "2026-11-18 10:12" },
        { by: "Lakshmi", role: "admin", text: "Raised with estate team. Technician visiting tomorrow.", at: "2026-11-18 12:40" },
      ],
    },
    {
      id: "t2", no: "TCK-1002", startupId: "s2", raisedBy: "Karthik N", category: "Billing", subject: "GST number missing on invoice", priority: "Low", status: "Open", created: "2026-11-21",
      messages: [{ by: "Karthik N", role: "startup", text: "Please add our GSTIN to the Nov invoice.", at: "2026-11-21 09:30" }],
    },
  ],
  requests: [
    { id: "q1", name: "Dr. Ravi Kumar", email: "ravi@example.com", phone: "9811122233", startupName: "OrthoPrint", idea: "3D-printed patient-specific orthopaedic implants.", stage: "Prototype", via: "Email", receivedOn: "2026-11-20", status: "New", note: "" },
    { id: "q2", name: "Sneha P", email: "sneha@example.com", phone: "9811122244", startupName: "FitMind", idea: "Sports science app for injury prevention in athletes.", stage: "Idea", via: "Google Form", receivedOn: "2026-11-15", status: "In review", note: "Pitch on 2 Dec" },
  ],
  notices: [
    { id: "n1", title: "Demo Day 2027 – registrations open", body: "Startups wanting to pitch on 15 Jan 2027 must register by 20 Dec.", date: "2026-11-20" },
    { id: "n2", title: "Q4 progress report due", body: "Submit your Q4 2026 progress report by 10 Jan 2027.", date: "2026-11-15" },
  ],
  audit: [{ at: "2026-11-20 10:00", by: "Lakshmi", action: "Logged onboarding request from OrthoPrint" }],
  facilities: SEED_SPACES.filter((f) => f.bookable).map((f) => f.name),
  blocks: [
    { id: "bl1", facility: "Board Room", date: "2026-12-04", slot: "Full day", kind: "External event", reason: "SRIHER research council meeting" },
    { id: "bl2", facility: "Instrument Facility (wet lab)", date: "2026-12-01", slot: "Full day", kind: "Maintenance", reason: "Annual freezer servicing" },
  ],
  channels: [
    { id: "ch-cohort", name: "Cohort 2026-A", desc: "All startups in the 2026-A cohort and the SRIIF team.", kind: "group", members: ["s1", "s2", "s3"], createdBy: "Lakshmi", createdAt: "2026-11-01", pinned: [] },
    { id: "ch-news", name: "SRIIF Announcements", desc: "Official updates from SRIIF. Only SRIIF can post here.", kind: "announcement", members: ["s1", "s2", "s3"], createdBy: "Lakshmi", createdAt: "2026-11-01", pinned: [] },
  ],
  messages: [
    { id: "msg1", startupId: "s1", by: "Lakshmi", role: "admin", text: "Hi Priya, please share the signed hospital pilot MoU when ready so we can add it to your records.", at: "2026-11-21 11:05", read: true },
    { id: "msg2", startupId: "s1", by: "Priya Raman", role: "startup", text: "Sure, the legal team is reviewing it. Expect it by next Friday.", at: "2026-11-21 15:40", read: true },
    { id: "msg3", startupId: "s1", by: "Lakshmi", role: "admin", text: "Thanks. Also, your Demo Day slot is confirmed for 15 Jan.", at: "2026-11-24 10:12", read: false },
    { id: "msg4", startupId: "s2", by: "Karthik N", role: "startup", text: "Can we use the event hall for a farmer workshop in January?", at: "2026-11-25 09:20", read: false },
  ],
  inquiries: [
    { id: "iq1", kind: "Contact", type: "Corporate partnership", name: "Ramesh K", email: "ramesh@medcorp.example.com", phone: "", org: "MedCorp India", message: "We would like to run a diagnostics innovation challenge with SRIIF startups.", at: "2026-11-23 16:02", status: "New" },
    { id: "iq2", kind: "Join Us", type: "Mentor", name: "Dr. Farah Ali", email: "farah@example.com", phone: "", org: "Independent", message: "20 years in medical device regulation. Happy to mentor on CDSCO pathways.", at: "2026-11-19 12:30", status: "Replied" },
  ],
  cms,
};
