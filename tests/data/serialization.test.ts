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
});
