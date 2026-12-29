"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import { LOCALE_COOKIE, LOCALE_LABELS, isLocale, localizePath, publishedLocales, type Locale } from "@/lib/i18n/config";
import { useCurrentLocale } from "./LocaleLink";
import { useMessages } from "./useMessages";

/** Remember the choice for a year; proxy.ts sends unprefixed addresses to it. */
export function rememberLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}

/**
 * Language picker for the public header. A native select: works with a
 * keyboard, screen readers and phone pickers. Each option is written in its
 * own language ("Español"), with lang set so it is read correctly. Hidden
 * while English is the only published language.
 */
export function LanguageSwitcher({ className, id }: { className?: string; id: string }) {
  const locales = publishedLocales();
  const current = useCurrentLocale();
  const pathname = usePathname() ?? "/";
  const searchParams = useSearchParams();
  const router = useRouter();
  const t = useMessages();

  if (locales.length < 2) return null;

  const onChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const next = event.target.value;
    if (!isLocale(next) || next === current) return;
    rememberLocale(next);
    const query = searchParams?.toString();
    router.push(`${localizePath(pathname, next)}${query ? `?${query}` : ""}`);
  };

  return (
    <div className={cn("relative flex items-center", className)}>
      <label htmlFor={id} className="sr-only">
        {t.common.language}
      </label>
      <Globe className="pointer-events-none absolute left-2 h-4 w-4 text-slate-500" aria-hidden="true" />
      <select
        id={id}
        value={current}
        onChange={onChange}
        className="h-9 appearance-none rounded-md border border-slate-300 bg-white py-1 pl-7 pr-3 text-sm font-medium text-slate-800 hover:border-slate-400 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-stonehill-accent focus-visible:ring-offset-2"
      >
        {locales.map((locale) => (
          <option key={locale} value={locale} lang={LOCALE_LABELS[locale].htmlLang}>
            {LOCALE_LABELS[locale].native}
          </option>
        ))}
      </select>
    </div>
  );
}
