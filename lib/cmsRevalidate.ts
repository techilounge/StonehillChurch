import "server-only";

import { revalidatePath, revalidateTag } from "next/cache";
import { revalidatePublicLayout, revalidatePublicRoute } from "@/lib/publicRevalidate";
import type { CmsModule } from "@/lib/data/adminCms";

// Route patterns passed with "page"/"layout" must be the file path inside
// app/, route group included ("/(public)/sermons/[slug]"); without the group
// the call does nothing. tests/cache/revalidate-paths.test.ts checks them.
export function revalidateCmsModule(module: CmsModule, data?: Record<string, unknown> | null) {
  revalidatePath(`/admin/${module}`);

  // Public-side revalidation. Without this, editors must wait for the public
  // layout's 5-minute ISR window before their changes appear on the live site.
  switch (module) {
    case "siteSettings":
      revalidateTag("site-settings", { expire: 0 });
      revalidatePath("/admin/settings");
      revalidatePublicLayout();
      revalidatePublicRoute("/contact");
      revalidatePublicRoute("/im-new");
      revalidatePublicRoute("/plan-your-visit");
      revalidatePublicRoute("/give");
      revalidatePublicRoute("/live");
      break;

    case "pages": {
      // CMS pages map to public URLs by slug (e.g. "about" → /about).
      // Every page served by the catch-all route, including an old slug after
      // a rename and a page that was just deleted (delete passes no data).
      revalidatePublicRoute("/[slug]");
      // Menu items may link to pages by slug — flush menu cache too.
      revalidateTag("menus", { expire: 0 });
      break;
    }

    case "homepageSlides":
      revalidatePublicRoute("/");
      break;

    case "announcements":
      // TopAnnouncementBar lives in the public layout, so flush at layout level.
      revalidatePublicLayout();
      revalidatePublicRoute("/"); // homepage AnnouncementsPreview
      revalidatePublicRoute("/announcements");
      revalidatePublicRoute("/announcements/[slug]");
      break;

    case "sermons":
      revalidatePublicRoute("/sermons");
      revalidatePublicRoute("/sermons/[slug]");
      revalidatePublicRoute("/"); // home page LatestSermonSection
      break;

    case "events":
      revalidatePublicRoute("/events");
      revalidatePublicRoute("/events/[slug]");
      revalidatePublicRoute("/church-calendar");
      revalidatePublicRoute("/"); // home page UpcomingEventsPreview
      break;

    case "ministries":
      revalidatePublicRoute("/ministries");
      revalidatePublicRoute("/ministries/[slug]");
      revalidatePublicRoute("/"); // home page MinistriesPreview
      break;

    case "leaders":
      revalidatePublicRoute("/our-leaders");
      revalidatePublicRoute("/"); // WelcomeSection on home consumes leaders
      break;

    case "leaderCategories":
      revalidatePublicRoute("/our-leaders");
      revalidatePublicRoute("/"); // home may show leader cards grouped by category
      break;

    case "resources":
      revalidatePublicRoute("/resources");
      revalidatePublicRoute("/church-bulletin");
      break;

    case "popups":
      // PopupController sits in the public layout, so flush at layout level
      // so every page reflects the popup change immediately.
      revalidatePublicLayout();
      break;
  }
}
