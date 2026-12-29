import "server-only";

import { getAdminFirestore } from "@/lib/firebaseAdmin";
import { collections } from "@/lib/constants/collections";
import { PUBLISHED } from "@/types/shared";
import type { AdminSession } from "@/lib/auth";
import type { Locale } from "@/lib/i18n/config";
import { SITE_PAGES } from "@/lib/sitePages/registry";
import { translateTexts } from "@/lib/translation/google";
import { byId, localizeItem, localizeList } from "@/lib/translation/localize";
import { entryStatus, type EntryStatus, type StoredUnit, type TranslatedLocale } from "@/lib/translation/resolve";
import { TRANSLATIONS_COLLECTION, type TranslationDoc } from "@/lib/translation/store";
import { CONTENT_KINDS, type ContentKind } from "@/lib/translation/units";
import { prepareAuditLogWrite } from "./auditLogs";
import { serializeData } from "./utils";

export const TRANSLATED_LOCALES: TranslatedLocale[] = ["es", "sw"];

export type StatusCounts = Record<EntryStatus, number>;

export type TranslationSummary = {
  docId: string;
  kind: ContentKind;
  label: string;
  units: number;
  counts: Record<TranslatedLocale, StatusCounts>;
  updatedAt: string | null;
};

export type TranslationDetail = {
  docId: string;
  kind: ContentKind;
  label: string;
  units: (StoredUnit & { status: Record<TranslatedLocale, EntryStatus> })[];
};

function toIso(value: unknown): string | null {
  const date = value && typeof value === "object" && "toDate" in value ? (value as { toDate: () => Date }).toDate() : null;
  return date ? date.toISOString() : null;
}

function countStatuses(units: StoredUnit[], locale: TranslatedLocale): StatusCounts {
  const counts: StatusCounts = { auto: 0, edited: 0, stale: 0, missing: 0 };
  for (const unit of units) counts[entryStatus(unit, locale)]++;
  return counts;
}

export async function listTranslations(): Promise<TranslationSummary[]> {
  const snapshot = await getAdminFirestore().collection(TRANSLATIONS_COLLECTION).get();
  const kindOrder = new Map(CONTENT_KINDS.map((k, i) => [k, i]));
  return snapshot.docs
    .map((doc) => {
      const data = doc.data() as TranslationDoc;
      const units = Array.isArray(data.units) ? data.units : [];
      return {
        docId: doc.id,
        kind: data.kind,
        label: data.label || data.refId,
        units: units.length,
        counts: { es: countStatuses(units, "es"), sw: countStatuses(units, "sw") },
        updatedAt: toIso(data.updatedAt),
      };
    })
    .sort((a, b) => (kindOrder.get(a.kind) ?? 99) - (kindOrder.get(b.kind) ?? 99) || a.label.localeCompare(b.label));
}

export async function getTranslation(docId: string): Promise<TranslationDetail | null> {
  const snap = await getAdminFirestore().collection(TRANSLATIONS_COLLECTION).doc(docId).get();
  if (!snap.exists) return null;
  const data = snap.data() as TranslationDoc;
  return {
    docId,
    kind: data.kind,
    label: data.label || data.refId,
    units: (data.units ?? []).map((unit) => ({
      ...unit,
      status: { es: entryStatus(unit, "es"), sw: entryStatus(unit, "sw") },
    })),
  };
}

/**
 * Saves an editor's wording for one field in one language. Empty text hands
 * the field back to automatic translation.
 */
export async function saveTranslationEdit(
  session: AdminSession,
  docId: string,
  path: string,
  locale: TranslatedLocale,
  text: string,
): Promise<void> {
  if (!text.trim()) return resetTranslation(session, docId, path, locale);
  const db = getAdminFirestore();
  const ref = db.collection(TRANSLATIONS_COLLECTION).doc(docId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new Error("This translation no longer exists.");
    const data = snap.data() as TranslationDoc;
    const units = (data.units ?? []).map((unit) =>
      unit.path === path ? { ...unit, [locale]: { text, sourceHash: unit.hash, edited: true } } : unit,
    );
    if (!units.some((u) => u.path === path)) throw new Error("This field is no longer on the page.");
    tx.update(ref, { units });
    const audit = prepareAuditLogWrite({
      actor: session,
      action: "translation.updated",
      targetType: "translation",
      targetId: docId,
      targetName: data.label ?? docId,
      metadata: { path, locale },
    });
    tx.set(audit.ref, audit.data);
  });
}

