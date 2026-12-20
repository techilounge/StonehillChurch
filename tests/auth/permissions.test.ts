/**
 * Authorization rules in lib/permissions.ts.
 *
 * The role x permission matrix below is written out by hand on purpose: a
 * change to ROLE_PERMISSIONS must be made in two places, so granting a role a
 * new power is always a deliberate, reviewed decision.
 */
import { describe, expect, it } from "vitest";
import {
  ADMIN_PERMISSIONS,
  type AdminPermission,
  type AdminRole,
  canAccessAdmin,
  hasPermission,
  isAdminRole,
  isApprovedAdmin,
  normalizeRole,
  type PermissionSubject,
} from "@/lib/permissions";

const EXPECTED: Record<AdminRole, readonly AdminPermission[]> = {
  SUPER_ADMIN: ADMIN_PERMISSIONS,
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

const ROLES = Object.keys(EXPECTED) as AdminRole[];

function subject(role: unknown, overrides: Partial<PermissionSubject> = {}): PermissionSubject {
  return { uid: "u1", email: "u1@example.com", role: role as string, approved: true, disabled: false, ...overrides };
}

describe("role x permission matrix", () => {
  for (const role of ROLES) {
    for (const permission of ADMIN_PERMISSIONS) {
      const allowed = EXPECTED[role].includes(permission);
      it(`${role} ${allowed ? "has" : "lacks"} ${permission}`, () => {
        expect(hasPermission(subject(role), permission)).toBe(allowed);
      });
    }
  }

  it("only SUPER_ADMIN can manage users and critical settings", () => {
    for (const role of ROLES) {
      const s = subject(role);
      const isSuper = role === "SUPER_ADMIN";
      expect(hasPermission(s, "users:manage")).toBe(isSuper);
      expect(hasPermission(s, "settings:critical:manage")).toBe(isSuper);
    }
  });

  it("editors can upload media and publish, but cannot delete or manage media", () => {
    const editor = subject("EDITOR");
    expect(hasPermission(editor, "media:upload")).toBe(true);
    expect(hasPermission(editor, "content:publish")).toBe(true);
    for (const p of ["content:delete", "media:manage", "settings:manage"] as const) {
      expect(hasPermission(editor, p)).toBe(false);
    }
  });
});

describe("subjects that must get no permissions at all", () => {
  const denied: Array<[string, PermissionSubject | null | undefined]> = [
    ["null", null],
    ["undefined", undefined],
    ["unapproved SUPER_ADMIN", subject("SUPER_ADMIN", { approved: false })],
    ["approved missing (null)", subject("SUPER_ADMIN", { approved: null })],
    ["disabled SUPER_ADMIN", subject("SUPER_ADMIN", { disabled: true })],
    ["no role", subject(null)],
    ["lowercase role", subject("super_admin")],
    ["padded role", subject(" ADMIN ")],
    ["unknown role", subject("OWNER")],
    ["prototype key as role", subject("constructor")],
    ["array role", subject(["SUPER_ADMIN"])],
  ];

  for (const [label, s] of denied) {
    it(label, () => {
      expect(canAccessAdmin(s)).toBe(false);
      for (const permission of ADMIN_PERMISSIONS) {
        expect(hasPermission(s, permission)).toBe(false);
      }
    });
  }

  it("approved must be the boolean true, not a truthy value", () => {
    expect(isApprovedAdmin(subject("ADMIN", { approved: "true" as unknown as boolean }))).toBe(false);
    expect(isApprovedAdmin(subject("ADMIN", { approved: 1 as unknown as boolean }))).toBe(false);
  });
});

describe("role helpers", () => {
  it("recognizes exactly the four roles", () => {
    expect(ROLES.every(isAdminRole)).toBe(true);
    expect(isAdminRole("admin")).toBe(false);
    expect(isAdminRole(undefined)).toBe(false);
    expect(normalizeRole("toString")).toBeNull();
    expect(normalizeRole("EDITOR")).toBe("EDITOR");
  });

});
