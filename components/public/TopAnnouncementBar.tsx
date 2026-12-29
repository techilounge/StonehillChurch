import { AnnouncementBannerCarousel, type BannerItem } from "./AnnouncementBannerCarousel";
import type { SiteSection } from "@/lib/sitePages/types";
import { getMessages } from "@/lib/i18n/server";

/** Live-banner wording comes from Pages → "Header and footer". */
export async function TopAnnouncementBar({ chrome }: { chrome?: SiteSection } = {}) {
  const t = await getMessages();
  const text = (key: string, fallback: string) => (typeof chrome?.fields[key] === "string" ? (chrome.fields[key] as string) : fallback);
  const [{ getAnnouncementBarItems }, { getYoutubeSettings }] = await Promise.all([
    import("@/lib/data/announcements"),
    import("@/lib/data/youtubeSettings"),
  ]);
  const [activeAnnouncements, youtubeSettings] = await Promise.all([
    getAnnouncementBarItems(),
    getYoutubeSettings(),
  ]);

  const items: BannerItem[] = [];

  // The YouTube live banner is sticky and always sits first when active.
  if (youtubeSettings.showLiveBanner) {
    items.push({
      id: "youtube-live",
      title: text("liveBannerTitle", t.live.barTitle),
      message: text("liveBannerMessage", t.live.barMessage),
      priority: "urgent",
      ctaLabel: text("liveBannerCta", t.live.barCta),
      ctaHref: "/live",
      dismissible: false,
    });
  }

  // Already ordered by priority, then most recent start date.
  for (const announcement of activeAnnouncements) {
    items.push({
      id: announcement.id,
      title: announcement.title,
      message: announcement.body,
      priority: announcement.priority,
      ctaLabel: announcement.ctaLabel,
      ctaHref: announcement.ctaHref,
      openInNewTab: announcement.openInNewTab === true,
      imageUrl: announcement.imageUrl ?? null,
      imageAlt: announcement.imageAlt ?? null,
      dismissible: true,
    });
  }

  if (items.length === 0) return null;

  return <AnnouncementBannerCarousel items={items} />;
}
