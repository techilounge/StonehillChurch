import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHero, SiteSections } from "@/components/site-pages/SiteSections";
import { PreviewBanner } from "@/components/site-pages/PreviewBanner";
import { SermonsList } from "@/components/site-pages/DynamicLists";
import { getSitePage } from "@/lib/data/sitePages";
import { getSermons } from "@/lib/data/sermons";
import { getYoutubeSettings } from "@/lib/data/youtubeSettings";
import { createSitePageMetadata } from "@/lib/seoMetadata";
import { getYouTubeChannelUrl } from "@/lib/youtube";

export async function generateMetadata(): Promise<Metadata> {
  return createSitePageMetadata("sermons");
}

export default async function SermonsIndexPage() {
  const [page, sermons, youtubeSettings] = await Promise.all([
    getSitePage("sermons"),
    getSermons(),
    getYoutubeSettings(),
  ]);
  if (!page.published) notFound();
  // An empty-state button with no link opens the church's YouTube channel.
  const channelUrl = getYouTubeChannelUrl(youtubeSettings);

  return (
    <main className="flex min-h-screen flex-col bg-slate-50">
      <PreviewBanner show={page.isPreview} />
      <SiteHero hero={page.body.hero} />
      <SiteSections
        sections={page.body.siteSections}
        render={(section) =>
          section.type === "dynamicList" ? <SermonsList section={section} sermons={sermons} channelUrl={channelUrl} /> : undefined
        }
      />
    </main>
  );
}
