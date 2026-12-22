/**
 * Page-builder documents: migration of legacy shapes to rows, layout changes,
 * and the URL/HTML/style sanitizers the public renderer relies on.
 */
import { describe, expect, it } from "vitest";
import {
  ROW_LAYOUT_COLUMN_WIDTHS,
  convertRowLayout,
  ensureSectionUsesRows,
  makeEmptyRow,
  normalizeSectionToRows,
} from "@/lib/page-builder-rows";
import {
  cssUrl,
  formatParagraphHtml,
  getUnsafeUrlsInDocument,
  isValidGoogleMapsEmbedUrl,
  isValidSafeUrl,
  sanitizeCornerRadius,
  sanitizeDocumentStyles,
  sanitizeHtml,
  sanitizeStyle,
} from "@/lib/pageBuilderSafety";
import { pageBuilderDocumentSchema } from "@/lib/validators";
import type { PageBlock, PageBuilderRow, PageBuilderSection, RowLayout } from "@/types/pageBuilder";

const block = (id: string, type: PageBlock["type"] = "heading", content: Record<string, unknown> = { text: id }): PageBlock => ({ id, type, content });
const blockIds = (row: PageBuilderRow) => row.columns.flatMap((c) => c.blocks.map((b) => b.id));

// Shapes found in stored documents.
const legacyBlocks: PageBuilderSection = { id: "s1", type: "section", blocks: [block("a"), block("b")], style: { padding: "py-12" } };
const legacyColumns: PageBuilderSection = {
  id: "s2",
  type: "columns",
  layout: "2-col",
  columns: [
    { id: "c1", width: "50%", blocks: [block("a")] },
    { id: "c2", width: "50%", blocks: [block("b")] },
  ],
  style: { mobileStacking: "stack" },
};
const current: PageBuilderSection = {
  id: "s3",
  type: "section",
  rows: [{ id: "r1", layout: "1-col", columns: [{ id: "c1", blocks: [block("a")] }], style: { alignItems: "start" } }],
};

describe("migration to rows", () => {
  it("wraps legacy section blocks in one full-width row", () => {
    const [row] = normalizeSectionToRows(legacyBlocks);
    expect(row.layout).toBe("1-col");
    expect(blockIds(row)).toEqual(["a", "b"]);
  });

  it("keeps legacy columns and their layout", () => {
    const rows = normalizeSectionToRows(legacyColumns);
    expect(rows).toHaveLength(1);
    expect(rows[0].layout).toBe("2-col");
    expect(rows[0].columns.map((c) => c.id)).toEqual(["c1", "c2"]);
  });

  it("prefers rows over legacy fields and gives empty sections one row", () => {
    expect(normalizeSectionToRows({ ...current, blocks: [block("ignored")] })).toBe(current.rows);
    const [empty] = normalizeSectionToRows({ id: "e", type: "section" });
    expect(empty.columns).toEqual([{ id: "col_e_0", blocks: [] }]);
  });

  it("gives migrated rows stable ids, so reloading does not change them", () => {
    expect(normalizeSectionToRows(legacyBlocks)[0].id).toBe(normalizeSectionToRows(legacyBlocks)[0].id);
  });

  it.each([legacyBlocks, legacyColumns])("drops the legacy fields and keeps style (%#)", (section) => {
    const before = structuredClone(section);
    const next = ensureSectionUsesRows(section);
    expect(next).not.toHaveProperty("blocks");
    expect(next).not.toHaveProperty("columns");
    expect(next).not.toHaveProperty("layout");
    expect(next.style).toEqual(section.style);
    expect(section).toEqual(before);
  });

  it("returns a current section unchanged", () => {
    expect(ensureSectionUsesRows(current)).toBe(current);
  });

  it("produces documents the save schema accepts", () => {
    const sections = [legacyBlocks, legacyColumns, current].map(ensureSectionUsesRows);
    expect(pageBuilderDocumentSchema.safeParse({ version: "1.0", sections }).success).toBe(true);
  });
});

