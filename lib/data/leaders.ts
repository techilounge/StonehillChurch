import "server-only";
import { getAdminFirestore } from "@/lib/firebaseAdmin";
import { collections } from "@/lib/constants/collections";
import type { Leader } from "@/types/content";
import { logDataFallback, serializeData, withReadTimeout, type Serialized } from "./utils";
import { byId, localizeList } from "@/lib/translation/localize";

async function getLeadersEnglish(): Promise<Serialized<Leader>[]> {
  try {
    const db = getAdminFirestore();
    const leadersRef = db.collection(collections.leaders);
    const snapshot = await withReadTimeout(
      leadersRef
        .where("active", "==", true)
        .orderBy("sortOrder", "asc")
        .get(),
    );

    const leaders = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as unknown as Leader[];

    return leaders.map(serializeData);
  } catch (error) {
    logDataFallback("getLeaders", error);
    return [];
  }
}

// Public pages get these in the page's language (lib/translation).
export async function getLeaders(...args: Parameters<typeof getLeadersEnglish>) {
  return localizeList("leader", await getLeadersEnglish(...args), byId((item) => item.name));
}
