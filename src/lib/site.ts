// Public website content. Copied from the Flutter prototype (lib/config.dart)
// and the SRIIF website sheet (SRIIF_website_VR_AT.xlsx, "Home").

/** Base path when hosted under a sub-path (GitHub Pages: /sriif-web). */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** Prefix a file in /public with the base path (next/image and <video> do not add it). */
export const asset = (p: string) => (BASE && p.startsWith(BASE + "/") ? p : `${BASE}${p}`);

export const brand = {
  name: "SRIIF",
  fullName: "Sri Ramachandra Innovation Incubation Foundation",
  since: "Since 2022",
  tagline: "Where bold ideas become",
  subTagline:
    "Workspace, mentors, funding access and a community of founders – all in one place.",
  email: "events.sriic@gmail.com",
  phone: "+91 9344841820",
  address:
    "SRIIF, Dental Basement, Sri Ramachandra Institute of Higher Education and Research, Porur, Chennai – 600116",
  demoOtp: "123456",
};

// External links from the Excel sheet.
export const links = {
  aboutSriic: "https://sriramachandra.edu/sriher-research/about-sriic/",
  applyForm: "https://forms.gle/yMetAavL7EHAC9wH6",
  regulatoryForm: "https://forms.gle/TwVTDxqXuz9Rrr618",
  mentorForm: "https://forms.gle/3DCJBcpyzZ1iZeFY9",
  eventsRef: "https://www.venturecenter.co.in/events",
};

export type NavLink = { label: string; href: string; children?: { label: string; href: string }[] };

// Top navigation (institutional layout: About, Programs, Facilities, Events, Media, Contact).
export const nav: NavLink[] = [
  { label: "Home", href: "/" },
  {
    label: "About Us",
    href: "/about",
    children: [
      { label: "About SRIIF", href: "/about" },
      { label: "Our team", href: "/about/team" },
      { label: "Board & advisors", href: "/about/board" },
      { label: "Partners", href: "/services/partners" },
      { label: "Portfolio startups", href: "/startups" },
      { label: "Mentor network", href: "/services/mentors" },
    ],
  },
  {
    label: "Programs",
    href: "/incubation",
  },
  {
    label: "Facilities",
    href: "/facilities",
  },
  {
    label: "Events & Media",
    href: "/events",
    children: [
      { label: "Events & calendar", href: "/events" },
      { label: "Media & gallery", href: "/media" },
    ],
  },
  { label: "Join Us", href: "/join" },
  { label: "Contact Us", href: "/contact" },
];

export const about = {
  intro:
    "SRIIF is the startup incubation centre of the university. We help students, faculty, alumni and outside founders turn ideas into sustainable ventures through space, mentoring, funding access and a strong peer community.",
  vision: "To be a leading university incubator that turns research and ideas into impactful ventures.",
  mission:
    "Provide space, mentoring, funding access and networks so founders can build sustainable startups.",
  governance:
    "An advisory board of academicians, industry leaders and investors guides us; the program team runs day-to-day operations.",
  points: [
    "Industry-grade co-working spaces and labs",
    "Structured mentoring from 100+ experts",
    "Access to grants, angel networks and VCs",
    "Compliance, legal and IP support",
  ],
  sectors:
    "Healthcare (devices, diagnostics, drug discovery, AI/ML, digital health, vaccines, AMR, One Health), assistive technology, sports science, climate change and sustainability.",
  recognition: ["Supported under BIRAC BioNEST", "Recognised by Startup TN"],
};

export const why = [
  { title: "Mentors", desc: "A panel of founders, investors and domain experts matched to your stage." },
  { title: "Money", desc: "Seed grants, angel introductions and investor connects." },
  { title: "Market", desc: "Pilots and introductions to corporate and government buyers." },
  { title: "Space", desc: "Desks, cabins, labs and meeting rooms with 24x7 access." },
  { title: "Talent", desc: "Interns, student teams and faculty experts from the campus." },
  { title: "Compliance", desc: "Help with incorporation, GST, DPIIT recognition, legal and IP." },
];

