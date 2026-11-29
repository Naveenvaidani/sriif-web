import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { LinkButton } from "@/components/ui";
import { Container, SectionHead } from "@/components/site-chrome";
import { asset, funding } from "@/lib/site";

/** Photo per funding card. */
const FUND_ART = [
  { img: "/img/sriher/about-02.webp", alt: "SRIIF at the Tamil Nadu Startup Incubators Summit" },
  { img: "/img/sriher/event-05.webp", alt: "Founders and investors at SRIIF Innovations Demo Day" },
  { img: "/img/stock/fund-gov.webp", alt: "Incubation manager reviewing a grant application with two founders" },
  { img: "/img/sriher/event-04.webp", alt: "SRIIF founders at an ecosystem session" },
];

const SCHEMES = [
  { name: "DST NIDHI", by: "NIDHI EIR · NIDHI PRAYAS", logo: "/img/logos/nidhi.jpg" },
  { name: "BIRAC", by: "BioNEST · Dept. of Biotechnology", logo: "/img/logos/birac.png" },
  { name: "Startup India", by: "Seed Fund Scheme · DPIIT", logo: "/img/logos/startup-india.png" },
  { name: "StartupTN", by: "TANSEED · TANFUND", logo: "/img/logos/startuptn.png" },
  { name: "EDII-TN", by: "Entrepreneurship Development & Innovation Institute, Govt. of Tamil Nadu", logo: "/img/logos/edii.png" },
];

/** Funding support: photo cards and schemes. Used on Programs and /funding. */
export function FundingBlock() {
  return (
      <Container>
        <SectionHead label="Support" title="How we help you raise" sub="SRIIF connects incubated startups to grants and investors. Investors meet startups through SRIIF events, not through the portal." />
        <div className="grid gap-6 md:grid-cols-2">
          {funding.map((f, i) => (
            <article key={f.title} className="rv-up group overflow-hidden rounded-[2rem] bg-white shadow-sm ring-1 ring-slate-200 transition duration-500 hover:-translate-y-1.5 hover:shadow-2xl">
              <div className="relative h-56 overflow-hidden">
                <Image src={asset(FUND_ART[i].img)} alt={FUND_ART[i].alt} fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-brand-dark/80 via-brand-dark/10 to-transparent" />
                <h3 className="display absolute bottom-4 left-6 text-3xl text-white">{f.title}</h3>
              </div>
              <p className="p-6 text-slate-700">{f.desc}</p>
            </article>
          ))}
        </div>
        <div className="mt-12 overflow-hidden rounded-[2rem] bg-gradient-to-br from-lilac via-sky to-mint py-10">
          <div className="px-6 md:px-10">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet">Schemes</p>
            <p className="display mt-2 text-2xl text-brand-dark md:text-3xl">Schemes our startups have applied to with SRIIF&apos;s help</p>
          </div>
          <div className="marquee group relative mt-8 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
            <ul className="marquee-track flex w-max gap-5 group-hover:[animation-play-state:paused]" style={{ animationDuration: "70s" }}>
              {[...SCHEMES, ...SCHEMES].map((x, k) => (
                <li key={x.name + k} aria-hidden={k >= SCHEMES.length} className="flex w-72 shrink-0 items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-white transition hover:-translate-y-1 hover:shadow-lg">
                  <span className="relative grid h-14 w-20 shrink-0 place-items-center">
                    {x.logo ? <Image src={asset(x.logo)} alt="" fill sizes="80px" className="object-contain" /> : <span className="display grid size-14 place-items-center rounded-xl bg-gradient-to-br from-violet to-teal text-lg text-white">{x.name.slice(0, 4)}</span>}
                  </span>
                  <span className="min-w-0"><span className="block font-semibold text-brand-dark">{x.name}</span><span className="block text-xs text-slate-500">{x.by}</span></span>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 px-6 md:px-10">
            <p className="max-w-2xl text-sm text-slate-700">We also arrange introductions to angel investors, venture capital funds and crowdfunding platforms, with pitch slots at our events.</p>
            <LinkButton href="/schemes" variant="primary">Explore schemes and how to apply<ArrowRight size={16} aria-hidden /></LinkButton>
          </div>
        </div>
      </Container>
  );
}
