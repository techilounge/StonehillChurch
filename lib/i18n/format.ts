/**
 * Language-aware formatting for the public site. Dates are always shown in
 * the church's time zone so the server and every browser print the same text.
 */
import { DEFAULT_LOCALE, type Locale } from "./config";

/** The Intl locale used for dates and numbers in each site language. */
const INTL_LOCALES: Record<Locale, string> = {
  en: "en-US",
  // US Spanish: "sábado, 26 de diciembre de 2026", "1:00 p.m."
  es: "es-US",
  sw: "sw",
};

export function intlLocale(locale: Locale = DEFAULT_LOCALE): string {
  return INTL_LOCALES[locale] ?? INTL_LOCALES[DEFAULT_LOCALE];
}

/**
 * Service times on the site are written in 12-hour form ("9:30 AM"), so
 * generated times follow suit in every language.
 */
export function withClock(options: Intl.DateTimeFormatOptions): Intl.DateTimeFormatOptions {
  return options.hour !== undefined && options.hour12 === undefined ? { ...options, hour12: true } : options;
}

/** Fills "{name}" placeholders: fill("Play {title}", { title: "Hymn" }). */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : match,
  );
}
