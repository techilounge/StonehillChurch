/**
 * A11Y-002: page-builder buttons are at least 44px tall (standard Button size).
 * UI-003: icon blocks start with an emoji, and legacy icon names such as
 * "star" show as their emoji instead of the word.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PageBuilderRenderer } from "@/components/shared/page-builder/PageBuilderRenderer";
import { createBlock } from "@/components/admin/page-builder/PageBuilderContext";
import { DEFAULT_BLOCK_ICON, displayIcon } from "@/lib/pageBuilderIcons";

const page = (blocks: unknown[]) => ({
  version: "1.0",
  sections: [{ id: "s1", type: "section", style: {}, rows: [{ id: "r1", layout: "1-col", columns: [{ id: "c1", width: "100%", blocks }] }] }],
});
const render = (blocks: unknown[]) =>
  renderToStaticMarkup(<PageBuilderRenderer document={page(blocks) as never} />);

describe("page-builder buttons (A11Y-002)", () => {
  it.each([undefined, "md"])("size %s renders the 44px minimum height", (size) => {
    const html = render([{ id: "b", type: "button", content: { label: "Visit", url: "/visit", size } }]);
    expect(html).toMatch(/<a href="\/visit"[^>]*class="[^"]*min-h-\[44px\]/);
  });

  it("an explicit large size is kept", () => {
    const html = render([{ id: "b", type: "button", content: { label: "Give", url: "/give", size: "lg" } }]);
    expect(html).toContain("min-h-[48px]");
  });
});

describe("icon blocks (UI-003)", () => {
  it("new icon blocks start with an emoji, not a word", () => {
    for (const type of ["iconText", "iconBox"] as const) {
      expect((createBlock(type).content as { icon: string }).icon).toBe(DEFAULT_BLOCK_ICON);
    }
  });

  it("legacy names show as emoji; emoji and letters are kept", () => {
    expect(displayIcon("star")).toBe("⭐");
    expect(displayIcon(" Star ")).toBe("⭐");
    expect(displayIcon("map-pin")).toBe("📍");
    expect(displayIcon("🎉")).toBe("🎉");
    expect(displayIcon("A")).toBe("A");
    expect(displayIcon(undefined)).toBe("");
  });

  it("a stored 'star' renders the emoji, hidden from screen readers", () => {
    const html = render([
      { id: "i1", type: "iconText", content: { icon: "star", title: "Welcome" } },
      { id: "i2", type: "iconBox", content: { variant: "icon", icon: "star", title: "Grow" } },
    ]);
    expect(html).not.toMatch(/>star</);
    expect(html.match(/<span class="text-(xl|2xl)" aria-hidden="true">⭐<\/span>/g)).toHaveLength(2);
  });
});
