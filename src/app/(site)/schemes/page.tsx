import Image from "next/image";
import { PageFaq } from "@/components/page-faq";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import { CtaBlock } from "@/components/sections";
import { Container, PageHero, SectionHead } from "@/components/site-chrome";
import { LinkButton } from "@/components/ui";
import { SCHEMES } from "@/lib/schemes";
import { asset } from "@/lib/site";

export const metadata = { title: "Schemes" };

const BG = ["bg-[#eef2fb]", "bg-[#f4f7fc]", "bg-[#fff4ea]", "bg-[#eaf4ff]", "bg-[#fdf1ec]"];

export default function Schemes() {
  return (
    <>
      <PageHero eyebrow="Funding · Schemes" title="Government schemes for your startup" sub="Grants, fellowships and investor access from central and Tamil Nadu programmes. Here is what each scheme offers, who can apply and how to register. SRIIF's schemes desk helps incubated startups prepare their applications." img="/img/stock/fund-gov.webp">
        <div className="flex flex-wrap gap-2">
          <LinkButton href="#help" variant="accent">Get help applying</LinkButton>
          <LinkButton href="#nidhi" variant="outline" className="bg-white">Browse schemes</LinkButton>
        </div>
      </PageHero>

      <Container>
        <SectionHead label="At a glance" title="Pick the right" mark="scheme" sub="Tap a scheme to jump to its details." />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {SCHEMES.map((s, i) => (
            <li key={s.id} className="rv-up" style={{ animationDelay: `${i * 60}ms` }}>
              <a href={`#${s.id}`} className={`group flex h-full flex-col rounded-3xl p-5 ring-1 ring-black/5 transition hover:-translate-y-1 hover:shadow-xl ${BG[i % BG.length]}`}>
                <span className="relative grid h-16 place-items-center rounded-2xl bg-white p-2"><span className="relative h-12 w-28"><Image src={asset(s.logo)} alt="" fill sizes="112px" className="object-contain" /></span></span>
                <span className="mt-4 font-semibold text-brand-dark">{s.name}</span>
                <span className="mt-1 flex-1 text-sm text-slate-600">{s.tagline}</span>
                <span className="mt-3 text-sm font-semibold text-violet group-hover:underline">Details ↓</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-6 rounded-2xl bg-butter px-5 py-3 text-sm text-slate-700">Amounts, eligibility and deadlines change with every call. Always confirm on the official website before you apply.</p>
      </Container>

      {SCHEMES.map((s, i) => (
        <section key={s.id} id={s.id} className={`scroll-mt-28 ${BG[i % BG.length]}`}>
          <Container className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <div className="flex items-center gap-4">
                <span className="relative grid h-20 w-32 shrink-0 place-items-center rounded-2xl bg-white p-3 shadow-sm"><span className="relative h-14 w-24"><Image src={asset(s.logo)} alt={`${s.name} logo`} fill sizes="96px" className="object-contain" /></span></span>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">{s.org}</p>
              </div>
              <h2 className="display mt-6 text-3xl text-brand-dark md:text-4xl">{s.name}</h2>
              <p className="mt-4 text-slate-700">{s.about}</p>
              <h3 className="mt-8 font-semibold text-brand-dark">What it offers</h3>
              <ul className="mt-3 grid gap-2">{s.offers.map((o) => <li key={o} className="flex gap-2 text-sm text-slate-700"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-teal" aria-hidden />{o}</li>)}</ul>
              <h3 className="mt-6 font-semibold text-brand-dark">Who can apply</h3>
              <ul className="mt-3 grid gap-2">{s.who.map((o) => <li key={o} className="flex gap-2 text-sm text-slate-700"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-violet" aria-hidden />{o}</li>)}</ul>
            </div>
            <div className="rv-right h-fit rounded-[2rem] bg-white p-6 shadow-xl md:p-8">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet">How to register</p>
              <ol className="mt-5 grid gap-4">
                {s.steps.map((t, k) => (
                  <li key={t} className="flex gap-4"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet to-teal text-sm font-bold text-white">{k + 1}</span><span className="pt-1.5 text-sm text-slate-700">{t}</span></li>
                ))}
              </ol>
              <div className="mt-8 flex flex-wrap gap-3 border-t border-slate-100 pt-6">
                <LinkButton href={s.url} external variant="accent">Official website<ArrowUpRight size={16} aria-hidden /></LinkButton>
                <LinkButton href="#help" variant="outline">Ask SRIIF for help</LinkButton>
              </div>
              <p className="mt-3 break-all text-xs text-slate-500">{s.url.replace("https://", "")}</p>
            </div>
          </Container>
        </section>
      ))}

      <section id="help" className="scroll-mt-28 bg-brand-dark text-white">
        <Container className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Schemes desk</p>
            <h2 className="display mt-2 text-3xl md:text-5xl">Need help with an application?</h2>
            <p className="mt-3 max-w-2xl text-white/75">SRIIF reviews proposals, pitch decks and documents for incubated startups and tells you which scheme fits your stage. Not incubated yet? Apply to SRIIF first.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <LinkButton href="/incubation#apply" variant="accent">Apply to SRIIF</LinkButton>
            <LinkButton href="/contact" variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white/10">Contact the desk</LinkButton>
          </div>
        </Container>
      </section>
      <PageFaq page="schemes" theme="rose" />
      <CtaBlock title="Turn a scheme into your first grant" sub="Incubated startups get help choosing the right scheme and preparing a strong application." label2="Talk to the schemes desk" href2="/contact" />
    </>
  );
}
