import "server-only";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";
import { getLocale } from "@/lib/i18n/server";
import type { TranslatedLocale } from "./resolve";
import { translateItems } from "./store";
import { applyUnits, extractUnits, type ContentKind } from "./units";

type Describe<T> = {
  id: (item: T) => string;
  label: (item: T) => string;
  /** The part of the item that holds its text, when it is not the item itself. */
  source?: (item: T) => Record<string, unknown>;
  /** Puts the translated source back into the item. */
  replace?: (item: T, source: Record<string, unknown>) => T;
};

/**
 * CMS content in the language of the page being rendered. English (and the
 * admin, where there is no page language) gets the items back untouched.
 * Pass `locale` to localize for a specific language (backfill).
 */
export async function localizeList<T>(kind: ContentKind, items: T[], describe: Describe<T>, locale?: Locale): Promise<T[]> {
  const target = locale ?? (await getLocale());
  if (target === DEFAULT_LOCALE || items.length === 0) return items;

  const sourceOf = describe.source ?? ((item: T) => item as unknown as Record<string, unknown>);
  const prepared = items.map((item) => ({ item, source: sourceOf(item) }));
  const translations = await translateItems(
    kind,
    prepared.map(({ item, source }) => ({ id: describe.id(item), label: describe.label(item), units: extractUnits(kind, source) })),
    target as TranslatedLocale,
  );

  return prepared.map(({ item, source }) => {
    const replacements = translations.get(describe.id(item));
    if (!replacements || replacements.size === 0) return item;
    const translated = applyUnits(kind, source, replacements);
    return describe.replace ? describe.replace(item, translated) : (translated as unknown as T);
  });
}

export async function localizeItem<T>(kind: ContentKind, item: T | null, describe: Describe<T>, locale?: Locale): Promise<T | null> {
  if (item === null) return null;
  const [out] = await localizeList(kind, [item], describe, locale);
  return out;
}

/** The usual id and label of a Firestore-backed content item. */
export function byId<T extends { id: string }>(label: (item: T) => unknown): Describe<T> {
  return { id: (item) => item.id, label: (item) => String(label(item) ?? item.id) };
}
