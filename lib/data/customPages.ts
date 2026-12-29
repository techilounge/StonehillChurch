import "server-only";

import { cache } from "react";
import { getAdminFirestore } from "@/lib/firebaseAdmin";
import { collections } from "@/lib/constants/collections";
import type { PageContent } from "@/types/content";
import { PUBLISHED } from "@/types/shared";
import { getSitePageDef, isRoutable, systemSlugTarget } from "@/lib/sitePages/registry";
import { CUSTOM_PAGE_DRAFT_FIELDS, pickDraftFields } from "@/lib/sitePages/draftFields";
import { readPreviewDraft } from "./pageDrafts";
import { logDataFallback, serializeData, withReadTimeout, type Serialized } from "./utils";
import { byId, localizeItem } from "@/lib/translation/localize";

export type CustomPageResult =
  | { kind: "page"; page: Serialized<PageContent>; isPreview: boolean }
  | { kind: "redirect"; to: string }
  | { kind: "missing" };

function serializePage(id: string, data: Record<string, unknown>): Serialized<PageContent> {
  const serialized = serializeData({ id, ...data } as unknown as PageContent);
  // builderData crosses into a Client Component, so it must be plain JSON.
  if (serialized.builderData) serialized.builderData = JSON.parse(JSON.stringify(serialized.builderData));
  return serialized;
}

/**
 * What the catch-all route shows for a slug: a custom page (with its draft
 * applied when opened through a preview link), a redirect for built-in pages
 * and renamed pages, or nothing.
 */
async function loadCustomPage(slug: string): Promise<CustomPageResult> {
  const system = systemSlugTarget(slug);
  if (system !== undefined) return system ? { kind: "redirect", to: system } : { kind: "missing" };

  try {
    const db = getAdminFirestore();
    const pages = db.collection(collections.pages);
    const snapshot = await withReadTimeout(pages.where("slug", "==", slug).limit(5).get());

    for (const doc of snapshot.docs) {
      const data = doc.data();
      if (typeof data.systemKey === "string") {
        const def = getSitePageDef(data.systemKey);
        return def && isRoutable(def) ? { kind: "redirect", to: def.route } : { kind: "missing" };
      }
    }

    const published = snapshot.docs.find((d) => d.data().status === PUBLISHED);
    for (const doc of published ? [published, ...snapshot.docs.filter((d) => d !== published)] : snapshot.docs) {
      const data = doc.data();
      const preview = await readPreviewDraft(doc.id);
      const isPreview = preview !== null;
      if (data.status !== PUBLISHED && !isPreview) continue;
      const shown = preview ? { ...data, ...pickDraftFields(preview.fields, CUSTOM_PAGE_DRAFT_FIELDS) } : data;
      return { kind: "page", page: serializePage(doc.id, shown), isPreview };
    }

    // A page that was renamed keeps answering at its old address.
    // (Filtered in code, so no composite index is needed.)
    const renamed = await withReadTimeout(pages.where("previousSlugs", "array-contains", slug).limit(5).get());
    const live = renamed.docs.find((d) => d.data().status === PUBLISHED);
    const target = live?.data().slug;
    if (typeof target === "string" && target && target !== slug) return { kind: "redirect", to: `/${target}` };
    return { kind: "missing" };
  } catch (error) {
    logDataFallback("getCustomPage", error);
    return { kind: "missing" };
  }
}

/** Published custom pages in the page's language; previews stay English. */
async function loadLocalizedCustomPage(slug: string): Promise<CustomPageResult> {
  const result = await loadCustomPage(slug);
  if (result.kind !== "page" || result.isPreview) return result;
  const page = await localizeItem("page", result.page, byId((p) => p.title));
  return { ...result, page: page ?? result.page };
}

export const getCustomPage = cache(loadLocalizedCustomPage);
