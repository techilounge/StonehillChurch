/**
 * One place that turns a stored page-builder document (any age, any shape)
 * into a structurally sound PageBuilderDocument.
 *
 * - normalizePageBuilderDocument: structure only. Guarantees arrays, string
 *   ids, a known block type and a content object for every block, at every
 *   nesting level. Legacy shapes (section.blocks, section.columns) are kept
 *   as they are so the public renderer shows old documents exactly as before.
 * - migratePageBuilderDocument: what the editor loads. Normalizes, then moves
 *   every section to the rows shape, and turns legacy plain-HTML page content
 *   into a single HTML block when the document is empty.
 *
 * Values inside content and style are not validated here: the save schema
 * (lib/validators.ts) checks them on write and the renderers sanitize them on
 * read (lib/pageBuilderSafety.ts).
 */
import { ensureSectionUsesRows } from "@/lib/page-builder-rows";
import {
  BLOCK_TYPES,
  type BlockStyle,
  type BlockType,
  type PageBlock,
  type PageBuilderDocument,
  type PageBuilderRow,
  type PageBuilderSection,
  type PageColumn,
  type RowLayout,
  type SectionStyle,
  type SectionType,
} from "@/types/pageBuilder";

const SECTION_TYPES: readonly SectionType[] = ["section", "row", "columns", "group"];
const ROW_LAYOUTS: readonly RowLayout[] = ["1-col", "2-col", "3-col", "4-col", "left-sidebar", "right-sidebar"];

type Raw = Record<string, unknown>;

function isRecord(value: unknown): value is Raw {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isBlockType(value: unknown): value is BlockType {
  return typeof value === "string" && (BLOCK_TYPES as readonly string[]).includes(value);
}

function idOf(raw: Raw, fallback: string): string {
  return typeof raw.id === "string" && raw.id !== "" ? raw.id : fallback;
}

function styleOf<T extends BlockStyle | SectionStyle>(raw: Raw): T | undefined {
  return isRecord(raw.style) ? (raw.style as T) : undefined;
}

/** Copies the known keys that are present, so absent keys stay absent. */
function withOptional<T extends object>(base: T, extra: Partial<T>): T {
  const next = { ...base };
  for (const [key, value] of Object.entries(extra)) {
    if (value !== undefined) (next as Raw)[key] = value;
  }
  return next;
}

function normalizeBlocks(raw: unknown, parentId: string): PageBlock[] {
  if (!Array.isArray(raw)) return [];
  const blocks: PageBlock[] = [];
  raw.forEach((item, index) => {
    if (!isRecord(item) || !isBlockType(item.type)) return;
    const id = idOf(item, `${parentId}_b${index}`);
    const content: Raw = isRecord(item.content) ? { ...item.content } : {};
    if (item.type === "row" && content.columns !== undefined) {
      content.columns = normalizeColumns(content.columns, id);
    }
    blocks.push(
      withOptional({ id, type: item.type, content } as PageBlock, { style: styleOf<BlockStyle>(item) }),
    );
  });
  return blocks;
}

function normalizeColumns(raw: unknown, parentId: string): PageColumn[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(isRecord).map((item, index) => {
    const id = idOf(item, `${parentId}_c${index}`);
    return withOptional<PageColumn>(
      { id, blocks: normalizeBlocks(item.blocks, id) },
      {
        width: typeof item.width === "string" ? item.width : undefined,
        style: styleOf<BlockStyle>(item),
      },
    );
  });
}

function normalizeRows(raw: unknown, parentId: string): PageBuilderRow[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(isRecord).map((item, index) => {
    const id = idOf(item, `${parentId}_r${index}`);
    return withOptional<PageBuilderRow>(
      { id, columns: normalizeColumns(item.columns, id) },
      {
        layout: ROW_LAYOUTS.includes(item.layout as RowLayout) ? (item.layout as RowLayout) : undefined,
        style: styleOf<SectionStyle>(item),
      },
    );
  });
}

function normalizeSection(item: Raw, index: number): PageBuilderSection {
  const id = idOf(item, `sec_${index}`);
  return withOptional<PageBuilderSection>(
    {
      id,
      type: SECTION_TYPES.includes(item.type as SectionType) ? (item.type as SectionType) : "section",
    },
    {
      rows: Array.isArray(item.rows) ? normalizeRows(item.rows, id) : undefined,
      columns: Array.isArray(item.columns) ? normalizeColumns(item.columns, id) : undefined,
      blocks: Array.isArray(item.blocks) ? normalizeBlocks(item.blocks, id) : undefined,
      layout: ROW_LAYOUTS.includes(item.layout as RowLayout) ? (item.layout as RowLayout) : undefined,
      style: styleOf<SectionStyle>(item),
      name: typeof item.name === "string" && item.name.trim() ? item.name.trim().slice(0, 80) : undefined,
      hidden: item.hidden === true ? true : undefined,
    },
  );
}

/** Structural normalization of a stored document. Never throws; never mutates input. */
export function normalizePageBuilderDocument(raw: unknown): PageBuilderDocument {
  const sections = isRecord(raw) && Array.isArray(raw.sections) ? raw.sections : [];
  return {
    version: "1.0",
    sections: sections.filter(isRecord).map(normalizeSection),
  };
}

/**
 * The document the editor works on: normalized, every section in the rows
 * shape, and old plain-HTML page content carried over as one HTML block when
 * the builder document has no sections yet.
 */
export function migratePageBuilderDocument(
  raw: unknown,
  legacyHtml?: string | null,
  makeId: (prefix: string) => string = defaultId,
): PageBuilderDocument {
  const doc = normalizePageBuilderDocument(raw);
  if (doc.sections.length === 0 && legacyHtml && legacyHtml.trim()) {
    return {
      version: "1.0",
      sections: [
        {
          id: makeId("sec"),
          type: "section",
          style: { padding: "py-12", backgroundColor: "#ffffff" },
          rows: [
            {
              id: makeId("row"),
              layout: "1-col",
              columns: [
                {
                  id: makeId("col"),
                  blocks: [{ id: makeId("blk"), type: "html", content: { html: legacyHtml } }],
                },
              ],
            },
          ],
        },
      ],
    };
  }
  return { ...doc, sections: doc.sections.map(ensureSectionUsesRows) };
}

function defaultId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}
