import "server-only";

import { eventHasEnded } from "@/lib/data/events";
import { serializeData, type Serialized } from "@/lib/data/utils";
import { getAnnouncementWindow } from "@/lib/announcements";
import { PUBLISHED, type ContentStatus } from "@/types/shared";
import { END_ACTION_STATUS, endActionOf, type EndActionModule } from "@/lib/endActionRules";
import type { ChurchEvent } from "@/types/content";

/**
 * End actions: what happens to an event or announcement once it is over.
 * "Over" uses the same rules as the public site, so an item leaves the
 * website and changes status at the same moment:
 * - a single event ends at its end time, or at the end of its day when it
 *   has no end time;
 * - a recurring event ends after its last occurrence (a series with no end
 *   never ends);
 * - an announcement ends when its End Date is over.
 */

/** True once the item is over. Items without a valid start never end. */
export function hasEnded(
  module: EndActionModule,
  doc: Record<string, unknown>,
  now: Date = new Date(),
): boolean {
  if (module === "announcements") {
    const { end } = getAnnouncementWindow(doc);
    return Boolean(end && end < now);
  }

  return eventHasEnded(serializeData(doc) as unknown as Serialized<ChurchEvent>, now);
}

/**
 * The status an item should move to now, or null when nothing should happen.
 * Only drafts and published items are changed; archived and trashed items
 * have already been dealt with. A draft is not "set as draft" again. Each end
 * action runs once: an item restored or republished after it ran stays as
 * the editor left it, until its end changes (see endScheduleChanged).
 */
export function dueEndStatus(
  module: EndActionModule,
  doc: Record<string, unknown>,
  now: Date = new Date(),
): ContentStatus | null {
  const action = endActionOf(doc);
  if (!action || doc.endActionAppliedAt) return null;
  if (doc.status !== PUBLISHED && doc.status !== "draft") return null;
  const target = END_ACTION_STATUS[action];
  if (target === doc.status) return null;
  return hasEnded(module, doc, now) ? target : null;
}
