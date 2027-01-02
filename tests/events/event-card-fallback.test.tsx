/**
 * Event cards without a picture show the church logo from Settings (or a
 * calendar icon when no logo is set) instead of a stock photo.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useParams: () => ({ lang: "en" }),
  useRouter: () => ({ push: () => {} }),
  useSearchParams: () => new URLSearchParams(),
  unstable_rethrow: () => {},
}));

const LOGO = "https://firebasestorage.googleapis.com/v0/b/x/o/logo.webp?alt=media";
let settings: Record<string, unknown> = { "general.logo_url": LOGO };
vi.mock("@/lib/data/siteSettings", () => ({ getCachedSiteSettings: async () => settings }));

const { EventCard } = await import("@/components/public/EventCard");

const event = (imageUrl?: string) =>
  ({
    id: "e1",
    slug: "potluck",
    title: "Fellowship Potluck",
    startDateTime: "2027-01-09T18:00:00.000Z",
    location: "Fellowship hall",
    imageUrl,
  }) as never;

async function render(imageUrl?: string) {
  return renderToStaticMarkup(await EventCard({ event: event(imageUrl) }));
}

describe("event card picture", () => {
  it("uses the event's own picture when it has one", async () => {
    const html = await render("https://firebasestorage.googleapis.com/v0/b/x/o/potluck.webp?alt=media");
    expect(html).toContain("potluck.webp");
    expect(html).not.toContain("logo.webp");
  });

  it("shows the church logo (decorative) when the event has no picture", async () => {
    const html = await render(undefined);
    expect(html).toContain("logo.webp");
    expect(html).toMatch(/<img[^>]*alt=""[^>]*logo\.webp|<img[^>]*logo\.webp[^>]*alt=""/);
  });

  it("treats the known broken stock photo as no picture", async () => {
    const html = await render("https://images.unsplash.com/photo-1490126018903-3a0c0f0a3c43?w=800");
    expect(html).not.toContain("unsplash");
    expect(html).toContain("logo.webp");
  });

  it("falls back to the calendar icon when no logo is set", async () => {
    settings = {};
    const html = await render(undefined);
    expect(html).not.toContain("<img");
    expect(html).toContain("lucide-calendar");
    settings = { "general.logo_url": LOGO };
  });
});
