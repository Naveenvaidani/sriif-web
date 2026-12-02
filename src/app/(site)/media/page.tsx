import { Gallery } from "@/components/gallery";
import { CtaBlock } from "@/components/sections";
import { PageHero } from "@/components/site-chrome";
import { LinkButton } from "@/components/ui";

export const metadata = { title: "Media & Gallery" };

export default function Media() {
  return (
    <>
      <PageHero eyebrow="Media & Gallery" title="Life at SRIIF" sub="Demo days, workshops, visitor delegations and press coverage from campus life.">
        <LinkButton href="/events" variant="outline" className="bg-white">Events &amp; calendar</LinkButton>
      </PageHero>
      <Gallery />
      <CtaBlock title="Want to be part of our next milestone?" sub="Explore upcoming workshops, demo days and founder sessions on the SRIIF calendar." label="Events & calendar" href="/events" label2="Contact SRIIF" href2="/contact" />
    </>
  );
}
