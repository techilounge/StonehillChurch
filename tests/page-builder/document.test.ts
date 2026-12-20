/**
 * Central normalization and migration of stored page-builder documents, and
 * the typed save schema, checked against the compatibility fixtures.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { migratePageBuilderDocument, normalizePageBuilderDocument } from "@/lib/pageBuilderDocument";
import { safeCssColor, safeCssLength } from "@/lib/pageBuilderSafety";
import { pageBuilderDocumentSchema } from "@/lib/validators";
import type { PageBlock, PageBuilderDocument, PageBuilderSection, PageColumn } from "@/types/pageBuilder";

const FIXTURE_DIR = path.join(__dirname, "fixtures");
const fixtures: Record<string, unknown> = Object.fromEntries(
  readdirSync(FIXTURE_DIR)
    .filter((file) => file.endsWith(".json"))
    .map((file) => [file.replace(/\.json$/, ""), JSON.parse(readFileSync(path.join(FIXTURE_DIR, file), "utf8"))]),
);

/** Documents an editor can open and save again unchanged. */
const SAVEABLE = ["legacy-blocks", "legacy-columns", "nested-row", "production-about", "production-pastors-corner"];

function columnsOf(section: PageBuilderSection): PageColumn[] {
  return [...(section.columns ?? []), ...(section.rows ?? []).flatMap((row) => row.columns)];
}

/** Every block id in the document, nested row blocks included, in order. */
function blockIds(doc: PageBuilderDocument): string[] {
  const walk = (blocks: PageBlock[]): string[] =>
    blocks.flatMap((block) => [
      block.id,
      ...(block.type === "row" ? (block.content.columns ?? []).flatMap((col) => walk(col.blocks)) : []),
    ]);
  return doc.sections.flatMap((section) => [
    ...walk(section.blocks ?? []),
    ...columnsOf(section).flatMap((col) => walk(col.blocks)),
  ]);
}

/** Counts the objects stored in any `blocks` array of a raw document. */
function countRawBlocks(value: unknown): number {
  if (Array.isArray(value)) return value.reduce((sum: number, item) => sum + countRawBlocks(item), 0);
  if (!value || typeof value !== "object") return 0;
  return Object.entries(value).reduce((sum, [key, child]) => {
    const own = key === "blocks" && Array.isArray(child) ? child.filter((b) => b && typeof b === "object").length : 0;
    return sum + own + countRawBlocks(child);
  }, 0);
}

function issues(doc: unknown): string[] {
  const result = pageBuilderDocumentSchema.safeParse(doc);
  return result.success ? [] : result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);
}

describe("normalizePageBuilderDocument", () => {
  it.each([null, undefined, "text", 42, [], {}, { sections: "nope" }, { version: "2.0", sections: null }])(
    "turns %j into an empty document",
    (raw) => {
      expect(normalizePageBuilderDocument(raw)).toEqual({ version: "1.0", sections: [] });
    },
  );

  it("drops entries that are not objects or not a known block type, and fills in content and ids", () => {
    const doc = normalizePageBuilderDocument({
      version: "1.0",
      sections: [
        null,
        {
          type: "mystery",
          style: "not-a-style",
          blocks: [
            { id: "b1", type: "heading" },
            { id: "b2", type: "paragraph", content: ["not", "an", "object"] },
            { id: "b3", type: "marquee", content: {} },
            "junk",
            { type: "row", content: { columns: [{ blocks: [{ type: "html", content: { html: "<p>x</p>" } }] }, 7] } },
          ],
          rows: "not-an-array",
        },
      ],
    });
    expect(doc).toEqual({
      version: "1.0",
      sections: [
        {
          id: "sec_0",
          type: "section",
          blocks: [
            { id: "b1", type: "heading", content: {} },
            { id: "b2", type: "paragraph", content: {} },
            {
              id: "sec_0_b4",
              type: "row",
              content: {
                columns: [
                  { id: "sec_0_b4_c0", blocks: [{ id: "sec_0_b4_c0_b0", type: "html", content: { html: "<p>x</p>" } }] },
                ],
              },
            },
          ],
        },
      ],
    });
  });

  it.each(Object.keys(fixtures))("keeps every block of %s and is idempotent", (name) => {
    const raw = fixtures[name];
    const once = normalizePageBuilderDocument(raw);
    expect(normalizePageBuilderDocument(once)).toEqual(once);
    // Every fixture block has a known type, so nothing is dropped.
    expect(blockIds(once)).toHaveLength(countRawBlocks(raw));
  });

  it("does not modify its input", () => {
    const raw = structuredClone(fixtures["legacy-blocks"]);
    normalizePageBuilderDocument(raw);
    expect(raw).toEqual(fixtures["legacy-blocks"]);
  });
});

