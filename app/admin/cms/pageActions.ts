"use server";

import { getCurrentAdminSession } from "@/lib/api/adminSession";
import { CmsAdminError, deleteCmsDocument } from "@/lib/data/adminCms";
import { revalidateCmsModule } from "@/lib/cmsRevalidate";
import {
  createPagePreviewLink,
  discardCustomPageDraft,
  discardSitePageDraft,
  ensureSitePages,
  publishSitePage,
  restoreSitePageRevision,
  revokePagePreviewLink,
  saveCustomPageDraft,
  saveSitePageDraft,
  SitePageError,
  unpublishSitePage,
  type SitePageDraftInput,
} from "@/lib/data/sitePagesAdmin";

/** Server actions for Pages: built-in page editing, drafts and preview links. */

export type PageActionResponse<T = null> =
  | { ok: true; data: T }
  | { ok: false; error: { message: string; code?: string; fieldErrors?: Record<string, string> } };

function fail(error: unknown): PageActionResponse<never> {
  if (error instanceof SitePageError) {
    return { ok: false, error: { message: error.message, code: error.code, fieldErrors: error.fieldErrors } };
  }
  if (error instanceof CmsAdminError) {
    const fieldErrors = error.fieldErrors
      ? Object.fromEntries(Object.entries(error.fieldErrors).map(([k, v]) => [k, v.join(" ")]))
      : undefined;
    return { ok: false, error: { message: error.message, code: error.code, fieldErrors } };
  }
  console.error("[Page Action Error]", error);
  return { ok: false, error: { message: "Something went wrong while saving. Please try again." } };
}

type Auth = Awaited<ReturnType<typeof getCurrentAdminSession>>;

async function run<T>(auth: Auth, fn: (session: Extract<Auth, { ok: true }>["session"]) => Promise<T>): Promise<PageActionResponse<T>> {
  if (!auth.ok) return { ok: false, error: { message: auth.message } };
  try {
    return { ok: true, data: await fn(auth.session) };
  } catch (error) {
    return fail(error);
  }
}

export async function ensureSitePagesAction() {
  return run(await getCurrentAdminSession(), (session) => ensureSitePages(session));
}

export async function saveSitePageDraftAction(id: string, input: SitePageDraftInput) {
  return run(await getCurrentAdminSession(), async (session) => {
    await saveSitePageDraft(id, input, session);
    return null;
  });
}

export async function discardSitePageDraftAction(id: string) {
  return run(await getCurrentAdminSession(), async (session) => {
    await discardSitePageDraft(id, session);
    return null;
  });
}

export async function publishSitePageAction(id: string, input?: SitePageDraftInput) {
  return run(await getCurrentAdminSession(), async (session) => {
    await publishSitePage(id, session, input);
    return null;
  });
}

export async function unpublishSitePageAction(id: string, confirmTitle: string) {
  return run(await getCurrentAdminSession(), async (session) => {
    await unpublishSitePage(id, confirmTitle, session);
    return null;
  });
}

export async function restoreSitePageRevisionAction(id: string, revisionId: string) {
  return run(await getCurrentAdminSession(), async (session) => {
    await restoreSitePageRevision(id, revisionId, session);
    return null;
  });
}

export async function createPagePreviewLinkAction(id: string) {
  return run(await getCurrentAdminSession(), (session) => createPagePreviewLink(id, session));
}

export async function revokePagePreviewLinkAction(id: string) {
  return run(await getCurrentAdminSession(), async (session) => {
    await revokePagePreviewLink(id, session);
    return null;
  });
}

export async function saveCustomPageDraftAction(id: string, input: unknown) {
  return run(await getCurrentAdminSession(), async (session) => {
    await saveCustomPageDraft(id, input, session);
    return null;
  });
}

export async function discardCustomPageDraftAction(id: string) {
  return run(await getCurrentAdminSession(), async (session) => {
    await discardCustomPageDraft(id, session);
    return null;
  });
}

/** Moves a custom page to the Trash. A live page needs its title typed. */
export async function trashCustomPageAction(id: string, confirmTitle: string) {
  return run(await getCurrentAdminSession(), async (session) => {
    await deleteCmsDocument("pages", id, session, { confirmTitle });
    revalidateCmsModule("pages");
    return null;
  });
}

/** Deletes a trashed custom page for good. */
export async function deleteCustomPageAction(id: string) {
  return run(await getCurrentAdminSession(), async (session) => {
    await deleteCmsDocument("pages", id, session, { hardDelete: true });
    revalidateCmsModule("pages");
    return null;
  });
}