export type Program = {
  slug: string;
  title: string;
  duration: string;
  desc: string;
  img: string;
  stage: string;
  bullets: string[];
  eligibility: string[];
  deliverables: string[];
};

export const programs: Program[] = [
  {
    slug: "pre-incubation",
    title: "Pre-Incubation",
    duration: "3 months",
    desc: "Validate the idea, build a first prototype and shape the business model before you commit to full incubation.",
    img: `${BASE}/img/preincubation-india.jpg`,
    stage: "Idea stage",
    bullets: ["Idea validation workshops", "Prototype development support", "Business model structuring", "Mentor reviews"],
    eligibility: ["Students, faculty, alumni or outside founders", "An idea or early prototype (TRL 1–3)", "Company registration not needed yet"],
    deliverables: ["Validated problem statement", "Working prototype or proof of concept", "Business model canvas and pitch deck", "Go / no-go review for Incubation"],
  },
  {
    slug: "incubation",
    title: "Incubation",
    duration: "6 months",
    desc: "A seat on campus, lab infrastructure and intensive commercialization support while you build and launch.",
    img: `${BASE}/img/incubation-india.jpg`,
    stage: "Prototype to revenue",
    bullets: ["Dedicated seat or cabin", "Lab, instrument and hospital access", "Commercialization, legal, IP and GST support", "Investor demo days"],
    eligibility: ["Registered startup (Pvt Ltd or LLP)", "Working prototype (TRL 4 or above)", "At least one full-time founder on campus"],
    deliverables: ["Pilot or first paying customers", "IP filing plan and regulatory pathway", "Quarterly progress reviews with SRIIF", "Investor-ready pitch at Demo Day"],
  },
];

export const journey = [
  { title: "Request", tag: "Step 1", desc: "Email SRIIF or fill the application form with your idea." },
  { title: "Screen", tag: "Step 2", desc: "Our team reviews and meets you." },
  { title: "Pitch", tag: "Step 3", desc: "Present to the selection panel." },
  { title: "Onboard", tag: "Step 4", desc: "SRIIF admin onboards your team and creates your portal login." },
  { title: "Build", tag: "Incubate", desc: "Use seats, labs and mentors; report progress in the portal." },
];

export const facilities = [
  { title: "Co-working Space", tag: "Co-working", desc: "Desks, cabins and cubicles with internet access.", img: `${BASE}/img/cowork1.webp` },
  { title: "Instrument Facility", tag: "Wet lab", desc: "RT-PCR, -80 °C freezers and tools.", img: `${BASE}/img/lab.webp` },
  { title: "Board Room", tag: "Meetings", desc: "Bookable rooms with video-conferencing.", img: `${BASE}/img/cowork.webp` },
  { title: "Hospital access", tag: "On request", desc: "1200-bed tertiary hospital; shared analytical instruments billed by usage.", img: `${BASE}/img/hospital.webp` },
  { title: "Clinical", tag: "Testing lab", desc: "CDSCO-approved clinical trial facility for testing and trials.", img: `${BASE}/img/clinical.webp` },
  { title: "Instrumentation lab", tag: "Shared", desc: "Instrumentation lab and GLP-accredited small animal facility.", img: `${BASE}/img/instrument.webp` },
];

