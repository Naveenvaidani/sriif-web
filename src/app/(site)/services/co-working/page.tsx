import Image from "next/image";
import { CtaBlock } from "@/components/sections";
import { Container, PageHero } from "@/components/site-chrome";
import { asset } from "@/lib/site";

export const metadata = { title: "Co-working space" };

const seats = [
  ["Hot desk", "Any free desk, day access"],
  ["Dedicated desk", "Your own desk, 24x7 access"],
  ["Cabin", "Private cabin for 4–6 people"],
];

export default function CoWorking() {
  return (
    <>
      <PageHero eyebrow="Services · Co-working" title="Co-working on the SRIHER campus" sub="Desks, cabins, cubicles and bookable meeting rooms with internet and video-conferencing." img="/img/cowork1.webp" />
      <Container className="grid items-center gap-10 md:grid-cols-2">
        <Image src={asset("/img/cowork.webp")} alt="Co-working space" width={700} height={480} className="rounded-2xl" />
        <div className="grid gap-3">
          {seats.map(([t, d]) => (
            <div key={t} className="rounded-xl bg-surface p-4"><p className="font-semibold text-brand-dark">{t}</p><p className="text-sm text-slate-600">{d}</p></div>
          ))}
          <p className="text-xs text-slate-500">Seats are billed monthly with 18% GST. Rates are shared during onboarding.</p>
        </div>
      </Container>
      <CtaBlock title="A desk on campus, minutes from the labs" sub="Hot desks, dedicated desks and cabins for incubated teams, billed monthly." label2="Ask about seats" href2="/contact" />
    </>
  );
}
