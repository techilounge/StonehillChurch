/**
 * Small, framework-free helpers for the Page Builder workspace (tabs, which
 * tab a form field lives on, and the local recovery key). Kept separate so
 * they can be unit-tested without rendering the editor.
 */

export type EditorTab = "builder" | "content" | "seo" | "settings";

export const EDITOR_TABS: { id: EditorTab; label: string }[] = [
  { id: "builder", label: "Page Builder" },
  { id: "content", label: "Content Details" },
  { id: "seo", label: "SEO & Metadata" },
  { id: "settings", label: "Page Settings" },
];

const PAGE_FIELDS: Record<string, EditorTab> = {
  title: "content",
  slug: "content",
  heroEnabled: "content",
  heroSubtitle: "content",
  heroImageUrl: "content",
  backLinkEnabled: "content",
  backLinkLabel: "content",
  backLinkHref: "content",
  seoTitle: "seo",
  seoDescription: "seo",
  status: "settings",
  pageBackground: "settings",
  builderData: "builder",
  content: "builder",
};

const MINISTRY_FIELDS: Record<string, EditorTab> = {
  name: "content",
  slug: "content",
  category: "content",
  shortDescription: "content",
  leaderName: "content",
  leaderEmail: "content",
  meetingTime: "content",
  ctaLabel: "content",
  ctaHref: "content",
  openInNewTab: "content",
  imageUrl: "content",
  imageAlt: "content",
  seoTitle: "seo",
  seoDescription: "seo",
  status: "settings",
  sortOrder: "settings",
  featured: "settings",
  builderData: "builder",
  longDescription: "builder",
};

/**
 * The tab a server field error belongs on. Nested paths such as
 * "builderData.sections.0.id" use their first segment; unknown fields go to
 * Content Details, where most required fields are.
 */
export function fieldTab(module: "pages" | "ministries", field: string): EditorTab {
  const head = field.split(/[.[]/)[0];
  const map = module === "ministries" ? MINISTRY_FIELDS : PAGE_FIELDS;
  return map[head] ?? "content";
}

/** localStorage key for the unsaved-work recovery copy of one document. */
export function recoveryKey(module: "pages" | "ministries", id: string | undefined, sitePageId?: string): string {
  if (sitePageId) return `stonehill:pb-recovery:site:${sitePageId}`;
  return `stonehill:pb-recovery:${module}:${id ?? "new"}`;
}
