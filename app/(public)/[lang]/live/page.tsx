import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CHURCH_TIME_ZONE } from "@/lib/utils";
import type { Locale } from "@/lib/i18n/config";
import { intlLocale } from "@/lib/i18n/format";
import { getI18n } from "@/lib/i18n/server";
import { SiteHero, SiteSections } from "@/components/site-pages/SiteSections";
import { PreviewBanner } from "@/components/site-pages/PreviewBanner";
import { LiveMain, LiveRecent } from "@/components/site-pages/LiveSections";
import { getSitePage } from "@/lib/data/sitePages";
import { getSermons } from "@/lib/data/sermons";
import { getSiteSettings } from "@/lib/data/siteSettings";
import { getLatestYoutubeUploads, getCachedLiveYoutubeBroadcast } from "@/lib/data/youtubeVideos";
import { getYoutubeSettings } from "@/lib/data/youtubeSettings";
import { createSitePageMetadata } from "@/lib/seoMetadata";
import {
  extractYouTubeVideoId,
  getYouTubeChannelUrl,
  getYouTubeLiveUrl,
  getYouTubeThumbnailUrl,
} from "@/lib/youtube";

export async function generateMetadata(): Promise<Metadata> {
  return createSitePageMetadata("live");
}

export const dynamic = "force-dynamic";

function formatDate(value: string | null, locale: Locale) {
  if (!value) {
    return null;
  }

  return new Date(value).toLocaleDateString(intlLocale(locale), {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: CHURCH_TIME_ZONE,
  });
}

export default async function LiveStreamPage() {
  const { locale, t } = await getI18n();
  const [page, youtubeSettings, siteSettings, sermons] = await Promise.all([
    getSitePage("live"),
    getYoutubeSettings(),
    getSiteSettings(),
    getSermons(),
  ]);
  if (!page.published) notFound();

  const [latestYoutubeVideos, liveBroadcast] = await Promise.all([
    getLatestYoutubeUploads(youtubeSettings, 3),
    getCachedLiveYoutubeBroadcast({ channelId: youtubeSettings.channelId }),
  ]);
  const channelUrl = getYouTubeChannelUrl(youtubeSettings);
  const liveUrl = getYouTubeLiveUrl(youtubeSettings);
  const configuredLiveVideoId = extractYouTubeVideoId(youtubeSettings.liveStreamUrl);
  const featuredVideoId = extractYouTubeVideoId(youtubeSettings.featuredVideoId);
  const liveVideoId =
    configuredLiveVideoId ??
    liveBroadcast?.id ??
    (youtubeSettings.liveStreamUrl ? null : featuredVideoId);
  const liveVideoTitle =
    liveBroadcast?.id === liveVideoId
      ? liveBroadcast.title
      : t.live.videoTitle;
  const liveThumbnailUrl =
    liveBroadcast?.id === liveVideoId
      ? liveBroadcast.thumbnailUrl
      : liveVideoId
        ? getYouTubeThumbnailUrl(liveVideoId)
        : null;
  const hasConfiguredChannel = Boolean(youtubeSettings.channelId || youtubeSettings.channelUrl);

  const videos = latestYoutubeVideos.map((video) => ({
    id: video.id,
    title: video.title,
    thumbnailUrl: video.thumbnailUrl,
    url: video.url,
    date: formatDate(video.publishedAt, locale),
  }));

  return (
    <main className="flex min-h-screen flex-col bg-slate-50 pb-20">
      <PreviewBanner show={page.isPreview} />
      <SiteHero hero={page.body.hero} />
      <SiteSections
        sections={page.body.siteSections}
        render={(section) => {
          if (section.type === "liveMain") {
            return (
              <LiveMain
                section={section}
                settings={siteSettings}
                data={{
                  liveVideoId,
                  liveVideoTitle,
                  liveThumbnailUrl,
                  liveUrl,
                  channelUrl,
                  hasConfiguredChannel,
                  showLiveBanner: youtubeSettings.showLiveBanner,
                }}
              />
            );
          }
          if (section.type === "liveRecent") return <LiveRecent section={section} videos={videos} sermons={sermons} />;
          return undefined;
        }}
      />
    </main>
  );
}
