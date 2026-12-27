import React from "react";
import Image from "next/image";
import { buttonVariants } from "@/lib/buttonVariants";
import type { Leader } from "@/types/content";
import type { Serialized } from "@/lib/data/utils";
import type { SiteSection } from "@/lib/sitePages/types";
import { buttonClass, buttonsOf, linkOf, SiteLink, str } from "@/components/site-pages/fields";

interface WelcomeSectionProps {
  section: SiteSection;
  leaders?: Serialized<Leader>[];
}

export function WelcomeSection({ section, leaders = [] }: WelcomeSectionProps) {
  // Prefer leaders explicitly flagged "Featured on Homepage" in the CMS;
  // ordered by sortOrder and capped at two. Fall back to the top two by
  // sortOrder if no leader is flagged so existing sites keep rendering.
  const flagged = leaders.filter((l) => l.featuredOnHomepage === true);
  const topLeaders = (flagged.length > 0 ? flagged : leaders).slice(0, 2);

  const eyebrow = str(section, "eyebrow");
  const leftTitle = str(section, "heading");
  const leftParagraph = str(section, "paragraph");
  const rightParagraph1 = str(section, "rightParagraph1");
  const rightParagraph2 = str(section, "rightParagraph2");
  const buttons = buttonsOf(section, "buttons");
  const readMore = linkOf(section, "readMore");

  return (
    <section className="overflow-hidden bg-slate-50 py-16 sm:py-24 relative font-sans">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 gap-y-16 lg:grid-cols-2 lg:gap-x-16 lg:items-start">
          {/* Left Column */}
          <div className="flex flex-col">
            {eyebrow && (
              <span className="font-handwritten text-stonehill-accent text-5xl md:text-6xl mb-4 -ml-2 select-none">
                {eyebrow}
              </span>
            )}
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-display text-stonehill-dark leading-tight mb-6">
              {leftTitle}
            </h2>
            <div className="text-lg leading-relaxed text-slate-900/80 mb-8 whitespace-pre-wrap">
              {leftParagraph}
            </div>
            {buttons.length > 0 && (
              <div className="flex flex-col sm:flex-row gap-4 mt-auto">
                {buttons.map((b, i) => (
                  <SiteLink key={i} href={b.href || "/"} className={buttonClass(b.style, "lg")}>
                    {b.label}
                  </SiteLink>
                ))}
              </div>
            )}
          </div>

          {/* Right Column */}
          <div className="flex flex-col items-center lg:mt-16">
            {topLeaders.length > 0 && (
              <div className="flex flex-wrap justify-center gap-10 md:gap-16 mb-10">
                {topLeaders.map((leader) => (
                  <div key={leader.id} className="flex flex-col items-center text-center max-w-[200px]">
                    <div className="group relative w-32 h-32 md:w-40 md:h-40 rounded-full border-4 border-stonehill-accent overflow-hidden mb-4 shadow-xl transition-all duration-500 ease-out hover:shadow-2xl motion-safe:hover:-translate-y-1.5">
                      <Image
                        src={leader.photoUrl}
                        alt={leader.photoAlt || leader.name}
                        fill
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                        sizes="(max-width: 768px) 128px, 160px"
                      />
                    </div>
                    <h3 className="font-display text-lg md:text-xl font-bold text-stonehill-dark">
                      {leader.name}
                    </h3>
                    <p className="text-xs uppercase tracking-[0.15em] text-slate-600 font-bold mt-1 px-2">
                      {leader.title}
                    </p>
                  </div>
                ))}
              </div>
            )}
            
            <div className="space-y-6 text-slate-900/80 text-base md:text-lg leading-relaxed w-full max-w-xl text-center lg:text-left flex flex-col items-center lg:items-start">
              {rightParagraph1 && <p className="whitespace-pre-wrap">{rightParagraph1}</p>}
              {rightParagraph2 && <p className="whitespace-pre-wrap">{rightParagraph2}</p>}
              {readMore.label && readMore.href && (
                <SiteLink href={readMore.href} className={buttonVariants({ variant: "outline" })}>
                  {readMore.label}
                </SiteLink>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
