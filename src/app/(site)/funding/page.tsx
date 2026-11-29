import { FundingBlock } from "@/components/funding-block";
import { CtaBlock } from "@/components/sections";
import { PageHero } from "@/components/site-chrome";

export const metadata = { title: "Funding" };

export default function Funding() {
  return (
    <>
      <PageHero eyebrow="Funding" title="Grants, angels and government schemes" sub="SRIIF connects incubated startups to grants and investors. Investors meet startups through SRIIF events, not through the portal." img="/img/stock/fund-hero.webp" />
      <FundingBlock />
      <CtaBlock title="Get funding-ready with SRIIF" sub="We help incubated startups prepare grant proposals and pitch decks, and introduce them to investors at our events." label="Apply for incubation" label2="See government schemes" href2="/schemes" />
    </>
  );
}