/** Partners with public evidence of working with SRIIF (Nov 2026). img = real photo, logo = official mark. */
export const partners: { title: string; tag: string; desc: string; url: string; img: string; logo?: string }[] = [
  { title: "BIRAC BioNEST", tag: "Government · Funding", desc: "SRIIF is a BIRAC BioNEST bio-incubator, Department of Biotechnology, Government of India.", url: "https://birac.nic.in", img: `${BASE}/img/sriher/lab-01.webp`, logo: `${BASE}/img/logos/birac.png` },
  { title: "StartupTN", tag: "Government · Ecosystem", desc: "Tamil Nadu startup mission. SRIIF co-hosted the Incubators Ecosystem Enablers meet with StartupTN.", url: "https://startuptn.in", img: `${BASE}/img/sriher/about-02.webp`, logo: `${BASE}/img/logos/startuptn.png` },
  { title: "Sri Ramachandra (SRIHER)", tag: "Host institution", desc: "Hospital, clinical trials facility, GLP animal facility and labs across twelve faculties.", url: "https://sriramachandra.edu", img: `${BASE}/img/sriher/hospital-03.webp`, logo: `${BASE}/img/logos/sriher.png` },
  { title: "C-CAMP", tag: "Ecosystem · Tech transfer", desc: "Co-hosted a Technology Transfer Awareness Programme at SRIHER with SRIIF.", url: "https://www.ccamp.res.in", img: `${BASE}/img/sriher/event-03.webp` },
  { title: "Inger Therapeutics", tag: "Industry · Incubatee", desc: "Suprabody ligand discovery startup; co-hosts SRIIF's hands-on HPLC workshop.", url: "", img: `${BASE}/img/sriher/lab-02.webp` },
  { title: "Startup India & DST NIDHI", tag: "Government · Schemes", desc: "Seed Fund, NIDHI EIR and NIDHI PRAYAS: schemes SRIIF helps founders apply to.", url: "https://www.startupindia.gov.in", img: `${BASE}/img/stock/fund-gov.webp`, logo: `${BASE}/img/logos/startup-india.png` },
];

/** Real SRIIF/SRIHER campus & session photos per partnered service. */
export const partneredServices = [
  { title: "Legal & IP", img: `${BASE}/img/sriher/lab-05.webp`, desc: "Patent filing, trademarks, contracts and compliance through empanelled firms." },
  { title: "Accounting & GST", img: `${BASE}/img/sriher/lab-09.webp`, desc: "Bookkeeping, GST filing and ROC compliance at incubatee rates." },
  { title: "Regulatory Connect", img: `${BASE}/img/sriher/hospital-02.webp`, desc: "CDSCO, ethics committee and biosafety guidance for health products." },
  { title: "Cloud & software credits", img: `${BASE}/img/sriher/lab-06.webp`, desc: "Cloud credits and discounted tools from partner companies." },
  { title: "Clinical samples & data", img: `${BASE}/img/sriher/lab-02.webp`, desc: "Access to clinical samples and data under institute approvals." },
  { title: "Pharma consultants", img: `${BASE}/img/sriher/lab-03.webp`, desc: "Advice from pharma and medtech industry consultants." },
];

export const team = [
  { name: "Dr. Vidya Ramkumar", role: "Faculty Incharge", desc: "Leads the incubation centre.", img: `${BASE}/img/vidya.webp` },
  { name: "Mr. Ganesh Saravanan", role: "Manager", desc: "Manages the incubation centre.", img: "" },
  { name: "Mr. S. Venkat", role: "Head – Mentor Network", desc: "Connects startups with domain mentors.", img: "" },
  { name: "Ms. P. Harish", role: "Community Lead", desc: "Events, founder meetups and outreach.", img: "" },
];

/** Focus sectors, from SRIIC's page on sriramachandra.edu (Nov 2026). */
export const focusSectors = [
  { title: "Healthcare", img: `${BASE}/img/sriher/hospital-03.webp`, items: ["Medical devices", "Diagnostic kits", "Drug discovery", "AI & ML in healthcare", "Digital health", "Vaccines & therapeutics", "AMR", "One Health"] },
  { title: "Assistive technology", img: `${BASE}/img/sriher/event-06.webp`, items: ["Mobility & independence", "Sensory aids", "Communication & interaction", "Education & assessment"] },
  { title: "Sports science", img: `${BASE}/img/herohome.webp`, items: ["Sports devices", "Wearables", "Sports nutrition", "Sports psychology", "Sports medicine"] },
  { title: "Climate & sustainability", img: `${BASE}/img/stock/sector-climate.webp`, items: ["Air, water & soil quality", "Energy", "Carbon management", "Food & agriculture", "Waste management"] },
];

