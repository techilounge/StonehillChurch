"use client";

import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { Languages } from "lucide-react";
import { DEFAULT_LOCALE, stripLocale } from "@/lib/i18n/config";
import { useCurrentLocale } from "./LocaleLink";
import { rememberLocale } from "./LanguageSwitcher";
import { useMessages } from "./useMessages";

/**
 * A slim note under the header on Spanish and Swahili pages: their content
 * is machine translated (editors can correct it in the admin). Links to the
 * same page in English and remembers that choice.
 */
export function TranslationNotice() {
  const locale = useCurrentLocale();
  const pathname = usePathname() ?? "/";
  const t = useMessages();
  if (locale === DEFAULT_LOCALE) return null;

  return (
    <div className="border-b border-slate-200 bg-slate-100 text-slate-700">
      <p className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-2 gap-y-1 px-6 py-2 text-xs sm:text-sm lg:px-8">
        <Languages className="h-4 w-4 shrink-0 text-stonehill-primary" aria-hidden="true" />
        <span>{t.translation.note}</span>
        {/* next/link, not LocaleLink: this link leaves the current language on purpose. */}
        <NextLink
          href={stripLocale(pathname)}
          hrefLang="en"
          onClick={() => rememberLocale(DEFAULT_LOCALE)}
          className="font-semibold text-stonehill-primary underline underline-offset-2 hover:text-stonehill-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-stonehill-accent focus-visible:ring-offset-2 rounded-xs"
        >
          {t.translation.viewEnglish}
        </NextLink>
      </p>
    </div>
  );
}
