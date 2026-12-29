import "server-only";

import { getAdminFirestore } from "@/lib/firebaseAdmin";
import { collections } from "@/lib/constants/collections";
import { PUBLISHED } from "@/types/shared";
import type {
  HomepageSlide,
} from "@/types/content";

import { logDataFallback, serializeData, withReadTimeout, type Serialized } from "./utils";
import { byId, localizeList } from "@/lib/translation/localize";

export type { Serialized } from "./utils";

async function getHomepageSlidesEnglish(): Promise<Serialized<HomepageSlide>[]> {
  try {
    const db = getAdminFirestore();
    const snapshot = await withReadTimeout(
      db
        .collection(collections.homepageSlides)
        .where("status", "==", PUBLISHED)
        .where("active", "==", true)
        .orderBy("sortOrder", "asc")
        .get(),
    );

    return snapshot.docs.map((doc) =>
      serializeData({ id: doc.id, ...doc.data() } as unknown as HomepageSlide),
    );
  } catch (error) {
    logDataFallback("getHomepageSlides", error);
    return [];
  }
}

// Public pages get these in the page's language (lib/translation).
export async function getHomepageSlides(...args: Parameters<typeof getHomepageSlidesEnglish>) {
  // Mark the "Watch live" buttons while the labels are still English.
  const slides = (await getHomepageSlidesEnglish(...args)).map((slide) => ({
    ...slide,
    primaryCtaLive: isWatchLiveLabel(slide.primaryCtaLabel),
    secondaryCtaLive: isWatchLiveLabel(slide.secondaryCtaLabel),
  }));
  return localizeList("slide", slides, byId((item) => item.title));
}

/** The slide button that lights up while the church is streaming. */
export function isWatchLiveLabel(label?: string | null): boolean {
  return label?.toLowerCase().trim() === "watch live";
}
