"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentAdminSession } from "@/lib/api/adminSession";
import { resetTranslation, saveTranslationEdit, translateAllPublished } from "@/lib/data/translationsAdmin";
import { revalidatePublicLayout } from "@/lib/publicRevalidate";

export type TranslationActionResult = { ok: true; message?: string } | { ok: false; message: string };

const fieldSchema = z.object({
  docId: z.string().min(1).max(400),
  path: z.string().min(1).max(400),
  locale: z.enum(["es", "sw"]),
});

function failure(error: unknown, fallback: string): TranslationActionResult {
  console.error("[translations]", error);
  return { ok: false, message: error instanceof Error && error.message ? error.message : fallback };
}

/** Every public page in every language shows the new wording. */
function refresh(docId?: string) {
  revalidatePublicLayout();
  revalidatePath("/admin/translations");
  if (docId) revalidatePath(`/admin/translations/${docId}`);
}

export async function saveTranslationAction(input: { docId: string; path: string; locale: "es" | "sw"; text: string }): Promise<TranslationActionResult> {
  const auth = await getCurrentAdminSession("content:update");
  if (!auth.ok) return { ok: false, message: auth.message };
  const parsed = fieldSchema.extend({ text: z.string().max(20_000) }).safeParse(input);
  if (!parsed.success) return { ok: false, message: "That change could not be saved." };
  try {
    await saveTranslationEdit(auth.session, parsed.data.docId, parsed.data.path, parsed.data.locale, parsed.data.text);
    refresh(parsed.data.docId);
    return { ok: true };
  } catch (error) {
    return failure(error, "That change could not be saved.");
  }
}

export async function resetTranslationAction(input: { docId: string; path: string; locale: "es" | "sw" }): Promise<TranslationActionResult> {
  const auth = await getCurrentAdminSession("content:update");
  if (!auth.ok) return { ok: false, message: auth.message };
  const parsed = fieldSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "That field could not be re-translated." };
  try {
    await resetTranslation(auth.session, parsed.data.docId, parsed.data.path, parsed.data.locale);
    refresh(parsed.data.docId);
    return { ok: true };
  } catch (error) {
    return failure(error, "That field could not be re-translated.");
  }
}

export async function translateAllAction(): Promise<TranslationActionResult> {
  const auth = await getCurrentAdminSession("content:publish");
  if (!auth.ok) return { ok: false, message: auth.message };
  try {
    const { items } = await translateAllPublished(auth.session);
    refresh();
    return { ok: true, message: `Checked ${items} published items in Spanish and Swahili.` };
  } catch (error) {
    return failure(error, "Translating everything did not finish. Please try again.");
  }
}
