import { describe, expect, it } from "vitest";
import { SITE_PAGES } from "@/lib/sitePages/registry";
import { isValidSiteHref, validateSitePageForDef } from "@/lib/sitePages/validate";
import type { SitePageBody } from "@/lib/sitePages/types";

const def = (key: string) => SITE_PAGES.find((p) => p.key === key)!;
const body = (key: string): SitePageBody => {
  const d = def(key);
  return {
    title: d.title,
    seoTitle: d.seoTitle,
    seoDescription: d.seoDescription,
    seoImage: "",
    hero: d.hero ? { ...d.hero } : { title: "", subtitle: "", imageUrl: "", imageAlt: "" },
    siteSections: structuredClone(d.sections),
  };
};

describe("site page links", () => {
  it.each(["/give", "/events?x=1", "https://adventistgiving.org", "mailto:office@example.org", "tel:+15095550117"])("accepts %s", (href) => {
    expect(isValidSiteHref(href)).toBe(true);
  });
  it.each(["javascript:alert(1)", "//evil.example", "http://insecure.example", "data:text/html,x", "give"])("rejects %s", (href) => {
    expect(isValidSiteHref(href)).toBe(false);
  });
});

describe("validateSitePageForDef", () => {
  it("requires alt text when an image is set", () => {
    const b = body("give");
    b.hero.imageUrl = "https://example.org/a.jpg";
    const result = validateSitePageForDef(def("give"), b);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors["hero.imageAlt"]).toBeTruthy();
  });

  it("rejects an unsafe button link", () => {
    const b = body("events");
    const cta = b.siteSections.find((s) => s.id === "stay-updated")!;
    (cta.fields.buttons as { href: string }[])[0].href = "javascript:alert(1)";
    const result = validateSitePageForDef(def("events"), b);
    expect(result.ok).toBe(false);
  });

  it("requires the banner title", () => {
    const b = body("contact");
    b.hero.title = " ";
    const result = validateSitePageForDef(def("contact"), b);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors["hero.title"]).toBeTruthy();
  });

  it("does not allow removing or hiding a form or list", () => {
    const removed = body("volunteer");
    removed.siteSections = removed.siteSections.filter((s) => s.id !== "form");
    expect(validateSitePageForDef(def("volunteer"), removed).ok).toBe(false);

    const hidden = body("events");
    hidden.siteSections[0].hidden = true;
    expect(validateSitePageForDef(def("events"), hidden).ok).toBe(false);
  });

  it("allows hiding an optional section and adding an allowed one", () => {
    const b = body("events");
    b.siteSections[1].hidden = true;
    b.siteSections.push({ id: "faq-1", type: "faq", variant: "default", fields: { heading: "Questions", items: [{ question: "When?", answer: "Saturdays." }] } });
    const result = validateSitePageForDef(def("events"), b);
    if (!result.ok) throw new Error(JSON.stringify(result.errors));
    expect(result.body.siteSections).toHaveLength(3);
  });

  it("rejects adding a built-in kind of section", () => {
    const b = body("events");
    b.siteSections.push({ id: "x", type: "formSection", variant: "standard", fields: {} });
    expect(validateSitePageForDef(def("events"), b).ok).toBe(false);
  });

  it("keeps the overlapping section first", () => {
    const b = body("resources");
    b.siteSections.reverse();
    expect(validateSitePageForDef(def("resources"), b).ok).toBe(false);
  });

  it("does not allow sections to be added to the 404 page", () => {
    const b = body("not-found");
    b.siteSections.push({ id: "t", type: "textBlock", variant: "white", fields: { heading: "Hi", text: "x" } });
    expect(validateSitePageForDef(def("not-found"), b).ok).toBe(false);
  });
});
