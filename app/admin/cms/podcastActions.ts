"use server";

import { z } from "zod";
import { getCurrentAdminSession } from "@/lib/api/adminSession";
import { downloadPodcastFeed, getPodcastFeed } from "@/lib/podcast/server";
import { checkFeedUrl } from "@/lib/podcast/feedUrl";
import type { PodcastFeed } from "@/lib/podcast/feed";

export type PodcastFeedCheck =
  | { ok: true; title: string; episodeCount: number; latestTitle: string | null; latestDate: string | null; playable: number }
  | { ok: false; message: string };

/**
 * "Check feed" in the page builder: reads the feed now (not from the cache)
 * and reports what the Podcast block will show.
 */
export async function checkPodcastFeedAction(feedUrl: string): Promise<PodcastFeedCheck> {
  const auth = await getCurrentAdminSession("content:update");
  if (!auth.ok) return { ok: false, message: auth.message };
  const parsed = z.string().trim().min(1).max(2000).safeParse(feedUrl);
  if (!parsed.success) return { ok: false, message: "Paste the podcast's RSS feed address first." };
  try {
    const feed = await downloadPodcastFeed(parsed.data);
    const latest = feed.episodes[0];
    return {
      ok: true,
      title: feed.title,
      episodeCount: feed.episodes.length,
      latestTitle: latest?.title ?? null,
      latestDate: latest?.published ?? null,
      playable: feed.episodes.filter((e) => e.audioUrl).length,
    };
  } catch (error) {
    const reason = error instanceof Error && error.message ? error.message : "unknown error";
    const message = /timeout|aborted/i.test(reason)
      ? "The podcast site did not answer in time. Try again in a moment."
      : /fetch failed|ENOTFOUND|EAI_AGAIN/i.test(reason)
        ? "That website could not be reached. Check the address."
        : reason;
    return { ok: false, message };
  }
}

/**
 * The editor canvas's copy of a feed: the same cached result visitors get, so
 * the canvas matches the live page and opening the editor doesn't refetch.
 * null when the address is not allowed or the feed can't be read right now.
 */
export async function previewPodcastFeedAction(feedUrl: string): Promise<PodcastFeed | null> {
  const auth = await getCurrentAdminSession("content:update");
  if (!auth.ok) return null;
  const parsed = z.string().trim().min(1).max(2000).safeParse(feedUrl);
  if (!parsed.success || !checkFeedUrl(parsed.data).ok) return null;
  return getPodcastFeed(parsed.data);
}
