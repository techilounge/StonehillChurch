import { describe, expect, it } from "vitest";
import { AdminSignInError, describeLoginError } from "@/lib/adminLoginErrors";

const ADMIN = "https://church.example";
const PREVIEW = "https://church-abc123.vercel.app";
const firebaseError = (code: string) => Object.assign(new Error(`Firebase: Error (${code}).`), { code });

describe("describeLoginError", () => {
  // Trailing dot included: this is the exact code the SDK produced in production.
  for (const code of [
    "auth/permission-denied-on-the-service.",
    `auth/requests-from-referer-${PREVIEW}-are-blocked.`,
    "auth/unauthorized-domain",
  ]) {
    it(`${code}: points to the official admin page`, () => {
      const view = describeLoginError(firebaseError(code), PREVIEW, ADMIN);
      expect(view.adminUrl).toBe("https://church.example/admin/login");
      expect(view.message).toMatch(/official admin page/);
    });
  }

  it("does not link back to the page the person is already on", () => {
    const error = firebaseError("auth/permission-denied-on-the-service.");
    expect(describeLoginError(error, ADMIN, ADMIN).adminUrl).toBeUndefined();
    expect(describeLoginError(error, PREVIEW, null).adminUrl).toBeUndefined();
  });

  it("does not reveal whether the email or the password was wrong", () => {
    const messages = ["auth/invalid-credential", "auth/user-not-found", "auth/wrong-password"].map(
      (code) => describeLoginError(firebaseError(code), ADMIN, ADMIN).message,
    );
    expect(new Set(messages)).toEqual(new Set(["The email or password is not correct."]));
  });

  it("keeps messages our own API wrote for the user", () => {
    const error = new AdminSignInError("Your account is not approved for admin access.");
    expect(describeLoginError(error, ADMIN, ADMIN).message).toBe("Your account is not approved for admin access.");
  });

  it("never shows raw technical text", () => {
    for (const error of [
      firebaseError("auth/some-new-code"),
      firebaseError("auth/permission-denied-on-the-service."),
      firebaseError("auth/network-request-failed"),
      new TypeError("Failed to fetch"),
      "boom",
      null,
    ]) {
      expect(describeLoginError(error, PREVIEW, ADMIN).message).not.toMatch(/firebase|auth\/|fetch|boom/i);
    }
  });
});
