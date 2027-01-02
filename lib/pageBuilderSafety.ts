import sanitize from "sanitize-html";
import { checkFeedUrl } from "@/lib/podcast/feedUrl";
import type {
  BackgroundGradient,
  BackgroundPosition,
  BlockStyle,
  PageBlock,
  PageBuilderSection,
  PageColumn,
  SectionStyle,
  StructuredPadding,
} from "@/types/pageBuilder";

// Approved style presets
export const APPROVED_BG_COLORS = [
  "#ffffff", // White
  "#fbfaf6", // Cream / Stonehill bg
  "#1e3f66", // Stonehill Primary (navy)
  "#1c6b8d", // Stonehill Secondary (medium blue)
  "#8eb5c7", // Stonehill Light (light blue)
  "#e7ab10", // Stonehill Accent (yellow/gold)
  "transparent"
];

export const APPROVED_TEXT_COLORS = [
  "#17201d", // Dark / Stonehill text color
  "#ffffff", // White
  "#1e3f66", // Navy
  "#e7ab10", // Gold
  "inherit"
];

export const APPROVED_PADDING = [
  // Responsive section paddings used by the built-in patterns (CMS-002).
  // Section padding is a class name, so these must stay literal here for
  // Tailwind to generate them.
  "py-12 md:py-16",
  "py-16 md:py-20",
  "py-16 md:py-24",
  "py-0",
  "py-4",
  "py-6",
  "py-8",
  "py-12",
  "py-16",
  "py-24",
  "p-0",
  "p-2",
  "p-4",
  "p-6",
  "p-8",
  ""
];

export const APPROVED_MARGIN = [
  "my-0",
  "my-4",
  "my-8",
  "my-12",
  "m-0",
  "m-2",
  "m-4",
  "m-6",
  "m-8",
  ""
];

export const APPROVED_FONT_FAMILIES = ["heading", "handwritten", "sans"] as const;
const FONT_FAMILY_ALIASES: Record<string, string> = {
  "var(--font-display)": "heading",
  "var(--font-handwritten)": "handwritten",
  "var(--font-sans)": "sans",
};

export const APPROVED_FONT_SIZES = [
  "text-xs",
  "text-sm",
  "text-base",
  "text-lg",
  "text-xl",
  "text-2xl",
  "text-3xl",
  "text-4xl",
  "text-5xl",
  "text-6xl",
  ""
];

export const APPROVED_FONT_WEIGHTS = [
  "font-light",
  "font-normal",
  "font-medium",
  "font-semibold",
  "font-bold",
  ""
];

export const APPROVED_ALIGNMENTS = ["left", "center", "right", "justify"] as const;

/**
 * Validates whether a URL is secure/safe.
 * Safe URLs include:
 * - Internal paths: e.g., /contact, /about, /sermons (must start with / but not //)
 * - Secure external URLs: starting with https://
 * - Mailto links: e.g., mailto:info@stonehill.org (proper format)
 * - Tel links: e.g., tel:+15555555555
 * - Placeholder / empty: #, or empty string
 */
export function isValidSafeUrl(url: string | null | undefined): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (trimmed === "" || trimmed === "#") return true;

  // Internal path. Must not be protocol-relative (//google.com). Browsers treat
  // backslash as "/" and drop tabs/newlines, so "/\host" and "/\t/host" also leave
  // the site and are rejected.
  if (trimmed.startsWith("/")) {
    return !trimmed.startsWith("//") && !/[\\\u0000-\u001f]/.test(trimmed);
  }

  // Secure HTTPS URLs
  if (trimmed.startsWith("https://")) {
    return true;
  }

  // Mailto links
  if (trimmed.startsWith("mailto:")) {
    return /^mailto:[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(trimmed);
  }

  // Telephone links
  if (trimmed.startsWith("tel:")) {
    return /^tel:[+]?[0-9\s-()]+$/.test(trimmed);
  }

  return false;
}

/**
 * Wraps an already validated URL in a quoted CSS `url()`. Unquoted, a ")" or
 * space in the URL breaks the background or lets the rest be read as CSS.
 */
export function cssUrl(url: string): string {
  return `url("${url.replace(/["\\\n\r\f]/g, encodeURIComponent)}")`;
}

/**
 * Converts plain-text paragraph content (as produced by the textarea input) to
 * HTML that preserves the source's line breaks. Double newlines become a new
 * <p>, single newlines become <br>. The text is HTML-escaped first so it can
 * be safely injected via dangerouslySetInnerHTML — even content that happens
 * to contain "<script>" or HTML markup is rendered as literal text.
 */
