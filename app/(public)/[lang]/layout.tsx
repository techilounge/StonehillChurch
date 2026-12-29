import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "../../globals.css";
import { RootDocument, rootMetadata, rootViewport } from "../../rootDocument";
import { LOCALE_LABELS, isPublishedLocale, publishedLocales } from "@/lib/i18n/config";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { TranslationNotice } from "@/components/i18n/TranslationNotice";
import { TopAnnouncementBar } from "@/components/public/TopAnnouncementBar";
import { JsonLd } from "@/components/seo/JsonLd";
import { organizationJsonLd, placeJsonLd, siteSettingsToSeoSettings } from "@/lib/seo";

import { AppCheckInit } from "@/components/public/AppCheckInit";
import { PopupController } from "@/components/public/PopupController";
import { LiveStatusProvider } from "@/components/public/LiveStatusProvider";

export const revalidate = 300;

// One cached copy of every public page per published language. English
// addresses have no prefix: proxy.ts rewrites /events to /en/events.
export function generateStaticParams() {
  return publishedLocales().map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  return rootMetadata();
}

export const viewport: Viewport = rootViewport;

export default async function PublicLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}>) {
  const { lang } = await params;
  if (!isPublishedLocale(lang)) notFound();

  const { getCachedSiteSettings } = await import("@/lib/data/siteSettings");
  const { getLocalizedMenus } = await import("@/lib/data/menus");
  const { localizeItem } = await import("@/lib/translation/localize");
  const { getLatestSermon } = await import("@/lib/data/sermons");
  const { getYoutubeSettings } = await import("@/lib/data/youtubeSettings");
  const { getSitePage, sectionById } = await import("@/lib/data/sitePages");
  
  const [englishSettings, menus, latestSermon, youtubeSettings, chromePage] = await Promise.all([
    getCachedSiteSettings(),
    getLocalizedMenus(),
    getLatestSermon(),
    getYoutubeSettings(),
    getSitePage("site-chrome"),
  ]);
  // The footer tagline in the page's language.
  const siteSettings =
    (await localizeItem("settings", englishSettings, { id: () => "site", label: () => "Site tagline" })) ?? englishSettings;
  // Header, footer and live-banner wording (Pages → "Header and footer").
  const chrome = sectionById(chromePage, "chrome");
  
  const initialIsLive = !!latestSermon?.isLive || !!youtubeSettings.showLiveBanner;
  const seoSettings = siteSettingsToSeoSettings(siteSettings);

  return (
    <RootDocument lang={LOCALE_LABELS[lang].htmlLang}>
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <LiveStatusProvider initialIsLive={initialIsLive}>
        <TopAnnouncementBar chrome={chrome} />
        <PublicHeader settings={siteSettings} headerMenu={menus.header} chrome={chrome} />
        <TranslationNotice />
        {/*
         * Skip-to-content anchor. NOT a <main> element — each (public) page
         * already wraps its content in its own <main> for proper landmark
         * semantics. Nesting <main> here caused React 19/Turbopack to flag a
         * hydration mismatch because browsers auto-close the outer <main> when
         * they parse a nested one, breaking the SSR/CSR DOM agreement.
         */}
        <div id="main-content" tabIndex={-1}>
          {children}
        </div>
        <PublicFooter settings={siteSettings} footerMenu={menus.footer} chrome={chrome} />
      {/*
       * JSON-LD lives at the bottom of the layout as the last child of the
       * outer div. Placing it here (rather than as a Fragment sibling at the
       * top) avoids hydration mismatches with React 19 + Turbopack, which
       * sometimes shifts <script> elements out of their declared position
       * during SSR. Position-in-body has no SEO impact — crawlers parse
       * ld+json anywhere in the document.
       */}
      <JsonLd data={[organizationJsonLd(seoSettings), placeJsonLd(seoSettings)]} />
      <AppCheckInit />
      <PopupController />
      </LiveStatusProvider>
    </div>
    </RootDocument>
  );
}

