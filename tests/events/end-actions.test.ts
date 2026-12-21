/**
 * End actions: what happens to an event or announcement once it is over
 * (lib/endActionRules.ts, lib/endActions.ts, lib/data/endActions.ts), the
 * scheduled route that applies them, public pages hiding ended items, and
 * restoring from the Trash.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";
import type { AdminSession } from "@/lib/auth";
import { fakeDb, resetFakes } from "../helpers/fakeFirebase";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));
vi.mock("@/lib/firebaseAdmin", async () =>
  (await import("../helpers/fakeFirebase")).firebaseAdminMock(),
);

const { hasEnded, dueEndStatus } = await import("@/lib/endActions");
const { applyDueEndActions, END_ACTION_ACTOR_UID } = await import("@/lib/data/endActions");
const { getEventBySlug } = await import("@/lib/data/events");
const { getAnnouncementBySlug } = await import("@/lib/data/announcements");
const { restoreCmsDocument, updateCmsDocument } = await import("@/lib/data/adminCms");
const { eventSchema, announcementSchema } = await import("@/lib/validators");
const { GET } = await import("@/app/api/cron/end-actions/route");

const NOW = new Date("2026-12-20T18:00:00Z"); // Sunday 12:00 PM Central

const event = (overrides: Record<string, unknown> = {}) => ({
  title: "Christmas Concert",
  slug: "christmas-concert",
  startDateTime: new Date("2026-12-19T00:00:00Z"), // Dec 18, 6 PM Central
  endDateTime: new Date("2026-12-19T02:00:00Z"),
  timeMode: "timed",
  status: "published",
  ...overrides,
});

const announcement = (overrides: Record<string, unknown> = {}) => ({
  title: "Food Drive",
  slug: "food-drive",
  body: "Bring canned food to the lobby.",
  startDate: new Date("2026-12-01T06:00:00Z"),
  endDate: new Date("2026-12-18T06:00:00Z"), // last display day: Dec 18
  priority: "normal",
  status: "published",
  publishToWebsite: true,
  ...overrides,
});

describe("hasEnded", () => {
  it("ends a timed event at its end time", () => {
    expect(hasEnded("events", event(), new Date("2026-12-19T01:59:00Z"))).toBe(false);
    expect(hasEnded("events", event(), new Date("2026-12-19T02:01:00Z"))).toBe(true);
  });

  it("ends an event without an end time at the end of its day (Central)", () => {
    const noEnd = event({ endDateTime: null });
    expect(hasEnded("events", noEnd, new Date("2026-12-19T05:30:00Z"))).toBe(false); // 11:30 PM Dec 18
    expect(hasEnded("events", noEnd, new Date("2026-12-19T06:01:00Z"))).toBe(true);
  });

  it("never ends a recurring series without an end, however old", () => {
    const weekly = event({
      startDateTime: new Date("2019-01-05T15:00:00Z"),
      endDateTime: new Date("2019-01-05T17:00:00Z"),
      recurring: true,
      recurrenceRule: "FREQ=WEEKLY;BYDAY=SA",
    });
    expect(hasEnded("events", weekly, NOW)).toBe(false);
    expect(hasEnded("events", { ...weekly, recurrenceRule: "FREQ=DAILY" }, NOW)).toBe(false);
  });

  it("ends a recurring series after its last occurrence", () => {
    const series = event({
      startDateTime: new Date("2026-12-02T01:00:00Z"), // Tue Dec 1, 7 PM Central
      endDateTime: new Date("2026-12-02T02:00:00Z"),
      recurring: true,
      recurrenceRule: "FREQ=WEEKLY;BYDAY=TU;COUNT=2",
    });
    expect(hasEnded("events", series, new Date("2026-12-09T00:00:00Z"))).toBe(false);
    expect(hasEnded("events", series, NOW)).toBe(true);
    const until = { ...series, recurrenceRule: "FREQ=WEEKLY;BYDAY=TU;UNTIL=20261215T235959Z" };
    expect(hasEnded("events", until, new Date("2026-12-14T00:00:00Z"))).toBe(false);
    expect(hasEnded("events", until, NOW)).toBe(true);
  });

  it("ends an announcement once its last display day is over", () => {
    expect(hasEnded("announcements", announcement(), new Date("2026-12-19T05:59:00Z"))).toBe(false);
    expect(hasEnded("announcements", announcement(), new Date("2026-12-19T06:01:00Z"))).toBe(true);
  });

  it("does not treat an event without a valid start as ended", () => {
    expect(hasEnded("events", event({ startDateTime: null }), NOW)).toBe(false);
  });
});

describe("dueEndStatus", () => {
  it("maps each action to its status once the item has ended", () => {
    expect(dueEndStatus("events", event({ endAction: "draft" }), NOW)).toBe("draft");
    expect(dueEndStatus("events", event({ endAction: "archive" }), NOW)).toBe("archived");
    expect(dueEndStatus("events", event({ endAction: "trash" }), NOW)).toBe("trashed");
  });

  it("does nothing without an action, before the end, or to finished items", () => {
    expect(dueEndStatus("events", event(), NOW)).toBeNull();
    expect(dueEndStatus("events", event({ endAction: "none" }), NOW)).toBeNull();
    expect(dueEndStatus("events", event({ endAction: "trash" }), new Date("2026-12-19T01:00:00Z"))).toBeNull();
    expect(dueEndStatus("events", event({ endAction: "trash", status: "archived" }), NOW)).toBeNull();
    expect(dueEndStatus("events", event({ endAction: "archive", status: "trashed" }), NOW)).toBeNull();
    expect(dueEndStatus("events", event({ endAction: "draft", status: "draft" }), NOW)).toBeNull();
  });

  it("archives or trashes an ended draft", () => {
    expect(dueEndStatus("events", event({ endAction: "trash", status: "draft" }), NOW)).toBe("trashed");
  });

  it("runs once: not again after the item was restored or republished", () => {
    const applied = event({ endAction: "trash", endActionAppliedAt: new Date("2026-12-20T06:05:00Z") });
    expect(dueEndStatus("events", applied, NOW)).toBeNull();
    expect(dueEndStatus("events", { ...applied, status: "draft" }, NOW)).toBeNull();
  });
});

describe("validation", () => {
  const validEvent = {
    ...event(),
    startDateTime: "2026-12-19T00:00:00.000Z",
    endDateTime: "2026-12-19T02:00:00.000Z",
    location: "Fellowship Hall",
    imageUrl: "https://example.com/a.jpg",
    imageAlt: "Choir on stage",
    category: "music",
  };

  it("accepts the end actions and the trashed status", () => {
    for (const endAction of ["none", "draft", "archive", "trash", null, undefined]) {
      expect(eventSchema.safeParse({ ...validEvent, endAction }).success).toBe(true);
    }
    expect(eventSchema.safeParse({ ...validEvent, status: "trashed" }).success).toBe(true);
    const parsed = announcementSchema.safeParse({
      ...announcement(),
      startDate: "2026-12-01T06:00:00.000Z",
      endDate: "2026-12-18T06:00:00.000Z",
      ctaLabel: null,
      ctaHref: null,
      imageUrl: null,
      imageAlt: null,
      endAction: "archive",
    });
    expect(parsed.success && parsed.data.endAction).toBe("archive");
  });

  it("rejects an unknown end action", () => {
    expect(eventSchema.safeParse({ ...validEvent, endAction: "delete" }).success).toBe(false);
  });
});

describe("applyDueEndActions", () => {
  beforeEach(() => {
    resetFakes();
    fakeDb.seed("events", "ended-trash", event({ endAction: "trash", publishedAt: new Date() }));
    fakeDb.seed("events", "ended-archive-draft", event({ endAction: "archive", status: "draft" }));
    fakeDb.seed("events", "ended-keep", event({ endAction: "none" }));
    fakeDb.seed("events", "ended-legacy", event());
    fakeDb.seed("events", "future-trash", event({
      endAction: "trash",
      startDateTime: new Date("2027-01-02T00:00:00Z"),
      endDateTime: new Date("2027-01-02T02:00:00Z"),
    }));
    fakeDb.seed("events", "already-archived", event({ endAction: "trash", status: "archived" }));
  });

  it("moves only ended items with an action, and records each change", async () => {
    const results = await applyDueEndActions("events", NOW);

    expect(results.map((r) => [r.id, r.to]).sort()).toEqual([
      ["ended-archive-draft", "archived"],
      ["ended-trash", "trashed"],
    ]);
    expect(fakeDb.get("events", "ended-trash")).toMatchObject({
      status: "trashed",
      publishedAt: null,
      updatedBy: END_ACTION_ACTOR_UID,
    });
    expect(fakeDb.get("events", "ended-trash")?.endActionAppliedAt).toBeInstanceOf(Date);
    expect(fakeDb.get("events", "ended-archive-draft")?.status).toBe("archived");
    for (const id of ["ended-keep", "ended-legacy", "future-trash"]) {
      expect(fakeDb.get("events", id)?.status).toBe("published");
    }
    expect(fakeDb.get("events", "already-archived")?.status).toBe("archived");

    const audit = [...fakeDb.col("auditLogs").values()];
    expect(audit).toHaveLength(2);
    expect(audit.find((entry) => entry.targetId === "ended-trash")).toMatchObject({
      action: "end_action",
      actorUid: END_ACTION_ACTOR_UID,
      targetType: "events",
      targetName: "Christmas Concert",
      metadata: { endAction: "trash", from: "published", to: "trashed" },
    });
  });

  it("does nothing the second time", async () => {
    await applyDueEndActions("events", NOW);
    expect(await applyDueEndActions("events", NOW)).toEqual([]);
    expect(fakeDb.col("auditLogs").size).toBe(2);
  });
});

describe("public pages", () => {
  beforeEach(() => resetFakes());

  it("hides an ended event with an end action before the job runs", async () => {
    fakeDb.seed("events", "a", event({ endAction: "archive" }));
    expect(await getEventBySlug("christmas-concert")).toBeNull();
  });

  it("keeps an ended event without an end action reachable", async () => {
    fakeDb.seed("events", "a", event());
    expect((await getEventBySlug("christmas-concert"))?.title).toBe("Christmas Concert");
    fakeDb.seed("events", "a", event({ endAction: "none" }));
    expect((await getEventBySlug("christmas-concert"))?.title).toBe("Christmas Concert");
  });

  it("hides an ended announcement with an end action", async () => {
    fakeDb.seed("announcements", "food-drive", announcement({ endAction: "draft" }));
    expect(await getAnnouncementBySlug("food-drive")).toBeNull();
    fakeDb.seed("announcements", "food-drive", announcement());
    expect(await getAnnouncementBySlug("food-drive")).toMatchObject({ hasEnded: true });
  });
});

describe("cron route", () => {
  const request = (authorization?: string) =>
    ({ headers: new Headers(authorization ? { authorization } : {}) }) as unknown as NextRequest;
  const secret = "test-cron-secret-0123456789";

  beforeEach(() => {
    resetFakes();
    fakeDb.seed("events", "ended-trash", event({ endAction: "trash" }));
    vi.stubEnv("CRON_SECRET", secret);
  });

  it("refuses requests without the secret", async () => {
    expect((await GET(request())).status).toBe(401);
    expect((await GET(request("Bearer wrong-secret-0123456789"))).status).toBe(401);
    expect(fakeDb.get("events", "ended-trash")?.status).toBe("published");
  });

  it("refuses to run when CRON_SECRET is not set", async () => {
    vi.stubEnv("CRON_SECRET", "");
    expect((await GET(request("Bearer "))).status).toBe(401);
  });

  it("applies due end actions with the secret", async () => {
    const response = await GET(request(`Bearer ${secret}`));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      ok: true,
      applied: [{ module: "events", id: "ended-trash", from: "published", to: "trashed" }],
    });
    expect(fakeDb.get("events", "ended-trash")?.status).toBe("trashed");
  });
});

describe("restoreCmsDocument", () => {
  const admin: AdminSession = { uid: "admin", role: "ADMIN", approved: true, disabled: false };
  const editor: AdminSession = { uid: "editor", role: "EDITOR", approved: true, disabled: false };

  beforeEach(() => {
    resetFakes();
    fakeDb.seed("events", "t", event({ status: "trashed", endAction: "trash" }));
    fakeDb.seed("events", "p", event());
  });

  it("returns a trashed item to draft and logs it", async () => {
    const restored = await restoreCmsDocument("events", "t", admin);
    expect(restored.status).toBe("draft");
    expect([...fakeDb.col("auditLogs").values()][0]).toMatchObject({
      action: "restore",
      targetId: "t",
      metadata: { from: "trashed" },
    });
  });

  it("refuses items that are not trashed or archived", async () => {
    await expect(restoreCmsDocument("events", "p", admin)).rejects.toMatchObject({ code: "NOT_RESTORABLE" });
  });

  it("needs the archive permission", async () => {
    await expect(restoreCmsDocument("events", "t", editor)).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("a restored item is not trashed again by the next run", async () => {
    await applyDueEndActions("events", NOW); // published "p" has no action
    fakeDb.seed("events", "ran", event({ endAction: "trash", status: "published" }));
    await applyDueEndActions("events", NOW);
    expect(fakeDb.get("events", "ran")?.status).toBe("trashed");
    await restoreCmsDocument("events", "ran", admin);
    expect(await applyDueEndActions("events", NOW)).toEqual([]);
    expect(fakeDb.get("events", "ran")?.status).toBe("draft");
  });
});

describe("editing an item whose end action already ran", () => {
  const admin: AdminSession = { uid: "admin", role: "ADMIN", approved: true, disabled: false };
  const full = (overrides: Record<string, unknown> = {}) =>
    event({
      location: "Fellowship Hall",
      imageUrl: "https://example.com/a.jpg",
      imageAlt: "Choir on stage",
      category: "music",
      featured: false,
      recurring: false,
      endAction: "trash",
      status: "draft",
      endActionAppliedAt: new Date("2026-12-20T06:05:00Z"),
      ...overrides,
    });

  beforeEach(() => resetFakes());

  it("keeps it from running again when the end is unchanged", async () => {
    fakeDb.seed("events", "e", full());
    await updateCmsDocument("events", "e", { title: "Christmas Concert (recording)" }, admin);
    expect(fakeDb.get("events", "e")?.endActionAppliedAt).toBeInstanceOf(Date);
  });

  it("lets it run again at the new end once the dates change", async () => {
    fakeDb.seed("events", "e", full());
    await updateCmsDocument(
      "events",
      "e",
      { startDateTime: "2027-01-09T00:00:00.000Z", endDateTime: "2027-01-09T02:00:00.000Z", status: "published" },
      admin,
    );
    expect(fakeDb.get("events", "e")?.endActionAppliedAt).toBeNull();
    expect(dueEndStatus("events", fakeDb.get("events", "e")!, NOW)).toBeNull(); // not over yet
    expect(dueEndStatus("events", fakeDb.get("events", "e")!, new Date("2027-01-10T00:00:00Z"))).toBe("trashed");
  });

  it("lets it run again when the end action itself changes", async () => {
    fakeDb.seed("events", "e", full());
    await updateCmsDocument("events", "e", { endAction: "archive" }, admin);
    expect(fakeDb.get("events", "e")?.endActionAppliedAt).toBeNull();
  });
});
