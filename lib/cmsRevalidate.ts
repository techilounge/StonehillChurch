import "server-only";

import { revalidatePath, revalidateTag } from "next/cache";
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
      revalidatePath("/", "layout");
      revalidatePath("/contact");
      revalidatePath("/im-new");
      revalidatePath("/plan-your-visit");
      revalidatePath("/give");
      revalidatePath("/live");
      break;

    case "pages": {
      // CMS pages map to public URLs by slug (e.g. "about" → /about).
      const slug = typeof data?.slug === "string" ? data.slug : null;
      if (slug) revalidatePath(`/${slug}`);
      // Every page served by the catch-all route, including an old slug after
      // a rename and a page that was just deleted (delete passes no data).
      revalidatePath("/(public)/[slug]", "page");
      // Menu items may link to pages by slug — flush menu cache too.
      revalidateTag("menus", { expire: 0 });
      break;
    }

    case "homepageSlides":
      revalidatePath("/");
      break;

    case "announcements":
      // TopAnnouncementBar lives in the public layout, so flush at layout level.
      revalidatePath("/", "layout");
      revalidatePath("/"); // homepage AnnouncementsPreview
      revalidatePath("/announcements");
      revalidatePath("/(public)/announcements/[slug]", "page");
      break;

    case "sermons":
      revalidatePath("/sermons");
      revalidatePath("/(public)/sermons/[slug]", "page");
      revalidatePath("/"); // home page LatestSermonSection
      break;

    case "events":
      revalidatePath("/events");
      revalidatePath("/(public)/events/[slug]", "page");
      revalidatePath("/church-calendar");
      revalidatePath("/"); // home page UpcomingEventsPreview
      break;

    case "ministries":
      revalidatePath("/ministries");
      revalidatePath("/(public)/ministries/[slug]", "page");
      revalidatePath("/"); // home page MinistriesPreview
      break;

    case "leaders":
      revalidatePath("/our-leaders");
      revalidatePath("/"); // WelcomeSection on home consumes leaders
      break;

    case "leaderCategories":
      revalidatePath("/our-leaders");
      revalidatePath("/"); // home may show leader cards grouped by category
      break;

    case "resources":
      revalidatePath("/resources");
      revalidatePath("/church-bulletin");
      break;

    case "popups":
      // PopupController sits in the public layout, so flush at layout level
      // so every page reflects the popup change immediately.
      revalidatePath("/", "layout");
      break;
  }
}
