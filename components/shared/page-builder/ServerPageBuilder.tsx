import React from "react";
import { PageBuilderRenderer } from "./PageBuilderRenderer";
import { loadPodcastFeeds } from "@/lib/podcast/server";

type Props = Omit<React.ComponentProps<typeof PageBuilderRenderer>, "podcastFeeds">;

/**
 * The page-builder renderer for public pages: reads, on the server, the
 * podcast feeds that Podcast blocks use (cached for an hour), then renders.
 */
export async function ServerPageBuilder(props: Props) {
  const podcastFeeds = await loadPodcastFeeds(props.document);
  return <PageBuilderRenderer {...props} podcastFeeds={podcastFeeds} />;
}
