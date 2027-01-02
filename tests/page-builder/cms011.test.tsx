/**
 * CMS-011: canvas drawn with the public renderer (with editor warnings),
 * block style groups offering only values that survive saving, and the
 * autosave rules (never where visitors could see the result).
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { PageBlock } from "@/types/pageBuilder";
import { autosavePlan, AUTOSAVE_IDLE_MS, AUTOSAVE_MAX_WAIT_MS } from "@/lib/pageBuilderWorkspace";
import { sanitizeStyle } from "@/lib/pageBuilderSafety";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useParams: () => ({}),
  useRouter: () => ({ push: () => {}, refresh: () => {} }),
  useSearchParams: () => new URLSearchParams(),
}));

const { blockWarnings, usesPublicRendering } = await import("@/components/admin/page-builder/blockWarnings");
const { PublicBlockRenderer } = await import("@/components/shared/page-builder/PageBuilderRenderer");

const b = (type: string, content: Record<string, unknown>, style?: Record<string, unknown>) =>
  ({ id: "x", type, content, style }) as unknown as PageBlock;

describe("canvas rendering", () => {
  it("draws filled blocks with the public renderer and keeps placeholders for empty ones", () => {
    expect(usesPublicRendering(b("heading", { text: "Hello" }))).toBe(true);
    expect(usesPublicRendering(b("heading", { text: "  " }))).toBe(false);
    expect(usesPublicRendering(b("gallery", { images: [] }))).toBe(false);
    expect(usesPublicRendering(b("gallery", { images: [{ url: "https://x.org/a.jpg", alt: "a" }] }))).toBe(true);
    expect(usesPublicRendering(b("countdown", { targetDateTime: "not a date" }))).toBe(false);
    expect(usesPublicRendering(b("googleMap", { embedUrl: "https://example.org/map" }))).toBe(false);
    expect(usesPublicRendering(b("googleMap", { embedUrl: "https://www.google.com/maps/embed?pb=abc" }))).toBe(true);
  });

  it("keeps the editor drawing for images, videos, spacers, Columns and podcasts", () => {
    for (const type of ["image", "video", "spacer", "row", "podcast"]) {
      expect(usesPublicRendering(b(type, { url: "https://example.org/a.jpg", columns: [] }))).toBe(false);
    }
  });

  it("the public block renderer is what the canvas shows (block styles included)", () => {
    const html = renderToStaticMarkup(
      <PublicBlockRenderer block={b("heading", { text: "Welcome home", level: "h3" }, { textColor: "#1e3f66", fontFamily: "handwritten" })} />,
    );
    expect(html).toContain("<h3");
    expect(html).toContain("Welcome home");
    expect(html).toContain("color:#1e3f66");
    expect(html).toContain("var(--font-handwritten)");
  });

  it("lists the same warnings the editor showed before", () => {
    expect(blockWarnings(b("button", { label: "", url: "javascript:alert(1)" })).map((w) => w.level)).toEqual(["warn", "error"]);
    expect(blockWarnings(b("card", { buttonUrl: "/give" }))[0].text).toMatch(/label is required/);
    expect(blockWarnings(b("googleMap", { embedUrl: "" }))[0].text).toBe("Embed URL is required");
    expect(blockWarnings(b("heading", { text: "Fine" }))).toEqual([]);
  });
});

describe("block style settings", () => {
  it("offered values survive saving; anything else is dropped", () => {
    const kept = sanitizeStyle(
      { fontFamily: "heading", fontSize: "text-xl", fontWeight: "font-bold", textColor: "#ffffff", backgroundColor: "#1e3f66", padding: "p-4", margin: "my-8" },
      true,
    );
    expect(kept).toMatchObject({ fontFamily: "heading", fontSize: "text-xl", fontWeight: "font-bold", textColor: "#ffffff", backgroundColor: "#1e3f66", padding: "p-4", margin: "my-8" });
    const dropped = sanitizeStyle({ fontSize: "72px", backgroundColor: "red", padding: "p-3" }, true) ?? {};
    expect(dropped).toEqual({});
  });
});

describe("autosave", () => {
  it("only saves where visitors can't see the result", () => {
    const plan = (o: Partial<Parameters<typeof autosavePlan>[0]>) =>
      autosavePlan({ isNew: false, isSiteContent: false, usesDraft: false, savedStatus: "draft", ...o });
    expect(plan({ isNew: true })).toBeNull();
    expect(plan({ isSiteContent: true, savedStatus: "published" })).toBe("draft");
    expect(plan({ usesDraft: true, savedStatus: "published" })).toBe("draft");
    expect(plan({ savedStatus: "draft" })).toBe("unpublished");
    expect(plan({ savedStatus: "archived" })).toBe("unpublished");
    // A published ministry has no draft copy: never autosaved.
    expect(plan({ savedStatus: "published" })).toBeNull();
  });

  it("waits for a pause, with an upper limit", () => {
    expect(AUTOSAVE_IDLE_MS).toBe(60_000);
    expect(AUTOSAVE_MAX_WAIT_MS).toBeGreaterThan(AUTOSAVE_IDLE_MS);
  });
});
