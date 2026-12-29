import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHero, SiteSections } from "@/components/site-pages/SiteSections";
import { PreviewBanner } from "@/components/site-pages/PreviewBanner";
import { ResourcesList } from "@/components/site-pages/DynamicLists";
import { getSitePage } from "@/lib/data/sitePages";
import { getResources } from "@/lib/data/resources";
import { getSiteSettings } from "@/lib/data/siteSettings";
import { createSitePageMetadata } from "@/lib/seoMetadata";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd, siteSettingsToSeoSettings } from "@/lib/seo";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return createSitePageMetadata("resources");
}

export default async function ResourcesPage() {
  const [page, resources, siteSettings] = await Promise.all([
    getSitePage("resources"),
    getResources(),
    getSiteSettings(),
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
            { name: t.breadcrumbs.resources, path: "/resources" },
          ],
          seoSettings.siteUrl,
        )}
      />
      <PreviewBanner show={page.isPreview} />
      {/* The resource list is pinned first and overlaps the hero. */}
      <SiteHero hero={page.body.hero} hasOverlap />
      <SiteSections
        sections={page.body.siteSections}
        render={(section) =>
          section.type === "dynamicList" ? <ResourcesList section={section} resources={resources} overlap /> : undefined
        }
      />
    </main>
  );
}
