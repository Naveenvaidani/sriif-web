import Image from "next/image";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { LinkButton } from "@/components/ui";
import { CtaBlock, FaqBlock, JourneyBlock } from "@/components/sections";
import { FundingBlock } from "@/components/funding-block";
import { Container, PageHero, SectionHead } from "@/components/site-chrome";
import { brand, links, programs } from "@/lib/site";
import { MailRequest } from "../apply/mail-request";

export const metadata = { title: "Programs" };

/** All programs on one page; sticky tabs jump to each part. Detail pages still exist for direct links. */
export default function Incubation() {
  return (
    <>
      <PageHero eyebrow="Programs & cohorts" title="Two ways to incubate with SRIIF" sub="Pre-Incubation (3 months) and Incubation (6 months). Each has clear eligibility, deliverables and a review at the end." img="/img/stock/fund-hero.webp" />
      {programs.map((p, i) => (
        <section key={p.slug} id={p.slug === "pre-incubation" ? "pre-incubation" : "incubation"} className={`scroll-mt-32 py-16 ${i % 2 ? "bg-[#f4f7fc]" : ""}`}>
          <Container className="grid items-start gap-10 py-0 lg:grid-cols-2">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] shadow-xl lg:sticky lg:top-32">
              <Image src={p.img} alt={p.title} fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
              <span className="absolute left-5 top-5 rounded-full bg-white px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-brand-dark">{p.duration} · {p.stage}</span>
            </div>
            <div>
              <SectionHead label={p.stage} title={p.title} sub={p.desc} />
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {([["What you get", p.bullets], ["Deliverables", p.deliverables], ["Eligibility", p.eligibility]] as const).map(([h, items], k) => (
                  <div key={h} className={`rv-up rounded-2xl p-5 ${k === 2 ? "bg-brand-dark text-white sm:col-span-2" : "h-full bg-white shadow-sm ring-1 ring-slate-200"}`}>
                    <h3 className={`display text-xl ${k === 2 ? "text-accent" : "text-brand-dark"}`}>{h}</h3>
                    <ul className="mt-3 grid gap-2">{items.map((b) => <li key={b} className="flex gap-2 text-sm"><CheckCircle2 size={18} className={`mt-0.5 shrink-0 ${k === 2 ? "text-accent" : "text-brand"}`} aria-hidden />{b}</li>)}</ul>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-sm text-slate-600">Seat and lab charges are billed monthly with GST. Equity terms, if any, are shared during onboarding. Program length: {p.duration}; extensions are decided at the progress review.</p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <LinkButton href="#apply" variant="accent">Apply for {p.title}<ArrowRight size={16} aria-hidden /></LinkButton>
                <LinkButton href="#faq" variant="outline" className="bg-white">Questions? See FAQs</LinkButton>
              </div>
            </div>
          </Container>
        </section>
      ))}

      <div id="journey" className="scroll-mt-32"><JourneyBlock /></div>

      <section id="funding" className="scroll-mt-32 bg-surface">
        <FundingBlock />
      </section>

      <section id="apply" className="scroll-mt-32 bg-brand-dark text-white">
        <Container className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-start">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Apply</p>
            <h2 className="display mt-2 text-4xl md:text-5xl">Applications close 10 December 2026</h2>
            <p className="mt-3 text-white/75">One application covers both tracks. The panel reviews every application and can suggest a different track. You can also email <b className="text-white">{brand.email}</b>.</p>
            <ol className="mt-8 grid gap-3">
              {["SRIIF reviews your application and replies by email.", "Screening call and pitch to the selection panel.", "If selected, you sign the incubation agreement.", "SRIIF admin adds your startup and team to the portal; each member gets a login."].map((t, i) => (
                <li key={t} className="flex gap-4 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-sm font-bold text-brand-dark">{i + 1}</span><span className="text-sm text-white/85">{t}</span></li>
              ))}
            </ol>
          </div>
          <div className="rounded-[2rem] bg-white p-6 text-brand-dark shadow-2xl md:p-8">
            <h3 className="display text-2xl">Apply online</h3>
            <p className="mt-1 text-sm text-slate-600">Your application goes straight to the SRIIF team.</p>
            <MailRequest />
            <p className="mt-5 border-t border-slate-200 pt-4 text-sm text-slate-600">Prefer a form? Use the <a href={links.applyForm} target="_blank" rel="noreferrer" className="font-semibold text-violet underline">SRIIF application form</a>.</p>
            <p className="mt-2 text-xs text-slate-500">Team members cannot be added by founders. Ask SRIIF admin to add or remove members.</p>
          </div>
        </Container>
      </section>

      <div id="faq" className="scroll-mt-32"><FaqBlock /></div>
      <CtaBlock title="Your idea deserves a real launchpad" sub="Applications for the 2026 programme close on 10 December. Pick a track and send your application today." label="Start my application" href="#apply" label2="Read the FAQs" href2="#faq" />
    </>
  );
}
