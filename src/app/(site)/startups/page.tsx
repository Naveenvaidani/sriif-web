import { CtaBlock, StartupsBlock, TestimonialsBlock } from "@/components/sections";
import { PageFaq } from "@/components/page-faq";
import { PageHero } from "@/components/site-chrome";

export const metadata = { title: "Startups" };

export default function Startups() {
  return (
    <>
      <PageHero eyebrow="Portfolio" title="Startups incubated at SRIIF" sub="Search or filter by sector." img="/img/sriher/event-07.webp" />
      <StartupsBlock />
      <TestimonialsBlock />
      <PageFaq page="startups" theme="sky" />
      <CtaBlock title="Your startup could be next" sub="Join Inger, Vakminay, Asphear and H.E.A. Research in the SRIIF portfolio." label2="Invest or mentor" href2="/join" />
    </>
  );
}
