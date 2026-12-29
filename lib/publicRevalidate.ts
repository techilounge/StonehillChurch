import "server-only";

import { revalidatePath } from "next/cache";

/*
 * Public pages are files under app/(public)/[lang]/, served for every language
 * (English through a rewrite of the unprefixed address). Refreshing by
 * address ("/events") would miss those cached copies, so refresh by route
 * file instead, which covers every language at once.
 * tests/cache/revalidate-paths.test.ts checks every route named here exists.
 */

/** Route file path for a public route such as "/events" or "/events/[slug]". */
export function publicRoutePattern(route: string): string {
  return route === "/" ? "/(public)/[lang]" : `/(public)/[lang]${route}`;
}

/** Refresh one public page (all languages): "/", "/events", "/events/[slug]". */
export function revalidatePublicRoute(route: string) {
  revalidatePath(publicRoutePattern(route), "page");
}

/** Refresh every public page (header, footer and anything in the shared layout). */
export function revalidatePublicLayout() {
  revalidatePath("/(public)/[lang]", "layout");
}
