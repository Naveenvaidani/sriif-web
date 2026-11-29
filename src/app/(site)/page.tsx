import type { ReactNode } from "react";
import { WhatsOnPopup } from "@/components/whats-on";
import { ImpactNetwork } from "@/components/impact-network";
import { AboutBlock, CtaBlock, EventsBlock, FacilitiesBlock, FaqBlock, Hero, JoinBlock, CampusStrip, PartnersBlock, ProgramsBlock, StartupsBlock, TeamBlock, TrustStrip, WhyBlock } from "@/components/sections";

/** Each home section sits on its own colour so no two neighbours look alike. */
const Band = ({ bg, children }: { bg: string; children: ReactNode }) => <div className={bg}>{children}</div>;

export default function Home() {
  return (
    <>
      <WhatsOnPopup />
      <Hero />
      <TrustStrip />
      <Band bg="bg-white"><AboutBlock /></Band>
      <ProgramsBlock />
      <Band bg="bg-[#f4f7fc]"><WhyBlock /></Band>
      <ImpactNetwork />
      <Band bg="bg-white"><JoinBlock /></Band>
      <Band bg="bg-[#fdf3f3]"><EventsBlock /></Band>
      <Band bg="bg-white"><StartupsBlock limit={6} /></Band>
      <Band bg="bg-[#f4f7fc]"><FacilitiesBlock /></Band>
      <CampusStrip />
      <PartnersBlock />
      <Band bg="bg-white"><TeamBlock /></Band>
      <Band bg="bg-[#f4f7fc]"><FaqBlock preview /></Band>
      <CtaBlock />
    </>
  );
}
