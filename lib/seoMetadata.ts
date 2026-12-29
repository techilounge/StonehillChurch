import "server-only";

import type { Metadata } from "next";
import {
  createMetadata,
  createPageMetadata,
  siteSettingsToSeoSettings,
  type SiteSeoSettings,
} from "@/lib/seo";
import { getLocale } from "@/lib/i18n/server";

type PublicPageMetadataConfig = {
  cmsSlug?: string;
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
};

export async function createPublicPageMetadata({
  cmsSlug,
  settings: providedSettings,
  ...fallback
}: PublicPageMetadataConfig): Promise<Metadata> {
  const [page, siteSettings] = await Promise.all([
    cmsSlug
      ? import("@/lib/data/pages").then(({ getPageBySlug }) => getPageBySlug(cmsSlug))
      : Promise.resolve(null),
    providedSettings
      ? Promise.resolve(null)
      : import("@/lib/data/siteSettings").then(({ getCachedSiteSettings }) =>
          getCachedSiteSettings(),
        ),
  ]);
  const settings = providedSettings ?? siteSettingsToSeoSettings(siteSettings ?? {});
  const locale = await getLocale();

  if (cmsSlug) {
    return createPageMetadata(page, { ...fallback, settings, locale });
  }

  return createMetadata({ ...fallback, settings, locale });
}

/**
 * Metadata for a built-in site page, from its Pages record (or its default
 * content before the record exists). A draft shown through a preview link
 * previews its SEO fields too, and is never indexed.
 */
export async function createSitePageMetadata(key: string): Promise<Metadata> {
  const [{ getSitePage }, { getCachedSiteSettings }] = await Promise.all([
    import("@/lib/data/sitePages"),
    import("@/lib/data/siteSettings"),
  ]);
  const [page, siteSettings] = await Promise.all([getSitePage(key), getCachedSiteSettings()]);
  const { def, body } = page;
  const titleText = body.seoTitle || body.title || def.seoTitle;
  return createMetadata({
    title: def.route === "/" ? { absolute: titleText } : titleText,
    description: body.seoDescription || def.seoDescription,
    path: def.route,
    image: body.seoImage || undefined,
    modifiedTime: page.updatedAt ?? undefined,
    settings: siteSettingsToSeoSettings(siteSettings ?? {}),
    noIndex: page.isPreview,
    noIndexFollow: !page.isPreview && def.noIndexFollow === true,
    locale: await getLocale(),
  });
}
