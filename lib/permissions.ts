import { USER_ROLES } from "@/types/auth";
import type { UserRole } from "@/types/auth";

export const ADMIN_ROLES = [
  ...USER_ROLES,
] as const;

export type AdminRole = UserRole;

export const ADMIN_PERMISSIONS = [
  "admin:access",
  "users:manage",
  "settings:manage",
  "settings:critical:manage",
  "youtube:manage",
  "media:read",
  "media:upload",
  "media:manage",
  "content:read",
  "content:create",
  "content:update",
  "content:delete",
  "content:publish",
  "forms:manage",
  "audit_logs:read",
] as const;

export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number];

export type PermissionSubject = {
  uid?: string | null;
  email?: string | null;
  role?: AdminRole | string | null;
  approved?: boolean | null;
  disabled?: boolean | null;
};

const ROLE_PERMISSIONS: Record<AdminRole, readonly AdminPermission[]> = {
  SUPER_ADMIN: [
    "admin:access",
    "users:manage",
    "settings:manage",
    "settings:critical:manage",
    "youtube:manage",
    "media:read",
    "media:upload",
    "media:manage",
    "content:read",
    "content:create",
    "content:update",
    "content:delete",
    "content:publish",
    "forms:manage",
    "audit_logs:read",
  ],
  ADMIN: [
    "admin:access",
    "settings:manage",
    "media:read",
    "media:upload",
    "media:manage",
    "content:read",
    "content:create",
    "content:update",
    "content:delete",
    "content:publish",
    "forms:manage",
    "audit_logs:read",
  ],
  // Editors publish and unpublish directly (owner decision, 2026-12-19); every
  // publish is recorded in the audit log. Deleting stays with admins.
  EDITOR: [
    "admin:access",
    "media:read",
    "media:upload",
    "content:read",
    "content:create",
    "content:update",
    "content:publish",
  ],
  VIEWER: ["admin:access", "media:read", "content:read"],
};

export const rolePermissions: Readonly<Record<AdminRole, readonly AdminPermission[]>> =
  ROLE_PERMISSIONS;

export function isAdminRole(role: unknown): role is AdminRole {
  return typeof role === "string" && ADMIN_ROLES.includes(role as AdminRole);
}

export function normalizeRole(role: unknown): AdminRole | null {
  return isAdminRole(role) ? role : null;
}

export function isApprovedAdmin(
  subject: PermissionSubject | null | undefined,
): subject is PermissionSubject & { role: AdminRole } {
  return Boolean(
    subject &&
      normalizeRole(subject.role) &&
      subject.approved === true &&
      subject.disabled !== true,
  );
}

export function hasPermission(
  subject: PermissionSubject | null | undefined,
  permission: AdminPermission,
): boolean {
  if (!isApprovedAdmin(subject)) {
    return false;
  }

  return ROLE_PERMISSIONS[subject.role].includes(permission);
}

export function canAccessAdmin(subject: PermissionSubject | null | undefined): boolean {
  return hasPermission(subject, "admin:access");
}
