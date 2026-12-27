/**
 * Settings is the only source of the church's contact details and service
 * times: nothing invented is shown when a value is missing, and the old seed
 * placeholders (Spokane address, 555 phone, stonehillsda.org) cannot return.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { getContactInfo, getServiceTime, serviceTimesText } from "@/lib/siteInfo";
import { organizationJsonLd, parseUsAddress, siteSettingsToSeoSettings } from "@/lib/seo";

const FULL = {
  "contact.address": "4301 Kelly Ln, Pflugerville, TX 78660",
  "contact.phone": "(512) 537-1844",
  "contact.email": "contact@stonehillchurch.org",
  "service_times.breakfast_service": "Saturdays · 9:00am",
  "service_times.sabbath_school": "Saturdays · 10:00am",
  "service_times.divine_worship": "Saturdays · 11:00am",
  "service_times.prayer_meeting": "Wednesdays · 7:00pm",
};

describe("contact details", () => {
  it("come from Settings", () => {
    expect(getContactInfo(FULL)).toMatchObject({ address: FULL["contact.address"], phone: FULL["contact.phone"], email: FULL["contact.email"] });
    expect(getContactInfo(FULL).mapUrl).toContain(encodeURIComponent(FULL["contact.address"]));
  });

  it("are empty, not invented, when Settings has none", () => {
    expect(getContactInfo({})).toEqual({ address: "", phone: "", email: "", mapUrl: "" });
  });
});

describe("service times", () => {
  it("read the same block of text as before when all are set", () => {
    expect(serviceTimesText(FULL)).toBe(
      "Breakfast Service: Saturdays · 9:00am\nSabbath School: Saturdays · 10:00am\n\nDivine Worship: Saturdays · 11:00am\nPrayer Meeting: Wednesdays · 7:00pm",
    );
  });

  it("leave out times that are not set", () => {
    const { ["service_times.breakfast_service"]: _b, ...rest } = FULL;
    void _b;
    expect(serviceTimesText(rest)).toBe("Sabbath School: Saturdays · 10:00am\n\nDivine Worship: Saturdays · 11:00am\nPrayer Meeting: Wednesdays · 7:00pm");
    expect(serviceTimesText({})).toBe("");
    expect(getServiceTime({}, "fellowship_meal")).toBe("");
  });
});

describe("search-engine data", () => {
  it("takes the address from Contact Information, split into parts", () => {
    expect(parseUsAddress("4301 Kelly Ln, Pflugerville, TX 78660")).toEqual({ street: "4301 Kelly Ln", city: "Pflugerville", region: "TX", postalCode: "78660" });
    expect(parseUsAddress("Somewhere without a zip")).toBeNull();
    const seo = siteSettingsToSeoSettings({ ...FULL, "seo.address.city": "Spokane", "seo.address.street": "1487 Stonehill Ridge Road" });
    const org = organizationJsonLd(seo) as { address?: Record<string, string> };
    expect(org.address).toMatchObject({ streetAddress: "4301 Kelly Ln", addressLocality: "Pflugerville", addressRegion: "TX", postalCode: "78660" });
  });

  it("ignores a site address stored in Settings", () => {
    const before = process.env.NEXT_PUBLIC_SITE_URL;
    process.env.NEXT_PUBLIC_SITE_URL = "https://stonehillchurch.org";
    try {
      expect(siteSettingsToSeoSettings({ "seo.siteUrl": "https://stonehillsda.org" }).siteUrl).toBe("https://stonehillchurch.org");
    } finally {
      if (before === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
      else process.env.NEXT_PUBLIC_SITE_URL = before;
    }
  });
});

describe("placeholder guard", () => {
  const ROOT = path.resolve(__dirname, "../..");
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const full = path.join(dir, name);
      return statSync(full).isDirectory() ? walk(full) : /\.(ts|tsx)$/.test(name) ? [full] : [];
    });

  it("app code holds no seed placeholders", () => {
    const offenders = ["app", "components", "lib"]
      .flatMap((d) => walk(path.join(ROOT, d)))
      .filter((file) => /Spokane|Stonehill Ridge Road|509-555|555-0199|stonehillsda\.org/.test(readFileSync(file, "utf8")))
      .map((file) => path.relative(ROOT, file));
    expect(offenders).toEqual([]);
  });
});
