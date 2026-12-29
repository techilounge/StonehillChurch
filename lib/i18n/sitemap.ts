import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";
import { DEFAULT_LOCALE, LOCALE_LABELS, localizePath, publishedLocales } from "@/lib/i18n/config";

/**
 * Once more than one language is published, every page is listed in each
 * language, each entry naming all its language versions (hreflang), with
 * English as the default for everyone else.
 */
export function withLanguageVersions(entries: MetadataRoute.Sitemap, siteUrl: string): MetadataRoute.Sitemap {
  const locales = publishedLocales();
  if (locales.length < 2) return entries;
  return entries.flatMap((entry) => {
    const path = new URL(entry.url).pathname;
    const languages: Record<string, string> = {};
    for (const locale of locales) languages[LOCALE_LABELS[locale].htmlLang] = absoluteUrl(localizePath(path, locale), siteUrl);
    languages["x-default"] = absoluteUrl(localizePath(path, DEFAULT_LOCALE), siteUrl);
    return locales.map((locale) => ({
      ...entry,
      url: absoluteUrl(localizePath(path, locale), siteUrl),
      alternates: { languages },
    }));
  });
}
