/**
 * The login page forwards signed-in users to returnTo. When the page they
 * came from refused them (reason=forbidden), that would bounce them back and
 * forth forever, so it sends them to the dashboard instead.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

class RedirectError extends Error {}
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new RedirectError(url);
  },
}));

let signedIn = true;
vi.mock("@/lib/api/adminSession", () => ({
  getCurrentAdminSession: async () =>
    signedIn
      ? { ok: true, session: { uid: "u1", role: "EDITOR", approved: true } }
      : { ok: false, reason: "UNAUTHENTICATED", status: 401, message: "" },
}));
vi.mock("@/components/admin/AdminLoginForm", () => ({ AdminLoginForm: () => null }));
vi.mock("@/lib/adminAppUrl", () => ({ configuredAdminAppOrigin: () => null }));

const { default: AdminLoginPage } = await import("@/app/admin/login/page");

async function visit(query: Record<string, string>): Promise<string | null> {
  try {
    await AdminLoginPage({ searchParams: Promise.resolve(query) });
    return null; // rendered the form
  } catch (error) {
    if (error instanceof RedirectError) return error.message;
    throw error;
  }
}

beforeEach(() => {
  signedIn = true;
});

describe("admin login page", () => {
  it("sends a signed-in user on to returnTo", async () => {
    expect(await visit({ returnTo: "/admin/events" })).toBe("/admin/events");
  });

  it("sends a signed-in user who was refused to the dashboard, not back to the page", async () => {
    expect(await visit({ returnTo: "/admin/youtube", reason: "forbidden" })).toBe(
      "/admin/dashboard?notice=forbidden",
    );
  });

  it("shows the form to a signed-out visitor", async () => {
    signedIn = false;
    expect(await visit({ returnTo: "/admin/youtube", reason: "forbidden" })).toBeNull();
  });
});
