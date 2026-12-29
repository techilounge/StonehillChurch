"use client";

import React from "react";
import Link from "@/components/i18n/LocaleLink";
import { PlayCircle } from "lucide-react";
import { buttonVariants } from "@/lib/buttonVariants";
import { cn } from "@/lib/utils";
import { SermonCard } from "./SermonCard";
import { useMessages } from "@/components/i18n/useMessages";
import { useCurrentLocale } from "@/components/i18n/LocaleLink";
import { fill } from "@/lib/i18n/format";
import type { Serialized } from "@/lib/data/homepage";
import type { Sermon } from "@/types/content";
import { useLiveStatus } from "@/components/public/LiveStatusProvider";
import { linkOf, SiteLink, str } from "@/components/site-pages/fields";
import type { SiteSection } from "@/lib/sitePages/types";

interface LatestSermonSectionProps {
  sermon: Serialized<Sermon> | null;
  section: SiteSection;
}

export function LatestSermonSection({ sermon, section }: LatestSermonSectionProps) {
  // Must run before any early return so the hook order is stable.
  const { isLive } = useLiveStatus();
  const t = useMessages();
  const locale = useCurrentLocale();
  const browse = linkOf(section, "browseButton");
  const liveLabel = str(section, "liveButtonLabel");

  if (!sermon) {
    return (
      <section className="py-16 bg-slate-50 sm:py-24 overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold tracking-tight text-stonehill-primary sm:text-4xl">
            {str(section, "emptyHeading")}
          </h2>
          <p className="mt-6 text-lg text-slate-900/80">
            {str(section, "emptyText")}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 bg-slate-50 sm:py-24 overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-stonehill-primary sm:text-4xl mb-4">
              {str(section, "heading")}
            </h2>
            <p className="text-lg text-slate-900/80 mb-8">
              {str(section, "text")}
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 mb-10 lg:mb-0">
              <Link 
                href="/live" 
                aria-label={isLive ? fill(t.live.activeLabel, { label: liveLabel }) : undefined}
                className={cn(
                  buttonVariants({ variant: isLive ? "destructive" : "default", size: "lg" }),
                  isLive 
                    ? "bg-red-600 hover:bg-red-700 text-white border-none motion-safe:animate-pulse-glow"
                    : ""
                )}
              >
                {isLive ? (
                  <span className="mr-1.5 inline-flex items-center gap-1 rounded-sm bg-white/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-white"></span>
                    </span>
                    {t.live.badge}
                  </span>
                ) : (
                  <PlayCircle className="w-5 h-5 mr-2" />
                )}
                {liveLabel}
              </Link>
              {browse.label && browse.href && (
                <SiteLink
                  href={browse.href}
                  className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
                >
                  {browse.label}
                </SiteLink>
              )}
            </div>
          </div>
          
          <div className="relative">
            <SermonCard sermon={sermon} locale={locale} />
          </div>
        </div>
      </div>
    </section>
  );
}
