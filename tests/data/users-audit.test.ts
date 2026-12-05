import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminSession } from "@/lib/auth";
import type { Serialized } from "@/lib/data/utils";
import type { AppUser } from "@/types/auth";
import { fakeDb, resetFakes } from "../helpers/fakeFirebase";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/firebaseAdmin", async () =>
  (await import("../helpers/fakeFirebase")).firebaseAdminMock(),
);

const { updateAdminUser } = await import("@/lib/data/users");
const { getRecentAuditEntries } = await import("@/lib/data/auditLogs");

const actor: AdminSession = {
  uid: "owner",
  email: "owner@example.com",
  role: "SUPER_ADMIN",
  approved: true,
  disabled: false,
};

const existing: Serialized<AppUser> = {
  id: "target",
  uid: "target",
  name: "Editor User",
  email: "editor@example.com",
  role: "EDITOR",
  approved: true,
  disabled: false,
  photoUrl: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  lastLoginAt: null,
};

beforeEach(() => {
  resetFakes();
  fakeDb.seed("users", existing.uid, existing as unknown as Record<string, unknown>);
});

describe("admin user audit logging", () => {
  it("commits a role change and immutable audit entry together", async () => {
    await updateAdminUser(existing.uid, { role: "ADMIN" }, actor, existing);

    expect(fakeDb.get("users", existing.uid)).toMatchObject({
      role: "ADMIN",
      updatedBy: actor.uid,
    });
    expect([...fakeDb.col("auditLogs").values()][0]).toMatchObject({
      action: "role_change",
      actorUid: actor.uid,
      actorRole: "SUPER_ADMIN",
      targetType: "users",
      targetId: existing.uid,
      targetName: existing.email,
      metadata: { roleBefore: "EDITOR", roleAfter: "ADMIN" },
    });
  });

  it("records access changes without labelling them as role changes", async () => {
    await updateAdminUser(existing.uid, { disabled: true }, actor, existing);

    expect([...fakeDb.col("auditLogs").values()][0]).toMatchObject({
      action: "user_update",
      metadata: { disabledBefore: false, disabledAfter: true },
    });
  });

  it("does not expose audit history to roles without audit read permission", async () => {
    await updateAdminUser(existing.uid, { role: "ADMIN" }, actor, existing);
    const viewer = { ...actor, uid: "viewer", email: "viewer@example.com", role: "VIEWER" } as const;

    expect(await getRecentAuditEntries(viewer, 10)).toEqual([]);
    expect(await getRecentAuditEntries(actor, 10)).toHaveLength(1);
  });
});
