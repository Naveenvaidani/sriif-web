/** Page-specific FAQs, written from the official SRIIC/SRIHER pages and SRIIF's LinkedIn (see docs/sriher/README.md). */
export type QA = { q: string; a: string };

export const PAGE_FAQS: Record<string, { title: string; items: QA[] }> = {
  about: {
    title: "About SRIIF",
    items: [
      { q: "What is SRIIF?", a: "Sri Ramachandra Innovation Incubation Foundation is the startup incubator of Sri Ramachandra Institute of Higher Education and Research (SRIHER), Porur, Chennai. It was earlier called Sri Ramachandra Innovation Incubation Centre (SRIIC)." },
      { q: "Is SRIIF supported by the government?", a: "Yes. SRIIF is a BIRAC BioNEST bio-incubator (Department of Biotechnology) and is supported by StartupTN, the Tamil Nadu startup mission." },
      { q: "What makes SRIIF different?", a: "It is a hospital-based bio-incubator: startups work next to a tertiary care hospital, a clinical trials facility and research labs on one campus." },
      { q: "Which sectors does SRIIF focus on?", a: "Healthcare (devices, diagnostics, drug discovery, AI/ML, digital health, vaccines and therapeutics, AMR, One Health), assistive technology, sports science, and climate change and sustainability." },
      { q: "What has SRIIF achieved so far?", a: "70+ entrepreneurs supported, ₹20 Cr+ raised by its startups, 10+ patents filed, and 85% of startups still active; 55% have at least one woman founder." },
    ],
  },
  facilities: {
    title: "Facilities",
    items: [
      { q: "Which facilities can an incubated startup use?", a: "Co-working office and lab space with Wi-Fi, the instrumentation lab, library access, and on request the GLP animal facility, the clinical trials facility and the NABL-accredited central laboratory." },
      { q: "How do I book a lab instrument or meeting room?", a: "Incubated startups book from the SRIIF startup portal. Instrument use is billed by usage." },
      { q: "Can my startup run a clinical study or pilot at the hospital?", a: "Yes, with the needed approvals. SRIHER has a CDSCO-approved, DCGI-audited clinical trials facility and institutional ethics committees. Use the Regulatory Connect form to start." },
      { q: "Is there an animal facility for preclinical work?", a: "Yes. CEFTE is an OECD GLP-certified animal facility for toxicology and pharmacology studies." },
      { q: "Which committees review research on campus?", a: "IEC (ethics), IBSC (biosafety), IAEC (animal ethics) and the stem-cell committee." },
      { q: "How are facilities charged?", a: "Seats and lab use are billed monthly with 18% GST. Rates are shared during onboarding." },
    ],
  },
  events: {
    title: "Events",
    items: [
      { q: "Who can attend SRIIF events?", a: "Most workshops and sessions are open to students, researchers, faculty and founders. Each event page says who it is for and how to register." },
      { q: "How do I register for an event?", a: "Open the event and use its registration link. For the HPLC workshop on 11 December 2026, register through the link on the event page." },
      { q: "What is SVDP?", a: "The Student Venture Development Programme is a one-year programme for student teams. SVDP 2.0 started on 3 October 2026 with 28 teams selected from Ideathon 2.0." },
      { q: "What is the Ignite Grant?", a: "The Sri Ramachandra Ignite Grant goes to the top three teams of the Ideathon." },
      { q: "Can I get a certificate?", a: "Certificates depend on the event. The event details say if one is given." },
    ],
  },
  startups: {
    title: "Startups",
    items: [
      { q: "Which startups are incubated at SRIIF?", a: "Startups include Inger Therapeutics, Vakminay, Asphear Technologies & Services and H.E.A. Research, across biotech, healthtech and assistive technology." },
      { q: "How can my startup be listed here?", a: "Startups incubated at SRIIF are listed once onboarded. Apply through the Programs page." },
      { q: "Can I partner with or invest in a startup listed here?", a: "Yes. Use the Join Us page as an investor or mentor, or meet startups at Demo Day and Investor Connect." },
    ],
  },
  join: {
    title: "Joining as a mentor or investor",
    items: [
      { q: "Who can become a mentor?", a: "Clinicians, scientists, industry experts and founders who can give time to 1:1 sessions and reviews with startups." },
      { q: "Do mentors or investors get a portal login?", a: "No. Mentors and investors work with SRIIF directly. Only startups and SRIIF admins have portal logins." },
      { q: "How do investors meet SRIIF startups?", a: "At Demo Day and Investor Connect events, and through introductions by the SRIIF team." },
      { q: "What happens after I express interest?", a: "The SRIIF team reviews your request and contacts you by email to discuss the next steps." },
    ],
  },
  contact: {
    title: "Contacting SRIIF",
    items: [
      { q: "Where is SRIIF?", a: "SRIIF, Dental Basement, Sri Ramachandra Institute of Higher Education and Research, No.1 Ramachandra Nagar, Porur, Chennai 600116." },
      { q: "How soon will I get a reply?", a: "The team replies within two working days. Your message goes to the right desk based on the inquiry type you choose." },
      { q: "Can I visit without an appointment?", a: "You can walk in on a weekday, but booking a time by email or phone makes sure the right person is available." },
      { q: "How do I apply for incubation?", a: "Use the application form on the Programs page. Applications for the 2026 programme close on 10 December 2026." },
    ],
  },
  schemes: {
    title: "Government schemes",
    items: [
      { q: "Does SRIIF give grants directly?", a: "SRIIF helps incubated startups apply to government schemes such as NIDHI, BIRAC, Startup India Seed Fund, TANSEED and EDII-TN, and is a BIRAC BioNEST incubator." },
      { q: "Which scheme should I apply to first?", a: "It depends on your stage. Ideas and prototypes usually fit NIDHI-PRAYAS, BIRAC BIG or TANSEED; registered startups moving to market fit the Startup India Seed Fund. Ask the SRIIF schemes desk." },
      { q: "Do I need DPIIT recognition?", a: "For the Startup India Seed Fund, yes. Many state schemes also ask for it. Registering on the Startup India portal is free." },
      { q: "Can SRIIF review my proposal?", a: "Yes. Incubated startups can ask SRIIF to review proposals, pitch decks and documents before they submit." },
    ],
  },
};
