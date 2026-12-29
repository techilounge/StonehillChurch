import "server-only";
import { unstable_rethrow } from "next/navigation";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminFirestore } from "@/lib/firebaseAdmin";
import { translateTexts } from "./google";
import { addTranslations, resolveUnits, type StoredUnit, type TranslatedLocale } from "./resolve";
import type { ContentKind, Unit } from "./units";

/**
 * Translations live in the server-only "translations" collection, one
 * document per content item ("event--abc123"), holding every text unit with
 * its Spanish and Swahili versions. Firestore rules deny browsers access.
 */
export const TRANSLATIONS_COLLECTION = "translations";

export type TranslationDoc = {
  kind: ContentKind;
  refId: string;
  label: string;
  units: StoredUnit[];
  updatedAt?: unknown;
};

export type ItemToLocalize = { id: string; label: string; units: Unit[] };

export function translationDocId(kind: ContentKind, id: string): string {
  return `${kind}--${id}`.replace(/[/\s]/g, "_").slice(0, 400);
}

/** Machine translation can be switched off (tests, emergencies) without a deploy of code. */
export function machineTranslationEnabled(): boolean {
  return process.env.TRANSLATION_DISABLED !== "1";
}

let warned = false;
function warnOnce(message: string, error: unknown) {
  if (warned) return;
  warned = true;
  console.error(`[translation] ${message}`, error);
}

/**
 * Translations for a batch of items in one language: path → text per item
 * id. Missing text is machine-translated and saved. Never throws: anything
 * that cannot be translated simply stays English.
 */
export async function translateItems(
  kind: ContentKind,
  items: ItemToLocalize[],
  locale: TranslatedLocale,
): Promise<Map<string, Map<string, string>>> {
  const result = new Map<string, Map<string, string>>();
  const withText = items.filter((item) => item.units.length > 0);
  if (withText.length === 0) return result;

  try {
    const db = getAdminFirestore();
    const refs = withText.map((item) => db.collection(TRANSLATIONS_COLLECTION).doc(translationDocId(kind, item.id)));
    const snaps = await db.getAll(...refs);
    const resolved = withText.map((item, i) => {
      const stored = (snaps[i].exists ? (snaps[i].data() as TranslationDoc).units : undefined) ?? [];
      return resolveUnits(item.units, stored, locale);
    });

    // One Cloud Translation request (chunked) for everything still missing.
    const missing = resolved.flatMap((r, i) => r.missing.map((unit) => ({ item: i, unit })));
    const fresh = new Map<number, { path: string; text: string; source: string }[]>();
    if (missing.length > 0 && machineTranslationEnabled()) {
      try {
        const texts = await translateTexts(missing.map((m) => m.unit.text), locale);
        missing.forEach((m, i) => {
          const list = fresh.get(m.item) ?? [];
          list.push({ path: m.unit.path, text: texts[i], source: m.unit.text });
          fresh.set(m.item, list);
        });
      } catch (error) {
        // Next.js signals (dynamic rendering, etc.) must reach the framework.
        unstable_rethrow(error);
        warnOnce("Cloud Translation failed; showing English for now.", error);
      }
    }

    const writes: Promise<unknown>[] = [];
    resolved.forEach((r, i) => {
      const replacements = new Map(r.replacements);
      const added = fresh.get(i) ?? [];
      for (const t of added) replacements.set(t.path, t.text);
      result.set(withText[i].id, replacements);
      if (r.changed || added.length > 0) writes.push(saveResolved(kind, withText[i], refs[i], locale, added));
    });
    await Promise.all(writes);
  } catch (error) {
    unstable_rethrow(error);
    warnOnce("Could not load or save translations; showing English.", error);
  }
  return result;
}

/** Re-resolves against the latest stored copy inside a transaction, so concurrent Spanish and Swahili saves merge. */
async function saveResolved(
  kind: ContentKind,
  item: ItemToLocalize,
  ref: FirebaseFirestore.DocumentReference,
  locale: TranslatedLocale,
  added: { path: string; text: string; source: string }[],
) {
  const db = getAdminFirestore();
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const stored = (snap.exists ? (snap.data() as TranslationDoc).units : undefined) ?? [];
    const { next } = resolveUnits(item.units, stored, locale);
    tx.set(ref, {
      kind,
      refId: item.id,
      label: item.label.slice(0, 200),
      units: addTranslations(next, locale, added),
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
}