describe("migratePageBuilderDocument", () => {
  it.each(Object.keys(fixtures))("moves %s to rows without losing blocks, with stable ids", (name) => {
    const migrated = migratePageBuilderDocument(fixtures[name]);
    for (const section of migrated.sections) {
      expect(section.rows?.length).toBeGreaterThan(0);
      expect(section).not.toHaveProperty("blocks");
      expect(section).not.toHaveProperty("columns");
    }
    expect(blockIds(migrated)).toEqual(blockIds(normalizePageBuilderDocument(fixtures[name])));
    expect(migratePageBuilderDocument(fixtures[name])).toEqual(migrated);
    expect(migratePageBuilderDocument(migrated)).toEqual(migrated);
  });

  it("carries old plain-HTML page content into one HTML block when the builder is empty", () => {
    let n = 0;
    const doc = migratePageBuilderDocument({ version: "1.0", sections: [] }, "<p>Old page</p>", (p) => `${p}_${++n}`);
    expect(doc.sections).toHaveLength(1);
    expect(doc.sections[0].rows?.[0].columns[0].blocks).toEqual([
      { id: "blk_4", type: "html", content: { html: "<p>Old page</p>" } },
    ]);
    expect(migratePageBuilderDocument(undefined, "   ").sections).toEqual([]);
  });

  it("ignores old page content once the builder has sections", () => {
    const doc = migratePageBuilderDocument(fixtures["production-about"], "<p>Old page</p>");
    expect(JSON.stringify(doc)).not.toContain("Old page");
  });
});

