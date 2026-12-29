import "server-only";

import { getAdminFirestore } from "@/lib/firebaseAdmin";
import { collections } from "@/lib/constants/collections";
import type { Sermon } from "@/types/content";
import { PUBLISHED } from "@/types/shared";
import { logDataFallback, serializeData, withReadTimeout, type Serialized } from "./utils";
import { getYoutubeSettings } from "./youtubeSettings";
import {
  getLatestYoutubeUploads,
  getYoutubeVideoById,
  getCachedLiveYoutubeBroadcast,
} from "./youtubeVideos";
import type { YouTubeVideo } from "@/lib/youtube";
import { byId, localizeItem, localizeList } from "@/lib/translation/localize";

function youtubeVideoToSermon(video: YouTubeVideo, isLive?: boolean): Serialized<Sermon> {
  const dateStr = video.publishedAt || new Date().toISOString();
  return {
    id: video.id,
    title: video.title,
    slug: video.id, // We use the video ID as the slug
    speaker: "",
    sermonDate: dateStr,
    scripture: "",
    series: null,
    description: video.description,
    youtubeUrl: video.url,
    youtubeVideoId: video.id,
    thumbnailUrl: video.thumbnailUrl,
    thumbnailAlt: `${video.title} thumbnail`,
    featured: false,
    status: PUBLISHED,
    seoTitle: video.title,
    seoDescription: video.description.substring(0, 150),
    isLive: !!isLive,
    createdAt: dateStr,
    updatedAt: dateStr,
    createdBy: "youtube-sync",
    updatedBy: "youtube-sync",
  };
}

async function getSermonsEnglish(): Promise<Serialized<Sermon>[]> {
  try {
    const youtubeSettings = await getYoutubeSettings();
    if (youtubeSettings.autoFetchLatestSermons) {
      const [liveVideo, videos] = await Promise.all([
        getCachedLiveYoutubeBroadcast({ channelId: youtubeSettings.channelId }),
        getLatestYoutubeUploads(youtubeSettings, 12)
      ]);
      
      const sermons = videos.map(v => youtubeVideoToSermon(v, false));
      
      if (liveVideo) {
        // Prevent duplicates in case the live video is already in the uploads playlist
        const isDuplicate = sermons.some(s => s.youtubeVideoId === liveVideo.id);
        if (!isDuplicate) {
          sermons.unshift(youtubeVideoToSermon(liveVideo, true));
        } else {
          // If it's a duplicate, we should still mark it as live
          const index = sermons.findIndex(s => s.youtubeVideoId === liveVideo.id);
          sermons[index].isLive = true;
        }
      }
      
      return sermons;
    }

    const db = getAdminFirestore();
    const snapshot = await withReadTimeout(
      db
        .collection(collections.sermons)
        .where("status", "==", PUBLISHED)
        .orderBy("sermonDate", "desc")
        .get(),
    );

    return snapshot.docs.map((doc) =>
      serializeData({ id: doc.id, ...doc.data() } as unknown as Sermon),
    );
  } catch (error) {
    logDataFallback("getSermons", error);
    return [];
  }
}

async function getSermonBySlugEnglish(slug: string): Promise<Serialized<Sermon> | null> {
  try {
    const youtubeSettings = await getYoutubeSettings();
    if (youtubeSettings.autoFetchLatestSermons) {
      const video = await getYoutubeVideoById(slug);
      if (video) {
        // To be completely accurate, we could check if it's live here, but 
        // usually the slug is opened from a card which already had it marked.
        return youtubeVideoToSermon(video);
      }
      // If auto-fetch is enabled but it's not a YouTube video (or API fails),
      // we can optionally fall back to Firestore to support older legacy URLs
    }

    const db = getAdminFirestore();
    const snapshot = await withReadTimeout(
      db
        .collection(collections.sermons)
        .where("status", "==", PUBLISHED)
        .where("slug", "==", slug)
        .limit(1)
        .get(),
    );

    if (snapshot.empty) return null;
    return serializeData(
      { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as unknown as Sermon,
    );
  } catch (error) {
    logDataFallback("getSermonBySlug", error);
    return null;
  }
}

async function getLatestSermonEnglish(): Promise<Serialized<Sermon> | null> {
  try {
    const youtubeSettings = await getYoutubeSettings();
    if (youtubeSettings.autoFetchLatestSermons) {
      const liveVideo = await getCachedLiveYoutubeBroadcast({ channelId: youtubeSettings.channelId });
      if (liveVideo) {
        return youtubeVideoToSermon(liveVideo, true);
      }

      const videos = await getLatestYoutubeUploads(youtubeSettings, 1);
      if (videos.length > 0) {
        return youtubeVideoToSermon(videos[0], false);
      }
    }

    const db = getAdminFirestore();
    const snapshot = await withReadTimeout(
      db
        .collection(collections.sermons)
        .where("status", "==", PUBLISHED)
        .orderBy("sermonDate", "desc")
        .limit(1)
        .get(),
    );

    if (snapshot.empty) return null;
    return serializeData(
      { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as unknown as Sermon,
    );
  } catch (error) {
    logDataFallback("getLatestSermon", error);
    return null;
  }
}

// Public pages get these in the page's language (lib/translation).
export async function getSermons(...args: Parameters<typeof getSermonsEnglish>) {
  return localizeList("sermon", await getSermonsEnglish(...args), byId((item) => item.title));
}

export async function getSermonBySlug(...args: Parameters<typeof getSermonBySlugEnglish>) {
  return localizeItem("sermon", await getSermonBySlugEnglish(...args), byId((item) => item.title));
}

export async function getLatestSermon(...args: Parameters<typeof getLatestSermonEnglish>) {
  return localizeItem("sermon", await getLatestSermonEnglish(...args), byId((item) => item.title));
}
