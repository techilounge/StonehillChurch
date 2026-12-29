/**
 * Which parts of each kind of CMS content get translated, and how a
 * translation is put back. A "unit" is one piece of English text found at a
 * path inside the content ("title", "siteSections.2.fields.items.0.title").
 * Links, image addresses, icons, colours and ids are never units.
 *
 * Pure functions: no Firestore, no network.
 */
import { SECTION_TYPES, fieldsForVariant, type FieldSpec } from "@/lib/sitePages/sectionTypes";
import type { SiteSection } from "@/lib/sitePages/types";

export type Unit = { path: string; text: string };

export const CONTENT_KINDS = [
  "event",
  "announcement",
  "sermon",
  "ministry",
  "leader",
  "leaderCategory",
  "resource",
  "slide",
  "popup",
  "page",
  "sitePage",
  "menu",
  "settings",
] as const;
export type ContentKind = (typeof CONTENT_KINDS)[number];

export const KIND_LABELS: Record<ContentKind, string> = {
  event: "Event",
  announcement: "Announcement",
  sermon: "Sermon",
  ministry: "Ministry",
  leader: "Leader",
  leaderCategory: "Leader category",
  resource: "Resource",
  slide: "Homepage slide",
  popup: "Popup",
  page: "Custom page",
  sitePage: "Built-in page",
  menu: "Menu",
  settings: "Settings",
};

/** Top-level text fields per kind. Page-builder content and site-page bodies are handled below. */
const PLAIN_FIELDS: Record<ContentKind, string[]> = {
  event: ["title", "location", "description", "imageAlt", "seoTitle", "seoDescription"],
  announcement: ["title", "summary", "body", "ctaLabel", "imageAlt", "seoTitle", "seoDescription"],
  sermon: ["title", "series", "scripture", "description", "thumbnailAlt", "seoTitle", "seoDescription"],
  ministry: ["name", "shortDescription", "longDescription", "meetingTime", "ctaLabel", "imageAlt", "seoTitle", "seoDescription"],
  leader: ["title", "bio", "photoAlt"],
  leaderCategory: ["name"],
  resource: ["title", "description", "seoTitle", "seoDescription"],
  slide: ["title", "subtitle", "primaryCtaLabel", "secondaryCtaLabel", "imageAlt"],
  popup: ["title", "triggerLabel", "captionText", "imageAlt"],
  page: ["title", "content", "heroSubtitle", "backLinkLabel", "seoTitle", "seoDescription"],
  // A built-in page's body, plus the page-builder content About and Our Beliefs can carry.
  sitePage: ["title", "seoTitle", "seoDescription", "hero.title", "hero.subtitle", "hero.imageAlt", "content"],
  menu: [],
  settings: ["general.tagline"],
};

/** Text keys inside page-builder block content. */
const BUILDER_TEXT_KEYS = new Set([
  "text",
  "title",
  "subtitle",
  "subheading",
  "description",
  "label",
  "buttonLabel",
  "buttonText",
  "caption",
  "alt",
  "imageAlt",
  "html",
]);

function isText(value: unknown): value is string {
  return typeof value === "string" && /\p{L}/u.test(value);
}

function getAt(source: unknown, path: string): unknown {
  let at: unknown = source;
  for (const part of path.split(".")) {
    if (at === null || typeof at !== "object") return undefined;
    at = (at as Record<string, unknown>)[part];
  }
  return at;
}

/**
 * Settings keep dotted keys ("general.tagline") as plain object keys, so a
 * settings path is one key, not a nested path.
 */
function readField(kind: ContentKind, source: Record<string, unknown>, field: string): unknown {
  return kind === "settings" ? source[field] : getAt(source, field);
}

function pushIfText(out: Unit[], path: string, value: unknown) {
  if (isText(value)) out.push({ path, text: value });
}

function walkBuilder(value: unknown, path: string, out: Unit[]) {
  if (Array.isArray(value)) {
    value.forEach((item, i) => walkBuilder(item, `${path}.${i}`, out));
    return;
  }
  if (value === null || typeof value !== "object") return;
  for (const [key, child] of Object.entries(value)) {
    const at = `${path}.${key}`;
    if (typeof child === "string") {
      if (BUILDER_TEXT_KEYS.has(key)) pushIfText(out, at, child);
    } else {
      walkBuilder(child, at, out);
    }
  }
}

function walkSectionFields(fields: Record<string, unknown>, specs: FieldSpec[], path: string, out: Unit[]) {
  for (const spec of specs) {
    const value = fields[spec.key];
    const at = `${path}.${spec.key}`;
    switch (spec.kind) {
      case "text":
      case "textarea":
        pushIfText(out, at, value);
        break;
      case "link":
        pushIfText(out, `${at}.label`, (value as { label?: unknown } | undefined)?.label);
        break;
      case "image":
        pushIfText(out, `${at}.alt`, (value as { alt?: unknown } | undefined)?.alt);
        break;
      case "buttons":
        if (Array.isArray(value)) value.forEach((b, i) => pushIfText(out, `${at}.${i}.label`, (b as { label?: unknown })?.label));
        break;
      case "items":
        if (Array.isArray(value)) {
          value.forEach((item, i) => {
            if (item && typeof item === "object") walkSectionFields(item as Record<string, unknown>, spec.fields, `${at}.${i}`, out);
          });
        }
        break;
      default:
        // href, select and icon values are not prose.
        break;
    }
  }
}

