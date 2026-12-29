import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Clock, MapPin } from "lucide-react";
import { getSiteSettings } from "@/lib/data/siteSettings";
import { getSitePage } from "@/lib/data/sitePages";
import { createSitePageMetadata } from "@/lib/seoMetadata";
import { getContactInfo, serviceTimesText } from "@/lib/siteInfo";
import { PlanYourVisitForm } from "@/components/forms/public/PlanYourVisitForm";
import { formText, PrivacyNote, SiteHero, SiteSections } from "@/components/site-pages/SiteSections";
import { PreviewBanner } from "@/components/site-pages/PreviewBanner";
import { str } from "@/components/site-pages/fields";
import type { SiteSection } from "@/lib/sitePages/types";

export async function generateMetadata(): Promise<Metadata> {
  return createSitePageMetadata("plan-your-visit");
}

function VisitMain({ section, settings }: { section: SiteSection; settings: Record<string, unknown> }) {
  const { address } = getContactInfo(settings);
  const timesText = serviceTimesText(settings);
  const formIntro = str(section, "formIntro");
  return (
    <section className="py-16 bg-white border-b border-slate-200 overflow-hidden">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">

          {/* When and Where */}
          <div>
            <h2 className="text-3xl font-bold tracking-tight mb-8 text-stonehill-primary">{str(section, "heading")}</h2>

            <div className="space-y-8">
              {timesText && (
              <div className="flex items-start gap-4 bg-slate-50 p-6 rounded-2xl border border-slate-200 shadow-xs">
                <Clock className="w-8 h-8 text-stonehill-accent shrink-0 mt-1" />
                <div>
                  <h3 className="text-xl font-bold tracking-tight text-slate-900 mb-2">{str(section, "timesLabel")}</h3>
                  <div className="text-slate-900/80 whitespace-pre-wrap leading-relaxed text-lg">
                    {timesText}
                  </div>
                </div>
              </div>
              )}

              {address && (
              <div className="flex items-start gap-4 bg-slate-50 p-6 rounded-2xl border border-slate-200 shadow-xs">
                <MapPin className="w-8 h-8 text-stonehill-accent shrink-0 mt-1" />
                <div>
                  <h3 className="text-xl font-bold tracking-tight text-slate-900 mb-2">{str(section, "locationLabel")}</h3>
                  <div className="text-slate-900/80 whitespace-pre-wrap leading-relaxed text-lg mb-4">
                    {address}
                  </div>
                </div>
              </div>
              )}
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-xs">
            <h2 className="text-2xl font-bold tracking-tight mb-4 text-stonehill-primary">{str(section, "formHeading")}</h2>
            {formIntro && <p className="text-slate-900/80 mb-8">{formIntro}</p>}

            <PlanYourVisitForm {...formText(section)} />
            <PrivacyNote section={section} />
          </div>

        </div>
      </div>
    </section>
  );
}

export default async function PlanYourVisitPage() {
  const [page, settings] = await Promise.all([getSitePage("plan-your-visit"), getSiteSettings()]);
  if (!page.published) notFound();

  return (
    <main className="flex min-h-screen flex-col bg-slate-50">
      <PreviewBanner show={page.isPreview} />
      <SiteHero hero={page.body.hero} />
      <SiteSections
        sections={page.body.siteSections}
        settings={settings}
        render={(section) => (section.type === "visitMain" ? <VisitMain section={section} settings={settings} /> : undefined)}
      />
    </main>
  );
}
