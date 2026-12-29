import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/i18n/LocaleLink";
import { PageHero } from "@/components/public/PageHero";
import { SiteSections } from "@/components/site-pages/SiteSections";
import { PreviewBanner } from "@/components/site-pages/PreviewBanner";
import { str } from "@/components/site-pages/fields";
import { getSitePage, sectionById } from "@/lib/data/sitePages";
import { ContentImage } from "@/components/public/ContentImage";
import { formatEventDate, formatEventTime } from "@/lib/eventTime";
import { getI18n, getLocale, getMessages } from "@/lib/i18n/server";
import { JsonLd } from "@/components/seo/JsonLd";
import { getEventBySlug } from "@/lib/data/events";
import { getSiteSettings } from "@/lib/data/siteSettings";
import {
  breadcrumbJsonLd,
  createEventMetadata,
  createMetadata,
  eventJsonLd,
  siteSettingsToSeoSettings,
} from "@/lib/seo";
import { Calendar, Clock, MapPin, ExternalLink, ArrowLeft } from "lucide-react";

interface EventPageProps {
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

export async function generateMetadata({ params }: EventPageProps): Promise<Metadata> {
  const { slug } = await params;
  const t = await getMessages();
  const [event, siteSettings] = await Promise.all([
    getEventBySlug(slug),
    getSiteSettings(),
  ]);
  const seoSettings = siteSettingsToSeoSettings(siteSettings);

  if (!event) {
    return createMetadata({
      title: t.notFound.event,
      description: t.notFound.eventText,
      path: `/events/${slug}`,
      settings: seoSettings,
      noIndex: true,
      locale: await getLocale(),
    });
  }

  return createEventMetadata(event, seoSettings, await getLocale());
}

export default async function EventDetailPage({ params }: EventPageProps) {
  const { slug } = await params;
  const [event, siteSettings] = await Promise.all([
    getEventBySlug(slug),
    getSiteSettings(),
  ]);

  if (!event) {
    notFound();
  }

  // Labels and extra sections come from Pages (the "event-detail" template record).
  const page = await getSitePage("event-detail");
  const frame = sectionById(page, "frame");

  const seoSettings = siteSettingsToSeoSettings(siteSettings);
  // Church time (Central), whatever time zone the server runs in.
  const { locale, t } = await getI18n();
  const formattedDate = formatEventDate(event, locale);
  const formattedTime = formatEventTime(event, locale);

  return (
    <main className="flex min-h-screen flex-col bg-slate-50">
      <JsonLd
        data={[
          eventJsonLd(event, seoSettings.siteUrl),
          breadcrumbJsonLd(
            [
              { name: t.common.home, path: "/" },
              { name: t.breadcrumbs.events, path: "/events" },
              { name: event.title, path: `/events/${event.slug}` },
            ],
            seoSettings.siteUrl,
          ),
        ]}
      />
      {/* The image is shown in full below (flyers carry text), not as a darkened banner. */}
      <PreviewBanner show={page.isPreview} />
      <PageHero title={event.title} hasOverlap />

      <SiteSections
        sections={page.body.siteSections}
        render={(section) => section.type !== "detailFrame" ? undefined : (
      <section className="py-16 md:py-24 overflow-hidden -mt-16 md:-mt-24 relative z-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          
          {/* Back Link */}
          <div className="mb-6">
            <Link 
              href="/events" 
              className="inline-flex items-center gap-2 text-slate-900/60 hover:text-stonehill-accent font-medium transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              {str(frame, "backLabel")}
            </Link>
          </div>

          <div className="bg-white rounded-3xl shadow-lg overflow-hidden border border-slate-200 flex flex-col md:flex-row">
            
            {/* Main Content */}
            <div className="p-8 md:p-10 grow">
              {event.imageUrl && (
                <ContentImage
                  imageUrl={event.imageUrl}
                  alt={event.imageAlt || event.title}
                  aspectRatio={event.aspectRatio}
                  focalPointX={event.focalPointX}
                  focalPointY={event.focalPointY}
                  focalPointAuto={event.focalPointAuto}
                  className="mb-8"
                  priority
                />
              )}
              <h2 className="text-2xl font-bold tracking-tight mb-6 text-stonehill-primary border-b border-slate-200 pb-4">{str(frame, "contentHeading")}</h2>
              <div className="prose prose-lg max-w-none prose-headings:text-stonehill-primary prose-p:text-slate-900/80 prose-a:text-stonehill-accent hover:prose-a:text-stonehill-accent/80 leading-relaxed">
                <div className="whitespace-pre-wrap">
                  {event.description}
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="bg-slate-50 p-8 md:p-10 md:w-1/3 border-t md:border-t-0 md:border-l border-slate-200 flex flex-col gap-8">
              
              {formattedDate && (
                <div className="flex items-start gap-4">
                  <div className="bg-white p-3 rounded-full shadow-xs text-stonehill-primary ring-1 ring-slate-200">
                    <Calendar className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-500 uppercase tracking-wide">{str(frame, "dateLabel")}</p>
                    <p className="text-slate-900 font-medium leading-tight mt-1">{formattedDate}</p>
                  </div>
                </div>
              )}

              {formattedTime && (
                <div className="flex items-start gap-4">
                  <div className="bg-white p-3 rounded-full shadow-xs text-stonehill-primary ring-1 ring-slate-200">
                    <Clock className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-500 uppercase tracking-wide">{str(frame, "timeLabel")}</p>
                    <p className="text-slate-900 font-medium leading-tight mt-1">{formattedTime}</p>
                  </div>
                </div>
              )}

              {event.location && (
                <div className="flex items-start gap-4">
                  <div className="bg-white p-3 rounded-full shadow-xs text-stonehill-primary ring-1 ring-slate-200">
                    <MapPin className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-500 uppercase tracking-wide">{str(frame, "locationLabel")}</p>
                    <p className="text-slate-900 font-medium leading-tight mt-1">{event.location}</p>
                  </div>
                </div>
              )}

              {event.registrationUrl && (() => {
                // Treat undefined as true so existing events keep their current
                // open-in-new-tab behavior; admins can opt out per event.
                const openInNewTab = event.registrationOpenInNewTab !== false;
                return (
                  <div className="mt-4 pt-6 border-t border-slate-200">
                    <a
                      href={event.registrationUrl}
                      target={openInNewTab ? "_blank" : undefined}
                      rel={openInNewTab ? "noopener noreferrer" : undefined}
                      className="w-full flex items-center justify-center gap-2 bg-stonehill-accent hover:bg-stonehill-accent/90 text-slate-900 py-3.5 px-6 rounded-xl transition-all font-semibold shadow-xs hover:-translate-y-0.5"
                    >
                      {str(frame, "registerLabel")}
                      {openInNewTab && <ExternalLink className="w-4 h-4" />}
                    </a>
                  </div>
                );
              })()}

            </div>

          </div>
        </div>
      </section>
        )}
      />
    </main>
  );
}
