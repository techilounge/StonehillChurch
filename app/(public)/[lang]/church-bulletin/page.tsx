import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHero, SiteSections } from "@/components/site-pages/SiteSections";
import { PreviewBanner } from "@/components/site-pages/PreviewBanner";
import { BulletinsList } from "@/components/site-pages/DynamicLists";
import { getSitePage } from "@/lib/data/sitePages";
import { getBulletins } from "@/lib/data/resources";
import { createSitePageMetadata } from "@/lib/seoMetadata";

export async function generateMetadata(): Promise<Metadata> {
  return createSitePageMetadata("church-bulletin");
}

export default async function ChurchBulletinPage() {
  const [page, bulletins] = await Promise.all([getSitePage("church-bulletin"), getBulletins()]);
  if (!page.published) notFound();

  return (
    <main className="flex min-h-screen flex-col bg-slate-50 pb-24">
      <PreviewBanner show={page.isPreview} />
      <SiteHero hero={page.body.hero} />
      <SiteSections
        sections={page.body.siteSections}
        render={(section) => (section.type === "dynamicList" ? <BulletinsList section={section} bulletins={bulletins} /> : undefined)}
      />
    </main>
  );
}
