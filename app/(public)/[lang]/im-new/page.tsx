import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Clock, MapPin } from "lucide-react";
import { getSiteSettings } from "@/lib/data/siteSettings";
import { getSitePage } from "@/lib/data/sitePages";
import { createSitePageMetadata } from "@/lib/seoMetadata";
import { getContactInfo, serviceTimesText } from "@/lib/siteInfo";
import { CtaButtons, SiteHero, SiteSections } from "@/components/site-pages/SiteSections";
import { PreviewBanner } from "@/components/site-pages/PreviewBanner";
import { buttonsOf, str } from "@/components/site-pages/fields";
import type { SiteSection } from "@/lib/sitePages/types";

export async function generateMetadata(): Promise<Metadata> {
  return createSitePageMetadata("im-new");
}

function JoinUs({ section, settings }: { section: SiteSection; settings: Record<string, unknown> }) {
  const { address } = getContactInfo(settings);
  const timesText = serviceTimesText(settings);
  const hasButtons = buttonsOf(section, "buttons").length > 0;
  return (
    <section className="py-16 md:py-24 bg-slate-50 overflow-hidden">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-3xl shadow-xs p-8 md:p-12 border border-slate-200 flex flex-col md:flex-row items-center gap-12">
          <div className="flex-1">
            <h2 className="text-3xl font-bold tracking-tight mb-6 text-stonehill-primary">{str(section, "heading")}</h2>

            <div className="space-y-6">
              {timesText && (
              <div className="flex items-start gap-4">
                <Clock className="w-6 h-6 text-stonehill-accent shrink-0 mt-1" />
                <div>
                  <h4 className="font-bold text-slate-900">{str(section, "timesLabel")}</h4>
                  <div className="text-slate-900/80 whitespace-pre-wrap">
                    {timesText}
                  </div>
                </div>
              </div>
              )}

              {address && (
              <div className="flex items-start gap-4">
                <MapPin className="w-6 h-6 text-stonehill-accent shrink-0 mt-1" />
                <div>
                  <h4 className="font-bold text-slate-900">{str(section, "locationLabel")}</h4>
                  <p className="text-slate-900/80">
                    {address}
                  </p>
                </div>
              </div>
              )}
            </div>
          </div>

          <div className="flex-1 w-full text-center md:text-left">
            <h3 className="text-2xl font-bold tracking-tight mb-4 text-slate-900">{str(section, "ctaHeading")}</h3>
            <p className="text-slate-900/80 mb-6">
              {str(section, "ctaText")}
            </p>
            {hasButtons && (
              <div className="flex flex-col sm:flex-row items-center justify-center md:justify-start gap-4">
                <CtaButtons section={section} layout="" />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default async function ImNewPage() {
  const [page, settings] = await Promise.all([getSitePage("im-new"), getSiteSettings()]);
  if (!page.published) notFound();

  return (
    <main className="flex min-h-screen flex-col bg-slate-50">
      <PreviewBanner show={page.isPreview} />
      <SiteHero hero={page.body.hero} />
      <SiteSections
        sections={page.body.siteSections}
        settings={settings}
        render={(section) => (section.type === "joinUs" ? <JoinUs section={section} settings={settings} /> : undefined)}
      />
    </main>
  );
}
