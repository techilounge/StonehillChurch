/**
 * How stored translations are matched to the current English content.
 * Pure: the Firestore and Cloud Translation parts live in store.ts.
 */
import type { Unit } from "./units";
import { textHash } from "./units";

export type TranslatedLocale = "es" | "sw";

export type TranslationEntry = {
  text: string;
  /** Fingerprint of the English this translation was made from. */
  sourceHash: string;
  /** Written or corrected by an editor; never replaced automatically. */
  edited?: boolean;
  /** Edited, but the English has changed since: an editor should check it. */
  stale?: boolean;
};

export type StoredUnit = {
  path: string;
  /** The English text currently at this path. */
  source: string;
  hash: string;
  es?: TranslationEntry;
  sw?: TranslationEntry;
};

export type EntryStatus = "auto" | "edited" | "stale" | "missing";

export function entryStatus(unit: StoredUnit, locale: TranslatedLocale): EntryStatus {
  const entry = unit[locale];
  if (!entry) return "missing";
  if (entry.edited) return entry.stale || entry.sourceHash !== unit.hash ? "stale" : "edited";
  return entry.sourceHash === unit.hash ? "auto" : "missing";
}

export type Resolution = {
  /** path → translated text for units that have a usable translation. */
  replacements: Map<string, string>;
  /** Units that still need a machine translation. */
  missing: Unit[];
  /** The stored list brought up to date (before adding new translations). */
  next: StoredUnit[];
  /** Whether `next` differs from what was stored. */
  changed: boolean;
};

/**
 * Matches the content's current units with stored translations for one
 * language. A translation is used when it was made from the same English;
 * an editor's correction is kept (and flagged) even after the English
 * changes; text that moved within the page keeps its translation.
 */
export function resolveUnits(units: Unit[], stored: StoredUnit[], locale: TranslatedLocale): Resolution {
  const byPath = new Map(stored.map((u) => [u.path, u]));
  const byHash = new Map<string, TranslationEntry>();
  for (const u of stored) {
    const entry = u[locale];
    if (entry && !entry.stale && entry.sourceHash) byHash.set(entry.sourceHash, entry);
  }

  const replacements = new Map<string, string>();
  const missing: Unit[] = [];
  const next: StoredUnit[] = [];
  const seen = new Set<string>();
  let changed = false;

  for (const unit of units) {
    if (seen.has(unit.path)) continue;
    seen.add(unit.path);
    const hash = textHash(unit.text);
    const previous = byPath.get(unit.path);
    const current: StoredUnit = previous ? { ...previous } : { path: unit.path, source: unit.text, hash };
    if (!previous || previous.source !== unit.text || previous.hash !== hash) {
      current.source = unit.text;
      current.hash = hash;
      changed = true;
    }

    const entry = current[locale];
    if (entry && entry.sourceHash === hash) {
      replacements.set(unit.path, entry.text);
    } else if (entry?.edited) {
      if (!entry.stale) {
        current[locale] = { ...entry, stale: true };
        changed = true;
      }
      replacements.set(unit.path, entry.text);
    } else {
      const moved = byHash.get(hash);
      if (moved) {
        current[locale] = { text: moved.text, sourceHash: hash, ...(moved.edited ? { edited: true } : {}) };
        replacements.set(unit.path, moved.text);
        changed = true;
      } else {
        missing.push(unit);
      }
    }
    next.push(current);
  }

  // Keep editors' work for text that disappeared (it may come back); drop the rest.
  for (const u of stored) {
    if (seen.has(u.path)) continue;
    if (u.es?.edited || u.sw?.edited) next.push(u);
    else changed = true;
  }

  return { replacements, missing, next, changed };
}

/** Adds fresh machine translations to a resolved list. */
export function addTranslations(
  next: StoredUnit[],
  locale: TranslatedLocale,
  translated: { path: string; text: string; source: string }[],
): StoredUnit[] {
  const byPath = new Map(translated.map((t) => [t.path, t]));
  return next.map((u) => {
    const t = byPath.get(u.path);
    if (!t || u[locale]?.edited) return u;
    return { ...u, [locale]: { text: t.text, sourceHash: textHash(t.source) } };
  });
}
