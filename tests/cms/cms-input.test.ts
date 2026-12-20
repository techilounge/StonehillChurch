/**
 * What the admin form sends on save. The form sends null for every field the
 * editor never touched, so optional fields must accept null.
 */
import { describe, expect, it } from "vitest";
import { announcementSchema, eventSchema, sermonSchema } from "@/lib/validators";

const event = {
  title: "Christmas Potluck Test",
  slug: "christmas-potluck-test",
  startDateTime: "2026-12-26T06:00:00.000Z",
  endDateTime: null,
  location: "Stonehill SDA Church",
  description: null,
  imageUrl: "https://firebasestorage.googleapis.com/v0/b/x/o/flyer.png",
  imageAlt: "Christmas Potluck flyer",
  registrationUrl: null,
  recurring: false,
  recurrenceRule: null,
  category: "fellowship",
  featured: true,
  status: "draft",
  seoTitle: null,
  seoDescription: null,
};

const announcement = {
  title: "Test Announcement",
  slug: "test-announcement",
  summary: null,
  body: "A test announcement body.",
  category: "general",
  startDate: "2026-12-19T06:00:00.000Z",
  endDate: "2026-12-31T06:00:00.000Z",
  priority: "normal",
  ctaLabel: null,
  ctaHref: null,
  imageUrl: null,
  imageAlt: null,
  status: "draft",
  seoTitle: null,
  seoDescription: null,
};

function errors(result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) {
  return Object.fromEntries((result.error?.issues ?? []).map((issue) => [issue.path.join("."), issue.message]));
}

describe("events", () => {
  it("saves a date-only (time to be announced) event with no end, description or SEO", () => {
    const result = eventSchema.safeParse({ ...event, timeMode: "tba" });
    expect(errors(result)).toEqual({});
    expect(result.data).toMatchObject({ timeMode: "tba", seoTitle: "", seoDescription: "", description: "" });
  });

  it("saves a timed single event with no end time", () => {
    expect(eventSchema.safeParse({ ...event, timeMode: "timed", startDateTime: "2027-01-09T01:00:00.000Z" }).success).toBe(true);
  });

  it("names the problem when the start is missing or the end is before the start", () => {
    expect(errors(eventSchema.safeParse({ ...event, startDateTime: null }))).toEqual({
      startDateTime: "This field is required.",
    });
    expect(
      errors(eventSchema.safeParse({ ...event, startDateTime: "2026-12-26T18:00:00.000Z", endDateTime: "2026-12-26T17:00:00.000Z" })),
    ).toEqual({ endDateTime: "The end must be on or after the start." });
  });

  it("keeps the image ratio and focal point", () => {
    const result = eventSchema.safeParse({ ...event, aspectRatio: "auto", focalPointX: 30, focalPointY: 20, focalPointAuto: false });
    expect(result.data).toMatchObject({ aspectRatio: "auto", focalPointX: 30, focalPointY: 20, focalPointAuto: false });
  });

  it("rejects an unknown time mode or ratio", () => {
    expect(eventSchema.safeParse({ ...event, timeMode: "sometimes" }).success).toBe(false);
    expect(eventSchema.safeParse({ ...event, aspectRatio: "21:9" }).success).toBe(false);
  });
});

describe("announcements", () => {
  it("saves without SEO fields and keeps the image ratio and focal point", () => {
    const result = announcementSchema.safeParse({
      ...announcement,
      imageUrl: "https://firebasestorage.googleapis.com/v0/b/x/o/flyer.png",
      imageAlt: "Peace on Earth flyer",
      aspectRatio: "auto",
      focalPointX: 40,
      focalPointY: 10,
      focalPointAuto: false,
    });
    expect(errors(result)).toEqual({});
    expect(result.data).toMatchObject({ aspectRatio: "auto", focalPointX: 40, focalPointY: 10, focalPointAuto: false, seoTitle: "" });
  });

  it("adds https:// to a bare domain call-to-action link", () => {
    const result = announcementSchema.safeParse({ ...announcement, ctaLabel: "Register", ctaHref: "www.example.org/register" });
    expect(result.data?.ctaHref).toBe("https://www.example.org/register");
  });

  it("accepts internal paths, mailto and tel; refuses links the page would hide", () => {
    for (const href of ["/events", "https://example.org", "mailto:info@example.org", "tel:+15125550100"]) {
      expect(announcementSchema.safeParse({ ...announcement, ctaLabel: "Go", ctaHref: href }).success).toBe(true);
    }
    for (const href of ["http://example.org", "javascript:alert(1)", "//evil.example"]) {
      expect(errors(announcementSchema.safeParse({ ...announcement, ctaLabel: "Go", ctaHref: href }))).toEqual({
        ctaHref: "Use a full https:// link, a page path starting with /, mailto: or tel:.",
      });
    }
  });

  it("still requires both the label and the link", () => {
    expect(errors(announcementSchema.safeParse({ ...announcement, ctaLabel: "Register" }))).toEqual({
      ctaHref: "Action URL is required when an action label is provided.",
    });
  });
});

describe("sermons", () => {
  it("accept empty description and SEO from the form", () => {
    const result = sermonSchema.safeParse({
      title: "Sermon",
      slug: "sermon",
      speaker: "Pastor",
      sermonDate: "2026-12-19T06:00:00.000Z",
      scripture: "John 3:16",
      description: null,
      youtubeUrl: "https://youtu.be/abcdefghijk",
      youtubeVideoId: "abcdefghijk",
      thumbnailUrl: "https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg",
      thumbnailAlt: "Sermon thumbnail",
      status: "draft",
      seoTitle: null,
      seoDescription: null,
    });
    expect(errors(result)).toEqual({});
  });
});
