"use client";

import { useCurrentLocale } from "./LocaleLink";
import { messagesFor, type Messages } from "@/lib/i18n/messages";

/**
 * The fixed site wording for the page's language, for client components.
 * Server components use getMessages() from lib/i18n/server instead.
 */
export function useMessages(): Messages {
  return messagesFor(useCurrentLocale());
}
