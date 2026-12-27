import { describe, expect, it } from "vitest";
import { adminPageTitle } from "@/components/admin/adminPageTitle";

describe("adminPageTitle", () => {
  it("uses the sidebar label for section pages", () => {
    expect(adminPageTitle("/admin/dashboard")).toBe("Dashboard");
    expect(adminPageTitle("/admin/homepage-slides")).toBe("Homepage Slides");
    expect(adminPageTitle("/admin/youtube")).toBe("YouTube");
  });

  it("never shows a record id on item pages", () => {
    expect(adminPageTitle("/admin/pages/site-site-chrome")).toBe("Pages · Edit");
    expect(adminPageTitle("/admin/events/UEr7Ee9Mqu3hDe3qVxnD")).toBe("Events · Edit");
    expect(adminPageTitle("/admin/pages/abc123/content")).toBe("Pages · Page content");
    expect(adminPageTitle("/admin/sermons/new")).toBe("Sermons · New");
  });

  it("falls back sensibly", () => {
    expect(adminPageTitle(null)).toBe("Dashboard");
    expect(adminPageTitle("/admin")).toBe("Dashboard");
    expect(adminPageTitle("/admin/reset-password")).toBe("Reset Password");
  });
});
