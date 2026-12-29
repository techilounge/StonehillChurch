import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHero, SiteSections } from "@/components/site-pages/SiteSections";
import { PreviewBanner } from "@/components/site-pages/PreviewBanner";
import { AboutContent } from "@/components/site-pages/PageContent";
import { getSitePage } from "@/lib/data/sitePages";
import { getCachedSpacingTokens, getSiteSettings, getCachedMediaSettings } from "@/lib/data/siteSettings";
import { createSitePageMetadata } from "@/lib/seoMetadata";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd, siteSettingsToSeoSettings } from "@/lib/seo";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return createSitePageMetadata("about");
}

export default async function AboutPage() {
  const [page, siteSettings, spacingTokens, mediaSettings] = await Promise.all([
    getSitePage("about"),
    getSiteSettings(),
    getCachedSpacingTokens(),
    getCachedMediaSettings(),
  ]);
  if (!page.published) notFound();
  const seoSettings = siteSettingsToSeoSettings(siteSettings);
  const t = await getMessages();

  return (
    <main className="flex min-h-screen flex-col bg-slate-50">
      <JsonLd
        data={breadcrumbJsonLd(
          [
            { name: t.common.home, path: "/" },
            { name: t.breadcrumbs.about, path: "/about" },
          ],
          seoSettings.siteUrl,
        )}
      />
      <PreviewBanner show={page.isPreview} />
      {/* The page content is pinned first and overlaps the hero. */}
      <SiteHero hero={page.body.hero} hasOverlap />
      <SiteSections
        sections={page.body.siteSections}
        render={(section) =>
          section.type === "pageContent" ? (
            <AboutContent
              section={section}
              builderData={page.builderData}
              content={page.content}
              spacingTokens={spacingTokens}
              mediaSettings={mediaSettings}
            />
          ) : undefined
        }
      />
    </main>
  );
}
