import { EventsExplorer } from "@/components/events-explorer";
import { PageFaq } from "@/components/page-faq";
import { Gallery } from "@/components/gallery";
import { CtaBlock } from "@/components/sections";
import { Container, PageHero, SectionHead } from "@/components/site-chrome";

export const metadata = { title: "Events & Media" };

export default function Events() {
  return (
    <>
      <PageHero eyebrow="What's happening at SRIIF" title="Events, calendar and media" sub="Workshops, clinics, demo days and investor connects, plus photos and press from campus life." />
      <EventsExplorer />
      <section id="gallery" className="scroll-mt-32 border-t border-slate-200 bg-surface py-16">
        <Container className="py-0">
          <SectionHead label="Media & Gallery" title="Life at SRIIF" sub="Demo days, workshops, MoU signings, visitor delegations and press coverage." />
        </Container>
        <Gallery flush />
      </section>
      <PageFaq page="events" theme="peach" />
      <CtaBlock title="Don't miss the next SRIIF event" sub="Workshops, demo days and founder sessions run all year. Follow the calendar and register early." label="Apply for incubation" label2="Ask about an event" href2="/contact" />
    </>
  );
}
