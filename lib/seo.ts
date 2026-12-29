import "server-only";

import type { Metadata } from "next";
import type { ChurchEvent, Ministry, PageContent, Sermon } from "@/types/content";
import { DEFAULT_LOCALE, LOCALE_LABELS, localizePath, publishedLocales, type Locale } from "@/lib/i18n/config";

export const DEFAULT_SITE_NAME = "Stonehill Seventh-day Adventist Church";
export const DEFAULT_SITE_DESCRIPTION =
  "A welcoming Seventh-day Adventist church community.";
export const DEFAULT_SITE_URL = "https://stonehillchurch.org";

export type SiteSeoSettings = {
  siteName: string;
  description: string;
  siteUrl: string;
  defaultImage?: string;
  twitterHandle?: string;
  email?: string;
  phone?: string;
  address?: string;
  youtubeUrl?: string;
  facebookUrl?: string;
  instagramUrl?: string;
};

type SeoConfig = {
  title: string | { absolute: string };
  description?: string | null;
  path?: string;
  image?: string | null;
  type?: "website" | "article";
  publishedTime?: string | null;
  modifiedTime?: string | null;
  settings?: Partial<SiteSeoSettings>;
  noIndex?: boolean;
  noIndexFollow?: boolean;
  /** Language of the page; sets the canonical address and og:locale. English when left out. */
  locale?: Locale;
};

type SeoPageContent = Partial<PageContent>;
type SeoSermon = Pick<Sermon, "slug" | "title"> & Partial<Sermon>;
type SeoEvent = Pick<ChurchEvent, "slug" | "title"> & Partial<ChurchEvent>;
type SeoMinistry = Pick<Ministry, "slug" | "name"> & Partial<Ministry>;

type JsonLdValue =
  | string
  | number
  | boolean
  | null
  | JsonLdValue[]
  | { [key: string]: JsonLdValue | undefined };

export type JsonLd = { [key: string]: JsonLdValue | undefined };

function cleanString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

export function siteSettingsToSeoSettings(
  settings: Record<string, unknown> = {},
): SiteSeoSettings {
  // The public address comes from the deployment (NEXT_PUBLIC_SITE_URL), not
  // from Settings: old seed records held a domain that never existed.
  const siteUrl =
    cleanString(process.env.NEXT_PUBLIC_SITE_URL) ??
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined) ??
    DEFAULT_SITE_URL;

  return {
    siteName:
      cleanString(settings["seo.siteName"]) ??
      cleanString(settings["general.churchName"]) ??
      cleanString(settings.siteName) ??
      DEFAULT_SITE_NAME,
    description:
      cleanString(settings["seo.description"]) ??
      cleanString(settings["seo.defaultDescription"]) ??
      cleanString(settings["general.tagline"]) ??
      cleanString(settings.description) ??
      DEFAULT_SITE_DESCRIPTION,
    siteUrl: normalizeSiteUrl(siteUrl),
    defaultImage: cleanString(settings["seo.defaultImage"]) ?? cleanString(settings.defaultImage),
    twitterHandle: cleanString(settings["seo.twitterHandle"]) ?? cleanString(settings.twitterHandle),
    email: cleanString(settings["contact.email"]) ?? cleanString(settings.email),
    phone: cleanString(settings["contact.phone"]) ?? cleanString(settings.phone),
    // Settings → Contact Information is the only source of the address.
    address: cleanString(settings["contact.address"]) ?? cleanString(settings.address),
    youtubeUrl: cleanString(settings["social.youtube"]) ?? cleanString(settings.youtubeUrl),
    facebookUrl: cleanString(settings["social.facebook"]) ?? cleanString(settings.facebookUrl),
    instagramUrl: cleanString(settings["social.instagram"]) ?? cleanString(settings.instagramUrl),
  };
}

