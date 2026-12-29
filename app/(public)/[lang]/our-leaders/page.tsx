import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHero, SiteSections } from "@/components/site-pages/SiteSections";
import { PreviewBanner } from "@/components/site-pages/PreviewBanner";
import { LeadersList } from "@/components/site-pages/DynamicLists";
import { getSitePage } from "@/lib/data/sitePages";
import { getLeaders } from "@/lib/data/leaders";
import { getLeaderCategories } from "@/lib/data/leaderCategories";
import { createSitePageMetadata } from "@/lib/seoMetadata";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return createSitePageMetadata("our-leaders");
}

export default async function OurLeadersPage() {
  const [page, leaders, categories] = await Promise.all([getSitePage("our-leaders"), getLeaders(), getLeaderCategories()]);
  if (!page.published) notFound();

  // Group leaders by category id. getLeaders() already returns them in
  // per-category sort order, so the group order is preserved on push.
  const leadersByCategory = new Map<string, typeof leaders>();
  for (const leader of leaders) {
    const key = typeof leader.category === "string" && leader.category ? leader.category : "";
    const bucket = leadersByCategory.get(key);
    if (bucket) {
      bucket.push(leader);
    } else {
      leadersByCategory.set(key, [leader]);
    }
  }

  // Render categories in their admin-defined sortOrder. Any leaders whose
  // category is missing or no longer exists fall into a trailing group whose
  // heading comes from the page record ("Uncategorized").
  const orderedGroups: { id: string; name: string; leaders: typeof leaders }[] = [];
  for (const category of categories) {
    const bucket = leadersByCategory.get(category.id);
    if (bucket && bucket.length > 0) {
      orderedGroups.push({ id: category.id, name: category.name, leaders: bucket });
    }
  }
  const knownCategoryIds = new Set(categories.map((c) => c.id));
  const uncategorized: typeof leaders = [];
  for (const [key, bucket] of leadersByCategory.entries()) {
    if (key === "" || !knownCategoryIds.has(key)) {
      uncategorized.push(...bucket);
    }
  }
  if (uncategorized.length > 0) {
    orderedGroups.push({ id: "__uncategorized__", name: (await getMessages()).leaders.uncategorized, leaders: uncategorized });
  }

  return (
    <main className="flex min-h-screen flex-col bg-slate-50">
      <PreviewBanner show={page.isPreview} />
      <SiteHero hero={page.body.hero} />
      <SiteSections
        sections={page.body.siteSections}
        render={(section) =>
          section.type === "dynamicList" ? (
            <LeadersList section={section} groups={orderedGroups} hasLeaders={leaders.length > 0} />
          ) : undefined
        }
      />
    </main>
  );
}
