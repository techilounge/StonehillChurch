import "server-only";
import { getAdminFirestore } from "@/lib/firebaseAdmin";
import { collections } from "@/lib/constants/collections";
import type { LeaderCategory } from "@/types/content";
import { logDataFallback, serializeData, withReadTimeout, type Serialized } from "./utils";
import { byId, localizeList } from "@/lib/translation/localize";

async function getLeaderCategoriesEnglish(): Promise<Serialized<LeaderCategory>[]> {
  try {
    const db = getAdminFirestore();
    const snapshot = await withReadTimeout(
      db.collection(collections.leaderCategories).orderBy("sortOrder", "asc").get(),
    );

    const categories = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as unknown as LeaderCategory[];

    return categories.map(serializeData);
  } catch (error) {
    logDataFallback("getLeaderCategories", error);
    return [];
  }
}

// Public pages get these in the page's language (lib/translation).
export async function getLeaderCategories(...args: Parameters<typeof getLeaderCategoriesEnglish>) {
  return localizeList("leaderCategory", await getLeaderCategoriesEnglish(...args), byId((item) => item.name));
}