/** Replaces one field's wording with a fresh machine translation. */
export async function resetTranslation(
  session: AdminSession,
  docId: string,
  path: string,
  locale: TranslatedLocale,
): Promise<void> {
  const db = getAdminFirestore();
  const ref = db.collection(TRANSLATIONS_COLLECTION).doc(docId);
  const snap = await ref.get();
  if (!snap.exists) throw new Error("This translation no longer exists.");
  const unit = (snap.data() as TranslationDoc).units?.find((u) => u.path === path);
  if (!unit) throw new Error("This field is no longer on the page.");
  const [text] = await translateTexts([unit.source], locale);

  await db.runTransaction(async (tx) => {
    const fresh = await tx.get(ref);
    const data = fresh.data() as TranslationDoc;
    const units = (data.units ?? []).map((u) =>
      u.path === path ? { ...u, [locale]: { text, sourceHash: u.hash } } : u,
    );
    tx.update(ref, { units });
    const audit = prepareAuditLogWrite({
      actor: session,
      action: "translation.reset",
      targetType: "translation",
      targetId: docId,
      targetName: data.label ?? docId,
      metadata: { path, locale },
    });
    tx.set(audit.ref, audit.data);
  });
}

/**
 * Translates everything visitors can see, so nobody waits for a first visit.
 * Only published content is read; text already translated is not sent again.
 */
export async function translateAllPublished(session: AdminSession): Promise<{ items: number }> {
  const [events, announcements, sermons, ministries, leaders, categories, resources, slides, popups, menus, settings] = await Promise.all([
    import("./events"),
    import("./announcements"),
    import("./sermons"),
    import("./ministries"),
    import("./leaders"),
    import("./leaderCategories"),
    import("./resources"),
    import("./homepage"),
    import("./popups"),
    import("./menus"),
    import("./siteSettings"),
  ]);
  const { getSitePage } = await import("./sitePages");

  // In the admin there is no page language, so these return English.
  const [
    eventList,
    announcementList,
    barList,
    sermonList,
    latestSermon,
    ministryList,
    leaderList,
    categoryList,
    resourceList,
    bulletinList,
    slideList,
    popup,
    menuData,
    siteSettings,
    sitePages,
    customPages,
  ] = await Promise.all([
    events.getUpcomingEvents(),
    announcements.getPublicAnnouncements(),
    announcements.getAnnouncementBarItems(),
    sermons.getSermons(),
    sermons.getLatestSermon(),
    ministries.getMinistries(),
    leaders.getLeaders(),
    categories.getLeaderCategories(),
    resources.getResources(),
    resources.getBulletins(),
    slides.getHomepageSlides(),
    popups.getActivePopup(),
    menus.getAllMenus(),
    settings.getSiteSettings(),
    Promise.all(SITE_PAGES.map((def) => getSitePage(def.key))),
    loadPublishedCustomPages(),
  ]);

  const sitePageDescribe = {
    id: (p: (typeof sitePages)[number]) => p.def.key,
    label: (p: (typeof sitePages)[number]) => p.def.title,
    source: (p: (typeof sitePages)[number]) => ({ ...p.body, content: p.content, builderData: p.builderData }),
  };
  const shownSitePages = sitePages.filter((p) => p.published && !p.isPreview);
  const menuItems = [
    { id: "header", items: menuData.header },
    { id: "footer", items: menuData.footer },
  ];

  let items = 0;
  for (const locale of TRANSLATED_LOCALES as Locale[]) {
    const jobs: Promise<unknown[]>[] = [
      localizeList("event", eventList, byId((e) => e.title), locale),
      localizeList("announcement", uniqueById([...announcementList, ...barList]), byId((a) => a.title), locale),
      localizeList("sermon", uniqueById(latestSermon ? [...sermonList, latestSermon] : sermonList), byId((s) => s.title), locale),
      localizeList("ministry", ministryList, byId((m) => m.name), locale),
      localizeList("leader", leaderList, byId((l) => l.name), locale),
      localizeList("leaderCategory", categoryList, byId((c) => c.name), locale),
      localizeList("resource", uniqueById([...resourceList, ...bulletinList]), byId((r) => r.title), locale),
      localizeList("slide", slideList, byId((s) => s.title), locale),
      localizeList("popup", popup ? [popup] : [], byId((p) => p.title), locale),
      localizeList("menu", menuItems, { id: (m) => m.id, label: (m) => (m.id === "header" ? "Main menu" : "Footer menu") }, locale),
      localizeList("sitePage", shownSitePages, sitePageDescribe, locale),
      localizeList("page", customPages, byId((p) => p.title), locale),
      localizeItem("settings", siteSettings, { id: () => "site", label: () => "Site tagline" }, locale).then((s) => (s ? [s] : [])),
    ];
    const done = await Promise.all(jobs);
    if (locale === TRANSLATED_LOCALES[0]) items = done.reduce((sum, list) => sum + list.length, 0);
  }

  const audit = prepareAuditLogWrite({
    actor: session,
    action: "translation.backfill",
    targetType: "translation",
    targetName: "All published content",
    metadata: { items },
  });
  await audit.ref.set(audit.data);
  return { items };
}

function uniqueById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => (seen.has(item.id) ? false : (seen.add(item.id), true)));
}

async function loadPublishedCustomPages() {
  const snapshot = await getAdminFirestore().collection(collections.pages).where("status", "==", PUBLISHED).get();
  return snapshot.docs
    .filter((doc) => typeof doc.get("systemKey") !== "string")
    .map((doc) => serializeData({ id: doc.id, ...doc.data() } as { id: string; title: string } & Record<string, unknown>));
}
