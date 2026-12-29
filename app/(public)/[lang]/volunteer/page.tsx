import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VolunteerForm } from "@/components/forms/public/VolunteerForm";
import { formText, SiteHero, SiteSections } from "@/components/site-pages/SiteSections";
import { PreviewBanner } from "@/components/site-pages/PreviewBanner";
import { getSitePage } from "@/lib/data/sitePages";
import { createSitePageMetadata } from "@/lib/seoMetadata";

export async function generateMetadata(): Promise<Metadata> {
  return createSitePageMetadata("volunteer");
}

export default async function VolunteerPage() {
  const page = await getSitePage("volunteer");
  if (!page.published) notFound();

  return (
    <main className="flex min-h-screen flex-col bg-slate-50">
      <PreviewBanner show={page.isPreview} />
      <SiteHero hero={page.body.hero} />
      <SiteSections sections={page.body.siteSections} form={(section) => <VolunteerForm {...formText(section)} />} />
    </main>
  );
}
