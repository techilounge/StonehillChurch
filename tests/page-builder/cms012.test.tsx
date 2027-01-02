/**
 * CMS-012: image, video, spacer and podcast blocks drawn by the public
 * renderer on the canvas, spacer heights the site understands, and the
 * Borders & Effects settings.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { PageBlock } from "@/types/pageBuilder";
import { spacerHeight } from "@/lib/pageBuilderSafety";
import { pageBlockSchema } from "@/lib/validators";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useParams: () => ({}),
  useRouter: () => ({ push: () => {}, replace: () => {}, refresh: () => {} }),
  useSearchParams: () => new URLSearchParams(),
}));

const { blockWarnings, usesPublicRendering } = await import("@/components/admin/page-builder/blockWarnings");
const { PublicBlockRenderer, PodcastFeedsContext } = await import("@/components/shared/page-builder/PageBuilderRenderer");

const b = (type: string, content: Record<string, unknown>, style?: Record<string, unknown>) =>
  ({ id: "x", type, content, style }) as unknown as PageBlock;

describe("canvas uses the public renderer for media, spacers and podcasts", () => {
  it("chooses public rendering only when there is something real to show", () => {
    expect(usesPublicRendering(b("image", { url: "https://example.org/a.jpg" }))).toBe(true);
    expect(usesPublicRendering(b("image", { url: "" }))).toBe(false);
    expect(usesPublicRendering(b("video", { url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }))).toBe(true);
    expect(usesPublicRendering(b("video", { url: "https://example.org/not-youtube" }))).toBe(false);
    expect(usesPublicRendering(b("spacer", {}))).toBe(true);
    expect(usesPublicRendering(b("podcast", { feedUrl: "https://feeds.example.org/show.xml" }))).toBe(true);
    expect(usesPublicRendering(b("podcast", { feedUrl: "http://127.0.0.1/feed.xml" }))).toBe(false);
    expect(usesPublicRendering(b("podcast", { feedUrl: "" }))).toBe(false);
  });

  it("flags unsafe image addresses and missing alt text", () => {
    expect(blockWarnings(b("image", { url: "https://example.org/a.jpg", alt: "" }))).toEqual([
      { level: "warn", text: "Missing alt text" },
    ]);
    expect(blockWarnings(b("image", { url: "javascript:alert(1)", alt: "x" }))[0].level).toBe("error");
    expect(blockWarnings(b("image", { url: "https://example.org/a.jpg", alt: "A church" }))).toEqual([]);
  });

  it("lets the editor frame size media instead of applying the size twice", () => {
    const img = b("image", { url: "https://example.org/a.jpg", alt: "a", width: "50%" }, { textAlign: "center" });
    const site = renderToStaticMarkup(<PublicBlockRenderer block={img} />);
    const canvas = renderToStaticMarkup(<PublicBlockRenderer block={img} editorFill />);
    expect(site).toContain("width:50%");
    expect(site).toContain("margin-left:auto");
    expect(canvas).not.toContain("width:50%");
    expect(canvas).not.toContain("margin-left:auto");
    expect(canvas).toContain('alt="a"');
  });

  it("shows the podcast placeholder until episodes are loaded, then the episodes", () => {
    const pod = b("podcast", { feedUrl: "https://feeds.example.org/show.xml", maxEpisodes: 1 });
    expect(renderToStaticMarkup(<PublicBlockRenderer block={pod} />)).toContain("border-dashed");
    const feed = {
      title: "Sabbath Talks",
      description: "",
      episodes: [
        { id: "1", title: "Episode One", published: null, durationSeconds: null, summary: "", audioUrl: null, link: null },
        { id: "2", title: "Episode Two", published: null, durationSeconds: null, summary: "", audioUrl: null, link: null },
      ],
    };
    const html = renderToStaticMarkup(
      <PodcastFeedsContext.Provider value={{ "https://feeds.example.org/show.xml": feed as never }}>
        <PublicBlockRenderer block={pod} />
      </PodcastFeedsContext.Provider>,
    );
    expect(html).toContain("Episode One");
    expect(html).not.toContain("Episode Two");
  });
});

describe("spacer heights", () => {
  it("reads lengths, older class names, and defaults to 2rem", () => {
    expect(spacerHeight({ height: "4rem" })).toBe("4rem");
    expect(spacerHeight({ height: "64px" })).toBe("64px");
    expect(spacerHeight({ height: "h-16" })).toBe("4rem");
    expect(spacerHeight({ heightDesktop: "h-32" })).toBe("8rem");
    expect(spacerHeight({})).toBe("2rem");
    expect(spacerHeight({ height: "auto" })).toBe("2rem");
    expect(spacerHeight({ height: "calc(1px)" })).toBe("2rem");
  });

  it("renders the stored height on the site", () => {
    expect(renderToStaticMarkup(<PublicBlockRenderer block={b("spacer", { heightDesktop: "h-16" })} />)).toContain("height:4rem");
    expect(renderToStaticMarkup(<PublicBlockRenderer block={b("spacer", { height: "8rem" })} />)).toContain("height:8rem");
  });

  it("the heights the settings offer pass the save validator", () => {
    for (const height of ["1rem", "2rem", "4rem", "8rem"]) {
      expect(pageBlockSchema.safeParse(b("spacer", { height })).success).toBe(true);
    }
  });
});
