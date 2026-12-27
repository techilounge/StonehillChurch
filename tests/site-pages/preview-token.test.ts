import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { hashPreviewToken, newPreviewToken, previewCookieMatches, previewCookieValue, previewTokenValid } from "@/lib/sitePages/previewToken";

describe("preview links", () => {
  it("stores only a hash and accepts the matching token until it expires", () => {
    const { token, hash, expiresAt } = newPreviewToken();
    expect(hash).toBe(hashPreviewToken(token));
    expect(hash).not.toContain(token);
    const stored = { hash, expiresAt };
    expect(previewTokenValid(token, stored)).toBe(true);
    expect(previewTokenValid(token, stored, expiresAt.getTime() + 1)).toBe(false);
  });

  it("rejects a wrong, missing or revoked token", () => {
    const { token, hash, expiresAt } = newPreviewToken();
    const other = newPreviewToken();
    expect(previewTokenValid(other.token, { hash, expiresAt })).toBe(false);
    expect(previewTokenValid("", { hash, expiresAt })).toBe(false);
    expect(previewTokenValid(token, undefined)).toBe(false);
    expect(previewTokenValid(token, { hash: "short", expiresAt })).toBe(false);
  });

  it("accepts Firestore timestamps for the expiry", () => {
    const { token, hash, expiresAt } = newPreviewToken();
    expect(previewTokenValid(token, { hash, expiresAt: { toMillis: () => expiresAt.getTime() } })).toBe(true);
  });

  it("binds the cookie to one page", () => {
    const { token, hash, expiresAt } = newPreviewToken();
    const cookie = previewCookieValue("page-a", token);
    expect(previewCookieMatches(cookie, "page-a", { hash, expiresAt })).toBe(true);
    expect(previewCookieMatches(cookie, "page-b", { hash, expiresAt })).toBe(false);
    expect(previewCookieMatches(undefined, "page-a", { hash, expiresAt })).toBe(false);
  });
});
