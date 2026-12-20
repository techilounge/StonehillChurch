import "server-only";

import { collections } from "@/lib/constants/collections";
import { getAdminFirestore } from "@/lib/firebaseAdmin";
import { withReadTimeout } from "./utils";

export type MediaUsage = {
  area: string;
  collection: string;
  docId: string;
  label: string;
};

export type MediaUsageMap = Record<string, MediaUsage[]>;

type ScanTarget = {
  collection: string;
  area: string;
  pickLabel: (doc: Record<string, unknown>) => string;
};

/** A stored field as label text; anything that is not a string counts as missing. */
function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

const SCAN_TARGETS: ScanTarget[] = [
  {
    collection: collections.siteSettings,
    area: "Site Settings",
    pickLabel: (doc) => `Settings group: ${doc.__id ?? "general"}`,
  },
  {
    collection: collections.homepageSlides,
    area: "Homepage Slides",
    pickLabel: (doc) => text(doc.title) || "Untitled slide",
  },
  {
    collection: collections.sermons,
    area: "Sermons",
    pickLabel: (doc) => text(doc.title) || "Untitled sermon",
  },
  {
    collection: collections.events,
    area: "Events",
    pickLabel: (doc) => text(doc.title) || "Untitled event",
  },
  {
    collection: collections.ministries,
    area: "Ministries",
    pickLabel: (doc) => text(doc.name) || "Untitled ministry",
  },
  {
    collection: collections.leaders,
    area: "Leaders",
    pickLabel: (doc) => text(doc.name) || "Untitled leader",
  },
  {
    collection: collections.announcements,
    area: "Announcements",
    pickLabel: (doc) => text(doc.title) || "Untitled announcement",
  },
  {
    collection: collections.resources,
    area: "Resources",
    pickLabel: (doc) => text(doc.title) || "Untitled resource",
  },
  {
    collection: collections.popups,
    area: "Popups",
    pickLabel: (doc) => text(doc.title) || "Untitled popup",
  },
  {
    collection: collections.pages,
    area: "Pages",
    pickLabel: (doc) => text(doc.title) || text(doc.slug) || "Untitled page",
  },
];

// Match on the part before the query string: the storage path is unique per
// upload, and custom HTML stores the query as "?alt=media&amp;token=...".
function docMatchesUrl(serialized: string, url: string): boolean {
  const base = url.split("?")[0];
  return base.length > 0 && serialized.includes(base);
}

export type MediaUsageInput = {
  id: string;
  url: string;
};

/**
 * Finds where each asset is referenced. Throws if any collection cannot be
 * read: a partial scan would report an asset as unused when it may not be, and
 * editors rely on this before deleting.
 */
export async function findMediaUsages(
  assets: MediaUsageInput[],
): Promise<MediaUsageMap> {
  const usageMap: MediaUsageMap = {};
  const validAssets = assets.filter((a) => a.id && a.url);

  for (const asset of validAssets) {
    usageMap[asset.id] = [];
  }

  if (validAssets.length === 0) {
    return usageMap;
  }

  const firestore = getAdminFirestore();

  await Promise.all(
    SCAN_TARGETS.map(async (target) => {
      const snapshot = await withReadTimeout(firestore.collection(target.collection).get());

      for (const doc of snapshot.docs) {
        const data: Record<string, unknown> = doc.data();
        const withId = { ...data, __id: doc.id };
        const serialized = JSON.stringify(withId);

        for (const asset of validAssets) {
          if (docMatchesUrl(serialized, asset.url)) {
            usageMap[asset.id].push({
              area: target.area,
              collection: target.collection,
              docId: doc.id,
              label: target.pickLabel(withId),
            });
          }
        }
      }
    }),
  );

  return usageMap;
}

export async function findMediaUsagesByIds(ids: string[]): Promise<MediaUsageMap> {
  const unique = Array.from(new Set(ids.filter((id) => typeof id === "string" && id.length > 0)));
  if (unique.length === 0) return {};

  const firestore = getAdminFirestore();
  const assets: MediaUsageInput[] = [];

  await Promise.all(
    unique.map(async (id) => {
      const snap = await withReadTimeout(
        firestore.collection(collections.mediaAssets).doc(id).get(),
      );
      if (!snap.exists) return;
      const data = snap.data() as { url?: string } | undefined;
      if (data?.url && typeof data.url === "string") {
        assets.push({ id, url: data.url });
      }
    }),
  );

  return findMediaUsages(assets);
}
