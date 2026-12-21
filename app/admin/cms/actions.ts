"use server";

import { getCurrentAdminSession } from "@/lib/api/adminSession";
import {
  createCmsDocument,
  updateCmsDocument,
  publishCmsDocument,
  unpublishCmsDocument,
  archiveCmsDocument,
  deleteCmsDocument,
  restoreCmsDocument,
  reorderCmsDocuments,
  CmsAdminError,
  type CmsModule,
} from "@/lib/data/adminCms";
import type { CmsDocument } from "@/lib/data/adminCms";
import { revalidateCmsModule } from "@/lib/cmsRevalidate";

export type CmsActionResponse<T = CmsDocument> =
  | { ok: true; data: T }
  | { ok: false; error: { message: string; code?: string; fieldErrors?: Record<string, string[]> } };

function handleCmsError(error: unknown): CmsActionResponse<never> {
  if (error instanceof CmsAdminError) {
    return {
      ok: false,
      error: {
        message: error.message,
        code: error.code,
        fieldErrors: error.fieldErrors,
      },
    };
  }
  
  // Unexpected errors can carry internal details (Firestore index URLs,
  // project IDs). Log them server-side only and return a generic message.
  console.error("[CMS Action Error]", error);
  return {
    ok: false,
    error: {
      message: "Something went wrong while saving. Please try again, or contact a site administrator if it keeps happening.",
    },
  };
}

export async function createDocumentAction(
  module: CmsModule,
  input: unknown,
  options?: { id?: string }
): Promise<CmsActionResponse> {
  try {
    const auth = await getCurrentAdminSession();
    if (!auth.ok) {
      return { ok: false, error: { message: auth.message } };
    }

    const payload = { ...(input as Record<string, unknown>) };
    if (module === "pages" && !payload.sections) {
      payload.sections = []; // Stub missing sections array
    }

    const result = await createCmsDocument(module, payload, auth.session, options);
    revalidateCmsModule(module, result as unknown as Record<string, unknown>);
    return { ok: true, data: result };
  } catch (error) {
    return handleCmsError(error);
  }
}

export async function updateDocumentAction(
  module: CmsModule,
  id: string,
  input: unknown
): Promise<CmsActionResponse> {
  try {
    const auth = await getCurrentAdminSession();
    if (!auth.ok) {
      return { ok: false, error: { message: auth.message } };
    }

    const result = await updateCmsDocument(module, id, input, auth.session);
    revalidateCmsModule(module, result as unknown as Record<string, unknown>);
    return { ok: true, data: result };
  } catch (error) {
    return handleCmsError(error);
  }
}

export async function publishDocumentAction(
  module: CmsModule,
  id: string
): Promise<CmsActionResponse> {
  try {
    const auth = await getCurrentAdminSession();
    if (!auth.ok) {
      return { ok: false, error: { message: auth.message } };
    }

    const result = await publishCmsDocument(module, id, auth.session);
    revalidateCmsModule(module, result as unknown as Record<string, unknown>);
    return { ok: true, data: result };
  } catch (error) {
    return handleCmsError(error);
  }
}

export async function unpublishDocumentAction(
  module: CmsModule,
  id: string
): Promise<CmsActionResponse> {
  try {
    const auth = await getCurrentAdminSession();
    if (!auth.ok) {
      return { ok: false, error: { message: auth.message } };
    }

    const result = await unpublishCmsDocument(module, id, auth.session);
    revalidateCmsModule(module, result as unknown as Record<string, unknown>);
    return { ok: true, data: result };
  } catch (error) {
    return handleCmsError(error);
  }
}

export async function archiveDocumentAction(
  module: CmsModule,
  id: string
): Promise<CmsActionResponse> {
  try {
    const auth = await getCurrentAdminSession();
    if (!auth.ok) {
      return { ok: false, error: { message: auth.message } };
    }

    const result = await archiveCmsDocument(module, id, auth.session);
    revalidateCmsModule(module, result as unknown as Record<string, unknown>);
    return { ok: true, data: result };
  } catch (error) {
    return handleCmsError(error);
  }
}

export async function restoreDocumentAction(
  module: CmsModule,
  id: string
): Promise<CmsActionResponse> {
  try {
    const auth = await getCurrentAdminSession();
    if (!auth.ok) {
      return { ok: false, error: { message: auth.message } };
    }

    const result = await restoreCmsDocument(module, id, auth.session);
    revalidateCmsModule(module, result as unknown as Record<string, unknown>);
    return { ok: true, data: result };
  } catch (error) {
    return handleCmsError(error);
  }
}

export async function deleteDocumentAction(
  module: CmsModule,
  id: string,
  hardDelete: boolean = false
): Promise<CmsActionResponse<{ id: string; archived: boolean; deleted: boolean }>> {
  try {
    const auth = await getCurrentAdminSession();
    if (!auth.ok) {
      return { ok: false, error: { message: auth.message } };
    }

    const result = await deleteCmsDocument(module, id, auth.session, { hardDelete });
    revalidateCmsModule(module);
    return { ok: true, data: result };
  } catch (error) {
    return handleCmsError(error);
  }
}

export async function reorderDocumentsAction(
  module: CmsModule,
  orderedIds: string[]
): Promise<CmsActionResponse<{ success: boolean }>> {
  try {
    const auth = await getCurrentAdminSession();
    if (!auth.ok) {
      return { ok: false, error: { message: auth.message } };
    }

    await reorderCmsDocuments(module, orderedIds, auth.session);

    revalidateCmsModule(module);
    return { ok: true, data: { success: true } };
  } catch (error) {
    return handleCmsError(error);
  }
}
