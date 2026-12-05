import "server-only";

import type { DocumentData, DocumentReference } from "firebase-admin/firestore";
import { createAuditLogEntry, type AdminSession, type AuditLogInput } from "@/lib/auth";
import { getAdminFirestore } from "@/lib/firebaseAdmin";
import { collections } from "@/lib/constants/collections";
import { hasPermission } from "@/lib/permissions";
import { serializeData, type Serialized } from "./utils";

export type AuditLogEntry = {
  id: string;
  action: string;
  actorUid: string;
  actorEmail: string | null;
  actorRole: string;
  targetType: string;
  targetId: string | null;
  targetName: string | null;
  metadata: Record<string, unknown>;
  createdAt: Date;
};

export type PreparedAuditLogWrite = {
  ref: DocumentReference<DocumentData>;
  data: Record<string, unknown>;
};

/**
 * Builds an immutable audit-log write that can be queued in the same batch or
 * transaction as the mutation it describes. Keeping both writes atomic avoids
 * successful CMS changes with a missing activity record.
 */
export function prepareAuditLogWrite(input: AuditLogInput): PreparedAuditLogWrite {
  const ref = getAdminFirestore().collection(collections.auditLogs).doc();
  return { ref, data: createAuditLogEntry(input) };
}

export async function getRecentAuditEntries(
  actor: AdminSession,
  limit: number = 10,
): Promise<Serialized<AuditLogEntry>[]> {
  if (!hasPermission(actor, "audit_logs:read")) return [];

  const db = getAdminFirestore();

  try {
    const snapshot = await db
      .collection(collections.auditLogs)
      .orderBy("createdAt", "desc")
      .limit(limit)
      .get();

    return snapshot.docs.map((doc) => {
      const data = doc.data();
      return serializeData({
        id: doc.id,
        action: data.action,
        actorUid: data.actorUid,
        actorEmail: data.actorEmail,
        actorRole: data.actorRole,
        targetType: data.targetType,
        targetId: data.targetId,
        targetName: data.targetName,
        metadata: data.metadata ?? {},
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : data.createdAt,
      }) as Serialized<AuditLogEntry>;
    });
  } catch (error) {
    console.error("[auditLogs] Failed to fetch recent entries:", error);
    return [];
  }
}
