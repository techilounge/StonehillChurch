import { describe, expect, it } from "vitest";
import { ministrySchema } from "@/lib/validators";

const base = {
  name: "Sabbath School",
  slug: "adult-sabbath-school",
  category: "education",
  shortDescription: "Studying Scripture together every Sabbath morning.",
  leaderEmail: "contact@stonehillchurch.org",
  imageUrl: "https://firebasestorage.googleapis.com/v0/b/x/o/y.webp",
  imageAlt: "Sabbath School class",
  ctaLabel: "See Class Options",
  ctaHref: "/ministries#sabbath-school",
  status: "published",
  sortOrder: 40,
};

describe("ministry leader name", () => {
  it("is optional (missing or empty)", () => {
    expect(ministrySchema.safeParse(base).success).toBe(true);
    expect(ministrySchema.safeParse({ ...base, leaderName: "" }).success).toBe(true);
    expect(ministrySchema.safeParse({ ...base, leaderName: null }).success).toBe(true);
  });

  it("is still limited to 120 characters when given", () => {
    expect(ministrySchema.safeParse({ ...base, leaderName: "Eva Nyaribo" }).success).toBe(true);
    expect(ministrySchema.safeParse({ ...base, leaderName: "x".repeat(121) }).success).toBe(false);
  });
});
