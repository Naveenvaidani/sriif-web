import Image from "next/image";
import { PageFaq } from "@/components/page-faq";
import { CampusStrip, CtaBlock, EquipmentBlock, FacilitiesBlock, ServicesBlock } from "@/components/sections";
import { Container, PageHero, SectionHead } from "@/components/site-chrome";
import { SectionTabs } from "@/components/section-tabs";
import { LinkButton } from "@/components/ui";
import { asset, links } from "@/lib/site";

export const metadata = { title: "Facilities" };

const TABS = [
  ["spaces", "Spaces"],
  ["coworking", "Co-working"],
  ["labs", "Labs & hospital"],
  ["equipment", "Equipment"],
  ["services", "Partnered services"],
] as const;

const seats = [
  ["Hot desk", "Any free desk, day access"],
  ["Dedicated desk", "Your own desk, 24x7 access"],
  ["Cabin", "Private cabin for 4–6 people"],
];

const support = [
  { title: "Instrumentation lab", tag: "Shared", desc: "Shared analytical instruments, billed by usage.", img: "/img/sriher/lab-04.webp" },
  { title: "GLP animal facility", tag: "OECD GLP", desc: "OECD GLP-certified CEFTE for toxicology and pharmacology.", img: "/img/sriher/lab-10.webp" },
  { title: "Clinical trials facility", tag: "CDSCO", desc: "CDSCO-approved, DCGI-audited; ICH-GCP studies and device testing.", img: "/img/sriher/hospital-02.webp" },
  { title: "NABL central laboratory", tag: "NABL", desc: "Biochemistry, pathology, microbiology, histopathology and genetics.", img: "/img/sriher/lab-02.webp" },
  { title: "Ethics & biosafety", tag: "Committees", desc: "IEC, IBSC, IAEC and stem-cell committees on campus.", img: "/img/stock/sector-healthcare.webp" },
  { title: "Tertiary care hospital", tag: "Pilots", desc: "ICUs, operating theatres and a large outpatient base for pilots.", img: "/img/sriher/hospital-04.webp" },
];

/** All facilities on one page; the sticky tabs jump to each part. */
export default function Facilities() {
  return (
    <>
      <PageHero eyebrow="Facilities" title="Labs, hospital access and co-working on one campus" sub="Everything an incubated startup can use at SRIHER: spaces, labs, instruments and partnered services. Incubated startups book from their portal." img="/img/stock/incubation.webp">
        <LinkButton href={links.regulatoryForm} external variant="accent">Regulatory Connect form</LinkButton>
      </PageHero>
      <SectionTabs tabs={TABS} />

      <div id="spaces" className="scroll-mt-32"><FacilitiesBlock all /></div>

      <section id="coworking" className="scroll-mt-32 bg-[#f4f7fc]">
        <Container className="grid items-center gap-10 md:grid-cols-2">
          <div className="rv-left relative aspect-[4/3] overflow-hidden rounded-[2rem] shadow-xl">
            <Image src={asset("/img/sriher/lab-06.webp")} alt="Co-working cubicles at SRIIF" fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover" />
          </div>
          <div>
            <SectionHead label="Co-working" title="Co-working on the SRIHER campus" sub="Desks, cabins and bookable meeting rooms with internet and video-conferencing." />
            <div className="grid gap-3">
              {seats.map(([t, d]) => <div key={t} className="rv-up rounded-2xl bg-white p-4 shadow-sm"><p className="font-semibold text-brand-dark">{t}</p><p className="text-sm text-slate-600">{d}</p></div>)}
            </div>
            <p className="mt-3 text-xs text-slate-500">Seats are billed monthly with 18% GST. Rates are shared during onboarding.</p>
          </div>
        </Container>
      </section>

      <section id="labs" className="scroll-mt-32">
        <Container>
          <SectionHead label="Labs & hospital" title="Research-grade labs and clinical access" sub="Institutional support available to SRIIF startups through SRIHER." />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {support.map((x, i) => (
              <article key={x.title} className={`rv-up group overflow-hidden rounded-[1.75rem] shadow-sm ring-1 ring-black/5 transition duration-500 hover:-translate-y-1.5 hover:shadow-2xl ${["bg-lilac", "bg-mint", "bg-peach", "bg-sky", "bg-rose", "bg-butter"][i]}`} style={{ animationDelay: `${i * 60}ms` }}>
                <div className="relative aspect-[16/10] overflow-hidden">
                  <Image src={asset(x.img)} alt={x.title} fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="object-cover transition duration-700 group-hover:scale-110" />
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-dark/50 to-transparent" />
                  <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-dark">{x.tag}</span>
                  <span className="display absolute bottom-3 right-4 text-4xl text-white/80">{String(i + 1).padStart(2, "0")}</span>
                </div>
                <div className="p-6">
                  <h3 className="display text-xl text-brand-dark">{x.title}</h3>
                  <p className="mt-2 text-sm text-slate-700">{x.desc}</p>
                </div>
              </article>
            ))}
          </div>
        </Container>
      </section>

      <CampusStrip />
      <EquipmentBlock />
      <div id="services" className="scroll-mt-32"><ServicesBlock /></div>
      <PageFaq page="facilities" theme="teal" />
      <CtaBlock title="Labs, clinicians and a desk, ready when you are" sub="Incubated startups book seats, instruments and meeting rooms from their portal. Apply to get access." label2="Ask about a facility" href2="/contact" />
    </>
  );
}
