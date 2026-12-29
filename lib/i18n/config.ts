/**
 * Languages the public site can be shown in. English is the default and keeps
 * its unprefixed addresses (/events); other languages live under a prefix
 * (/es/events, /sw/events).
 *
 * A language is only reachable once it is listed in PUBLISHED, so the
 * routing can ship before its translations do. NEXT_PUBLIC_PREVIEW_LOCALES
 * (comma separated) adds languages for a local or preview build only.
 */
export const LOCALES = ["en", "es", "sw"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

/** Cookie remembering the visitor's chosen language. */
export const LOCALE_COOKIE = "NEXT_LOCALE";

export const LOCALE_LABELS: Record<Locale, { native: string; english: string; htmlLang: string; ogLocale: string }> = {
  en: { native: "English", english: "English", htmlLang: "en", ogLocale: "en_US" },
  es: { native: "Español", english: "Spanish", htmlLang: "es", ogLocale: "es_US" },
  sw: { native: "Kiswahili", english: "Swahili", htmlLang: "sw", ogLocale: "sw_KE" },
};

const PUBLISHED: readonly Locale[] = ["en", "es", "sw"];

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

function previewLocales(): Locale[] {
  return (process.env.NEXT_PUBLIC_PREVIEW_LOCALES ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(isLocale);
}

/** Languages visitors can reach, English first. */
export function publishedLocales(): Locale[] {
  const set = new Set<Locale>([DEFAULT_LOCALE, ...PUBLISHED, ...previewLocales()]);
  return LOCALES.filter((l) => set.has(l));
}

export function isPublishedLocale(value: unknown): value is Locale {
  return isLocale(value) && publishedLocales().includes(value);
}

/**
 * The language prefix of a public path, if any: "/es/events" → "es".
 * English never has a prefix in public addresses.
 */
export function localeFromPath(pathname: string): Locale | null {
  const first = pathname.split("/")[1] ?? "";
  return isLocale(first) ? first : null;
}

/** "/es/events" → "/events"; "/es" → "/". */
export function stripLocale(pathname: string): string {
  const locale = localeFromPath(pathname);
  if (!locale) return pathname || "/";
  const rest = pathname.slice(locale.length + 1);
  return rest === "" ? "/" : rest;
}

/** The public address of `path` in `locale`: ("/events", "es") → "/es/events". */
export function localizePath(path: string, locale: Locale): string {
  const clean = stripLocale(path.startsWith("/") ? path : `/${path}`);
  if (locale === DEFAULT_LOCALE) return clean;
  return clean === "/" ? `/${locale}` : `/${locale}${clean}`;
}

/**
 * Whether an href points at a public page of this site that should carry the
 * language prefix (not admin, API, files, anchors or other websites).
 */
export function isLocalizablePath(href: string): boolean {
  if (!href.startsWith("/") || href.startsWith("//")) return false;
  const path = href.split(/[?#]/)[0];
  if (/^\/(admin|api|_next)(\/|$)/.test(path)) return false;
  if (/\.[a-z0-9]+$/i.test(path)) return false;
  return true;
}
