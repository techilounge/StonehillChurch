import React from "react";
import Link from "@/components/i18n/LocaleLink";
import { CalendarDays, Clock, ExternalLink } from "lucide-react";
import { Youtube } from "@/components/shared/BrandIcons";
import { SermonCard } from "@/components/public/SermonCard";
import { YouTubeLiteEmbed } from "@/components/public/YouTubeLiteEmbed";
import { LiveLabel } from "@/components/public/LiveLabel";
import { buttonVariants } from "@/lib/buttonVariants";
import { cn } from "@/lib/utils";
import { getServiceTime, type ServiceTimeKey } from "@/lib/siteInfo";
import { getLocale, getMessages } from "@/lib/i18n/server";
import { fill } from "@/lib/i18n/format";
import type { SiteSection } from "@/lib/sitePages/types";
import { linkOf, str } from "./fields";

/** The four services listed beside the stream. Times come from Settings. */
const LIVE_SERVICE_KEYS: ServiceTimeKey[] = ["breakfast_service", "sabbath_school", "divine_worship", "prayer_meeting"];

export type LiveStreamData = {
  liveVideoId: string | null;
  liveVideoTitle: string;
  liveThumbnailUrl: string | null;
  liveUrl: string;
  channelUrl: string;
  hasConfiguredChannel: boolean;
  showLiveBanner: boolean;
};

export async function LiveMain({ section, data, settings }: { section: SiteSection; data: LiveStreamData; settings: Record<string, unknown> }) {
  const t = await getMessages();
  const prayerButton = linkOf(section, "prayerButton");
  return (
    <section className="py-12 sm:py-16 lg:py-20">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:px-8">
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-soft">
          <div className="border-b border-slate-200 px-5 py-4 sm:px-6">
            <div className="flex flex-wrap items-center gap-3">
              <LiveLabel showLiveBanner={data.showLiveBanner} />
              <h2 className="text-xl font-semibold text-stonehill-primary">{str(section, "streamTitle")}</h2>
            </div>
          </div>

          <div className="p-5 sm:p-6">
            {data.liveVideoId ? (
              <YouTubeLiteEmbed
                videoId={data.liveVideoId}
                title={data.liveVideoTitle}
                thumbnailUrl={data.liveThumbnailUrl}
                className="shadow-inner"
                buttonLabel={fill(t.common.play, { title: data.liveVideoTitle })}
              />
            ) : (
              <div className="flex aspect-video flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 text-center">
                <Youtube className="h-14 w-14 text-stonehill-dark/50" aria-hidden="true" />
                <h2 className="mt-5 text-2xl font-semibold text-stonehill-primary">{str(section, "offlineHeading")}</h2>
                <p className="mt-3 max-w-xl text-sm leading-6 text-slate-900/75">{str(section, "offlineText")}</p>
                <a href={data.liveUrl} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ size: "lg" }), "mt-6")}>
                  {str(section, "offlineButtonLabel")}
                  <ExternalLink className="ml-2 h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <a href={data.liveUrl} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ size: "lg" }))}>
                {str(section, "watchButtonLabel")}
                <ExternalLink className="ml-2 h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href={data.channelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
              >
                {data.hasConfiguredChannel ? str(section, "channelButtonLabel") : str(section, "channelFallbackLabel")}
                <Youtube className="ml-2 h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        <aside className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-xs">
          <div className="flex items-center gap-3 text-stonehill-primary">
            <CalendarDays className="h-5 w-5" aria-hidden="true" />
            <h2 className="text-lg font-semibold">{str(section, "timesHeading")}</h2>
          </div>
          <div className="mt-5 space-y-4">
            {LIVE_SERVICE_KEYS.filter((key) => getServiceTime(settings, key)).map((key) => (
              <div key={key} className="rounded-md bg-slate-50 p-4">
                <p className="font-medium text-slate-900">{t.services[key]}</p>
                <p className="mt-1 flex items-center gap-2 text-sm text-slate-900/75">
                  <Clock className="h-4 w-4 text-stonehill-accent" aria-hidden="true" />
                  {getServiceTime(settings, key)}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-8 border-t border-slate-200 pt-6">
            <h3 className="text-sm font-semibold text-slate-900 mb-1">{str(section, "prayerHeading")}</h3>
            <p className="text-xs text-slate-500 mb-4 leading-relaxed">{str(section, "prayerText")}</p>
            {prayerButton.label && prayerButton.href && (
              <Link href={prayerButton.href} className={cn(buttonVariants({ variant: "default" }), "w-full")}>
                {prayerButton.label}
              </Link>
            )}
          </div>
          {str(section, "note") && <p className="mt-6 text-sm leading-6 text-slate-900/70">{str(section, "note")}</p>}
        </aside>
      </div>
    </section>
  );
}

type Video = { id: string; title: string; thumbnailUrl?: string | null; url: string; date: string | null };
type Sermon = { id: string } & Record<string, unknown>;

export async function LiveRecent({ section, videos, sermons }: { section: SiteSection; videos: Video[]; sermons: Sermon[] }) {
  const locale = await getLocale();
  const browse = linkOf(section, "browseButton");
  return (
    <section className="border-t border-slate-200 bg-white py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-stonehill-dark">{str(section, "eyebrow")}</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-stonehill-primary">{str(section, "heading")}</h2>
          </div>
          {browse.label && browse.href && (
            <Link href={browse.href} className={cn(buttonVariants({ variant: "outline" }))}>
              {browse.label}
            </Link>
          )}
        </div>

        {videos.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-3">
            {videos.map((video) => (
              <article
                key={video.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-xs hover:shadow-md transition-shadow"
              >
                <YouTubeLiteEmbed videoId={video.id} title={video.title} thumbnailUrl={video.thumbnailUrl ?? null} className="rounded-none" />
                <div className="p-5">
                  {video.date && <p className="text-xs font-semibold uppercase tracking-[0.14em] text-stonehill-dark">{video.date}</p>}
                  <h3 className="mt-2 line-clamp-2 text-lg font-semibold text-slate-900">{video.title}</h3>
                  <a
                    href={video.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center text-sm font-semibold text-stonehill-primary hover:text-stonehill-dark"
                  >
                    {str(section, "openLabel")}
                    <ExternalLink className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        ) : sermons.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {sermons.slice(0, 3).map((sermon) => (
              <SermonCard key={sermon.id} sermon={sermon as never} locale={locale} />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-12 text-center text-slate-900/70">
            {str(section, "emptyText")}
          </div>
        )}
      </div>
    </section>
  );
}