describe("row layouts", () => {
  it.each(Object.entries(ROW_LAYOUT_COLUMN_WIDTHS))("%s widths add up to 100%%", (_layout, widths) => {
    expect(widths.reduce((sum, w) => sum + parseFloat(w), 0)).toBeCloseTo(100);
  });

  it("makes empty rows with one column per width", () => {
    const row = makeEmptyRow("left-sidebar", "x");
    expect(row.columns.map((c) => c.width)).toEqual(["25%", "75%"]);
    expect(new Set(row.columns.map((c) => c.id)).size).toBe(2);
  });

  it("moves blocks from removed columns into the last remaining one", () => {
    const row: PageBuilderRow = {
      id: "r",
      layout: "3-col",
      columns: ["a", "b", "c"].map((id) => ({ id: `c-${id}`, blocks: [block(id)] })),
    };
    const one = convertRowLayout(row, "1-col");
    expect(one.columns).toHaveLength(1);
    expect(blockIds(one)).toEqual(["a", "b", "c"]);
    const two = convertRowLayout(row, "2-col");
    expect(two.columns.map((c) => c.blocks.map((b) => b.id))).toEqual([["a"], ["b", "c"]]);
  });

  it("adds empty columns and keeps ids when growing", () => {
    const row = makeEmptyRow("1-col", "x");
    row.columns[0].blocks.push(block("a"));
    const four = convertRowLayout(row, "4-col");
    expect(four.columns[0].id).toBe(row.columns[0].id);
    expect(blockIds(four)).toEqual(["a"]);
    expect(four.columns.map((c) => c.width)).toEqual(ROW_LAYOUT_COLUMN_WIDTHS["4-col"]);
  });

  it.each(Object.keys(ROW_LAYOUT_COLUMN_WIDTHS) as RowLayout[])("never loses blocks converting 4-col to %s", (layout) => {
    const row = convertRowLayout(makeEmptyRow("4-col", "x"), "4-col");
    row.columns.forEach((c, i) => c.blocks.push(block(`b${i}`)));
    expect(blockIds(convertRowLayout(row, layout)).sort()).toEqual(["b0", "b1", "b2", "b3"]);
  });
});

describe("isValidSafeUrl", () => {
  it.each([
    "", "#", "/about", "/events?x=1#top", "https://youtube.com/watch?v=1",
    "mailto:info@example.org", "tel:+1 (555) 555-0100",
  ])("allows %j", (url) => expect(isValidSafeUrl(url)).toBe(true));

  it.each([
    "javascript:alert(1)", " JavaScript:alert(1)", "data:text/html,<script>", "http://insecure.example",
    "//evil.example", "/\\evil.example", "/\t/evil.example", "/\n/evil.example", "vbscript:x",
    "mailto:not-an-email", "tel:javascript:1", "ftp://x.example",
  ])("blocks %j", (url) => expect(isValidSafeUrl(url)).toBe(false));
});

describe("cssUrl", () => {
  it("quotes the URL so it cannot end the url() or add CSS", () => {
    expect(cssUrl('/a.png") ; background:red; ("')).toBe('url("/a.png%22) ; background:red; (%22")');
    expect(cssUrl("/a\\b\n.png")).toBe('url("/a%5Cb%0A.png")');
    expect(cssUrl("https://x.example/a b(1).webp")).toBe('url("https://x.example/a b(1).webp")');
  });
});

describe("Google Maps embeds", () => {
  it.each([
    ["https://www.google.com/maps/embed?pb=1", true],
    ["https://www.google.com/maps/embed/v1/place?q=x", true],
    ["https://www.google.com/maps/place/x", false],
    ["https://evil.example/?https://www.google.com/maps/embed?", false],
    ["javascript:alert(1)", false],
  ])("%s -> %s", (url, ok) => expect(isValidGoogleMapsEmbedUrl(url)).toBe(ok));
});

