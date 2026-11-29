import { CtaBlock, PartnersBlock, ServicesBlock } from "@/components/sections";
import { PageHero } from "@/components/site-chrome";
import { LinkButton } from "@/components/ui";
import { links } from "@/lib/site";

export const metadata = { title: "Partnered services" };

export default function Partnered() {
  return (
    <>
      <PageHero eyebrow="Services · Partners" title="Partnered services" sub="Discounted professional services for incubated startups." img="/img/sriher/lab-09.webp">
        <LinkButton href={links.regulatoryForm} external variant="accent">Regulatory Connect form</LinkButton>
      </PageHero>
      <ServicesBlock />
      <PartnersBlock />
      <CtaBlock title="Legal, GST and regulatory help at incubatee rates" sub="Partnered services are arranged by the SRIIF team for every incubated startup." label2="Ask about a service" href2="/contact" />
    </>
  );
}
