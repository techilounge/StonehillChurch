import "server-only";

import { getAdminFirestore } from "@/lib/firebaseAdmin";
import { collections } from "@/lib/constants/collections";
import { isPopupActiveAt } from "@/lib/popup/scheduling";
import type { Popup } from "@/types/popup";
import { PUBLISHED } from "@/types/shared";
import { serializeData, type Serialized } from "./utils";
import { byId, localizeItem } from "@/lib/translation/localize";

/**
 * Resolve the single active popup for the public site, applying scheduling
 * rules:
 *   - status must be "published"
 *   - if startTime is set and now < startTime → not active
 *   - if endTime is set and now > endTime → not active
 *
 * Returns the most recently created active popup, or null when none are
 * active. Wrapped in try/catch so a Firestore outage degrades to "no popup"
 * rather than breaking the public layout.
 */
async function getActivePopupEnglish(): Promise<Serialized<Popup> | null> {
  // Cached with the public layout (ISR, `revalidate = 300`); do not opt out of
  // caching here. This runs in the shared public layout, so a noStore() call
  // made every public page render per request, and made ISR pages throw
  // DYNAMIC_SERVER_USAGE when they regenerated (PERF-002).
  // Timing stays correct without it: DynamicPopup re-checks the Start/End
  // window on the client and closes at endTime, and saving a popup in the
  // admin flushes the public layout. A popup whose startTime passes while a
  // page is cached appears at that page's next regeneration (up to 5 min).
  try {
    const db = getAdminFirestore();
    const snapshot = await db
      .collection(collections.popups)
      .where("status", "==", PUBLISHED)
      .orderBy("createdAt", "desc")
      .limit(20)
      .get();

    if (snapshot.empty) return null;

    const now = Date.now();

    for (const doc of snapshot.docs) {
      const popup = serializeData({ id: doc.id, ...doc.data() } as unknown as Popup);
      if (!isPopupActiveAt({ startTime: popup.startTime, endTime: popup.endTime }, now)) {
        continue;
      }
      return popup;
    }

    return null;
  } catch (error) {
    console.warn("[popups] getActivePopup: using fallback after read failure.", error);
    return null;
  }
}

// Public pages get these in the page's language (lib/translation).
export async function getActivePopup(...args: Parameters<typeof getActivePopupEnglish>) {
  return localizeItem("popup", await getActivePopupEnglish(...args), byId((item) => item.title));
}
