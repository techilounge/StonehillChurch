import "server-only";

import { FieldValue } from "firebase-admin/firestore";
import { collections } from "@/lib/constants/collections";
import { getAdminFirestore } from "@/lib/firebaseAdmin";
import { dueEndStatus } from "@/lib/endActions";
import { END_ACTION_MODULES, endActionOf, type EndActionModule } from "@/lib/endActionRules";
import { PUBLISHED, type ContentStatus } from "@/types/shared";
import { withReadTimeout } from "./utils";

/** Who the audit log credits for changes made by the scheduled job. */
export const END_ACTION_ACTOR_UID = "system:end-action";

/** Firestore allows 500 writes per batch; each item takes two (doc + audit). */
const ITEMS_PER_BATCH = 200;

export type EndActionResult = {
  module: EndActionModule;
  id: string;
  title: string | null;
  from: string;
  to: ContentStatus;
};

function titleOf(data: Record<string, unknown>): string | null {
  return typeof data.title === "string" && data.title.trim() ? data.title.trim().slice(0, 200) : null;
}

/**
 * Applies every end action that is due in one module: a published or draft
 * item whose end has passed moves to the status its end action names, with
 * an audit-log entry. Safe to run any number of times; an item that has
 * already been moved is left alone.
 */
export async function applyDueEndActions(
  module: EndActionModule,
  now: Date = new Date(),
): Promise<EndActionResult[]> {
  const db = getAdminFirestore();
  const collection = db.collection(collections[module]);
  const snapshots = await Promise.all(
    [PUBLISHED, "draft"].map((status) =>
      withReadTimeout(collection.where("status", "==", status).get()),
    ),
  );

  const due: { id: string; data: Record<string, unknown>; to: ContentStatus }[] = [];
  for (const snapshot of snapshots) {
    for (const doc of snapshot.docs) {
      const data = (doc.data() ?? {}) as Record<string, unknown>;
      const to = dueEndStatus(module, data, now);
      if (to) due.push({ id: doc.id, data, to });
    }
  }

  const results: EndActionResult[] = [];
  for (let i = 0; i < due.length; i += ITEMS_PER_BATCH) {
    const batch = db.batch();
    for (const { id, data, to } of due.slice(i, i + ITEMS_PER_BATCH)) {
      batch.set(
        collection.doc(id),
        {
          status: to,
          ...(data.status === PUBLISHED ? { publishedAt: null } : {}),
          endActionAppliedAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
          updatedBy: END_ACTION_ACTOR_UID,
        },
        { merge: true },
      );
      batch.set(db.collection(collections.auditLogs).doc(), {
        actorUid: END_ACTION_ACTOR_UID,
        actorEmail: null,
        actorRole: "SYSTEM",
        action: "end_action",
        targetType: module,
        targetId: id,
        targetName: titleOf(data),
        metadata: { endAction: endActionOf(data), from: data.status, to },
        createdAt: FieldValue.serverTimestamp(),
      });
      results.push({ module, id, title: titleOf(data), from: String(data.status), to });
    }
    await batch.commit();
  }

  return results;
}

/** Runs applyDueEndActions for every module that has end actions. */
export async function applyAllDueEndActions(now: Date = new Date()): Promise<EndActionResult[]> {
  const results: EndActionResult[] = [];
  for (const name of END_ACTION_MODULES) {
    results.push(...(await applyDueEndActions(name, now)));
  }
  return results;
}

/**
 * Catches up on overdue end actions when an editor opens the module's admin
 * list, so the statuses shown there are current even between scheduled runs.
 * A failure is logged and never blocks the page.
 */
export async function catchUpEndActions(module: EndActionModule): Promise<void> {
  try {
    await applyDueEndActions(module);
  } catch (error) {
    console.error(`[endActions] catch-up failed for ${module}:`, error);
  }
}
