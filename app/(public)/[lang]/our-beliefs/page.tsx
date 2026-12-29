import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHero, SiteSections } from "@/components/site-pages/SiteSections";
import { PreviewBanner } from "@/components/site-pages/PreviewBanner";
import { BeliefsContent } from "@/components/site-pages/PageContent";
import { getSitePage } from "@/lib/data/sitePages";
import { getCachedSpacingTokens, getCachedMediaSettings } from "@/lib/data/siteSettings";
import { createSitePageMetadata } from "@/lib/seoMetadata";

export async function generateMetadata(): Promise<Metadata> {
  return createSitePageMetadata("our-beliefs");
}

export default async function OurBeliefsPage() {
  const [page, spacingTokens, mediaSettings] = await Promise.all([
    getSitePage("our-beliefs"),
    getCachedSpacingTokens(),
    getCachedMediaSettings(),
  ]);
  if (!page.published) notFound();

  return (
    <main className="flex min-h-screen flex-col bg-slate-50">
      <PreviewBanner show={page.isPreview} />
      <SiteHero hero={page.body.hero} />
      <SiteSections
        sections={page.body.siteSections}
        render={(section) =>
          section.type === "pageContent" ? (
            <BeliefsContent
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
