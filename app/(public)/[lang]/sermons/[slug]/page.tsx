import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "@/components/i18n/LocaleLink";
import { PageHero } from "@/components/public/PageHero";
import { getI18n, getLocale, getMessages } from "@/lib/i18n/server";
import { SiteSections } from "@/components/site-pages/SiteSections";
import { PreviewBanner } from "@/components/site-pages/PreviewBanner";
import { str } from "@/components/site-pages/fields";
import { getSitePage, sectionById } from "@/lib/data/sitePages";
import { YouTubeLiteEmbed } from "@/components/public/YouTubeLiteEmbed";
import { JsonLd } from "@/components/seo/JsonLd";
import { getSiteSettings } from "@/lib/data/siteSettings";
import { getSermonBySlug } from "@/lib/data/sermons";
import { intlLocale } from "@/lib/i18n/format";
import {
  breadcrumbJsonLd,
  createMetadata,
  createSermonMetadata,
  siteSettingsToSeoSettings,
  videoObjectJsonLd,
} from "@/lib/seo";
import { Calendar, User, ArrowLeft } from "lucide-react";

interface SermonPageProps {
  params: Promise<{ slug: string }>;
}

export const revalidate = 300;

// Cached per slug (ISR): rendered on first visit, refreshed at most every
// 5 minutes, and flushed when an editor saves (revalidateCmsModule). The
// empty list is what enables this; without generateStaticParams a dynamic
// segment renders on every request.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: SermonPageProps): Promise<Metadata> {
  const { slug } = await params;
  const t = await getMessages();
  const [sermon, siteSettings] = await Promise.all([
    getSermonBySlug(slug),
    getSiteSettings(),
  ]);
  const seoSettings = siteSettingsToSeoSettings(siteSettings);

  if (!sermon) {
    return createMetadata({
      title: t.notFound.sermon,
      description: t.notFound.sermonText,
      path: `/sermons/${slug}`,
      settings: seoSettings,
      noIndex: true,
      locale: await getLocale(),
    });
  }

  return createSermonMetadata(sermon, seoSettings, await getLocale());
}

export default async function SermonDetailPage({ params }: SermonPageProps) {
  const { slug } = await params;
  const { locale, t } = await getI18n();
  const [sermon, siteSettings] = await Promise.all([
    getSermonBySlug(slug),
    getSiteSettings(),
  ]);

  if (!sermon) {
    notFound();
  }

  // Labels and extra sections come from Pages (the "sermon-detail" template record).
  const page = await getSitePage("sermon-detail");
  const frame = sectionById(page, "frame");

  const seoSettings = siteSettingsToSeoSettings(siteSettings);
  const formattedDate = sermon.sermonDate
    ? new Date(sermon.sermonDate).toLocaleDateString(intlLocale(locale), {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "";

  return (
    <main className="flex min-h-screen flex-col bg-slate-50">
      <JsonLd
        data={[
          videoObjectJsonLd(sermon, seoSettings.siteUrl),
          breadcrumbJsonLd(
            [
              { name: t.common.home, path: "/" },
              { name: t.breadcrumbs.sermons, path: "/sermons" },
              { name: sermon.title, path: `/sermons/${sermon.slug}` },
            ],
            seoSettings.siteUrl,
          ),
        ]}
      />
      <PreviewBanner show={page.isPreview} />
      <PageHero
        title={sermon.title}
        subtitle={sermon.series ? str(frame, "seriesTemplate").replace("{series}", sermon.series) || undefined : undefined}
        hasOverlap
      />

      <SiteSections
        sections={page.body.siteSections}
        render={(section) => section.type !== "detailFrame" ? undefined : (
      <section className="py-16 md:py-24 overflow-hidden -mt-16 md:-mt-24 relative z-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          
          {/* Back Link */}
          <div className="mb-6">
            <Link 
              href="/sermons" 
              className="inline-flex items-center gap-2 text-slate-900/60 hover:text-stonehill-accent font-medium transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              {str(frame, "backLabel")}
            </Link>
          </div>

          <div className="bg-white rounded-3xl shadow-lg p-6 md:p-10 border border-slate-200">
            
            {/* Video Player */}
            {sermon.youtubeVideoId ? (
              <div className="rounded-2xl overflow-hidden shadow-xs mb-8 ring-1 ring-slate-200 bg-slate-900">
                <YouTubeLiteEmbed
                  videoId={sermon.youtubeVideoId}
                  title={sermon.title}
                  thumbnailUrl={sermon.thumbnailUrl}
                  className="w-full aspect-video"
                />
              </div>
            ) : sermon.thumbnailUrl ? (
              <div className="aspect-video w-full rounded-2xl overflow-hidden mb-8 relative shadow-xs ring-1 ring-slate-200 bg-slate-50">
                <Image
                  src={sermon.thumbnailUrl}
                  alt={sermon.thumbnailAlt || sermon.title}
                  fill
                  className="object-cover"
                />
              </div>
            ) : null}

            {/* Details */}
            <div className="flex flex-wrap gap-6 text-slate-900/80 mb-8 border-b border-slate-200 pb-8">
              {sermon.speaker && (
                <div className="flex items-center gap-2">
                  <User className="w-5 h-5 text-stonehill-primary" />
                  <span className="font-medium text-lg">{sermon.speaker}</span>
                </div>
              )}
              {formattedDate && (
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-stonehill-primary" />
                  <span className="font-medium text-lg">{formattedDate}</span>
                </div>
              )}
            </div>

            <div className="prose prose-lg max-w-none prose-headings:text-stonehill-primary prose-p:text-slate-900/80 leading-relaxed">
              {sermon.scripture && (
                <blockquote className="border-l-4 border-stonehill-accent pl-6 italic text-slate-900 bg-slate-50 p-6 rounded-r-2xl mb-10 shadow-xs">
                  <p className="m-0 text-xl leading-relaxed">{sermon.scripture}</p>
                </blockquote>
              )}
              
              <h2 className="text-2xl font-bold tracking-tight mb-4 text-slate-900">{str(frame, "contentHeading")}</h2>
              <div className="whitespace-pre-wrap">
                {sermon.description}
              </div>
            </div>
          </div>
        </div>
      </section>
        )}
      />
    </main>
  );
}
