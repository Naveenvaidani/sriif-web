/** Government schemes SRIIF helps founders apply to. Amounts and rules change: the page tells founders to confirm on the official site. */
export type Scheme = {
  id: string;
  name: string;
  org: string;
  logo: string;
  url: string;
  tagline: string;
  about: string;
  offers: string[];
  who: string[];
  steps: string[];
};

export const SCHEMES: Scheme[] = [
  {
    id: "nidhi",
    name: "DST NIDHI: EIR and PRAYAS",
    org: "Department of Science & Technology, Government of India",
    logo: "/img/logos/nidhi.jpg",
    url: "https://nidhi.dst.gov.in",
    tagline: "Fellowship and prototype grants for very early founders.",
    about: "NIDHI (National Initiative for Developing and Harnessing Innovations) is DST's programme for turning ideas into startups. Two parts matter most for early founders: NIDHI-EIR, a fellowship that lets a graduate work full-time on a startup idea, and NIDHI-PRAYAS, a grant to build a first prototype.",
    offers: ["NIDHI-EIR: monthly fellowship while you work full-time on your venture", "NIDHI-PRAYAS: grant to turn an idea into a working prototype", "Access to the host incubator's labs, mentors and network"],
    who: ["Indian innovators and recent graduates with a technology idea", "Applied through a DST-supported incubator or PRAYAS centre", "EIR applicants must commit to working full-time on the venture"],
    steps: ["Check the current call on the NIDHI portal", "Talk to the SRIIF schemes desk about fit and timing", "Prepare a short proposal: problem, solution, prototype plan, budget", "Apply through the incubator or PRAYAS centre named in the call", "Pitch to the selection committee if shortlisted"],
  },
  {
    id: "birac",
    name: "BIRAC: BIG and BioNEST",
    org: "Biotechnology Industry Research Assistance Council, Dept. of Biotechnology",
    logo: "/img/logos/birac.png",
    url: "https://birac.nic.in",
    tagline: "Grants and incubation support for biotech and medtech ventures.",
    about: "BIRAC funds and supports biotechnology, medtech and life-science startups. The Biotechnology Ignition Grant (BIG) funds proof of concept for early ideas. SRIIF is a BIRAC BioNEST bio-incubator, so incubated startups get lab space and support under this programme.",
    offers: ["BIG: early-stage grant to establish proof of concept", "BioNEST incubation support at SRIIF", "Other BIRAC calls for later-stage product development"],
    who: ["Startups, companies and individual innovators in biotech, medtech, diagnostics and life sciences", "Applicants for BIG need a clear proof-of-concept plan", "Eligibility differs by call: read the call document"],
    steps: ["Watch the BIRAC website for open calls (BIG runs in rounds)", "Register on the BIRAC portal", "Prepare the proposal in the BIRAC format with milestones and budget", "Submit before the deadline; shortlisted applicants present to an expert panel", "Ask SRIIF to review your proposal before you submit"],
  },
  {
    id: "sisfs",
    name: "Startup India Seed Fund Scheme",
    org: "DPIIT, Ministry of Commerce & Industry, Government of India",
    logo: "/img/logos/startup-india.png",
    url: "https://seedfund.startupindia.gov.in",
    tagline: "Seed funding through incubators for proof of concept and market entry.",
    about: "The Startup India Seed Fund Scheme (SISFS) gives early-stage startups money for proof of concept, prototype development, product trials, market entry and commercialisation. Funds are given through selected incubators, which assess and support the startups they fund.",
    offers: ["Grant for proof of concept, prototype and product trials", "Convertible debentures or debt for market entry and scale-up", "Support from the incubator that selects you"],
    who: ["DPIIT-recognised startups", "Incorporated recently (check the age limit on the portal)", "Indian promoters must hold the required minimum share of the company"],
    steps: ["Get DPIIT recognition on the Startup India portal", "Create an account on the Seed Fund portal", "Fill the application and choose up to three incubators", "Upload your pitch deck and documents", "Pitch to the incubator's committee if shortlisted"],
  },
  {
    id: "startuptn",
    name: "StartupTN: TANSEED and TANFUND",
    org: "Tamil Nadu Startup and Innovation Mission, Government of Tamil Nadu",
    logo: "/img/logos/startuptn.png",
    url: "https://startuptn.in",
    tagline: "Seed grants and investor access for Tamil Nadu startups.",
    about: "StartupTN is Tamil Nadu's startup mission. TANSEED is its seed grant for early startups, given in cohorts. TANFUND is StartupTN's platform that connects startups with angel investors and venture funds.",
    offers: ["TANSEED: seed grant for early-stage startups, in cohorts", "TANFUND: introductions to investors through StartupTN", "Workshops, mentoring and events across Tamil Nadu"],
    who: ["Startups registered in Tamil Nadu", "DPIIT recognition and StartupTN registration are usually needed", "Check each TANSEED call for sector and stage rules"],
    steps: ["Register your startup on the StartupTN portal", "Watch for the next TANSEED call and read its rules", "Apply online with your pitch deck", "For investment, create your TANFUND profile on StartupTN", "SRIIF can help prepare your deck and application"],
  },
  {
    id: "edii",
    name: "EDII-TN",
    org: "Entrepreneurship Development and Innovation Institute, Government of Tamil Nadu",
    logo: "/img/logos/edii.png",
    url: "https://editn.in",
    tagline: "Entrepreneurship training and innovation support in Tamil Nadu.",
    about: "EDII-TN is the Tamil Nadu government's institute for entrepreneurship and innovation. It runs entrepreneurship training, student and faculty programmes, and innovation schemes such as the Innovation Voucher Programme.",
    offers: ["Entrepreneurship and skill training programmes", "Innovation Voucher Programme for innovators and startups", "Student innovation and campus programmes"],
    who: ["Students, faculty and first-time entrepreneurs", "Innovators and startups in Tamil Nadu", "Each programme has its own rules: read the notice"],
    steps: ["Check current programmes and calls on the EDII-TN website", "Register for the programme or call you want", "Submit the application with the documents asked for", "Attend the screening or training sessions", "Tell SRIIF so we can support your application"],
  },
];
