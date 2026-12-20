import type { Metadata, Viewport } from "next";
import { Yeseva_One, Reenie_Beanie, Roboto } from "next/font/google";
import {
  DEFAULT_SITE_DESCRIPTION,
  DEFAULT_SITE_NAME,
  DEFAULT_SITE_URL,
  normalizeSiteUrl,
} from "@/lib/seo";
import "./globals.css";

const roboto = Roboto({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

const yesevaOne = Yeseva_One({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  variable: "--font-display",
});

const reenieBeanie = Reenie_Beanie({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  variable: "--font-handwritten",
});

export async function generateMetadata(): Promise<Metadata> {
  const { getCachedSiteSettings } = await import("@/lib/data/siteSettings");
  const siteSettings = await getCachedSiteSettings();
  const faviconUrl = typeof siteSettings?.["general.favicon_url"] === "string" 
    ? siteSettings["general.favicon_url"] 
    : "/favicon.ico";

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
    icons: {
      icon: faviconUrl,
    },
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

export const viewport: Viewport = {
  themeColor: "#1e3f66",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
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
