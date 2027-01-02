import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  ADMIN_LOGIN_PATH,
  isAdminPath,
  ADMIN_SESSION_COOKIE_NAME,
  isAdminPublicPath,
} from "@/lib/adminRoutes";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  isPublishedLocale,
  localeFromPath,
  localizePath,
  stripLocale,
} from "@/lib/i18n/config";

const SHARED_CSP_DIRECTIVES = [
  `font-src 'self' https://fonts.gstatic.com data:`,
  `img-src 'self' data: blob: https://*.googleusercontent.com https://i.ytimg.com https://images.unsplash.com https://firebasestorage.googleapis.com https://storage.googleapis.com https://www.gstatic.com`,
  `frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://www.recaptcha.net https://maps.google.com https://www.google.com`,
  // Podcast blocks play episode audio straight from the podcast's host, which
  // can be any service (Spotify/Anchor, Buzzsprout, Libsyn, …). Audio cannot run
  // script, so any https source is allowed for media only.
  `media-src 'self' https:`,
  `connect-src 'self' https://*.googleapis.com https://www.recaptcha.net https://recaptchaenterprise.googleapis.com https://api.resend.com wss://*.firebaseio.com`,
  `object-src 'none'`,
  `base-uri 'self'`,
  `form-action 'self'`,
  `frame-ancestors 'none'`,
  `upgrade-insecure-requests`,
];

// The public marketing site is ISR-cached (see revalidate settings in
// app/(public)/layout.tsx and app/(public)/page.tsx); those pages never read
// headers() or cookies(), so this CSP stays a static string shared across
// cached responses. All public-site rich-text/HTML CMS fields are sanitized
// server-side (see lib/pageBuilderSafety.ts) before they ever reach the DOM,
// so 'unsafe-inline' here is a secondary layer, not the primary XSS defense.
const PUBLIC_CSP = [
  `default-src 'self'`,
  `script-src 'self' 'unsafe-inline' https://www.google.com https://www.recaptcha.net https://www.gstatic.com https://apis.google.com`,
  `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`,
  ...SHARED_CSP_DIRECTIVES,
].join("; ");

// Every admin page is force-dynamic (the app/admin/(console) layout plus an
// explicit flag on the signed-out pages), so a per-request nonce costs nothing
// extra here and lets us drop 'unsafe-inline' where privileged sessions live.
// Next.js reads the `x-nonce` request header and the `nonce-` token in this
// response header to auto-apply matching nonces to the inline
// bootstrap/hydration scripts it injects — see Next's CSP guide.
function buildAdminCsp(nonce: string): string {
  return [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' https://www.google.com https://www.recaptcha.net https://www.gstatic.com https://apis.google.com`,
    `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`,
    ...SHARED_CSP_DIRECTIVES,
  ].join("; ");
}

function nextWithAdminPath(request: NextRequest, nonce: string) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-stonehill-pathname", request.nextUrl.pathname);
  requestHeaders.set("x-stonehill-search", request.nextUrl.search);
  requestHeaders.set("x-nonce", nonce);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
  response.headers.set("Content-Security-Policy", buildAdminCsp(nonce));
  return response;
}

/** Marks a request the proxy rewrote from an English address to /en/... */
export const LANGUAGE_REWRITE_HEADER = "x-stonehill-language-rewrite";

/**
 * Public pages live under app/(public)/[lang]. English keeps unprefixed
 * addresses: /events is served from /en/events by a rewrite, and /en/events
 * redirects to /events. /es/events is served as is once Spanish is published
 * (lib/i18n/config.ts); before that it is an unknown English path (404).
 * A visitor who picked a language in the switcher (cookie) is sent from an
 * unprefixed address to that language. API routes and files are left alone.
 * (Anyone can send the marker header; it only lets /en/... be served as is.)
 */
export function routePublicLanguage(request: NextRequest): NextResponse {
  // A request this proxy rewrote to /en/... can come back through it: when
  // the server is bound to a specific host, Next performs the rewrite as an
  // HTTP request to itself. Pass it through, or /en would redirect to / again.
  if (request.headers.get(LANGUAGE_REWRITE_HEADER) === DEFAULT_LOCALE) return NextResponse.next();
  const { pathname } = request.nextUrl;
  if (/^\/(api|_next)(\/|$)/.test(pathname) || /\.[^/]+$/.test(pathname)) return NextResponse.next();

  const prefix = localeFromPath(pathname);
  if (prefix === DEFAULT_LOCALE) {
    const url = request.nextUrl.clone();
    url.pathname = stripLocale(pathname);
    return NextResponse.redirect(url, 308);
  }
  if (prefix && isPublishedLocale(prefix)) return NextResponse.next();

  const chosen = request.cookies.get(LOCALE_COOKIE)?.value;
  if (chosen && chosen !== DEFAULT_LOCALE && isPublishedLocale(chosen)) {
    const url = request.nextUrl.clone();
    url.pathname = localizePath(pathname, chosen);
    return NextResponse.redirect(url, 307);
  }

  const url = request.nextUrl.clone();
  url.pathname = pathname === "/" ? `/${DEFAULT_LOCALE}` : `/${DEFAULT_LOCALE}${pathname}`;
  const headers = new Headers(request.headers);
  headers.set(LANGUAGE_REWRITE_HEADER, DEFAULT_LOCALE);
  return NextResponse.rewrite(url, { request: { headers } });
}

// This proxy (Next 16 name for middleware) is a fast-path filter only. It
// does NOT cryptographically verify the session cookie (that would add a
// Firebase Admin round trip to every request). It only checks for the cookie's presence and redirects to the login
// page when missing. Real verification (verifySessionCookie + revocation
// check) happens inside `app/admin/(console)/layout.tsx` via `getCurrentAdminSession`.
// Forged or expired cookies are caught there.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!isAdminPath(pathname)) {
    const response = routePublicLanguage(request);
    response.headers.set("Content-Security-Policy", PUBLIC_CSP);
    return response;
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");

  if (isAdminPublicPath(pathname)) {
    return nextWithAdminPath(request, nonce);
  }

  const hasSessionCookie = Boolean(request.cookies.get(ADMIN_SESSION_COOKIE_NAME)?.value);

  if (!hasSessionCookie) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = ADMIN_LOGIN_PATH;
    loginUrl.search = "";
    loginUrl.searchParams.set("returnTo", `${pathname}${request.nextUrl.search}`);
    const response = NextResponse.redirect(loginUrl);
    response.headers.set("Content-Security-Policy", buildAdminCsp(nonce));
    return response;
  }

  return nextWithAdminPath(request, nonce);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
