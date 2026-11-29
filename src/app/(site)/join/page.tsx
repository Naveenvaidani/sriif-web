import { Suspense } from "react";
import { PageFaq } from "@/components/page-faq";
import { PageHero } from "@/components/site-chrome";
import { JoinUs } from "./join-us";

export const metadata = { title: "Join Us" };

export default function Join() {
  return (
    <>
      <PageHero eyebrow="Join Us" title="Support SRIIF founders" sub="Mentors and investors can express interest here. This is separate from the startup portal: the SRIIF team reviews each request and follows up." img="/img/stock/sector-rehab.webp" />
      <Suspense><JoinUs /></Suspense>
      <PageFaq page="join" theme="teal" />
    </>
  );
}
