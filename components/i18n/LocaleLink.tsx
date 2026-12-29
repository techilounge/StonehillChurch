"use client";

import * as React from "react";
import NextLink from "next/link";
import { useParams } from "next/navigation";
import { DEFAULT_LOCALE, isLocale, isLocalizablePath, localizePath, type Locale } from "@/lib/i18n/config";

/** The language of the public page being shown ("en" outside the public site). */
export function useCurrentLocale(): Locale {
  const params = useParams<{ lang?: string }>();
  return isLocale(params?.lang) ? params.lang : DEFAULT_LOCALE;
}

/** The href for this page's language: "/events" → "/es/events" on a Spanish page. */
export function useLocalizedHref() {
  const locale = useCurrentLocale();
  return React.useCallback(
    (href: string) => (isLocalizablePath(href) ? localizePath(href, locale) : href),
    [locale],
  );
}

type LinkProps = React.ComponentProps<typeof NextLink>;

/**
 * next/link that keeps the visitor in their language: an internal page
 * address gets the current language prefix; other links are unchanged.
 */
const LocaleLink = React.forwardRef<HTMLAnchorElement, LinkProps>(function LocaleLink({ href, ...rest }, ref) {
  const localize = useLocalizedHref();
  const finalHref = typeof href === "string" ? localize(href) : href;
  return <NextLink ref={ref} href={finalHref} {...rest} />;
});

export default LocaleLink;