describe("HTML", () => {
  it.each([
    "<script>alert(1)</script>",
    '<img src=x onerror="alert(1)">',
    '<a href="javascript:alert(1)">x</a>',
    '<a href="jav&#97;script:alert(1)">x</a>',
    '<a href="http://insecure.example">x</a>',
    '<a href="//evil.example">x</a>',
    '<img src="data:image/svg+xml,<svg onload=alert(1)>">',
    '<iframe src="https://evil.example"></iframe>',
    "<svg><script>alert(1)</script></svg>",
    '<div style="background:url(javascript:alert(1))">x</div>',
    '<form action="https://evil.example"><input name="p"></form>',
  ])("strips the dangerous part of %s", (html) => {
    const clean = sanitizeHtml(html).toLowerCase();
    for (const bad of ["<script", "onerror", "javascript:", "http://", "//evil", "data:", "<iframe", "<svg", "style=", "<form", "<input"]) {
      expect(clean).not.toContain(bad);
    }
  });

  it("handles malformed Unicode without throwing", () => {
    expect(() => sanitizeHtml("<p>before\ud800after</p>")).not.toThrow();
  });

  it("keeps ordinary formatting", () => {
    const html = '<h2>Welcome</h2><p>Join us <strong>Saturday</strong> at <a href="/events" target="_blank" rel="noopener">events</a></p>';
    expect(sanitizeHtml(html)).toBe(html);
  });

  it("escapes paragraph text and keeps line breaks", () => {
    expect(formatParagraphHtml("Hi <b>&\n\"you\"\n\n\nBye")).toBe("<p>Hi &lt;b&gt;&amp;<br/>&quot;you&quot;</p><p>Bye</p>");
    expect(formatParagraphHtml(undefined)).toBe("");
  });
});

describe("style sanitizing", () => {
  it("keeps approved presets and drops everything else", () => {
    expect(
      sanitizeStyle({ padding: "py-12", backgroundColor: "#1e3f66", textColor: "red", margin: "m-[999px]", position: "fixed" }),
    ).toEqual({ padding: "py-12", backgroundColor: "#1e3f66" });
  });

  it("only allows font settings on blocks", () => {
    const style = { fontSize: "text-xl", fontWeight: "font-bold", fontFamily: "heading" };
    expect(sanitizeStyle(style, true)).toEqual(style);
    expect(sanitizeStyle(style, false)).toEqual({});
  });

  it.each([
    ["gap-8", true],
    ["gap-6 fixed inset-0 z-50", false],
    ["\" onmouseover=\"x", false],
    [42, false],
  ])("verticalSpacing %j kept: %s", (value, kept) => {
    expect(sanitizeStyle({ verticalSpacing: value })?.verticalSpacing).toBe(kept ? value : undefined);
  });

  it("checks layout enums used as class names", () => {
    expect(sanitizeStyle({ mobileStacking: "reverse", justifyContent: "between", alignItems: "center" })).toEqual({
      mobileStacking: "reverse",
      justifyContent: "between",
      alignItems: "center",
    });
    expect(sanitizeStyle({ mobileStacking: "hidden", justifyContent: "x y", alignItems: "baseline" })).toEqual({});
  });

  it("keeps column alignment on nested row blocks", () => {
    expect(sanitizeStyle({ alignItems: "stretch" }, true)).toEqual({ alignItems: "stretch" });
  });

  it("clamps spacing and drops incomplete values", () => {
    const clean = sanitizeStyle({
      paddingValues: { top: -5, right: 9999, bottom: 10, left: 10, unit: "vh", token: "huge" },
      marginValuesMobile: { top: -9999, right: 0, bottom: 0, left: 0, unit: "rem", linked: true },
      paddingValuesTablet: { top: 1, right: 1, bottom: 1 },
    });
    expect(clean?.paddingValues).toEqual({ top: 0, right: 500, bottom: 10, left: 10, unit: "px" });
    expect(clean?.marginValuesMobile).toEqual({ top: -500, right: 0, bottom: 0, left: 0, unit: "rem", linked: true });
    expect(clean).not.toHaveProperty("paddingValuesTablet");
  });

  it("validates backgrounds", () => {
    expect(sanitizeStyle({ backgroundImage: "javascript:alert(1)" })).toEqual({});
    expect(sanitizeStyle({ backgroundImage: "/hero.webp", backgroundSize: "cover", overlayOpacity: 0.5 })).toEqual({
      backgroundImage: "/hero.webp",
      backgroundSize: "cover",
      overlayOpacity: 0.5,
    });
    expect(sanitizeStyle({ backgroundGradient: { from: "#000000", to: "red", angle: 90 }, overlayOpacity: 2 })).toEqual({});
  });

  it.each([
    [{ tl: "12", tr: "50%", br: "1.5rem", bl: "0" }, "12px 50% 1.5rem 0"],
    [{ tl: "1px; color:red", tr: 5, br: "calc(1px)", bl: "" }, "0 0 0 0"],
  ])("corner radius %j -> %s", (input, expected) => {
    expect(sanitizeCornerRadius(input)).toBe(expected);
  });
});

