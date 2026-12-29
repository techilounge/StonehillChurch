import "server-only";
import { getAdminFirestore } from "@/lib/firebaseAdmin";
import { collections } from "@/lib/constants/collections";
import type { Resource } from "@/types/content";
import { PUBLISHED } from "@/types/shared";
import { logDataFallback, serializeData, withReadTimeout, type Serialized } from "./utils";
import { byId, localizeList } from "@/lib/translation/localize";

async function getResourcesEnglish(): Promise<Serialized<Resource>[]> {
  try {
    const db = getAdminFirestore();
    const resourcesRef = db.collection(collections.resources);
    const snapshot = await withReadTimeout(
      resourcesRef
        .where("status", "==", PUBLISHED)
        .orderBy("createdAt", "desc")
        .get(),
    );

    const resources = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as unknown as Resource[];

    return resources.map(serializeData);
  } catch (error) {
    logDataFallback("getResources", error);
    return [];
  }
}

async function getBulletinsEnglish(): Promise<Serialized<Resource>[]> {
  try {
    const db = getAdminFirestore();
    const resourcesRef = db.collection(collections.resources);
    const snapshot = await withReadTimeout(
      resourcesRef
        .where("status", "==", PUBLISHED)
        .where("category", "==", "bulletin")
        .orderBy("createdAt", "desc")
        .get(),
    );

    const bulletins = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as unknown as Resource[];

    return bulletins.map(serializeData);
  } catch (error) {
    logDataFallback("getBulletins", error);
    return [];
  }
}

// Public pages get these in the page's language (lib/translation).
export async function getResources(...args: Parameters<typeof getResourcesEnglish>) {
  return localizeList("resource", await getResourcesEnglish(...args), byId((item) => item.title));
}

export async function getBulletins(...args: Parameters<typeof getBulletinsEnglish>) {
  return localizeList("resource", await getBulletinsEnglish(...args), byId((item) => item.title));
}
