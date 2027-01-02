import type { BlockType, PageBlock, PageBuilderSection } from "@/types/pageBuilder";

/** Friendly names and one-line descriptions for every block type. */
export const BLOCK_INFO: Record<BlockType, { label: string; description: string }> = {
  heading: { label: "Heading", description: "A title or subtitle" },
  paragraph: { label: "Text", description: "Paragraphs with basic formatting" },
  image: { label: "Image", description: "A single picture with alt text" },
  button: { label: "Button", description: "A link styled as a button" },
  divider: { label: "Divider", description: "A horizontal line" },
  spacer: { label: "Spacer", description: "Empty vertical space" },
  row: { label: "Columns", description: "Split this spot into side-by-side columns" },
  video: { label: "Video", description: "YouTube or Vimeo player" },
  card: { label: "Card", description: "Image, title, text and a button" },
  gallery: { label: "Gallery", description: "A grid of pictures" },
  carousel: { label: "Carousel", description: "A slideshow of pictures" },
  iconText: { label: "Icon + text", description: "An icon beside a short feature" },
  iconBox: { label: "Icon box", description: "An icon or picture above a title" },
  googleMap: { label: "Map", description: "An embedded Google map" },
  podcast: { label: "Podcast", description: "Latest episodes from an RSS feed" },
  countdown: { label: "Countdown", description: "Time left until a date" },
  cta: { label: "Call to action", description: "A banner with a title and button" },
  html: { label: "Custom HTML", description: "Advanced: your own HTML" },
};

export const BASIC_BLOCKS: BlockType[] = ["heading", "paragraph", "image", "button", "divider", "spacer"];
export const ADVANCED_BLOCKS: BlockType[] = [
  "row", "video", "card", "gallery", "carousel", "iconText", "iconBox", "googleMap", "podcast", "countdown", "cta", "html",
];

export function blockLabel(type: BlockType): string {
  return BLOCK_INFO[type]?.label ?? type;
}

function stripHtml(text: string): string {
  return text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function clip(text: string, max = 40): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/** A short hint of what a block holds (its heading text, button label, …). */
export function blockSummary(block: PageBlock): string {
  const c = block.content as Record<string, unknown>;
  const pick = (...keys: string[]) => {
    for (const k of keys) {
      const v = c?.[k];
      if (typeof v === "string" && v.trim()) return clip(stripHtml(v));
    }
    return "";
  };
  switch (block.type) {
    case "heading":
    case "paragraph":
      return pick("text");
    case "button":
      return pick("label");
    case "image":
      return pick("alt", "caption");
    case "card":
    case "iconText":
    case "iconBox":
    case "cta":
      return pick("title");
    case "countdown":
      return pick("label");
    case "video":
      return pick("title");
    default:
      return "";
  }
}

/** First heading text found in a section, used when it has no name. */
function firstHeading(section: PageBuilderSection): string {
  const visit = (blocks: PageBlock[] | undefined): string => {
    for (const b of blocks ?? []) {
      if (b.type === "heading" && typeof b.content?.text === "string" && b.content.text.trim()) {
        return clip(stripHtml(b.content.text));
      }
      if (b.type === "row" && b.content?.columns) {
        for (const col of b.content.columns) {
          const found = visit(col.blocks);
          if (found) return found;
        }
      }
    }
    return "";
  };
  for (const row of section.rows ?? []) {
    for (const col of row.columns) {
      const found = visit(col.blocks);
      if (found) return found;
    }
  }
  for (const col of section.columns ?? []) {
    const found = visit(col.blocks);
    if (found) return found;
  }
  return visit(section.blocks);
}

/** The label shown for a section: its name, else "Section N". */
export function sectionDisplayName(section: PageBuilderSection, index: number): string {
  return section.name?.trim() || `Section ${index + 1}`;
}

/** A secondary hint for an unnamed section (its first heading). */
export function sectionHint(section: PageBuilderSection): string {
  return section.name?.trim() ? "" : firstHeading(section);
}

/** Counts the blocks in a section, nested columns included. */
export function countSectionBlocks(section: PageBuilderSection): number {
  const count = (blocks: PageBlock[] | undefined): number =>
    (blocks ?? []).reduce(
      (n, b) => n + 1 + (b.type === "row" && b.content?.columns ? b.content.columns.reduce((m, c) => m + count(c.blocks), 0) : 0),
      0,
    );
  let total = count(section.blocks);
  for (const row of section.rows ?? []) for (const col of row.columns) total += count(col.blocks);
  for (const col of section.columns ?? []) total += count(col.blocks);
  return total;
}
