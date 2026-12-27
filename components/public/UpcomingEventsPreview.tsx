import React from "react";
import { buttonVariants } from "@/lib/buttonVariants";
import { cn } from "@/lib/utils";
import { EventCard } from "./EventCard";
import type { Serialized } from "@/lib/data/homepage";
import type { ChurchEvent } from "@/types/content";
import type { SiteSection } from "@/lib/sitePages/types";
import { linkOf, SiteLink, str } from "@/components/site-pages/fields";

interface UpcomingEventsPreviewProps {
  events: Serialized<ChurchEvent>[];
  section: SiteSection;
}

export function UpcomingEventsPreview({ events, section }: UpcomingEventsPreviewProps) {
  const heading = str(section, "heading");
  const viewAll = linkOf(section, "viewAll");
  if (!events || events.length === 0) {
    return (
      <section className="py-16 bg-slate-50 sm:py-24 overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold tracking-tight text-stonehill-primary sm:text-4xl mb-4">
            {heading}
          </h2>
          <p className="text-lg text-slate-900/80 mb-8">
            {str(section, "emptyText")}
          </p>
          {viewAll.label && viewAll.href && (
            <SiteLink href={viewAll.href} className={cn(buttonVariants({ variant: "outline" }))}>
              {viewAll.label}
            </SiteLink>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 bg-slate-50 sm:py-24 overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight text-stonehill-primary sm:text-4xl mb-4">
              {heading}
            </h2>
            <p className="text-lg text-slate-900/80">
              {str(section, "text")}
            </p>
          </div>
          {viewAll.label && viewAll.href && (
            <SiteLink
              href={viewAll.href}
              className={cn(buttonVariants({ variant: "outline" }), "hidden md:inline-flex whitespace-nowrap")}
            >
              {viewAll.label}
            </SiteLink>
          )}
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {events.map((event) => (
            <EventCard key={event.slug} event={event} />
          ))}
        </div>
        
        {viewAll.label && viewAll.href && (
          <div className="mt-10 md:hidden flex justify-center">
            <SiteLink href={viewAll.href} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full")}>
              {viewAll.label}
            </SiteLink>
          </div>
        )}
      </div>
    </section>
  );
}
