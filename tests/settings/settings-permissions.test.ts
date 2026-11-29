import { describe, expect, it } from "vitest";
import {
  CRITICAL_SITE_SETTINGS_GROUPS,
  isCriticalSiteSetting,
} from "@/lib/siteSettingsPermissions";

describe("critical site setting classification", () => {
  it("classifies notification and giving settings by group or key", () => {
    expect(CRITICAL_SITE_SETTINGS_GROUPS).toEqual(["giving", "notifications"]);
    for (const setting of [
      { key: "notifications", group: "notifications" },
      { key: "notifications.confidential", group: "general" },
      { key: "giving", group: "giving" },
      { key: "giving.url", group: "general" },
    ]) {
      expect(isCriticalSiteSetting(setting)).toBe(true);
    }
  });

  it("preserves an explicit critical marker and ignores false spoofing", () => {
    expect(isCriticalSiteSetting({ key: "general", group: "general", critical: true })).toBe(true);
    expect(
      isCriticalSiteSetting({ key: "notifications", group: "notifications", critical: false }),
    ).toBe(true);
  });

  it("keeps ordinary appearance and schedule settings noncritical", () => {
    for (const setting of [
      { key: "general", group: "general" },
      { key: "contact.email", group: "contact" },
      { key: "service_times", group: "service_times" },
      { key: "design", group: "design" },
    ]) {
      expect(isCriticalSiteSetting(setting)).toBe(false);
    }
  });
});
