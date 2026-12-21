import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { serializeData } = await import("@/lib/data/utils");

describe("Firestore data serialization", () => {
  it("serializes invite resend timestamps before passing records to client components", () => {
    const resentAt = new Date("2026-11-28T18:40:00.000Z");
    const acceptedAt = new Date("2026-11-28T18:45:00.000Z");

    const serialized = serializeData({
      id: "invite-1",
      status: "accepted",
      lastResentAt: { toDate: () => resentAt },
      acceptedAt: { toDate: () => acceptedAt },
      lastResentByUid: "admin-1",
    });

    expect(serialized).toEqual({
      id: "invite-1",
      status: "accepted",
      lastResentAt: resentAt.toISOString(),
      acceptedAt: acceptedAt.toISOString(),
      lastResentByUid: "admin-1",
    });
  });

  it("serializes the end-action timestamp and any other top-level Firestore timestamp", () => {
    const at = new Date("2026-12-21T06:05:00.000Z");
    const serialized = serializeData({
      id: "event-1",
      endActionAppliedAt: { toDate: () => at },
      someFutureTimestamp: { toDate: () => at },
      nested: { keep: true },
    }) as Record<string, unknown>;

    expect(serialized.endActionAppliedAt).toBe(at.toISOString());
    expect(serialized.someFutureTimestamp).toBe(at.toISOString());
    expect(serialized.nested).toEqual({ keep: true });
  });
});