/** Grants and schemes SRIIF has helped startups apply to. */
export const schemes = ["NIDHI EIR", "NIDHI PRAYAS", "BIRAC", "Startup India Seed Fund", "TANSEED", "TANFUND", "EDII"];

export const funding = [
  { title: "Seed grants", desc: "Early grants for proof of concept through BIRAC BioNEST and Startup TN schemes." },
  { title: "Angel & VC connects", desc: "Introductions to angel networks and seed funds at Demo Days and Investor Connect." },
  { title: "Government schemes desk", desc: "Help applying to DPIIT, Startup TN, BIRAC and DST programmes." },
  { title: "CSR & grants", desc: "CSR-funded challenges and grants for healthcare and sustainability ventures." },
];

export const faqCategories = ["Applications & timelines", "Cohort selection", "Fees & equity", "IP policy", "Facility access"] as const;

export const faqs: { cat: (typeof faqCategories)[number]; q: string; a: string }[] = [
  { cat: "Applications & timelines", q: "Who can apply?", a: "Students, faculty, alumni and outside founders with a scalable idea." },
  { cat: "Applications & timelines", q: "How do I join SRIIF?", a: "Email SRIIF or fill the application form. If selected, the SRIIF admin onboards your team and creates your portal login. There is no self sign-up." },
  { cat: "Applications & timelines", q: "When are applications open?", a: "Requests are accepted all year. Cohorts start in January and July; check the pop-up and Events page for the current deadline." },
  { cat: "Applications & timelines", q: "How long is each program?", a: "Pre-Incubation runs for 3 months and Incubation for 6 months. Extensions are decided at the progress review." },
  { cat: "Cohort selection", q: "How are startups selected?", a: "The SRIIF team screens each request, meets the founders and invites shortlisted teams to pitch to a selection panel." },
  { cat: "Cohort selection", q: "What does the panel look for?", a: "A clear problem, a capable team, feasibility of the technology, market potential and fit with SRIIF focus sectors." },
  { cat: "Cohort selection", q: "Which track should I choose?", a: "Pre-Incubation for ideas and early prototypes; Incubation for registered startups ready to build, pilot and sell with a seat and labs on campus. The panel can suggest a different track." },
  { cat: "Fees & equity", q: "How is rent charged?", a: "Seats are billed monthly, with GST and the instrument usage tariff added. Invoices and receipts are available in the startup portal." },
  { cat: "Fees & equity", q: "Do you take equity?", a: "Terms are shared during onboarding; SRIIF management defines them." },
  { cat: "IP policy", q: "Who owns the IP I build at SRIIF?", a: "IP terms are part of the incubation agreement shared during onboarding. Founders get support for patent and trademark filing through partnered legal firms." },
  { cat: "IP policy", q: "Can faculty and students take institute IP into a startup?", a: "This follows the SRIHER IP and technology transfer policy. The SRIIF team guides you through the approval and licensing process." },
  { cat: "Facility access", q: "Can I use the labs without a seat?", a: "Yes. Instruments are available on a pay-per-use basis. Incubated startups book labs and meeting rooms from the portal." },
  { cat: "Facility access", q: "How do I book facilities?", a: "Incubated startups book rooms, labs and seats from the portal. SRIIF approves each booking and usage is added to the monthly invoice." },
];

export const maps = {
  query: "Sri Ramachandra Institute of Higher Education and Research, Porur, Chennai",
  embed: "https://www.google.com/maps?q=Sri+Ramachandra+Institute+of+Higher+Education+and+Research+Porur+Chennai&output=embed",
  open: "https://www.google.com/maps/search/?api=1&query=Sri+Ramachandra+Institute+of+Higher+Education+and+Research+Porur+Chennai",
  directions: "https://www.google.com/maps/dir/?api=1&destination=Sri+Ramachandra+Institute+of+Higher+Education+and+Research+Porur+Chennai",
};
