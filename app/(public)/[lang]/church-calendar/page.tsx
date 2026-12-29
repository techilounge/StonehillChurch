import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHero, SiteSections } from "@/components/site-pages/SiteSections";
import { PreviewBanner } from "@/components/site-pages/PreviewBanner";
import { CalendarList } from "@/components/site-pages/DynamicLists";
import { getSitePage } from "@/lib/data/sitePages";
import { getUpcomingEvents } from "@/lib/data/events";
import { createSitePageMetadata } from "@/lib/seoMetadata";

export async function generateMetadata(): Promise<Metadata> {
  return createSitePageMetadata("church-calendar");
}

export default async function ChurchCalendarPage() {
  const [page, events] = await Promise.all([getSitePage("church-calendar"), getUpcomingEvents()]);
  if (!page.published) notFound();

  return (
    <main className="flex min-h-screen flex-col bg-slate-50 pb-24">
      <PreviewBanner show={page.isPreview} />
      <SiteHero hero={page.body.hero} />
      <SiteSections
        sections={page.body.siteSections}
        render={(section) => (section.type === "dynamicList" ? <CalendarList section={section} events={events} /> : undefined)}
      />
    </main>
  );
}
