import { FieldValue } from "firebase-admin/firestore";
import {
  type AdminPermission,
  type AdminRole,
  type PermissionSubject,
  canAccessAdmin,
  hasPermission,
  isApprovedAdmin,
} from "./permissions";

export type AdminSession = PermissionSubject & {
  uid: string;
  role: AdminRole;
};

export type AuthGuardResult =
  | { ok: true; session: AdminSession }
  | { ok: false; reason: "UNAUTHENTICATED" | "UNAPPROVED" | "FORBIDDEN" };

export function requireAdminSession(
  subject: PermissionSubject | null | undefined,
): AuthGuardResult {
  if (!subject?.uid) {
    return { ok: false, reason: "UNAUTHENTICATED" };
  }

  if (!isApprovedAdmin(subject)) {
    return { ok: false, reason: "UNAPPROVED" };
  }

  if (!canAccessAdmin(subject)) {
    return { ok: false, reason: "FORBIDDEN" };
  }

  return {
    ok: true,
    session: {
      uid: subject.uid,
      email: subject.email ?? null,
      role: subject.role,
      approved: true,
      disabled: false,
    },
  };
}

export function requirePermission(
  subject: PermissionSubject | null | undefined,
  permission: AdminPermission,
): AuthGuardResult {
  const session = requireAdminSession(subject);

  if (!session.ok) {
    return session;
  }

  if (!hasPermission(session.session, permission)) {
    return { ok: false, reason: "FORBIDDEN" };
  }

  return session;
}

export type AuditLogInput = {
  actor: AdminSession;
  action: string;
  targetType: string;
  targetId?: string | null;
  targetName?: string | null;
  metadata?: Record<string, unknown>;
};

export function createAuditLogEntry({
  actor,
  action,
  targetType,
  targetId = null,
  targetName = null,
  metadata = {},
}: AuditLogInput): Record<string, unknown> {
  return {
    actorUid: actor.uid,
    actorEmail: actor.email ?? null,
    actorRole: actor.role,
    action,
    targetType,
    targetId,
    targetName,
    metadata,
    createdAt: FieldValue.serverTimestamp(),
  };
}
