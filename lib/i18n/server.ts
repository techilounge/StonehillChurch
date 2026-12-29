import "server-only";
import { lang } from "next/root-params";
import { unstable_rethrow } from "next/navigation";
import { DEFAULT_LOCALE, isLocale, type Locale } from "./config";
import { messagesFor, type Messages } from "./messages";

/**
 * The language of the public page being rendered, read from the [lang] route
 * segment. English outside the public site (admin) or if it cannot be read.
 */
export async function getLocale(): Promise<Locale> {
  try {
    const value = await lang();
    return isLocale(value) ? value : DEFAULT_LOCALE;
  } catch (error) {
    // Let Next's own signals (dynamic rendering, not-found, redirects) through.
    unstable_rethrow(error);
    return DEFAULT_LOCALE;
  }
}

/** The fixed site wording for the page being rendered. */
export async function getMessages(): Promise<Messages> {
  return messagesFor(await getLocale());
}

/** Both at once, for components that format dates as well as text. */
export async function getI18n(): Promise<{ locale: Locale; t: Messages }> {
  const locale = await getLocale();
  return { locale, t: messagesFor(locale) };
}
