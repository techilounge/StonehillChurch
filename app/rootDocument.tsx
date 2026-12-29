import type { Metadata, Viewport } from "next";
import { Yeseva_One, Reenie_Beanie, Roboto } from "next/font/google";
import {
  DEFAULT_SITE_DESCRIPTION,
  DEFAULT_SITE_NAME,
  DEFAULT_SITE_URL,
  normalizeSiteUrl,
} from "@/lib/seo";
import { siteIcons } from "@/lib/siteIcons";

/*
 * Shared by the two root layouts: the public site (app/(public)/[lang]) and
 * the admin (app/admin). They are separate root layouts so the public one can
 * set <html lang> from the address (/es/… → lang="es") while staying cached.
 */

const roboto = Roboto({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-roboto",
});

const yesevaOne = Yeseva_One({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  variable: "--font-yeseva",
});

const reenieBeanie = Reenie_Beanie({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  variable: "--font-reenie",
});

export async function rootMetadata(): Promise<Metadata> {
  const { getCachedSiteSettings } = await import("@/lib/data/siteSettings");
  const siteSettings = await getCachedSiteSettings();

  return {
    title: {
      default: DEFAULT_SITE_NAME,
      template: "%s | Stonehill SDA Church",
    },
    description: DEFAULT_SITE_DESCRIPTION,
    metadataBase: new URL(normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL)),
    alternates: {
      canonical: "/",
    },
    icons: siteIcons(siteSettings?.["general.favicon_url"]),
    openGraph: {
      title: DEFAULT_SITE_NAME,
      description: DEFAULT_SITE_DESCRIPTION,
      url: "/",
      siteName: DEFAULT_SITE_NAME,
      type: "website",
    },
    twitter: {
      card: "summary",
      title: DEFAULT_SITE_NAME,
      description: DEFAULT_SITE_DESCRIPTION,
    },
  };
}

export const rootViewport: Viewport = {
  themeColor: "#1e3f66",
};

export function RootDocument({ lang, children }: { lang: string; children: React.ReactNode }) {
  return (
    <html
      lang={lang}
      // globals.css sets smooth scrolling; this tells Next 16 to switch it
      // off during route changes so navigation jumps instead of animating.
      data-scroll-behavior="smooth"
      className={`${roboto.variable} ${yesevaOne.variable} ${reenieBeanie.variable}`}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
