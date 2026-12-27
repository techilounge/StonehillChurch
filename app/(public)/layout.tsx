import { PublicFooter } from "@/components/layout/PublicFooter";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { TopAnnouncementBar } from "@/components/public/TopAnnouncementBar";
import { JsonLd } from "@/components/seo/JsonLd";
import { organizationJsonLd, placeJsonLd, siteSettingsToSeoSettings } from "@/lib/seo";

import { AppCheckInit } from "@/components/public/AppCheckInit";
import { PopupController } from "@/components/public/PopupController";
import { LiveStatusProvider } from "@/components/public/LiveStatusProvider";

export const revalidate = 300;

export default async function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { getCachedSiteSettings } = await import("@/lib/data/siteSettings");
  const { getCachedMenus } = await import("@/lib/data/menus");
  const { getLatestSermon } = await import("@/lib/data/sermons");
  const { getYoutubeSettings } = await import("@/lib/data/youtubeSettings");
  const { getSitePage, sectionById } = await import("@/lib/data/sitePages");
  
  const [siteSettings, menus, latestSermon, youtubeSettings, chromePage] = await Promise.all([
    getCachedSiteSettings(),
    getCachedMenus(),
    getLatestSermon(),
    getYoutubeSettings(),
    getSitePage("site-chrome"),
  ]);
  // Header, footer and live-banner wording (Pages → "Header and footer").
  const chrome = sectionById(chromePage, "chrome");
  
  const initialIsLive = !!latestSermon?.isLive || !!youtubeSettings.showLiveBanner;
  const seoSettings = siteSettingsToSeoSettings(siteSettings);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <LiveStatusProvider initialIsLive={initialIsLive}>
        <TopAnnouncementBar chrome={chrome} />
        <PublicHeader settings={siteSettings} headerMenu={menus.header} chrome={chrome} />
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
  );
}