describe("save schema", () => {
  it.each(SAVEABLE)("accepts %s once the editor has migrated it", (name) => {
    expect(issues(migratePageBuilderDocument(fixtures[name]))).toEqual([]);
  });

  it.each(["nested-row", "production-about", "production-pastors-corner"])("accepts %s exactly as stored", (name) => {
    expect(issues(fixtures[name])).toEqual([]);
  });

  it("needs the editor's normalization for blocks stored without content", () => {
    expect(issues(fixtures["legacy-blocks"]).join("\n")).toContain("content");
  });

  it("keeps the published documents intact, including content fields it does not list", () => {
    for (const name of ["production-about", "production-pastors-corner"]) {
      expect(pageBuilderDocumentSchema.parse(fixtures[name])).toEqual(fixtures[name]);
    }
    const doc = {
      version: "1.0",
      sections: [{ id: "s", type: "section", rows: [{ id: "r", columns: [{ id: "c", blocks: [
        { id: "b", type: "heading", content: { text: "Hi", addedByANewerEditor: { x: 1 } } },
      ] }] }] }],
    };
    expect(pageBuilderDocumentSchema.parse(doc)).toEqual(doc);
  });

  it("rejects the malformed blocks in the all-blocks fixture", () => {
    expect(issues(migratePageBuilderDocument(fixtures["current-all-blocks"]))).toEqual([
      "sections.0.rows.1.columns.2.blocks.0.content.images.2: This field is required.",
      "sections.0.rows.1.columns.2.blocks.2.content.images: Invalid input: expected array, received string",
      "sections.0.rows.1.columns.2.blocks.3.content.height: Must be at most 5000.",
    ]);
  });

  it("rejects the unsafe links in the all-blocks fixture, naming each block", () => {
    // Links are checked once the structure is valid, so drop the malformed blocks.
    const malformed = new Set(["b_gallery", "b_gallery_empty", "b_carousel"]);
    const doc = migratePageBuilderDocument(fixtures["current-all-blocks"]);
    for (const row of doc.sections[0].rows ?? []) {
      for (const col of row.columns) col.blocks = col.blocks.filter((b) => !malformed.has(b.id));
    }
    const found = issues(doc);
    expect(found).toHaveLength(4);
    expect(found.join("\n")).toContain('Row 1 > Column 1 > Block 6 (button): "javascript:alert(1)"');
    expect(found.join("\n")).toContain('Row 2 > Column 1 > Block 4 (image): "http://insecure.example.org/x.jpg"');
    expect(found.join("\n")).toContain("evil.example.org/maps/embed?pb=abc\" is not a Google Maps embed URL");
    expect(found.join("\n")).toContain('Row 3 > Column 1 > Block 6 (cta): "javascript:void(0)"');
  });

  it("validates blocks nested in row blocks", () => {
    const doc: PageBuilderDocument = {
      version: "1.0",
      sections: [
        {
          id: "s",
          type: "section",
          rows: [
            {
              id: "r",
              columns: [
                {
                  id: "c",
                  blocks: [
                    {
                      id: "row",
                      type: "row",
                      content: {
                        columns: [
                          {
                            id: "nc",
                            blocks: [{ id: "img", type: "image", content: { url: "/a.jpg", width: "50%;position:fixed" } }],
                          },
                        ],
                      },
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };
    expect(issues(doc).join("\n")).toContain("Use a single size such as 200px, 50% or 2rem.");
  });

  it.each([
    ["image", { width: "60%;inset:0" }],
    ["video", { width: "100px 100px" }],
    ["button", { padding: { top: "8px;color:red" } }],
    ["spacer", { height: "2rem;background:url(x)" }],
    ["divider", { thickness: "1px;x" }],
    ["iconBox", { imageWidth: "calc(100%)" }],
    ["iconBox", { borderColor: "red;position:fixed" }],
    ["countdown", { accentColor: "url(x)" }],
  ])("rejects a CSS value that would add declarations (%s %j)", (type, content) => {
    const doc = {
      version: "1.0",
      sections: [{ id: "s", type: "section", rows: [{ id: "r", columns: [{ id: "c", blocks: [{ id: "b", type, content }] }] }] }],
    };
    expect(issues(doc).length).toBeGreaterThan(0);
  });

  it("rejects unknown block types and wrong field types", () => {
    const doc = (block: unknown) => ({
      version: "1.0",
      sections: [{ id: "s", type: "section", rows: [{ id: "r", columns: [{ id: "c", blocks: [block] }] }] }],
    });
    expect(issues(doc({ id: "b", type: "marquee", content: {} }))).not.toEqual([]);
    expect(issues(doc({ id: "b", type: "heading", content: { level: "h7" } }))).not.toEqual([]);
    expect(issues(doc({ id: "b", type: "gallery", content: { columns: "three" } }))).not.toEqual([]);
    expect(issues(doc({ id: "b", type: "heading", content: { text: "Fine", level: "h3" } }))).toEqual([]);
  });
});

describe("CSS value guards", () => {
  it.each([
    ["200px", "200px"],
    [" 50% ", "50%"],
    ["2rem", "2rem"],
    ["auto", "auto"],
    ["120", "120"],
    ["", ""],
    ["-40px", "-40px"],
    ["50%;position:fixed", undefined],
    ["100px 100px", undefined],
    ["calc(100% - 2px)", undefined],
    ['50%"><script>', undefined],
    [42, undefined],
    [null, undefined],
  ])("safeCssLength(%j) is %j", (value, expected) => {
    expect(safeCssLength(value)).toBe(expected);
  });

  it.each([
    ["#e7ab10", "#e7ab10"],
    ["#fff", "#fff"],
    ["#1e3f66cc", "#1e3f66cc"],
    ["red", undefined],
    ["#e7ab10;position:fixed", undefined],
    ["url(x)", undefined],
    [undefined, undefined],
  ])("safeCssColor(%j) is %j", (value, expected) => {
    expect(safeCssColor(value)).toBe(expected);
  });
});
