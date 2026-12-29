/**
 * I18N-001: language routing. English keeps its unprefixed addresses (served
 * from app/(public)/[lang] through a rewrite to /en/...); Spanish and Swahili
 * live under /es and /sw once published; a chosen language is remembered.
 */
import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";
import {
  LOCALE_COOKIE,
  isLocalizablePath,
  localeFromPath,
  localizePath,
  publishedLocales,
  stripLocale,
} from "@/lib/i18n/config";
vi.mock("server-only", () => ({}));
const { withLanguageVersions } = await import("@/lib/i18n/sitemap");

function run(path: string, locale?: string) {
  const headers = new Headers();
  if (locale) headers.set("cookie", `${LOCALE_COOKIE}=${locale}`);
  return proxy(new NextRequest(`https://church.example${path}`, { headers }));
}

const rewrite = (r: Response) => {
  const v = r.headers.get("x-middleware-rewrite");
  return v ? new URL(v).pathname + new URL(v).search : null;
};
const redirect = (r: Response) => {
  const v = r.headers.get("location");
  return v ? { status: r.status, to: new URL(v).pathname + new URL(v).search } : null;
};

describe("path helpers", () => {
  it("adds and removes the language prefix", () => {
    expect(localizePath("/events", "es")).toBe("/es/events");
    expect(localizePath("/", "sw")).toBe("/sw");
    expect(localizePath("/es/events", "en")).toBe("/events");
    expect(localizePath("/es/events", "sw")).toBe("/sw/events");
    expect(stripLocale("/es")).toBe("/");
    expect(stripLocale("/events")).toBe("/events");
    expect(localeFromPath("/sw/give")).toBe("sw");
    expect(localeFromPath("/espanol")).toBeNull();
  });

  it("only localizes internal page links", () => {
    expect(isLocalizablePath("/events")).toBe(true);
    expect(isLocalizablePath("/events?x=1#top")).toBe(true);
    for (const href of ["https://x.org", "//x.org", "#top", "mailto:a@b.c", "/admin", "/api/version", "/images/a.png"]) {
      expect(isLocalizablePath(href), href).toBe(false);
    }
  });
});

describe("English addresses", () => {
  it("serves English addresses unchanged", () => {
    expect(rewrite(run("/"))).toBe("/en");
    expect(rewrite(run("/events?month=3"))).toBe("/en/events?month=3");
    expect(rewrite(run("/our-leaders"))).toBe("/en/our-leaders");
  });

  it("ignores a cookie naming a language the site does not offer", () => {
    expect(rewrite(run("/events", "fr"))).toBe("/en/events");
  });

  it("redirects /en/... to the unprefixed address", () => {
    expect(redirect(run("/en/events"))).toEqual({ status: 308, to: "/events" });
    expect(redirect(run("/en"))).toEqual({ status: 308, to: "/" });
  });

  it("leaves API routes, files and the admin alone", () => {
    for (const path of ["/api/version", "/robots.txt", "/sitemap.xml", "/manifest.webmanifest", "/admin/login"]) {
      expect(rewrite(run(path)), path).toBeNull();
    }
  });

  it("keeps the public CSP on public pages", () => {
    expect(run("/events").headers.get("Content-Security-Policy")).toContain("default-src 'self'");
  });
});

describe("with Spanish and Swahili published (I18N-004)", () => {

  it("serves /es and /sw pages as they are", () => {
    expect(publishedLocales()).toEqual(["en", "es", "sw"]);
    const r = run("/es/events");
    expect(rewrite(r)).toBeNull();
    expect(redirect(r)).toBeNull();
    expect(rewrite(run("/sw"))).toBeNull();
  });

  it("sends a visitor who chose Spanish from an English address to the Spanish one", () => {
    expect(redirect(run("/events?month=3", "es"))).toEqual({ status: 307, to: "/es/events?month=3" });
    expect(redirect(run("/", "sw"))).toEqual({ status: 307, to: "/sw" });
  });

  it("a visitor who chose English stays on English addresses", () => {
    expect(rewrite(run("/events", "en"))).toBe("/en/events");
  });

  it("lists every page in each language in the sitemap, with hreflang", () => {
    const out = withLanguageVersions([{ url: "https://church.example/events" }], "https://church.example");
    expect(out.map((e) => e.url)).toEqual([
      "https://church.example/events",
      "https://church.example/es/events",
      "https://church.example/sw/events",
    ]);
    expect(out[1].alternates?.languages).toEqual({
      en: "https://church.example/events",
      es: "https://church.example/es/events",
      sw: "https://church.example/sw/events",
      "x-default": "https://church.example/events",
    });
  });
});

describe("rewrite loop guard", () => {
  it("marks the rewrite and passes a marked /en request through instead of redirecting it", async () => {
    const { LANGUAGE_REWRITE_HEADER } = await import("@/proxy");
    const first = run("/events");
    expect(first.headers.get(`x-middleware-request-${LANGUAGE_REWRITE_HEADER}`)).toBe("en");
    const again = proxy(
      new NextRequest("https://church.example/en/events", { headers: { [LANGUAGE_REWRITE_HEADER]: "en" } }),
    );
    expect(redirect(again)).toBeNull();
    expect(rewrite(again)).toBeNull();
  });
});

describe("page metadata in each language (I18N-004)", () => {
  it("points the canonical at the page's own language and lists every language", async () => {
    const { createMetadata } = await import("@/lib/seo");
    const settings = { siteUrl: "https://church.example" };
    const es = createMetadata({ title: "Eventos", path: "/events", settings, locale: "es" });
    expect(es.alternates?.canonical).toBe("https://church.example/es/events");
    expect(es.alternates?.languages).toEqual({
      en: "https://church.example/events",
      es: "https://church.example/es/events",
      sw: "https://church.example/sw/events",
      "x-default": "https://church.example/events",
    });
    expect(es.openGraph).toMatchObject({ url: "https://church.example/es/events", locale: "es_US", alternateLocale: ["en_US", "sw_KE"] });

    const en = createMetadata({ title: "Events", path: "/events", settings });
    expect(en.alternates?.canonical).toBe("https://church.example/events");
    expect(en.openGraph).toMatchObject({ locale: "en_US" });

    const home = createMetadata({ title: "Inicio", path: "/", settings, locale: "sw" });
    expect(home.alternates?.canonical).toBe("https://church.example/sw");
  });

  it("gives pages kept out of search results no language links", async () => {
    const { createMetadata } = await import("@/lib/seo");
    const m = createMetadata({ title: "Not found", path: "/events/x", settings: { siteUrl: "https://church.example" }, noIndex: true, locale: "es" });
    expect(m.alternates?.canonical).toBe("https://church.example/es/events/x");
    expect(m.alternates?.languages).toBeUndefined();
  });
});
