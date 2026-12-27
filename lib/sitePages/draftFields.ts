/**
 * Record fields a draft may hold. A draft is stored on the record under
 * `draft` and applied over the live fields only when shown through a preview
 * link, so saving a draft never changes the public page.
 */

/** Built-in site pages (structured sections). */
export const SITE_PAGE_DRAFT_FIELDS = ["title", "seoTitle", "seoDescription", "seoImage", "hero", "siteSections", "builderData", "content"] as const;

/** Custom pages made with the page builder. */
export const CUSTOM_PAGE_DRAFT_FIELDS = [
  "title",
  "content",
  "builderData",
  "seoTitle",
  "seoDescription",
  "heroEnabled",
  "heroSubtitle",
  "heroImageUrl",
  "backLinkEnabled",
  "backLinkLabel",
  "backLinkHref",
  "pageBackground",
] as const;

export function pickDraftFields(source: Record<string, unknown>, fields: readonly string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of fields) {
    if (source[key] !== undefined) out[key] = source[key];
  }
  return out;
}
