import Image from "next/image";
import { PageFaq } from "@/components/page-faq";
import { Mail, MapPin, Navigation, Phone } from "lucide-react";
import { InquiryForm } from "@/components/inquiry-form";
import { Container, PageHero, SocialBadges } from "@/components/site-chrome";
import { LinkButton } from "@/components/ui";
import { INQUIRY_TYPES } from "@/lib/seed";
import { asset, brand, maps } from "@/lib/site";

export const metadata = { title: "Contact Us" };

const CARDS = [
  { icon: MapPin, label: "Visit us", value: brand.address, bg: "bg-lilac", href: maps.open, cta: "Open in Google Maps" },
  { icon: Mail, label: "Email", value: brand.email, bg: "bg-mint", href: `mailto:${brand.email}` },
  { icon: Phone, label: "Phone", value: brand.phone, bg: "bg-peach", href: `tel:${brand.phone.replace(/\s/g, "")}` },
];

const DESK_BG = ["bg-sky", "bg-rose", "bg-butter", "bg-lilac"];

export default function Contact() {
  return (
    <>
      <PageHero eyebrow="Contact Us" title="Let's build something together" sub="Send us a message and it reaches the right desk: incubation, partnerships, facilities or the main office." img="/img/campus/incubation-entrance.webp">
        <div className="flex flex-wrap gap-2">
          <LinkButton href="#message" variant="accent">Send a message</LinkButton>
          <LinkButton href={maps.directions} external variant="outline" className="bg-white"><Navigation size={18} aria-hidden />Get directions</LinkButton>
        </div>
      </PageHero>

      <Container className="grid gap-10 py-16 lg:grid-cols-[1fr_1.3fr] lg:items-start">
        <div className="flex flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
            {CARDS.map(({ icon: Icon, label, value, bg, href, cta }) => (
              <a key={label} href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className={`rv-up group flex flex-col gap-3 rounded-3xl p-6 transition hover:-translate-y-1 hover:shadow-xl ${bg}`}>
                <span className="grid size-11 place-items-center rounded-2xl bg-white text-violet shadow-sm"><Icon size={22} aria-hidden /></span>
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-slate-600">{label}</span>
                <span className="font-semibold text-brand-dark break-words">{value}</span>
                {cta && <span className="text-sm font-semibold text-violet group-hover:underline">{cta} →</span>}
              </a>
            ))}
          </div>

          <div className="rv-up rounded-3xl bg-brand-dark p-6 text-white md:p-8">
            <p className="display text-2xl">Which desk handles what</p>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {INQUIRY_TYPES.map((t, i) => (
                <li key={t.type} className={`rounded-2xl p-4 text-brand-dark ${DESK_BG[i % DESK_BG.length]}`}>
                  <p className="text-xs font-bold uppercase tracking-wider opacity-70">{t.type}</p>
                  <p className="mt-1 font-semibold">{t.desk}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="rv-up relative aspect-[16/9] overflow-hidden rounded-3xl shadow-lg">
            <Image src={asset("/img/sriher/event-02.webp")} alt="Founders meeting SRIIF staff at the incubation centre" fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-dark/80 to-transparent" />
            <p className="display absolute bottom-5 left-6 text-2xl text-white">Walk in on a weekday</p>
          </div>

          <div className="rv-up"><p className="mb-3 text-sm font-semibold text-brand-dark">Follow SRIIF</p><SocialBadges /></div>
        </div>

        <div id="message" className="order-first scroll-mt-32 rounded-[2rem] lg:order-none lg:sticky lg:top-28 border border-slate-200 bg-white p-6 shadow-xl md:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet">Message</p>
          <h2 className="display mt-2 text-3xl text-brand-dark md:text-4xl">Send a message</h2>
          <p className="mt-2 text-sm text-slate-600">We reply within two working days.</p>
          <div className="mt-6"><InquiryForm kind="Contact" types={INQUIRY_TYPES.map((t) => t.type)} /></div>
        </div>
      </Container>

      <section aria-labelledby="map-h" className="border-t border-slate-200 bg-surface">
        <Container>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <h2 id="map-h" className="display text-3xl text-brand-dark md:text-4xl">Find us on campus</h2>
            <LinkButton href={maps.open} external variant="outline" className="bg-white">Open in Google Maps</LinkButton>
          </div>
          <iframe title="Map: SRIIF at Sri Ramachandra Institute, Porur, Chennai" className="h-[26rem] w-full rounded-3xl border border-slate-200" loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={maps.embed} />
        </Container>
      </section>
      <PageFaq page="contact" theme="violet" />
    </>
  );
}
