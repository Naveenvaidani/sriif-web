import type { ReactNode } from "react";
import { WhatsOnPopup } from "@/components/whats-on";
import { AboutBlock, CtaBlock, EventsBlock, FacilitiesBlock, FaqBlock, GatewayBlock, Hero, ImpactBlock, JoinBlock, JourneyBlock, CampusStrip, PartnersBlock, ProgramsBlock, StartupsBlock, TeamBlock, TestimonialsBlock, TrustStrip, WhyBlock } from "@/components/sections";

/** Each home section sits on its own colour so no two neighbours look alike. */
const Band = ({ bg, children }: { bg: string; children: ReactNode }) => <div className={bg}>{children}</div>;

export default function Home() {
  return (
    <>
      <WhatsOnPopup />
      <Hero />
      <ImpactBlock />
      <TrustStrip />
      <Band bg="bg-white"><GatewayBlock /></Band>
      <Band bg="bg-[#eafbf3]"><AboutBlock /></Band>
      <CampusStrip />
      <ProgramsBlock />
      <Band bg="bg-[#fff1e6]"><WhyBlock /></Band>
      <JourneyBlock />
      <Band bg="bg-[#e6f3ff]"><FacilitiesBlock /></Band>
      <Band bg="bg-[#fffbea]"><EventsBlock /></Band>
      <PartnersBlock />
      <Band bg="bg-gradient-to-br from-[#f1ecff] to-[#e9fbff]"><StartupsBlock limit={6} /></Band>
      <Band bg="bg-[#effaf0]"><TeamBlock /></Band>
      <Band bg="bg-[#fdf3e7]"><TestimonialsBlock /></Band>
      <Band bg="bg-gradient-to-br from-[#e3f6ff] to-[#f5ecff]"><JoinBlock /></Band>
      <Band bg="bg-white"><FaqBlock preview /></Band>
      <CtaBlock />
    </>
  );
}
