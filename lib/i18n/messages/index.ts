import { DEFAULT_LOCALE, isLocale, type Locale } from "../config";
import { en, type Messages } from "./en";
import { es } from "./es";
import { sw } from "./sw";

export type { Messages };

export const MESSAGES: Record<Locale, Messages> = { en, es, sw };

/** The fixed site wording for a language (English for anything unknown). */
export function messagesFor(locale: unknown): Messages {
  return MESSAGES[isLocale(locale) ? locale : DEFAULT_LOCALE];
}
