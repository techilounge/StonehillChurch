/**
 * The page-editor preview applies a block's colour, background, font and
 * preset styles the same way the public page does (it used to ignore them).
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { PageBlock } from "@/types/pageBuilder";

// The canvas loads podcast episodes through a server action.
vi.mock("@/app/admin/cms/podcastActions", () => ({
  previewPodcastFeedAction: async () => null,
  checkPodcastFeedAction: async () => ({ ok: false, message: "" }),
}));
vi.mock("@/components/admin/page-builder/PageBuilderContext", () => ({
  usePageBuilder: () => ({
    handleReorderBlocks: () => {},
    canModifyLayout: false,
    devicePreview: "desktop",
    selectedElementId: null,
    setSelectedElementId: () => {},
    handleAddBlock: () => {},
    handleAddNestedColumn: () => {},
    handleRemoveNestedColumn: () => {},
  }),
}));

const { BlockRenderer } = await import("@/components/admin/page-builder/BlockRenderer");
const { PageBuilderRenderer } = await import("@/components/shared/page-builder/PageBuilderRenderer");
const { blockInlineStyles } = await import("@/lib/pageBuilderStyle");

const STYLE = { textColor: "#1e3f66", backgroundColor: "#fbfaf6", fontFamily: "handwritten", fontSize: "text-3xl", padding: "p-8" };

const editor = (block: unknown) =>
  renderToStaticMarkup(
    <BlockRenderer
      block={block as PageBlock}
      isSelected={false}
      index={0}
      totalBlocks={1}
      sectionId="s1"
      onClick={() => {}}
      onRemove={() => {}}
      renderBlock={() => null}
    />,
  );
const published = (block: unknown) =>
  renderToStaticMarkup(
    <PageBuilderRenderer
      document={{ version: "1.0", sections: [{ id: "s1", type: "section", style: {}, rows: [{ id: "r1", columns: [{ id: "c1", width: "100%", blocks: [block] }] }] }] } as never}
    />,
  );
/** The inline style attribute React renders for these styles. */
const styleAttr = (style: unknown) => {
  const html = renderToStaticMarkup(<i style={blockInlineStyles(style)} />);
  return html.match(/style="([^"]*)"/)![1];
};

describe("editor preview block styles", () => {
  it("the style covers every stored setting", () => {
    const css = styleAttr(STYLE);
    for (const part of ["color:#1e3f66", "background-color:#fbfaf6", "font-family:var(--font-handwritten)", "font-size:1.875rem", "padding:2rem"]) {
      expect(css).toContain(part);
    }
  });

  it.each([
    ["heading", { text: "Welcome", level: "h2" }],
    ["paragraph", { text: "Hello" }],
    ["card", { title: "Card" }],
    ["iconText", { icon: "⭐", title: "Grow" }],
  ])("%s gets the same styles in the editor as on the site", (type, content) => {
    const block = { id: "b1", type, content, style: STYLE };
    const css = styleAttr(STYLE);
    expect(published(block)).toContain(`style="${css}"`);
    expect(editor(block)).toContain(`style="${css}"`);
  });

  it("heading styles sit on the heading itself, beating its default colour class", () => {
    const html = editor({ id: "b1", type: "heading", content: { text: "Welcome", level: "h2" }, style: STYLE });
    // The canvas draws the heading with the public renderer, so the styles are
    // on the same <h2> as the default colour class (attribute order aside).
    const h2 = html.match(/<h2[^>]*>Welcome<\/h2>/)?.[0] ?? "";
    expect(h2).toContain(`style="${styleAttr(STYLE)}"`);
    expect(h2).toMatch(/class="[^"]*text-stonehill-dark/);
  });

  it("unapproved values are dropped in the editor too", () => {
    const html = editor({ id: "b1", type: "paragraph", content: { text: "Hi" }, style: { textColor: "red;position:fixed", padding: "p-[999px]" } });
    expect(html).not.toContain("position:fixed");
    expect(html).not.toContain("999px");
  });
});
