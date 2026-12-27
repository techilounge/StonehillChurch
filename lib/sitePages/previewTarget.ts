import "server-only";

import { getSitePageDef } from "./registry";

/** Path a preview link opens for a page record, or null when there is nothing to show. */
export async function previewPathFor(data: Record<string, unknown>): Promise<string | null> {
  const systemKey = typeof data.systemKey === "string" ? data.systemKey : null;
  if (!systemKey) {
    return typeof data.slug === "string" && data.slug ? `/${data.slug}` : null;
  }
  const def = getSitePageDef(systemKey);
  if (!def) return null;
  if (def.kind === "global") return "/";
  if (def.key === "not-found") return "/page-not-found-preview";
  if (def.kind === "page") return def.route;

  // Templates open on one real item, the first one visitors can see.
  switch (def.key) {
    case "event-detail": {
      const { getUpcomingEvents } = await import("@/lib/data/events");
      const item = (await getUpcomingEvents())[0];
      return item?.slug ? `/events/${item.slug}` : null;
    }
    case "sermon-detail": {
      const { getSermons } = await import("@/lib/data/sermons");
      const item = (await getSermons())[0];
      return item?.slug ? `/sermons/${item.slug}` : null;
    }
    case "ministry-detail": {
      const { getMinistries } = await import("@/lib/data/ministries");
      const item = (await getMinistries())[0];
      return item?.slug ? `/ministries/${item.slug}` : null;
    }
    case "announcement-detail": {
      const { getPublicAnnouncements } = await import("@/lib/data/announcements");
      const item = (await getPublicAnnouncements())[0];
      return item?.slug ? `/announcements/${item.slug}` : null;
    }
    default:
      return null;
  }
}
