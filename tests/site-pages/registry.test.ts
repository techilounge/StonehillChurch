import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/firebaseAdmin", () => ({ getAdminFirestore: () => { throw new Error("no db in tests"); } }));

import { RESERVED_PAGE_SLUGS, SITE_PAGES, isRoutable, systemSlugTarget } from "@/lib/sitePages/registry";
import { SECTION_TYPES } from "@/lib/sitePages/sectionTypes";
import { validateSitePageForDef } from "@/lib/sitePages/validate";
import { defaultSitePageBody, normalizeSections } from "@/lib/data/sitePages";

const ROOT = path.resolve(__dirname, "../..");

describe("built-in page registry", () => {
  it("has unique keys, slugs and record ids", () => {
    const keys = SITE_PAGES.map((p) => p.key);
    const slugs = SITE_PAGES.map((p) => p.slug);
    expect(new Set(keys).size).toBe(keys.length);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it.each(SITE_PAGES.map((p) => [p.key, p] as const))("%s: its default content passes validation unchanged", (_key, def) => {
    const body = defaultSitePageBody(def);
    const result = validateSitePageForDef(def, body);
    if (!result.ok) throw new Error(JSON.stringify(result.errors));
    // Validation keeps only fields the editor knows about. If a default field
    // were missing from the section's field list, saving the page would drop
    // that text from the live site.
    expect(result.body).toEqual(body);
  });

  it.each(SITE_PAGES.map((p) => [p.key, p] as const))("%s: sections are known types and required ones exist", (_key, def) => {
    for (const s of def.sections) expect(SECTION_TYPES[s.type], s.type).toBeDefined();
    for (const id of def.requiredSections) expect(def.sections.some((s) => s.id === id), id).toBe(true);
    if (def.pinnedFirst) expect(def.sections[0].id).toBe(def.pinnedFirst);
  });

  it.each(SITE_PAGES.filter((p) => p.kind !== "global" && p.key !== "not-found").map((p) => [p.route, p] as const))(
    "%s has a route file",
    (_route, def) => {
      const segments = def.route === "/" ? [] : def.route.split("/").filter(Boolean);
      const file = path.join(ROOT, "app", "(public)", "[lang]", ...segments, "page.tsx");
      expect(existsSync(file), file).toBe(true);
    },
  );

  it("every route page reads its record", () => {
    for (const def of SITE_PAGES.filter((p) => p.kind !== "global" && p.key !== "not-found")) {
      const segments = def.route === "/" ? [] : def.route.split("/").filter(Boolean);
      const text = readFileSync(path.join(ROOT, "app", "(public)", "[lang]", ...segments, "page.tsx"), "utf8");
      expect(text, def.route).toContain(`getSitePage("${def.key}")`);
    }
  });

  it("only real pages are routable and can be unpublished", () => {
    for (const def of SITE_PAGES) {
      if (def.kind !== "page" || def.key === "not-found") expect(isRoutable(def)).toBe(false);
      if (def.key === "home" || def.kind !== "page") expect(def.canUnpublish).toBe(false);
    }
  });
});

describe("catch-all redirects for built-in slugs", () => {
  it("sends old and record slugs to the real route", () => {
    expect(systemSlugTarget("home1")).toBe("/");
    expect(systemSlugTarget("home")).toBe("/");
    expect(systemSlugTarget("give")).toBe("/give");
  });

  it("has nothing to show for templates, the header and footer, or the 404 record", () => {
    expect(systemSlugTarget("template-event-detail")).toBeNull();
    expect(systemSlugTarget("site-header-footer")).toBeNull();
    expect(systemSlugTarget("page-not-found")).toBeNull();
  });

  it("leaves custom page slugs alone", () => {
    expect(systemSlugTarget("pastors-corner")).toBeUndefined();
    expect(RESERVED_PAGE_SLUGS.has("pastors-corner")).toBe(false);
    expect(RESERVED_PAGE_SLUGS.has("home1")).toBe(true);
  });
});

describe("normalizeSections", () => {
  const def = SITE_PAGES.find((p) => p.key === "resources")!;

  it("drops unknown sections, restores missing built-ins and keeps the pinned one first", () => {
    const stored = [
      { id: "something-specific", type: "ctaBand", variant: "bordered", fields: { heading: "X" } },
      { id: "bad", type: "noSuchType", fields: {} },
    ];
    const out = normalizeSections(def, stored);
    expect(out.map((s) => s.id)).toEqual(["list", "something-specific"]);
  });

  it("never hides a required section", () => {
    const stored = [{ ...def.sections[0], hidden: true }, def.sections[1]];
    expect(normalizeSections(def, stored)[0].hidden).toBe(false);
  });
});