describe("whole documents", () => {
  const hostile = { verticalSpacing: "gap-4 hidden", textColor: "red" };
  const nestedRow = (inner: PageBlock): PageBlock => ({
    id: "row-block",
    type: "row",
    content: { columns: [{ id: "nc", width: "100%", style: hostile, blocks: [inner] }] },
    style: { alignItems: "center", textColor: "red" } as never,
  });
  const doc: PageBuilderSection[] = [
    { ...legacyBlocks, style: hostile as never, blocks: [{ ...block("a"), style: hostile as never }] },
    { ...legacyColumns, columns: [{ id: "c", blocks: [nestedRow({ ...block("deep"), style: hostile as never })], style: hostile as never }] },
    { ...current, rows: [{ ...current.rows![0], style: hostile as never, columns: [{ id: "c", blocks: [nestedRow(block("deep"))] }] }] },
  ];

  it("sanitizes styles at every level, including inside row blocks", () => {
    const text = JSON.stringify(sanitizeDocumentStyles(doc));
    expect(text).not.toContain("red");
    expect(text).not.toContain("hidden");
    expect(text).toContain('"alignItems":"center"');
    expect(text).toContain('"deep"');
  });

  it("reports unsafe URLs wherever they are", () => {
    const bad = "javascript:alert(1)";
    const sections: PageBuilderSection[] = [
      { id: "a", type: "section", style: { backgroundImage: bad }, blocks: [block("b", "button", { url: bad })] },
      { id: "b", type: "columns", columns: [{ id: "c", blocks: [block("i", "image", { url: bad })] }] },
      {
        id: "c",
        type: "section",
        rows: [{
          id: "r",
          style: { backgroundImage: bad },
          columns: [{ id: "c", blocks: [
            nestedRow(block("cta", "cta", { buttonUrl: bad, backgroundImage: "/ok.webp" })),
            block("g", "gallery", { images: [{ url: "/ok.webp" }, { url: bad }] }),
            block("m", "googleMap", { embedUrl: "https://evil.example" }),
            block("t", "iconText", { iconUrl: bad }),
          ] }],
        }],
      },
    ];
    const found = getUnsafeUrlsInDocument(sections);
    expect(found).toEqual([
      'Section 1 > Background image: "javascript:alert(1)"',
      'Section 1 > Block 1 (button): "javascript:alert(1)"',
      'Section 2 > Column 1 > Block 1 (image): "javascript:alert(1)"',
      'Section 3 > Row 1 > Background image: "javascript:alert(1)"',
      'Section 3 > Row 1 > Column 1 > Block 1 (row) > Column 1 > Block 1 (cta): "javascript:alert(1)"',
      'Section 3 > Row 1 > Column 1 > Block 2 (gallery) > image 2: "javascript:alert(1)"',
      'Section 3 > Row 1 > Column 1 > Block 3 (googleMap): "https://evil.example" is not a Google Maps embed URL',
      'Section 3 > Row 1 > Column 1 > Block 4 (iconText): "javascript:alert(1)"',
    ]);
  });

  it("finds nothing in a clean document", () => {
    expect(getUnsafeUrlsInDocument([legacyBlocks, legacyColumns, current])).toEqual([]);
  });
});
