import React from "react";
import { buttonVariants } from "@/lib/buttonVariants";
import { cn } from "@/lib/utils";
import type { PublicAnnouncement } from "@/lib/data/announcements";
import { AnnouncementCard } from "./AnnouncementCard";
import type { SiteSection } from "@/lib/sitePages/types";
import { linkOf, SiteLink, str } from "@/components/site-pages/fields";

interface AnnouncementsPreviewProps {
  announcements: PublicAnnouncement[];
  section: SiteSection;
}

/**
 * Homepage feature for announcements an editor marked "Feature on Homepage".
 * Renders nothing when none are featured so the homepage layout is unchanged.
 */
export function AnnouncementsPreview({ announcements, section }: AnnouncementsPreviewProps) {
  if (announcements.length === 0) return null;
  const viewAll = linkOf(section, "viewAll");

  return (
    <section className="overflow-hidden bg-white py-16 sm:py-24" aria-labelledby="homepage-announcements-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <h2
              id="homepage-announcements-heading"
              className="mb-4 text-3xl font-bold tracking-tight text-stonehill-primary sm:text-4xl"
            >
              {str(section, "heading")}
            </h2>
            <p className="text-lg text-slate-900/80">
              {str(section, "text")}
            </p>
          </div>
          {viewAll.label && viewAll.href && (
            <SiteLink
              href={viewAll.href}
              className={cn(buttonVariants({ variant: "outline" }), "hidden whitespace-nowrap md:inline-flex")}
            >
              {viewAll.label}
            </SiteLink>
          )}
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {announcements.map((announcement) => (
            <AnnouncementCard key={announcement.id} announcement={announcement} />
          ))}
        </div>

        {viewAll.label && viewAll.href && (
          <div className="mt-10 flex justify-center md:hidden">
            <SiteLink href={viewAll.href} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full")}>
              {viewAll.label}
            </SiteLink>
          </div>
        )}
      </div>
    </section>
  );
}
