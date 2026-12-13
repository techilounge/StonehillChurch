import { afterEach, describe, expect, it, vi } from "vitest";
import { appCheckDebugToken } from "@/lib/firebaseClient";

afterEach(() => vi.unstubAllEnvs());

describe("appCheckDebugToken", () => {
  it("is ignored in production builds, whatever the variable says", () => {
    vi.stubEnv("NODE_ENV", "production");
    for (const value of ["true", "some-registered-token"]) {
      vi.stubEnv("NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN", value);
      expect(appCheckDebugToken()).toBeNull();
    }
  });

  it("works in development", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN", "true");
    expect(appCheckDebugToken()).toBe(true);
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN", "false");
    expect(appCheckDebugToken()).toBeNull();
  });
});
