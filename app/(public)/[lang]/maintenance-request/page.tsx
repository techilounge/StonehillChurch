import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MaintenanceRequestForm } from "@/components/forms/public/MaintenanceRequestForm";
import { formText, SiteHero, SiteSections } from "@/components/site-pages/SiteSections";
import { PreviewBanner } from "@/components/site-pages/PreviewBanner";
import { getSitePage } from "@/lib/data/sitePages";
import { createSitePageMetadata } from "@/lib/seoMetadata";

export async function generateMetadata(): Promise<Metadata> {
  return createSitePageMetadata("maintenance-request");
}

export default async function MaintenanceRequestPage() {
  const page = await getSitePage("maintenance-request");
  if (!page.published) notFound();

  return (
    <main className="flex min-h-screen flex-col bg-slate-50">
      <PreviewBanner show={page.isPreview} />
      <SiteHero hero={page.body.hero} />
      <SiteSections sections={page.body.siteSections} form={(section) => <MaintenanceRequestForm {...formText(section)} />} />
    </main>
  );
}
