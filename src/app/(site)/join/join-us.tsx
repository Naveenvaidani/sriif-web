"use client";

import { ArrowRight } from "lucide-react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { InquiryForm } from "@/components/inquiry-form";
import { Container } from "@/components/site-chrome";
import { cx } from "@/components/ui";
import { asset } from "@/lib/site";
import { JOIN_ROLES } from "@/lib/seed";

/** Photo per role (public/img/ai/join-*.webp). */
const ROLE_ART = ["/img/ai/join-mentor.webp", "/img/ai/join-investor.webp"];

export function JoinUs() {
  const role = useSearchParams().get("role") ?? undefined;
  const router = useRouter();
  return (
    <Container className="grid gap-10 lg:grid-cols-[1fr_1.3fr]">
      <ul className="grid content-start gap-4" aria-label="Ways to join">
        {JOIN_ROLES.map((r, i) => {
          const on = role === r.role;
          return (
            <li key={r.role} className="rv-left" style={{ animationDelay: `${i * 70}ms` }}>
              <button type="button" onClick={() => router.replace(`?role=${encodeURIComponent(r.role)}`, { scroll: false })} aria-pressed={on}
                className={cx("group relative flex w-full items-stretch overflow-hidden rounded-3xl text-left transition duration-500", on ? "bg-[#0d1226] text-white shadow-2xl ring-2 ring-violet" : "bg-white shadow-sm ring-1 ring-slate-200 hover:-translate-y-1 hover:shadow-xl")}>
                <span className="relative w-28 shrink-0 overflow-hidden sm:w-36">
                  <Image src={asset(ROLE_ART[i])} alt="" fill sizes="144px" className="object-cover transition duration-700 group-hover:scale-110" />
                  <span className={cx("absolute inset-0 bg-gradient-to-r", on ? "from-violet/30 to-[#0d1226]" : "from-transparent to-white/0")} />
                </span>
                <span className="flex-1 p-5">
                  <span className="flex items-center justify-between gap-2">
                    <span className="display text-xl">{r.role}</span>
                    <ArrowRight size={18} className={cx("shrink-0 transition", on ? "text-[#7ef0e2]" : "text-slate-400 group-hover:translate-x-1 group-hover:text-violet")} aria-hidden />
                  </span>
                  <span className={cx("mt-1 block text-sm", on ? "text-white/75" : "text-slate-600")}>{r.desc}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="rv-right h-fit rounded-[2rem] bg-gradient-to-br from-[#f3efff] via-white to-[#e9fbf4] p-6 shadow-xl ring-1 ring-white md:p-8 lg:sticky lg:top-28">
        <h2 className="display text-3xl text-brand-dark">Express interest</h2>
        <p className="mb-6 mt-2 text-sm text-slate-600">Investors do not get a portal login. You meet SRIIF startups at Demo Day and Investor Connect.</p>
        <InquiryForm key={role} kind="Join Us" types={JOIN_ROLES.map((r) => r.role)} initialType={role} />
      </div>
    </Container>
  );
}
