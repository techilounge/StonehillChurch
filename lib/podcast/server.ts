import "server-only";

import { unstable_cache } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import type { PageBlock, PageBuilderDocument, PageColumn } from "@/types/pageBuilder";
import { normalizePageBuilderDocument } from "@/lib/pageBuilderDocument";
import { parsePodcastFeed, type PodcastFeed } from "./feed";
import { checkFeedUrl } from "./feedUrl";

/** Feeds larger than this are not read (big shows with long notes stay well under). */
const MAX_FEED_BYTES = 8 * 1024 * 1024;
const MAX_REDIRECTS = 4;
const TIMEOUT_MS = 8000;

export type PodcastFeeds = Record<string, PodcastFeed | null>;

/**
 * Downloads and reads a feed. Every address, including each redirect, must
 * pass checkFeedUrl. Throws on any failure so the cache below keeps nothing.
 */
export async function downloadPodcastFeed(feedUrl: string): Promise<PodcastFeed> {
  let current = feedUrl;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const checked = checkFeedUrl(current);
    if (!checked.ok) throw new Error(checked.reason);
    const res = await fetch(checked.url, {
      redirect: "manual",
      headers: {
        accept: "application/rss+xml, application/xml;q=0.9, text/xml;q=0.9, */*;q=0.5",
        "user-agent": "StonehillChurchWebsite/1.0 (podcast episode list)",
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) throw new Error(`Redirect without an address (${res.status})`);
      current = new URL(location, checked.url).toString();
      continue;
    }
    if (!res.ok) throw new Error(`The feed answered ${res.status}`);
    const length = Number(res.headers.get("content-length") ?? 0);
    if (length > MAX_FEED_BYTES) throw new Error("The feed is too large");
    const body = await res.text();
    if (body.length > MAX_FEED_BYTES) throw new Error("The feed is too large");
    const feed = parsePodcastFeed(body);
    if (!feed) throw new Error("This address does not return a podcast RSS feed");
    return feed;
  }
  throw new Error("Too many redirects");
}

// Only the parsed result (at most 20 episodes) is cached, for an hour, so
// large feeds do not hit the 2 MB fetch-cache limit. Failures are not cached.
const cachedFeed = unstable_cache(downloadPodcastFeed, ["podcast-feed"], {
  revalidate: 3600,
  tags: ["podcast-feeds"],
});

const warned = new Set<string>();

/** The feed's episodes, or null when it cannot be read right now. */
export async function getPodcastFeed(feedUrl: string): Promise<PodcastFeed | null> {
  try {
    return await cachedFeed(feedUrl.trim());
  } catch (error) {
    unstable_rethrow(error);
    if (!warned.has(feedUrl)) {
      warned.add(feedUrl);
      console.warn(`[podcast] Could not read ${feedUrl}:`, error instanceof Error ? error.message : error);
    }
    return null;
  }
}

function collectFromBlocks(blocks: PageBlock[] | undefined, urls: Set<string>) {
  for (const block of blocks ?? []) {
    if (block.type === "podcast") {
      const url = block.content?.feedUrl?.trim();
      if (url && checkFeedUrl(url).ok) urls.add(url);
    } else if (block.type === "row") {
      for (const column of (block.content?.columns ?? []) as PageColumn[]) collectFromBlocks(column.blocks, urls);
    }
  }
}

/** Feed addresses used by Podcast blocks anywhere in a page-builder document. */
export function podcastFeedUrls(stored: PageBuilderDocument | null | undefined): string[] {
  const urls = new Set<string>();
  if (!stored || !Array.isArray(stored.sections)) return [];
  // Older documents keep columns on the section; normalizing gives every one rows.
  const document = normalizePageBuilderDocument(stored);
  for (const section of document.sections) {
    if (section.hidden) continue;
    for (const row of section.rows ?? []) {
      for (const column of row.columns ?? []) collectFromBlocks(column.blocks, urls);
    }
  }
  return [...urls];
}

/** Loads every feed a document uses (in parallel), keyed by feed address. */
export async function loadPodcastFeeds(document: PageBuilderDocument | null | undefined): Promise<PodcastFeeds> {
  const urls = podcastFeedUrls(document);
  if (urls.length === 0) return {};
  const feeds = await Promise.all(urls.map((url) => getPodcastFeed(url)));
  return Object.fromEntries(urls.map((url, i) => [url, feeds[i]]));
}