export function formatParagraphHtml(text: string | null | undefined): string {
  if (!text) return "";
  const escape = (s: string) =>
    s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  return text
    .split(/\n\s*\n+/)
    .map((para) => para.replace(/^\n+|\n+$/g, ""))
    .filter((para) => para.length > 0)
    .map((para) => `<p>${escape(para).replace(/\n/g, "<br/>")}</p>`)
    .join("");
}

/**
 * Validates that a URL is a Google Maps embed URL. The map block iframes
 * arbitrary URLs, so we restrict the src to the official embed endpoints
 * (covered by the site's CSP frame-src for google.com / maps.google.com).
 */
export function isValidGoogleMapsEmbedUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith("https://www.google.com/maps/embed?") ||
    trimmed.startsWith("https://maps.google.com/maps/embed?") ||
    trimmed.startsWith("https://www.google.com/maps/embed/v1/")
  );
}

// Allow-list for CMS-authored "custom HTML" and rich-text blocks. Deliberately
// excludes script/style/iframe/object/embed/form/svg and all event-handler
// attributes — the sanitizer strips anything not on this list rather than trying
// to blocklist dangerous patterns (the previous regex-based approach here was
// bypassable via HTML-entity-encoded attribute values, e.g. `jav&#97;script:`).
const CUSTOM_HTML_ALLOWED_TAGS = [
  "a", "abbr", "b", "blockquote", "br", "caption", "code", "div", "em",
  "figcaption", "figure", "h1", "h2", "h3", "h4", "h5", "h6", "hr", "i",
  "img", "li", "ol", "p", "pre", "small", "span", "strong", "sub", "sup",
  "table", "tbody", "td", "th", "thead", "tr", "u", "ul",
];

const CUSTOM_HTML_ALLOWED_ATTR = [
  "href", "src", "alt", "title", "class", "target", "rel",
  "colspan", "rowspan", "width", "height",
];

/**
 * Sanitizes CMS-authored HTML before it is injected via
 * `dangerouslySetInnerHTML`. Uses an explicit tag/attribute and URL-scheme
 * allow-list rather than trying to blocklist dangerous patterns.
 */
export function sanitizeHtml(html: string | null | undefined): string {
  if (!html) return "";

  return sanitize(html, {
    allowedTags: CUSTOM_HTML_ALLOWED_TAGS,
    allowedAttributes: { "*": CUSTOM_HTML_ALLOWED_ATTR },
    allowedSchemesByTag: {
      a: ["https", "mailto", "tel"],
      img: ["https"],
    },
    allowedSchemesAppliedToAttributes: ["href", "src"],
    allowProtocolRelative: false,
  });
}

/**
 * A single CSS length as typed in the inspector: "200px", "50%", "2rem",
 * "auto", or empty. A bare number is allowed because older documents store
 * them (browsers ignore it, as before). No spaces or punctuation, so a value
 * can never add another declaration to an inline style.
 */
export const CSS_LENGTH_RE = /^(|auto|-?\d{1,5}(\.\d{1,3})?(px|%|rem|em|vw|vh)?)$/;

/** A hex color such as #e7ab10 (3, 4, 6 or 8 digits). */
export const CSS_HEX_COLOR_RE = /^#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

/**
 * A block content value that becomes an inline CSS length. React escapes HTML
 * in server-rendered style attributes but not CSS, so "50%;position:fixed"
 * would otherwise add declarations. Returns the trimmed value, or undefined
 * when it is missing or not a single length.
 */
export function safeCssLength(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return CSS_LENGTH_RE.test(trimmed) ? trimmed : undefined;
}

/** A block content value that becomes an inline CSS color; hex only. */
export function safeCssColor(value: unknown): string | undefined {
  return typeof value === "string" && CSS_HEX_COLOR_RE.test(value) ? value : undefined;
}

/** A style that passed sanitizeStyle: only approved values remain. */
export type CleanStyle = SectionStyle & Pick<BlockStyle, "textAlign" | "fontSize" | "fontWeight" | "fontFamily">;

function oneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value);
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const SPACING_UNITS = ["px", "rem", "%"] as const;
const SPACING_TOKENS = ["xs", "sm", "md", "lg", "xl"] as const;
const BACKGROUND_POSITIONS: readonly BackgroundPosition[] = [
  "center center",
  "top center",
  "bottom center",
  "left center",
  "right center",
  "top left",
  "top right",
  "bottom left",
  "bottom right",
];

/**
 * Per-side padding (clamped 0..500) or margin (clamped -500..500). All four
 * sides must be finite numbers or the value is dropped.
 */
