import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHero, SiteSections } from "@/components/site-pages/SiteSections";
import { PreviewBanner } from "@/components/site-pages/PreviewBanner";
import { AnnouncementsList } from "@/components/site-pages/DynamicLists";
import { getSitePage } from "@/lib/data/sitePages";
import { getPublicAnnouncements } from "@/lib/data/announcements";
import { createSitePageMetadata } from "@/lib/seoMetadata";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  return createSitePageMetadata("announcements");
}

export default async function AnnouncementsIndexPage() {
  const [page, announcements] = await Promise.all([getSitePage("announcements"), getPublicAnnouncements()]);
  if (!page.published) notFound();

  return (
    <main className="flex min-h-screen flex-col bg-slate-50">
      <PreviewBanner show={page.isPreview} />
      <SiteHero hero={page.body.hero} />
      <SiteSections
        sections={page.body.siteSections}
        render={(section) =>
          section.type === "dynamicList" ? <AnnouncementsList section={section} announcements={announcements} /> : undefined
        }
      />
    </main>
  );
}
