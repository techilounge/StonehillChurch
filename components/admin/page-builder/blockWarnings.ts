import type { PageBlock } from "@/types/pageBuilder";
import { isValidGoogleMapsEmbedUrl, isValidSafeUrl } from "@/lib/pageBuilderSafety";
import { extractYouTubeVideoId } from "@/lib/youtube";
import { checkFeedUrl } from "@/lib/podcast/feedUrl";

export type BlockWarning = { level: "warn" | "error"; text: string };

/**
 * Block types the canvas draws with the public site's renderer, so the editor
 * shows what visitors will see. Columns blocks keep an editor frame (each
 * column is a drop zone), but the blocks inside them are drawn the same way.
 */
const PUBLIC_RENDERED = new Set<PageBlock["type"]>([
  "heading",
  "paragraph",
  "html",
  "button",
  "divider",
  "card",
  "iconText",
  "iconBox",
  "cta",
  "gallery",
  "carousel",
  "countdown",
  "googleMap",
  "image",
  "video",
  "spacer",
  "podcast",
]);

/**
 * True when the canvas should draw this block exactly as the site does. Blocks
 * with nothing to show yet (empty text, no images, no valid map or date) keep
 * the editor's placeholder, which tells the editor what is missing.
 */
export function usesPublicRendering(block: PageBlock): boolean {
  if (!PUBLIC_RENDERED.has(block.type)) return false;
  const c = block.content as Record<string, unknown>;
  const filled = (v: unknown) => typeof v === "string" && v.trim() !== "";
  switch (block.type) {
    case "heading":
    case "paragraph":
      return filled(c.text);
    case "html":
      return filled(c.html);
    case "image":
      return filled(c.url);
    case "video":
      return filled(c.url) && isValidSafeUrl(c.url as string) && !!extractYouTubeVideoId(c.url as string);
    case "podcast":
      return filled(c.feedUrl) && checkFeedUrl(c.feedUrl as string).ok;
    case "gallery":
    case "carousel":
      return Array.isArray(c.images) && c.images.length > 0;
    case "googleMap":
      return filled(c.embedUrl) && isValidGoogleMapsEmbedUrl(c.embedUrl as string);
    case "countdown": {
      const t = typeof c.targetDateTime === "string" ? new Date(c.targetDateTime) : null;
      return !!t && !isNaN(t.getTime());
    }
    default:
      return true;
  }
}

/** Problems worth flagging on the canvas for a block (same checks as before). */
export function blockWarnings(block: PageBlock): BlockWarning[] {
  const c = block.content as Record<string, unknown>;
  const s = (k: string) => (typeof c[k] === "string" ? (c[k] as string) : "");
  const out: BlockWarning[] = [];
  const unsafe = (url: string, text: string) => {
    if (url && !isValidSafeUrl(url)) out.push({ level: "error", text });
  };
  switch (block.type) {
    case "heading":
      if (!s("text").trim()) out.push({ level: "warn", text: "Empty heading text" });
      break;
    case "paragraph":
      if (!s("text").trim()) out.push({ level: "warn", text: "Paragraph is empty" });
      break;
    case "button":
      if (!s("label") && !s("text")) out.push({ level: "warn", text: "Button label is empty" });
      unsafe(s("url"), `Unsafe URL: "${s("url")}"`);
      break;
    case "card":
      unsafe(s("imageUrl"), "Unsafe card image URL");
      unsafe(s("buttonUrl"), "Unsafe card button URL");
      if (s("buttonUrl") && !s("buttonLabel") && !s("buttonText")) {
        out.push({ level: "warn", text: "Card button label is required for link" });
      }
      break;
    case "iconBox":
      unsafe(s("url"), `Unsafe URL: "${s("url")}"`);
      break;
    case "image":
      unsafe(s("url"), `Unsafe image URL: "${s("url")}"`);
      if (s("url") && !s("alt").trim()) out.push({ level: "warn", text: "Missing alt text" });
      break;
    case "cta":
      unsafe(s("buttonUrl"), "Unsafe CTA button URL");
      unsafe(s("backgroundImage"), "Unsafe background image URL");
      if (s("buttonUrl") && !s("buttonLabel") && !s("buttonText")) {
        out.push({ level: "warn", text: "CTA button label is required for link" });
      }
      break;
    case "googleMap":
      if (!s("embedUrl")) out.push({ level: "warn", text: "Embed URL is required" });
      else if (!isValidGoogleMapsEmbedUrl(s("embedUrl"))) out.push({ level: "error", text: "Not a Google Maps embed URL" });
      break;
    default:
      break;
  }
  return out;
}
