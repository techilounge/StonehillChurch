import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { readLinkToken } from "@/lib/linkToken";
import { fakeAuth, fakeDb, resetFakes } from "../helpers/fakeFirebase";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/firebaseAdmin", async () =>
  (await import("../helpers/fakeFirebase")).firebaseAdminMock(),
);

let rateLimitAllowed = true;
vi.mock("@/lib/rateLimit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rateLimit")>()),
  consumeRateLimit: async () => ({
    allowed: rateLimitAllowed,
    limit: 5,
    remaining: rateLimitAllowed ? 4 : 0,
    resetAt: Date.now() + 60_000,
  }),
}));

const route = await import("@/app/api/admin/password-reset/route");

function request(method: "POST" | "PATCH", body: unknown) {
  return new NextRequest("https://church.example/api/admin/password-reset", {
    method,
    headers: { "content-type": "application/json", "x-real-ip": "203.0.113.9" },
    body: JSON.stringify(body),
  });
}

async function json(response: Response) {
  return { status: response.status, body: await response.json() };
}

async function seedApprovedAdmin(email = "admin@example.com") {
  const user = await fakeAuth.createUser({
    email,
    password: "old password 123",
    emailVerified: true,
  });
  fakeDb.seed("users", user.uid, {
    email,
    role: "ADMIN",
    approved: true,
    disabled: false,
  });
  return user.uid;
}

beforeEach(() => {
  resetFakes();
  rateLimitAllowed = true;
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.stubEnv("RESEND_API_KEY", "re_test");
  vi.stubEnv("ADMIN_APP_URL", "https://stonehill-church.vercel.app");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("requesting a password reset", () => {
  it("returns the same public response for existing and missing accounts", async () => {
    await seedApprovedAdmin();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ id: "msg_1" }), { status: 200 })),
    );

    const existing = await json(await route.POST(request("POST", { email: "ADMIN@example.com" })));
    const missing = await json(await route.POST(request("POST", { email: "missing@example.com" })));

    expect(existing).toEqual({ status: 202, body: { ok: true, data: { accepted: true } } });
    expect(missing).toEqual(existing);
  });

  it("emails a first-party, single-use link and stores only its hash", async () => {
    await seedApprovedAdmin();
    const fetchMock = vi.fn(
      async () => new Response(JSON.stringify({ id: "msg_1" }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    expect((await route.POST(request("POST", { email: "admin@example.com" }))).status).toBe(202);
    const sent = JSON.parse(
      (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string,
    );
    const link = sent.text.match(/https:\/\/\S+/)?.[0];
    expect(link).toMatch(
      /^https:\/\/stonehill-church\.vercel\.app\/admin\/reset-password#token=/,
    );

    const token = readLinkToken(new URL(link))!;
    expect(token.length).toBeGreaterThanOrEqual(43);
    expect(fakeDb.col("passwordResetTokens").size).toBe(1);
    expect(JSON.stringify([...fakeDb.col("passwordResetTokens").entries()])).not.toContain(token);
  });

  it("does not send reset mail for disabled or unapproved profiles", async () => {
    const uid = await seedApprovedAdmin();
    fakeDb.get("users", uid)!.disabled = true;
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await json(
      await route.POST(request("POST", { email: "admin@example.com" })),
    );
    expect(response.status).toBe(202);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(fakeDb.col("passwordResetTokens").size).toBe(0);
  });

  it("is rate limited without disclosing account status", async () => {
    rateLimitAllowed = false;
    const response = await json(
      await route.POST(request("POST", { email: "admin@example.com" })),
    );
    expect(response).toMatchObject({
      status: 429,
      body: { ok: false, error: { code: "RATE_LIMITED" } },
    });
  });
});

describe("completing a password reset", () => {
  async function issueToken() {
    await seedApprovedAdmin();
    const fetchMock = vi.fn(
      async () => new Response(JSON.stringify({ id: "msg_1" }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await route.POST(request("POST", { email: "admin@example.com" }));
    const sent = JSON.parse(
      (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string,
    );
    const link = sent.text.match(/https:\/\/\S+/)?.[0];
    return readLinkToken(new URL(link))!;
  }

  it("updates Firebase Auth, revokes sessions, and consumes the token once", async () => {
    const token = await issueToken();
    const password = "a stronger password 456";

    expect(await json(await route.PATCH(request("PATCH", { token, password })))).toEqual({
      status: 200,
      body: { ok: true, data: { passwordReset: true } },
    });
    const user = [...fakeAuth.users.values()][0];
    expect(user.password).toBe(password);
    expect(fakeAuth.revokedTokens).toEqual([user.uid]);
    expect([...fakeDb.col("passwordResetTokens").values()][0].status).toBe("used");

    const replay = await json(await route.PATCH(request("PATCH", { token, password })));
    expect(replay).toMatchObject({
      status: 410,
      body: { ok: false, error: { code: "RESET_LINK_INVALID" } },
    });
  });

  it("rejects weak passwords before consuming the token", async () => {
    const token = await issueToken();
    const weak = await json(
      await route.PATCH(request("PATCH", { token, password: "alllettersonly" })),
    );
    expect(weak).toMatchObject({
      status: 400,
      body: { ok: false, error: { code: "VALIDATION_ERROR" } },
    });
    expect([...fakeDb.col("passwordResetTokens").values()][0].status).toBe("pending");
  });

  it("rejects unknown and expired tokens with the same response", async () => {
    const token = await issueToken();
    const doc = [...fakeDb.col("passwordResetTokens").values()][0];
    doc.expiresAt = new Date(Date.now() - 1);

    const expired = await json(
      await route.PATCH(request("PATCH", { token, password: "valid password 123" })),
    );
    const unknown = await json(
      await route.PATCH(
        request("PATCH", { token: "x".repeat(43), password: "valid password 123" }),
      ),
    );
    expect(expired).toEqual(unknown);
    expect(expired.status).toBe(410);
  });
});
