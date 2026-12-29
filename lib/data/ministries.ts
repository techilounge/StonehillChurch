import "server-only";

import { getAdminFirestore } from "@/lib/firebaseAdmin";
import { collections } from "@/lib/constants/collections";
import type { Ministry } from "@/types/content";
import { PUBLISHED } from "@/types/shared";
import { logDataFallback, serializeData, withReadTimeout, type Serialized } from "./utils";
import { byId, localizeItem, localizeList } from "@/lib/translation/localize";

async function getMinistriesEnglish(): Promise<Serialized<Ministry>[]> {
  try {
    const db = getAdminFirestore();
    const snapshot = await withReadTimeout(
      db
        .collection(collections.ministries)
        .where("status", "==", PUBLISHED)
        .orderBy("sortOrder", "asc")
        .get(),
    );

    return snapshot.docs.map((doc) =>
      serializeData({ id: doc.id, ...doc.data() } as unknown as Ministry),
    );
  } catch (error) {
    logDataFallback("getMinistries", error);
    return [];
  }
}

async function getFeaturedMinistriesEnglish(limit?: number): Promise<Serialized<Ministry>[]> {
  try {
    const db = getAdminFirestore();
    let query = db
      .collection(collections.ministries)
      .where("status", "==", PUBLISHED)
      .where("featured", "==", true)
      .orderBy("sortOrder", "asc");

    if (limit) {
      query = query.limit(limit);
    }

    const snapshot = await withReadTimeout(query.get());
    return snapshot.docs.map((doc) =>
      serializeData({ id: doc.id, ...doc.data() } as unknown as Ministry),
    );
  } catch (error) {
    logDataFallback("getFeaturedMinistries", error);
    return [];
  }
}

async function getMinistryBySlugEnglish(slug: string): Promise<Serialized<Ministry> | null> {
  try {
    const db = getAdminFirestore();
    const snapshot = await withReadTimeout(
      db
        .collection(collections.ministries)
        .where("status", "==", PUBLISHED)
        .where("slug", "==", slug)
        .limit(1)
        .get(),
    );

    if (snapshot.empty) return null;
    return serializeData(
      { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as unknown as Ministry,
    );
  } catch (error) {
    logDataFallback("getMinistryBySlug", error);
    return null;
  }
}

// Public pages get these in the page's language (lib/translation).
export async function getMinistries(...args: Parameters<typeof getMinistriesEnglish>) {
  return localizeList("ministry", await getMinistriesEnglish(...args), byId((item) => item.name));
}

export async function getFeaturedMinistries(...args: Parameters<typeof getFeaturedMinistriesEnglish>) {
  return localizeList("ministry", await getFeaturedMinistriesEnglish(...args), byId((item) => item.name));
}

export async function getMinistryBySlug(...args: Parameters<typeof getMinistryBySlugEnglish>) {
  return localizeItem("ministry", await getMinistryBySlugEnglish(...args), byId((item) => item.name));
}
