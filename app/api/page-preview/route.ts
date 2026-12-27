import { cookies, draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { getAdminFirestore } from "@/lib/firebaseAdmin";
import { collections } from "@/lib/constants/collections";
import { PREVIEW_COOKIE, previewCookieValue, previewTokenValid } from "@/lib/sitePages/previewToken";
import { draftRef } from "@/lib/data/pageDrafts";
import { previewPathFor } from "@/lib/sitePages/previewTarget";

export const dynamic = "force-dynamic";

function message(text: string, status: number) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Preview link</title></head><body style="font-family:system-ui,sans-serif;max-width:36rem;margin:4rem auto;padding:0 1rem;color:#0f172a"><h1 style="font-size:1.25rem">Preview link</h1><p>${text}</p><p><a href="/">Go to the home page</a></p></body></html>`;
  return new Response(html, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}

/**
 * Opens a page's unpublished draft from a shareable preview link. No sign-in
 * is needed: the link's token is checked against the hash stored on the page
 * record, and it stops working when it expires or an editor revokes it.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const pageId = searchParams.get("page") ?? "";
  const token = searchParams.get("token") ?? "";
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(pageId) || !/^[A-Za-z0-9_-]{16,128}$/.test(token)) {
    return message("This preview link is not valid.", 400);
  }

  let path: string | null = null;
  let expiresAt: Date | null = null;
  try {
    const [snapshot, draftSnapshot] = await Promise.all([
      getAdminFirestore().collection(collections.pages).doc(pageId).get(),
      draftRef(pageId).get(),
    ]);
    const data = snapshot.data();
    const draft = draftSnapshot.data();
    if (!snapshot.exists || !data || !draft || !previewTokenValid(token, draft.previewToken)) {
      return message("This preview link has expired or was turned off. Ask the editor for a new link.", 410);
    }
    const stored = (draft.previewToken as { expiresAt?: { toDate?: () => Date } }).expiresAt;
    expiresAt = typeof stored?.toDate === "function" ? stored.toDate() : null;
    path = await previewPathFor(data);
  } catch (error) {
    console.error("[page-preview] Could not open preview:", error);
    return message("The preview could not be opened. Please try again.", 500);
  }
  if (!path) {
    return message("There is nothing to show for this preview yet (for a detail template, publish at least one item first).", 404);
  }

  (await draftMode()).enable();
  (await cookies()).set(PREVIEW_COOKIE, previewCookieValue(pageId, token), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    ...(expiresAt ? { expires: expiresAt } : {}),
  });
  // The path comes from the page record, never from the query string.
  redirect(path);
}