export function normalizeSiteUrl(siteUrl = DEFAULT_SITE_URL): string {
  const trimmed = siteUrl.trim().replace(/\/+$/, "");
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    return new URL(withProtocol).origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export function absoluteUrl(path = "/", siteUrl = DEFAULT_SITE_URL): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${normalizeSiteUrl(siteUrl)}${normalizedPath}`;
}

export function toIsoString(value: unknown): string | null {
  if (!value) {
    return null;
  }

  if (typeof value === "string") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }

  if (typeof value === "object" && value && "toDate" in value) {
    const timestamp = value as { toDate?: () => Date };
    if (typeof timestamp.toDate === "function") {
      return toIsoString(timestamp.toDate());
    }
  }

  return null;
}

/**
 * hreflang links for a page: its address in every published language, plus
 * English as the default for everyone else. None while only English is published.
 */
export function languageAlternates(path: string, siteUrl = DEFAULT_SITE_URL): Record<string, string> | undefined {
  const locales = publishedLocales();
  if (locales.length < 2) return undefined;
  const languages: Record<string, string> = {};
  for (const locale of locales) languages[LOCALE_LABELS[locale].htmlLang] = absoluteUrl(localizePath(path, locale), siteUrl);
  languages["x-default"] = absoluteUrl(localizePath(path, DEFAULT_LOCALE), siteUrl);
  return languages;
}

/**
 * Canonical address (in the page's language), hreflang links and og:locale
 * for a public page. Pages kept out of search results get no hreflang links.
 */
export function localeSeo(path: string, locale: Locale = DEFAULT_LOCALE, siteUrl = DEFAULT_SITE_URL, indexable = true) {
  const canonical = absoluteUrl(localizePath(path, locale), siteUrl);
  const languages = indexable ? languageAlternates(path, siteUrl) : undefined;
  const alternateLocale = publishedLocales()
    .filter((l) => l !== locale)
    .map((l) => LOCALE_LABELS[l].ogLocale);
  return {
    canonical,
    alternates: { canonical, ...(languages ? { languages } : {}) },
    openGraph: {
      locale: LOCALE_LABELS[locale].ogLocale,
      ...(alternateLocale.length > 0 ? { alternateLocale } : {}),
    },
  };
}

function truncateDescription(value: string | null | undefined, fallback: string): string {
  const text = cleanString(value) ?? fallback;
  return text.length > 160 ? `${text.slice(0, 157).trim()}...` : text;
}

export function createMetadata({
  title,
  description,
  path = "/",
  image,
  type = "website",
  publishedTime,
  modifiedTime,
  settings,
  noIndex = false,
  noIndexFollow = false,
  locale = DEFAULT_LOCALE,
}: SeoConfig): Metadata {
  const site = {
    siteName: settings?.siteName ?? DEFAULT_SITE_NAME,
    description: settings?.description ?? DEFAULT_SITE_DESCRIPTION,
    siteUrl: normalizeSiteUrl(settings?.siteUrl ?? DEFAULT_SITE_URL),
    defaultImage: settings?.defaultImage,
    twitterHandle: settings?.twitterHandle,
  };
  const titleText = typeof title === "string" ? title : title.absolute;
  const seo = localeSeo(path, locale, site.siteUrl, !noIndex && !noIndexFollow);
  const canonical = seo.canonical;
  const metadataDescription = truncateDescription(description, site.description);
  const imageUrl = image || site.defaultImage;
  const absoluteImage = imageUrl ? absoluteUrl(imageUrl, site.siteUrl) : undefined;

  const openGraphBase = {
    title: titleText,
    description: metadataDescription,
    url: canonical,
    siteName: site.siteName,
    ...seo.openGraph,
    ...(absoluteImage ? { images: [{ url: absoluteImage, alt: titleText }] } : {}),
  };

  return {
    title,
    description: metadataDescription,
    metadataBase: new URL(site.siteUrl),
    alternates: seo.alternates,
    openGraph:
      type === "article"
        ? {
            ...openGraphBase,
            type: "article",
            ...(publishedTime ? { publishedTime } : {}),
            ...(modifiedTime ? { modifiedTime } : {}),
          }
        : {
            ...openGraphBase,
            type: "website",
          },
    twitter: {
      card: absoluteImage ? "summary_large_image" : "summary",
      title: titleText,
      site: site.twitterHandle,
      description: metadataDescription,
      ...(absoluteImage ? { images: [absoluteImage] } : {}),
    },
    robots: noIndexFollow
      ? { index: false, follow: true }
      : noIndex
        ? { index: false, follow: false }
        : undefined,
  };
}

export function createPageMetadata(
  page: SeoPageContent | null,
  fallback: SeoConfig,
): Metadata {
  return createMetadata({
    ...fallback,
    title: page?.seoTitle || page?.title || fallback.title,
    description: page?.seoDescription || fallback.description,
    modifiedTime: toIsoString(page?.updatedAt),
  });
}

export function createSermonMetadata(
  sermon: SeoSermon,
  settings?: Partial<SiteSeoSettings>,
  locale?: Locale,
): Metadata {
  return createMetadata({
    title: sermon.seoTitle || sermon.title,
    description: sermon.seoDescription || sermon.description,
    path: `/sermons/${sermon.slug}`,
    image: sermon.thumbnailUrl,
    type: "article",
    publishedTime: toIsoString(sermon.sermonDate),
    modifiedTime: toIsoString(sermon.updatedAt),
    settings,
    locale,
  });
}

export function createEventMetadata(
  event: SeoEvent,
  settings?: Partial<SiteSeoSettings>,
  locale?: Locale,
): Metadata {
  return createMetadata({
    title: event.seoTitle || event.title,
    description: event.seoDescription || event.description,
    path: `/events/${event.slug}`,
    image: event.imageUrl,
    type: "article",
    publishedTime: toIsoString(event.startDateTime),
    modifiedTime: toIsoString(event.updatedAt),
    settings,
    locale,
  });
}

export function createMinistryMetadata(
  ministry: SeoMinistry,
  settings?: Partial<SiteSeoSettings>,
  locale?: Locale,
): Metadata {
  return createMetadata({
    title: ministry.seoTitle || ministry.name,
    description: ministry.seoDescription || ministry.shortDescription,
    path: `/ministries/${ministry.slug}`,
    image: ministry.imageUrl,
    type: "article",
    modifiedTime: toIsoString(ministry.updatedAt),
    settings,
    locale,
  });
}

/**
 * Splits a one-line US address ("4301 Kelly Ln, Pflugerville, TX 78660") into
 * its parts for structured data. Returns null when it does not look like one.
 */
export function parseUsAddress(address: string): { street: string; city: string; region: string; postalCode: string } | null {
  const match = address.trim().match(/^(.+?),\s*([^,]+?),\s*([A-Z]{2})\s+(\d{5}(?:-\d{4})?)$/);
  if (!match) return null;
  return { street: match[1].trim(), city: match[2].trim(), region: match[3], postalCode: match[4] };
}

function postalAddressJsonLd(settings: SiteSeoSettings): JsonLd | undefined {
  const parts = settings.address ? parseUsAddress(settings.address) : null;
  if (parts) {
    return {
      "@type": "PostalAddress",
      streetAddress: parts.street,
      addressLocality: parts.city,
      addressRegion: parts.region,
      postalCode: parts.postalCode,
      addressCountry: "US",
    };
  }

  if (settings.address) {
    return {
      "@type": "PostalAddress",
      streetAddress: settings.address,
    };
  }

  return undefined;
}

export function organizationJsonLd(settings: SiteSeoSettings): JsonLd {
  const sameAs = [
    settings.youtubeUrl,
    settings.facebookUrl,
    settings.instagramUrl,
  ].filter(Boolean) as string[];

  return {
    "@context": "https://schema.org",
    "@type": "ReligiousOrganization",
    name: settings.siteName,
    url: settings.siteUrl,
    description: settings.description,
    email: settings.email,
    telephone: settings.phone,
    address: postalAddressJsonLd(settings),
    sameAs,
  };
}

export function placeJsonLd(settings: SiteSeoSettings): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Place",
    name: settings.siteName,
    url: settings.siteUrl,
    address: postalAddressJsonLd(settings),
    telephone: settings.phone,
  };
}

export function breadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
  siteUrl: string,
): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path, siteUrl),
    })),
  };
}

export function eventJsonLd(event: SeoEvent, siteUrl: string): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.seoDescription || event.description,
    url: absoluteUrl(`/events/${event.slug}`, siteUrl),
    startDate: toIsoString(event.startDateTime),
    endDate: toIsoString(event.endDateTime),
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    location: event.location
      ? {
          "@type": "Place",
          name: event.location,
        }
      : undefined,
    image: event.imageUrl ? [absoluteUrl(event.imageUrl, siteUrl)] : undefined,
  };
}

export function videoObjectJsonLd(sermon: SeoSermon, siteUrl: string): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: sermon.title,
    description: sermon.seoDescription || sermon.description,
    thumbnailUrl: sermon.thumbnailUrl ? [absoluteUrl(sermon.thumbnailUrl, siteUrl)] : undefined,
    uploadDate: toIsoString(sermon.sermonDate ?? sermon.updatedAt ?? sermon.createdAt),
    embedUrl: sermon.youtubeVideoId
      ? `https://www.youtube-nocookie.com/embed/${sermon.youtubeVideoId}`
      : undefined,
    contentUrl: sermon.youtubeUrl,
  };
}

export function stringifyJsonLd(data: JsonLd | JsonLd[]): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
