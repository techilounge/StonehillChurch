"use client";

import * as React from "react";
import { TextInput } from "@/components/forms/TextInput";
import { InspectorLabel } from "./InspectorLabel";
import type { PodcastContent } from "@/types/pageBuilder";
import { checkFeedUrl, DEFAULT_PODCAST_EPISODES, MAX_PODCAST_EPISODES } from "@/lib/podcast/feedUrl";
import { checkPodcastFeedAction, type PodcastFeedCheck } from "@/app/admin/cms/podcastActions";
import { formatChurch } from "@/lib/churchTime";

/** Inspector controls for the Podcast block. */
export function PodcastInspector({ content, onChange }: { content: PodcastContent; onChange: (content: PodcastContent) => void }) {
  const [result, setResult] = React.useState<PodcastFeedCheck | null>(null);
  const [checking, startCheck] = React.useTransition();
  const feedUrl = content.feedUrl ?? "";
  const urlCheck = feedUrl.trim() ? checkFeedUrl(feedUrl) : null;
  const set = (patch: Partial<PodcastContent>) => onChange({ ...content, ...patch });

  return (
    <>
      <div className="space-y-1.5">
        <InspectorLabel popover="The podcast's RSS feed address. Podcast hosts show it as 'RSS feed' (Spotify for Creators/Anchor: Settings → Distribution; Buzzsprout: Directories; Apple Podcasts listings do not show it). It usually ends in .xml or /rss.">
          Feed address (RSS .xml)
        </InspectorLabel>
        <TextInput
          value={feedUrl}
          onChange={(e) => {
            setResult(null);
            set({ feedUrl: e.target.value });
          }}
          placeholder="https://anchor.fm/s/…/podcast/rss"
          inputMode="url"
        />
        {!feedUrl.trim() ? (
          <p className="text-xs text-yellow-600 font-medium">⚠️ Paste the feed address; the block shows nothing until then.</p>
        ) : urlCheck && !urlCheck.ok ? (
          <p className="text-xs text-red-600 font-medium">⚠️ {urlCheck.reason}</p>
        ) : null}
        <button
          type="button"
          disabled={checking || !urlCheck?.ok}
          onClick={() =>
            startCheck(async () => {
              setResult(null);
              setResult(await checkPodcastFeedAction(feedUrl));
            })
          }
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          {checking ? "Checking…" : "Check feed"}
        </button>
        {result && (
          <p role="status" className={result.ok ? "text-xs text-emerald-700" : "text-xs text-red-700"}>
            {result.ok
              ? `Found "${result.title || "Untitled podcast"}": ${result.episodeCount} episode${result.episodeCount === 1 ? "" : "s"}${
                  result.latestTitle ? `, newest "${result.latestTitle}"${result.latestDate ? ` (${formatChurch(new Date(result.latestDate), { year: "numeric", month: "short", day: "numeric" })})` : ""}` : ""
                }.${result.playable < result.episodeCount ? ` ${result.episodeCount - result.playable} have no audio file.` : ""}`
              : `Could not read the feed: ${result.message}`}
          </p>
        )}
        <p className="text-xs text-slate-500">The live page refreshes the episode list about once an hour.</p>
      </div>
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider" htmlFor="podcast-max-episodes">
          Episodes to show
        </label>
        <TextInput
          id="podcast-max-episodes"
          type="number"
          min={1}
          max={MAX_PODCAST_EPISODES}
          value={String(content.maxEpisodes ?? DEFAULT_PODCAST_EPISODES)}
          onChange={(e) => {
            const n = Math.round(Number(e.target.value));
            set({ maxEpisodes: Number.isFinite(n) && n > 0 ? Math.min(MAX_PODCAST_EPISODES, n) : DEFAULT_PODCAST_EPISODES });
          }}
        />
      </div>
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
          <input
            type="checkbox"
            checked={content.showShowInfo !== false}
            onChange={(e) => set({ showShowInfo: e.target.checked })}
            className="h-3.5 w-3.5 rounded-sm border-slate-300 text-stonehill-accent focus:ring-stonehill-accent"
          />
          Show the podcast&apos;s title and description
        </label>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
          <input
            type="checkbox"
            checked={content.showDescriptions !== false}
            onChange={(e) => set({ showDescriptions: e.target.checked })}
            className="h-3.5 w-3.5 rounded-sm border-slate-300 text-stonehill-accent focus:ring-stonehill-accent"
          />
          Show episode descriptions
        </label>
      </div>
    </>
  );
}
