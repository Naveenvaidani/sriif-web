import { EventsExplorer } from "@/components/events-explorer";
import { PageFaq } from "@/components/page-faq";
import { CtaBlock } from "@/components/sections";
import { PageHero } from "@/components/site-chrome";
import { LinkButton } from "@/components/ui";

export const metadata = { title: "Events & Calendar" };

export default function Events() {
  return (
    <>
      <PageHero eyebrow="What's happening at SRIIF" title="Events & calendar" sub="Workshops, clinics, demo days and investor connects across the year.">
        <LinkButton href="/media" variant="outline" className="bg-white">Media &amp; gallery</LinkButton>
      </PageHero>
      <EventsExplorer />
      <PageFaq page="events" theme="peach" />
      <CtaBlock title="Don't miss the next SRIIF event" sub="Workshops, demo days and founder sessions run all year. Follow the calendar and register early." label="Apply for incubation" label2="Ask about an event" href2="/contact" />
    </>
  );
}
