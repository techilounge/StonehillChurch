import "server-only";

import { cookies, draftMode } from "next/headers";
import { getAdminFirestore } from "@/lib/firebaseAdmin";
import { collections } from "@/lib/constants/collections";
import { previewCookieMatches, PREVIEW_COOKIE } from "@/lib/sitePages/previewToken";
import { withReadTimeout } from "./utils";

/**
 * Unpublished changes and the preview-link hash live in a subcollection
 * (pages/{id}/drafts/current), not on the page record: published records are
 * readable by anyone through the client SDK, while no security rule opens
 * this subcollection, so only the server can read a draft.
 */
export const DRAFT_SUBCOLLECTION = "drafts";
export const DRAFT_DOC_ID = "current";
export const REVISIONS_SUBCOLLECTION = "revisions";

export function draftRef(pageId: string) {
  return getAdminFirestore().collection(collections.pages).doc(pageId).collection(DRAFT_SUBCOLLECTION).doc(DRAFT_DOC_ID);
}

export function revisionsRef(pageId: string) {
  return getAdminFirestore().collection(collections.pages).doc(pageId).collection(REVISIONS_SUBCOLLECTION);
}

export type PreviewDraft = {
  /** Draft field values (empty when the link previews the live page). */
  fields: Record<string, unknown>;
};

/**
 * The draft to show for this page, when the visitor opened a valid preview
 * link for it. Draft Mode is off while pages are prerendered or regenerated,
 * so the cookie and the draft are read only on a preview request.
 */
export async function readPreviewDraft(pageId: string): Promise<PreviewDraft | null> {
  const draft = await draftMode();
  if (!draft.isEnabled) return null;
  const cookie = (await cookies()).get(PREVIEW_COOKIE)?.value;
  if (!cookie || !cookie.startsWith(`${pageId}.`)) return null;
  const snapshot = await withReadTimeout(draftRef(pageId).get());
  const data = snapshot.data();
  if (!data || !previewCookieMatches(cookie, pageId, data.previewToken)) return null;
  const fields = data.fields && typeof data.fields === "object" ? (data.fields as Record<string, unknown>) : {};
  return { fields };
}
