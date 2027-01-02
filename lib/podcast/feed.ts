/**
 * Podcast feeds for the page-builder "Podcast" block: checking the feed
 * address an editor pastes, and turning the RSS XML into episodes.
 * Pure (no network), so the editor, the save check and the tests share it.
 */
import { XMLParser } from "fast-xml-parser";

import { MAX_PODCAST_EPISODES } from "./feedUrl";

export { checkFeedUrl, DEFAULT_PODCAST_EPISODES, MAX_PODCAST_EPISODES } from "./feedUrl";

export type PodcastEpisode = {
  id: string;
  title: string;
  /** ISO date, or null when the feed gives none or an unreadable one. */
  published: string | null;
  audioUrl: string | null;
  audioType: string | null;
  durationSeconds: number | null;
  /** Plain text, shortened. */
  summary: string;
  link: string | null;
};

export type PodcastFeed = {
  title: string;
  description: string;
  link: string | null;
  episodes: PodcastEpisode[];
};


const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: true,
  processEntities: true,
  htmlEntities: true,
});

type Node = unknown;

function first(node: Node): Node {
  return Array.isArray(node) ? node[0] : node;
}

function text(node: Node): string {
  const n = first(node);
  if (n == null) return "";
  if (typeof n === "string" || typeof n === "number") return String(n).trim();
  if (typeof n === "object" && "#text" in (n as Record<string, unknown>)) return text((n as Record<string, unknown>)["#text"]);
  return "";
}

function attr(node: Node, name: string): string {
  const n = first(node);
  if (n && typeof n === "object") {
    const v = (n as Record<string, unknown>)[`@_${name}`];
    return typeof v === "string" ? v.trim() : "";
  }
  return "";
}

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  mdash: "—", ndash: "–", hellip: "…", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”",
  copy: "©", reg: "®", trade: "™", middot: "·", bull: "•",
};

/** HTML or plain text → one line of plain text, at most `max` characters. */
export function plainText(value: string, max = 280): string {
  const stripped = value
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/p>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] === "#") {
        const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : " ";
      }
      return ENTITIES[e.toLowerCase()] ?? m;
    })
    .replace(/\s+/g, " ")
    .trim();
  if (stripped.length <= max) return stripped;
  const cut = stripped.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trim()}…`;
}

/** itunes:duration ("1:02:03", "45:10" or seconds) → seconds. */
export function parseDuration(value: string): number | null {
  const v = value.trim();
  if (!v) return null;
  if (/^\d+(\.\d+)?$/.test(v)) return Math.round(Number(v));
  const parts = v.split(":").map((p) => Number(p));
  if (parts.length < 2 || parts.length > 3 || parts.some((p) => !Number.isFinite(p) || p < 0)) return null;
  return parts.reduce((total, p) => total * 60 + p, 0);
}

function webUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Reads an RSS 2.0 podcast feed. Returns null when the XML is not a feed.
 * Documents that declare their own entities are refused (entity expansion).
 */
export function parsePodcastFeed(xml: string): PodcastFeed | null {
  if (/<!ENTITY/i.test(xml)) return null;
  let doc: Record<string, unknown>;
  try {
    doc = parser.parse(xml) as Record<string, unknown>;
  } catch {
    return null;
  }
  const channel = first((first(doc?.rss) as Record<string, unknown> | undefined)?.channel) as Record<string, unknown> | undefined;
  if (!channel || typeof channel !== "object") return null;

  const rawItems = channel.item == null ? [] : Array.isArray(channel.item) ? channel.item : [channel.item];
  const episodes: PodcastEpisode[] = [];
  rawItems.forEach((raw, index) => {
    if (!raw || typeof raw !== "object") return;
    const item = raw as Record<string, unknown>;
    const title = plainText(text(item.title), 200);
    const audioUrl = webUrl(attr(item.enclosure, "url"));
    if (!title && !audioUrl) return;
    const date = Date.parse(text(item.pubDate));
    episodes.push({
      id: text(item.guid) || audioUrl || `${index}`,
      title: title || "Episode",
      published: Number.isFinite(date) ? new Date(date).toISOString() : null,
      audioUrl,
      audioType: attr(item.enclosure, "type") || null,
      durationSeconds: parseDuration(text(item["itunes:duration"])),
      summary: plainText(text(item["itunes:summary"]) || text(item.description) || text(item["content:encoded"])),
      link: webUrl(text(item.link)),
    });
  });
  // Newest first; feeds almost always are, but not all.
  episodes.sort((a, b) => (b.published ?? "").localeCompare(a.published ?? ""));

  return {
    title: plainText(text(channel.title), 200),
    description: plainText(text(channel["itunes:summary"]) || text(channel.description), 400),
    link: webUrl(text(channel.link)),
    episodes: episodes.slice(0, MAX_PODCAST_EPISODES),
  };
}
