import Image from "next/image";
import { FocusAreasBlock, FocusTechBlock } from "@/components/focus";
import { PageFaq } from "@/components/page-faq";
import { AboutBlock, CtaBlock, ImpactBlock, TeamBlock } from "@/components/sections";
import { Container, PageHero, SectionHead } from "@/components/site-chrome";
import { LinkButton } from "@/components/ui";
import { about, focusSectors, links } from "@/lib/site";

export const metadata = { title: "About" };

export default function About() {
  return (
    <>
      <PageHero eyebrow="About SRIIF" title="A university incubator for healthcare and deep-tech founders" sub={about.intro} img="/img/sriif2.webp">
        <LinkButton href={links.aboutSriic} external variant="accent">About SRIIC on sriramachandra.edu</LinkButton>
      </PageHero>
      <AboutBlock />
      <FocusTechBlock />
      <FocusAreasBlock />
      <Container className="pt-0">
        <SectionHead label="Focus sectors" title="Four sectors in detail" />
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {focusSectors.map((f, i) => (
            <article key={f.title} className={`rv-up group overflow-hidden rounded-3xl ${["bg-lilac", "bg-mint", "bg-peach", "bg-sky"][i]}`}>
              <div className="relative h-44 overflow-hidden">
                <Image src={f.img} alt={`${f.title} innovation`} fill sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw" className="object-cover transition duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <p className="display absolute bottom-3 left-5 text-2xl text-white">{f.title}</p>
              </div>
              <ul className="flex flex-wrap gap-1.5 p-5">{f.items.map((x) => <li key={x} className="rounded-full bg-white/80 px-2.5 py-1 text-xs font-medium text-slate-700">{x}</li>)}</ul>
            </article>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl bg-surface p-5"><p className="font-semibold text-brand">Governance</p><p className="mt-1 text-sm text-slate-600">{about.governance}</p></div>
          <div className="rounded-xl bg-surface p-5"><p className="font-semibold text-brand">Recognition</p><ul className="mt-1 text-sm text-slate-600">{about.recognition.map((r) => <li key={r}>• {r}</li>)}</ul></div>
        </div>
      </Container>
      <ImpactBlock />
      <TeamBlock />
      <PageFaq page="about" theme="violet" />
      <CtaBlock title="Build your venture where research meets the hospital" sub="Join founders working beside clinicians, labs and mentors on the SRIHER campus." label2="Meet the team" href2="/about/team" />
    </>
  );
}