function cleanSpacing(raw: unknown, allowNegative: boolean): StructuredPadding | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const obj = raw as Record<string, unknown>;
  const lo = allowNegative ? -500 : 0;
  const clamp = (n: unknown): number | undefined => {
    if (typeof n !== "number" || !Number.isFinite(n)) return undefined;
    return Math.max(lo, Math.min(500, n));
  };
  const top = clamp(obj.top);
  const right = clamp(obj.right);
  const bottom = clamp(obj.bottom);
  const left = clamp(obj.left);
  if (top === undefined || right === undefined || bottom === undefined || left === undefined) {
    return undefined;
  }
  const next: StructuredPadding = { top, right, bottom, left, unit: oneOf(obj.unit, SPACING_UNITS) ? obj.unit : "px" };
  if (obj.linked === true) next.linked = true;
  if (oneOf(obj.token, SPACING_TOKENS)) next.token = obj.token;
  return next;
}

function cleanGradient(raw: unknown): BackgroundGradient | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const g = raw as Record<string, unknown>;
  if (
    typeof g.from === "string" && HEX_COLOR_RE.test(g.from) &&
    typeof g.to === "string" && HEX_COLOR_RE.test(g.to) &&
    typeof g.angle === "number" && Number.isFinite(g.angle) && g.angle >= 0 && g.angle <= 360
  ) {
    return { from: g.from, to: g.to, angle: g.angle };
  }
  return undefined;
}

/**
 * Validates and filters block and section styles to restrict them strictly to approved presets,
 * preventing arbitrary inline style injection.
 */
export function sanitizeStyle(style: unknown, isBlock = false): CleanStyle | undefined {
  if (!style || typeof style !== "object") return undefined;
  const s = style as Record<string, unknown>;
  const clean: CleanStyle = {};

  if (s.padding && oneOf(s.padding, APPROVED_PADDING)) clean.padding = s.padding;
  for (const field of ["paddingValues", "paddingValuesTablet", "paddingValuesMobile"] as const) {
    const v = cleanSpacing(s[field], false);
    if (v) clean[field] = v;
  }
  if (s.margin && oneOf(s.margin, APPROVED_MARGIN)) clean.margin = s.margin;
  for (const field of ["marginValues", "marginValuesTablet", "marginValuesMobile"] as const) {
    const v = cleanSpacing(s[field], true);
    if (v) clean[field] = v;
  }
  if (s.backgroundColor && oneOf(s.backgroundColor, APPROVED_BG_COLORS)) clean.backgroundColor = s.backgroundColor;
  if (s.textColor && oneOf(s.textColor, APPROVED_TEXT_COLORS)) clean.textColor = s.textColor;
  if (s.textAlign && oneOf(s.textAlign, APPROVED_ALIGNMENTS)) clean.textAlign = s.textAlign;
  if (oneOf(s.alignItems, ["start", "center", "end", "stretch"] as const)) clean.alignItems = s.alignItems;

  if (isBlock) {
    if (s.fontSize && oneOf(s.fontSize, APPROVED_FONT_SIZES)) clean.fontSize = s.fontSize;
    if (s.fontWeight && oneOf(s.fontWeight, APPROVED_FONT_WEIGHTS)) clean.fontWeight = s.fontWeight;
    // Patterns stored the CSS variable instead of the preset name.
    const family = typeof s.fontFamily === "string" ? (FONT_FAMILY_ALIASES[s.fontFamily] ?? s.fontFamily) : undefined;
    if (family && oneOf(family, APPROVED_FONT_FAMILIES)) clean.fontFamily = family;
    return clean;
  }

  // Section, row and column styles.
  if (s.layoutWidth === "full" || s.layoutWidth === "content") clean.layoutWidth = s.layoutWidth;
  // Rendered as a class name, so only a single Tailwind gap utility passes.
  if (typeof s.verticalSpacing === "string" && /^gap-\d{1,2}$/.test(s.verticalSpacing)) {
    clean.verticalSpacing = s.verticalSpacing;
  }
  if (oneOf(s.mobileStacking, ["stack", "reverse", "keep"] as const)) clean.mobileStacking = s.mobileStacking;
  if (oneOf(s.justifyContent, ["start", "center", "end", "between", "around"] as const)) {
    clean.justifyContent = s.justifyContent;
  }
  if (oneOf(s.backgroundType, ["none", "color", "image", "gradient"] as const)) clean.backgroundType = s.backgroundType;
  if (typeof s.backgroundImage === "string" && isValidSafeUrl(s.backgroundImage)) {
    clean.backgroundImage = s.backgroundImage;
  }
  const gradient = cleanGradient(s.backgroundGradient);
  if (gradient) clean.backgroundGradient = gradient;
  if (oneOf(s.backgroundPosition, BACKGROUND_POSITIONS)) clean.backgroundPosition = s.backgroundPosition;
  if (oneOf(s.backgroundSize, ["cover", "contain", "auto"] as const)) clean.backgroundSize = s.backgroundSize;
  if (oneOf(s.backgroundRepeat, ["no-repeat", "repeat", "repeat-x", "repeat-y"] as const)) {
    clean.backgroundRepeat = s.backgroundRepeat;
  }
  if (oneOf(s.backgroundAttachment, ["scroll", "fixed"] as const)) clean.backgroundAttachment = s.backgroundAttachment;
  if (typeof s.overlayColor === "string" && HEX_COLOR_RE.test(s.overlayColor)) clean.overlayColor = s.overlayColor;
  if (
    typeof s.overlayOpacity === "number" &&
    Number.isFinite(s.overlayOpacity) &&
    s.overlayOpacity >= 0 &&
    s.overlayOpacity <= 1
  ) {
    clean.overlayOpacity = s.overlayOpacity;
  }
  return clean;
}

