import { describe, expect, it } from "vitest";
import { buildTokenLink, readLinkToken } from "@/lib/linkToken";

describe("one-time token links", () => {
  it("puts the token only in the fragment, which browsers do not send to servers", () => {
    const url = new URL(buildTokenLink("https://church.example/", "/admin/invite", "abc-_123"));
    expect(url.pathname).toBe("/admin/invite");
    expect(url.search).toBe("");
    expect(url.hash).toBe("#token=abc-_123");
    expect(readLinkToken(url)).toBe("abc-_123");
  });

  it("still reads links emailed in the older query-string form", () => {
    expect(readLinkToken(new URL("https://church.example/admin/invite?token=old"))).toBe("old");
  });

  it("returns null when there is no token", () => {
    for (const suffix of ["", "#", "?token=", "#token=%20", "#other=1"]) {
      expect(readLinkToken(new URL(`https://church.example/admin/invite${suffix}`))).toBeNull();
    }
  });
});
