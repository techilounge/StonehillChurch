/**
 * CMS-002: block style presets are Tailwind names; inside a style attribute
 * they did nothing ("font-size:text-4xl"). They now become real CSS. Pattern
 * font families stored as CSS variables, and the patterns' responsive section
 * paddings, are accepted instead of silently dropped.
 */
import { describe, expect, it } from "vitest";
import { blockPresetStyles } from "@/lib/pageBuilderStyle";
import { APPROVED_FONT_SIZES, APPROVED_FONT_WEIGHTS, APPROVED_MARGIN, APPROVED_PADDING, sanitizeStyle } from "@/lib/pageBuilderSafety";
import { existsSync } from "node:fs";
import path from "node:path";
import { patternsCatalog } from "@/lib/page-builder-patterns";

describe("blockPresetStyles", () => {
  it("translates presets to CSS", () => {
    expect(blockPresetStyles({ fontSize: "text-4xl", fontWeight: "font-bold", padding: "p-4", margin: "my-8" })).toEqual({
      fontSize: "2.25rem",
      lineHeight: "2.5rem",
      fontWeight: 700,
      padding: "1rem",
      marginTop: "2rem",
      marginBottom: "2rem",
    });
  });

  it("covers every approved single-value block preset", () => {
    const singles = (list: string[]) => list.filter((v) => v && !v.includes(" "));
    for (const padding of singles(APPROVED_PADDING)) expect(Object.keys(blockPresetStyles({ padding })).length).toBeGreaterThan(0);
    for (const margin of singles(APPROVED_MARGIN)) expect(Object.keys(blockPresetStyles({ margin })).length).toBeGreaterThan(0);
    for (const fontSize of singles(APPROVED_FONT_SIZES)) expect(blockPresetStyles({ fontSize }).fontSize).toBeDefined();
    for (const fontWeight of singles(APPROVED_FONT_WEIGHTS)) expect(blockPresetStyles({ fontWeight }).fontWeight).toBeDefined();
  });

  it("ignores unknown or inherited keys", () => {
    expect(blockPresetStyles({ fontSize: "constructor", padding: "__proto__", margin: "calc(1px)" })).toEqual({});
  });
});

describe("pattern images", () => {
  it("every local image a pattern references exists (empty means: choose one)", () => {
    const missing: string[] = [];
    JSON.stringify(patternsCatalog, (_k, v) => {
      if (typeof v === "string" && /^\/[^/].*\.(jpe?g|png|webp|gif|svg)$/i.test(v) && !existsSync(path.join(process.cwd(), "public", v))) missing.push(v);
      return v;
    });
    expect(missing).toEqual([]);
  });
});

describe("sanitizeStyle", () => {
  it("accepts the CSS-variable font names patterns stored", () => {
    expect(sanitizeStyle({ fontFamily: "var(--font-handwritten)" }, true)?.fontFamily).toBe("handwritten");
    expect(sanitizeStyle({ fontFamily: "var(--font-display)" }, true)?.fontFamily).toBe("heading");
    expect(sanitizeStyle({ fontFamily: "var(--font-evil)" }, true)?.fontFamily).toBeUndefined();
  });

  it("keeps every section padding and block style the patterns use", () => {
    const dropped: string[] = [];
    const visit = (node: unknown, isBlock: boolean): void => {
      if (Array.isArray(node)) return node.forEach((n) => visit(n, isBlock));
      if (!node || typeof node !== "object") return;
      const o = node as Record<string, unknown>;
      if (o.style && typeof o.style === "object") {
        const clean = (sanitizeStyle(o.style, isBlock) ?? {}) as Record<string, unknown>;
        for (const key of ["padding", "margin", "fontSize", "fontWeight", "fontFamily"]) {
          if ((o.style as Record<string, unknown>)[key] && !clean[key]) dropped.push(`${String(o.id)}.${key}`);
        }
      }
      for (const [k, v] of Object.entries(o)) if (typeof v === "object") visit(v, k === "blocks" || isBlock);
    };
    for (const p of patternsCatalog) visit(p.sections, false);
    expect(dropped).toEqual([]);
  });
});