const CORNER_VALUE_RE = /^\d{1,4}(\.\d{1,2})?(px|%|rem|em)?$/;

/**
 * Validates per-corner border-radius values and returns a CSS `border-radius`
 * shorthand (top-left top-right bottom-right bottom-left), or undefined when no
 * radius object is configured. Each value is restricted to a safe numeric
 * length so an arbitrary string can never reach an inline style. A bare number
 * is treated as pixels; anything invalid collapses to 0.
 */
export function sanitizeCornerRadius(
  cornerRadius: { tl?: unknown; tr?: unknown; br?: unknown; bl?: unknown } | null | undefined,
): string | undefined {
  if (!cornerRadius || typeof cornerRadius !== "object") return undefined;

  const corner = (value: unknown): string => {
    if (typeof value !== "string") return "0";
    const trimmed = value.trim();
    if (trimmed === "" || trimmed === "0") return "0";
    if (!CORNER_VALUE_RE.test(trimmed)) return "0";
    return /^[\d.]+$/.test(trimmed) ? `${trimmed}px` : trimmed;
  };

  return [
    corner(cornerRadius.tl),
    corner(cornerRadius.tr),
    corner(cornerRadius.br),
    corner(cornerRadius.bl),
  ].join(" ");
}

/** Sanitizes a block's style and, for `row` blocks, everything nested in it. */
function sanitizeBlock(block: PageBlock): PageBlock {
  const clean = { ...block };
  if (clean.style) {
    clean.style = sanitizeStyle(clean.style, true);
  }
  if (clean.type === "row" && Array.isArray(clean.content?.columns)) {
    clean.content = { ...clean.content, columns: sanitizeColumns(clean.content.columns) };
  }
  return clean;
}

function sanitizeColumns(cols: PageBuilderSection["columns"]) {
  return cols?.map((col) => {
    const cleanCol = { ...col };
    if (cleanCol.style) {
      cleanCol.style = sanitizeStyle(cleanCol.style, false);
    }
    if (cleanCol.blocks) {
      cleanCol.blocks = cleanCol.blocks.map(sanitizeBlock);
    }
    return cleanCol;
  });
}

/**
 * Recursively filters and sanitizes all styles throughout the page builder document.
 */
export function sanitizeDocumentStyles(sections: PageBuilderSection[]): PageBuilderSection[] {
  if (!sections || !Array.isArray(sections)) return [];

  return sections.map((sec) => {
    const cleanSec = { ...sec };
    if (cleanSec.style) {
      cleanSec.style = sanitizeStyle(cleanSec.style, false);
    }
    if (cleanSec.blocks) {
      cleanSec.blocks = cleanSec.blocks.map(sanitizeBlock);
    }
    if (cleanSec.columns) {
      cleanSec.columns = sanitizeColumns(cleanSec.columns);
    }
    if (cleanSec.rows) {
      cleanSec.rows = cleanSec.rows.map((row) => {
        const cleanRow = { ...row };
        if (cleanRow.style) {
          cleanRow.style = sanitizeStyle(cleanRow.style, false);
        }
        if (cleanRow.columns) {
          cleanRow.columns = sanitizeColumns(cleanRow.columns) || [];
        }
        return cleanRow;
      });
    }
    return cleanSec;
  });
}

/**
 * Returns a list of validation error messages for any unsafe URLs found in the page builder document.
 */