function walkMenu(items: unknown, path: string, out: Unit[]) {
  if (!Array.isArray(items)) return;
  items.forEach((item, i) => {
    if (!item || typeof item !== "object") return;
    const at = `${path}.${i}`;
    pushIfText(out, `${at}.label`, (item as { label?: unknown }).label);
    walkMenu((item as { children?: unknown }).children, `${at}.children`, out);
  });
}

/** Every piece of English text in a content item that should be translated. */
export function extractUnits(kind: ContentKind, source: Record<string, unknown>): Unit[] {
  const out: Unit[] = [];
  for (const field of PLAIN_FIELDS[kind]) pushIfText(out, field, readField(kind, source, field));

  if (kind === "ministry" || kind === "page" || kind === "sitePage") walkBuilder(source.builderData, "builderData", out);

  if (kind === "sitePage" && Array.isArray(source.siteSections)) {
    (source.siteSections as SiteSection[]).forEach((section, i) => {
      const spec = SECTION_TYPES[section?.type];
      if (!spec || !section.fields) return;
      walkSectionFields(section.fields, fieldsForVariant(spec, section.variant), `siteSections.${i}.fields`, out);
    });
  }

  if (kind === "menu") walkMenu(source.items, "items", out);
  return out;
}

/** A copy of `source` with the given path → text replacements applied. */
export function applyUnits<T>(kind: ContentKind, source: T, replacements: Map<string, string>): T {
  if (replacements.size === 0) return source;
  const copy = structuredClone(source) as Record<string, unknown>;
  for (const [path, text] of replacements) {
    if (kind === "settings") {
      if (typeof copy[path] === "string") copy[path] = text;
      continue;
    }
    const parts = path.split(".");
    const last = parts.pop()!;
    let at: unknown = copy;
    for (const part of parts) {
      at = at && typeof at === "object" ? (at as Record<string, unknown>)[part] : undefined;
    }
    if (at && typeof at === "object" && typeof (at as Record<string, unknown>)[last] === "string") {
      (at as Record<string, unknown>)[last] = text;
    }
  }
  return copy as T;
}

/** Stable short fingerprint of a piece of English text (FNV-1a, 2×32 bits). */
export function textHash(text: string): string {
  let a = 0x811c9dc5;
  let b = 0x01000193 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193);
    b = Math.imul(b ^ c, 0x5bd1e995);
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

const FIELD_NAMES: Record<string, string> = {
  title: "Title",
  name: "Name",
  location: "Location",
  description: "Description",
  shortDescription: "Short description",
  longDescription: "Long description",
  summary: "Summary",
  body: "Text",
  content: "Page content",
  heading: "Heading",
  subtitle: "Subtitle",
  subheading: "Subheading",
  text: "Text",
  label: "Label",
  caption: "Caption",
  alt: "Image description (alt text)",
  imageAlt: "Image description (alt text)",
  photoAlt: "Photo description (alt text)",
  thumbnailAlt: "Thumbnail description (alt text)",
  seoTitle: "Search title",
  seoDescription: "Search description",
  ctaLabel: "Button",
  buttonLabel: "Button",
  buttonText: "Button",
  primaryCtaLabel: "First button",
  secondaryCtaLabel: "Second button",
  triggerLabel: "Opening button",
  captionText: "Caption",
  meetingTime: "Meeting time",
  scripture: "Scripture",
  series: "Series",
  bio: "Biography",
  heroSubtitle: "Banner subtitle",
  backLinkLabel: "Back link",
  html: "HTML",
  "general.tagline": "Tagline",
};

/** A readable name for a unit's path, e.g. "Section 3 › Item 1 › Title". */
export function describePath(path: string): string {
  const parts = path.split(".");
  if (FIELD_NAMES[path]) return FIELD_NAMES[path];
  const out: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const next = parts[i + 1];
    if (part === "hero") out.push("Banner");
    else if (part === "siteSections" && next) {
      out.push(`Section ${Number(next) + 1}`);
      i++;
    } else if (part === "fields" || part === "builderData" || (part === "content" && i > 0)) continue;
    else if (part === "items" && next && /^\d+$/.test(next)) {
      out.push(`Item ${Number(next) + 1}`);
      i++;
    } else if (part === "children" && next) {
      out.push(`Submenu ${Number(next) + 1}`);
      i++;
    } else if (["sections", "rows", "columns", "blocks", "images", "buttons"].includes(part) && next && /^\d+$/.test(next)) {
      out.push(`${part.slice(0, 1).toUpperCase()}${part.slice(1, -1)} ${Number(next) + 1}`);
      i++;
    } else if (/^\d+$/.test(part)) out.push(`#${Number(part) + 1}`);
    else out.push(FIELD_NAMES[part] ?? part.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase()));
  }
  return out.join(" › ");
}
