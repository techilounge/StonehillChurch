import React from "react";
import type { Metadata } from "next";
import { getHomepageSlides } from "@/lib/data/homepage";
import { getHomepageEvents } from "@/lib/data/events";
import { getFeaturedMinistries } from "@/lib/data/ministries";
import { getCachedSiteSettings, getCachedHomepageSlidesConfig, getCachedMediaSettings } from "@/lib/data/siteSettings";
import { getLatestSermon } from "@/lib/data/sermons";
import { getLeaders } from "@/lib/data/leaders";
import { getHomepageAnnouncements } from "@/lib/data/announcements";
import { getSitePage } from "@/lib/data/sitePages";

import { HeroCarousel } from "@/components/public/HeroCarousel";
import { QuickActions } from "@/components/public/QuickActions";
import { WelcomeSection } from "@/components/public/WelcomeSection";
import { ThisSabbath } from "@/components/public/ThisSabbath";
import { LatestSermonSection } from "@/components/public/LatestSermonSection";
import { MinistriesPreview } from "@/components/public/MinistriesPreview";
import { UpcomingEventsPreview } from "@/components/public/UpcomingEventsPreview";
import { AnnouncementsPreview } from "@/components/public/AnnouncementsPreview";
import { ConnectSection } from "@/components/public/ConnectSection";
import { SiteSections } from "@/components/site-pages/SiteSections";
import { PreviewBanner } from "@/components/site-pages/PreviewBanner";
import { createSitePageMetadata } from "@/lib/seoMetadata";

export const revalidate = 60; // Revalidate at most every 60 seconds

export async function generateMetadata(): Promise<Metadata> {
  return createSitePageMetadata("home");
}

export default async function HomePage() {
  // Fetch data in parallel
  const [
    slides,
    latestSermon,
    upcomingEvents,
    featuredMinistries,
    siteSettings,
    leaders,
    homepageSlidesConfig,
    mediaSettings,
    homepageAnnouncements,
    page,
  ] = await Promise.all([
    getHomepageSlides(),
    getLatestSermon(),
    getHomepageEvents(3),
    getFeaturedMinistries(4),
    getCachedSiteSettings(),
    getLeaders(),
    getCachedHomepageSlidesConfig(),
    getCachedMediaSettings(),
    getHomepageAnnouncements(3),
    getSitePage("home"),
  ]);

  // The home page cannot be unpublished; its record only controls content.
  return (
    <main>
      <PreviewBanner show={page.isPreview} />
      <SiteSections
        sections={page.body.siteSections}
        settings={siteSettings}
        render={(section) => {
          switch (section.type) {
            case "heroCarousel":
              return <HeroCarousel slides={slides} isLive={!!latestSermon?.isLive} heightConfig={homepageSlidesConfig} mediaSettings={mediaSettings} />;
            case "quickLinks":
              return <QuickActions isLive={!!latestSermon?.isLive} section={section} />;
            case "welcome":
              return <WelcomeSection section={section} leaders={leaders} />;
            case "thisSabbath":
              return <ThisSabbath settings={siteSettings} section={section} />;
            case "latestSermon":
              return <LatestSermonSection sermon={latestSermon} section={section} />;
            case "ministriesPreview":
              return <MinistriesPreview ministries={featuredMinistries} section={section} />;
            case "eventsPreview":
              return <UpcomingEventsPreview events={upcomingEvents} section={section} />;
            case "announcementsPreview":
              return <AnnouncementsPreview announcements={homepageAnnouncements} section={section} />;
            case "connectCards":
              return <ConnectSection section={section} />;
            default:
              return undefined;
          }
        }}
      />
    </main>
  );
}