export function getUnsafeUrlsInDocument(sections: PageBuilderSection[]): string[] {
  const unsafeUrls: string[] = [];
  if (!sections || !Array.isArray(sections)) return [];
  
  const validateUrl = (url: string | null | undefined, location: string) => {
    if (url && url !== "#" && !isValidSafeUrl(url)) {
      unsafeUrls.push(`${location}: "${url}"`);
    }
  };

  const validateBlock = (block: PageBlock, location: string) => {
    if (block.type === "button") {
      validateUrl(block.content.url, location);
    } else if (block.type === "video") {
      validateUrl(block.content.url, location);
    } else if (block.type === "card") {
      validateUrl(block.content.buttonUrl, location);
      validateUrl(block.content.imageUrl, location);
    } else if (block.type === "cta") {
      validateUrl(block.content.buttonUrl, location);
      validateUrl(block.content.backgroundImage, location);
    } else if (block.type === "image") {
      validateUrl(block.content.url, location);
    } else if (block.type === "iconBox") {
      validateUrl(block.content.url, location);
      validateUrl(block.content.iconUrl, location);
    } else if (block.type === "googleMap") {
      const embedUrl = block.content?.embedUrl;
      if (embedUrl && !isValidGoogleMapsEmbedUrl(embedUrl)) {
        unsafeUrls.push(`${location}: "${embedUrl}" is not a Google Maps embed URL`);
      }
    } else if (block.type === "podcast") {
      const feedUrl = block.content?.feedUrl?.trim();
      const checked = feedUrl ? checkFeedUrl(feedUrl) : null;
      if (checked && !checked.ok) {
        unsafeUrls.push(`${location}: "${feedUrl}" cannot be used as a podcast feed. ${checked.reason}`);
      }
    } else if (block.type === "gallery" || block.type === "carousel") {
      const images = Array.isArray(block.content?.images) ? block.content.images : [];
      images.forEach((img: { url?: string }, i: number) => {
        if (img && typeof img === "object") {
          validateUrl(img.url, `${location} > image ${i + 1}`);
        }
      });
    } else if (block.type === "iconText") {
      validateUrl(block.content.iconUrl, location);
    } else if (block.type === "row") {
      const columns: PageColumn[] = Array.isArray(block.content?.columns) ? block.content.columns : [];
      columns.forEach((column, cIdx) => {
        column.blocks?.forEach((nested, bIdx) => {
          validateBlock(nested, `${location} > Column ${cIdx + 1} > Block ${bIdx + 1} (${nested.type})`);
        });
      });
    }
  };

  sections.forEach((section, sIdx) => {
    const sName = `Section ${sIdx + 1}`;
    validateUrl(section.style?.backgroundImage, `${sName} > Background image`);

    section.blocks?.forEach((block, bIdx) => {
      validateBlock(block, `${sName} > Block ${bIdx + 1} (${block.type})`);
    });

    // Check blocks in legacy section.columns
    section.columns?.forEach((column, cIdx) => {
      const cName = `${sName} > Column ${cIdx + 1}`;
      column.blocks?.forEach((block, bIdx) => {
        validateBlock(block, `${cName} > Block ${bIdx + 1} (${block.type})`);
      });
    });

    // Check blocks in rows[].columns[]
    section.rows?.forEach((row, rIdx) => {
      const rName = `${sName} > Row ${rIdx + 1}`;
      validateUrl(row.style?.backgroundImage, `${rName} > Background image`);
      row.columns?.forEach((column, cIdx) => {
        const cName = `${rName} > Column ${cIdx + 1}`;
        column.blocks?.forEach((block, bIdx) => {
          validateBlock(block, `${cName} > Block ${bIdx + 1} (${block.type})`);
        });
      });
    });
  });

  return unsafeUrls;
}

/** Tailwind class names the spacer settings used to store, as lengths. */
const LEGACY_SPACER_HEIGHTS: Record<string, string> = { "h-4": "1rem", "h-8": "2rem", "h-16": "4rem", "h-32": "8rem" };

/**
 * A spacer's height as CSS. Reads `height` (a CSS length), then the class names
 * older spacers stored ("h-8", also in `heightDesktop`); defaults to 2rem.
 */
export function spacerHeight(content: { height?: string; heightDesktop?: string } | undefined): string {
  const h = content?.height?.trim();
  const d = content?.heightDesktop?.trim();
  return (
    (h && h !== "auto" ? safeCssLength(h) : undefined) ||
    (h ? LEGACY_SPACER_HEIGHTS[h] : undefined) ||
    (d ? LEGACY_SPACER_HEIGHTS[d] || (d !== "auto" ? safeCssLength(d) : undefined) : undefined) ||
    "2rem"
  );
}
