import "server-only";

import { cache } from "react";
import { getAdminFirestore } from "@/lib/firebaseAdmin";
import { collections } from "@/lib/constants/collections";
import { PUBLISHED } from "@/types/shared";
import { requireSitePageDef, type SitePageDef } from "@/lib/sitePages/registry";
import { SECTION_TYPES } from "@/lib/sitePages/sectionTypes";
import type { SiteHero, SitePageBody, SiteSection } from "@/lib/sitePages/types";
import { readPreviewDraft } from "./pageDrafts";
import type { PageBuilderDocument } from "@/types/pageBuilder";
import { logDataFallback, withReadTimeout } from "./utils";
import { localizeItem } from "@/lib/translation/localize";

export type LoadedSitePage = {
  def: SitePageDef;
  body: SitePageBody;
  /** Page-builder content (About) or HTML content (Our Beliefs). */
  builderData: PageBuilderDocument | null;
  content: string;
  recordId: string | null;
  /** False when the record exists but is unpublished (the route should 404). */
  published: boolean;
  /** True when draft content is being shown through a preview link. */
  isPreview: boolean;
  updatedAt: string | null;
};

type RecordData = Record<string, unknown>;

function asString(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function toIso(v: unknown): string | null {
  if (v && typeof (v as { toDate?: unknown }).toDate === "function") return (v as { toDate: () => Date }).toDate().toISOString();
  if (typeof v === "string") return v;
  return null;
}

export function defaultSitePageBody(def: SitePageDef): SitePageBody {
  return {
    title: def.title,
    seoTitle: def.seoTitle,
    seoDescription: def.seoDescription,
    seoImage: "",
    hero: def.hero ? { ...def.hero } : { title: "", subtitle: "", imageUrl: "", imageAlt: "" },
    siteSections: structuredClone(def.sections),
  };
}

/**
 * Stored sections, with anything the site cannot render dropped and any
 * built-in section that went missing restored from the defaults.
 */
export function normalizeSections(def: SitePageDef, stored: unknown): SiteSection[] {
  if (!Array.isArray(stored)) return structuredClone(def.sections);
  const sections = (stored as SiteSection[]).filter(
    (s) => s && typeof s.id === "string" && typeof s.type === "string" && SECTION_TYPES[s.type] && s.fields && typeof s.fields === "object",
  );
  const ids = new Set(sections.map((s) => s.id));
  for (const builtIn of def.sections) {
    if (!ids.has(builtIn.id)) sections.push(structuredClone(builtIn));
  }
  if (def.pinnedFirst) {
    const i = sections.findIndex((s) => s.id === def.pinnedFirst);
    if (i > 0) sections.unshift(...sections.splice(i, 1));
  }
  // A required section can never be hidden.
  return sections.map((s) => (def.requiredSections.includes(s.id) && s.hidden ? { ...s, hidden: false } : s));
}

function heroFrom(value: unknown, fallback: SiteHero): SiteHero {
  if (!value || typeof value !== "object") return fallback;
  const v = value as Record<string, unknown>;
  return {
    title: asString(v.title),
    subtitle: asString(v.subtitle),
    imageUrl: asString(v.imageUrl),
    imageAlt: asString(v.imageAlt),
  };
}

/** Applies stored record fields (live or draft) over a body. */
export function applyRecordFields(def: SitePageDef, base: SitePageBody, data: RecordData): SitePageBody {
  return {
    title: typeof data.title === "string" ? data.title : base.title,
    seoTitle: typeof data.seoTitle === "string" ? data.seoTitle : base.seoTitle,
    seoDescription: typeof data.seoDescription === "string" ? data.seoDescription : base.seoDescription,
    seoImage: typeof data.seoImage === "string" ? data.seoImage : base.seoImage,
    hero: data.hero !== undefined ? heroFrom(data.hero, base.hero) : base.hero,
    siteSections: data.siteSections !== undefined ? normalizeSections(def, data.siteSections) : base.siteSections,
  };
}

async function findRecord(def: SitePageDef): Promise<{ id: string; data: RecordData } | null> {
  const db = getAdminFirestore();
  const bySystemKey = await withReadTimeout(
    db.collection(collections.pages).where("systemKey", "==", def.key).limit(1).get(),
  );
  if (!bySystemKey.empty) {
    const doc = bySystemKey.docs[0];
    return { id: doc.id, data: doc.data() };
  }
  return null;
}

/**
 * Before About and Our Beliefs are converted to site pages, their existing
 * records already drive the hero title, SEO and body. Read them the same way.
 */
async function findLegacyRecord(def: SitePageDef): Promise<RecordData | null> {
  if (!def.adoptRecordId || def.key === "home") return null;
  const db = getAdminFirestore();
  const snapshot = await withReadTimeout(
    db.collection(collections.pages).where("slug", "==", def.slug).where("status", "==", PUBLISHED).limit(1).get(),
  );
  if (snapshot.empty) return null;
  const data = snapshot.docs[0].data();
  return data.systemKey ? null : data;
}

async function loadSitePage(key: string): Promise<LoadedSitePage> {
  const def = requireSitePageDef(key);
  const defaults = defaultSitePageBody(def);
  try {
    const record = await findRecord(def);
    if (!record) {
      const legacy = await findLegacyRecord(def);
      if (!legacy) {
        return { def, body: defaults, builderData: null, content: "", recordId: null, published: true, isPreview: false, updatedAt: null };
      }
      const title = asString(legacy.title) || defaults.title;
      return {
        def,
        body: {
          ...defaults,
          title,
          seoTitle: asString(legacy.seoTitle) || title,
          seoDescription: asString(legacy.seoDescription) || defaults.seoDescription,
          hero: { ...defaults.hero, title },
        },
        builderData: (legacy.builderData as PageBuilderDocument | undefined) ?? null,
        content: asString(legacy.content),
        recordId: null,
        published: true,
        isPreview: false,
        updatedAt: toIso(legacy.updatedAt),
      };
    }

    const { id, data } = record;
    let body = applyRecordFields(def, defaults, data);
    let builderData = (data.builderData as PageBuilderDocument | undefined) ?? null;
    let content = asString(data.content);
    const preview = await readPreviewDraft(id);
    const isPreview = preview !== null;
    if (preview) {
      const draft = preview.fields;
      body = applyRecordFields(def, body, draft);
      if (draft.builderData !== undefined) builderData = draft.builderData as PageBuilderDocument;
      if (typeof draft.content === "string") content = draft.content;
    }
    return {
      def,
      body,
      builderData: builderData ? JSON.parse(JSON.stringify(builderData)) : null,
      content,
      recordId: id,
      published: data.status === PUBLISHED || isPreview,
      isPreview,
      updatedAt: toIso(data.updatedAt),
    };
  } catch (error) {
    logDataFallback(`getSitePage(${key})`, error);
    return { def, body: defaults, builderData: null, content: "", recordId: null, published: true, isPreview: false, updatedAt: null };
  }
}

/**
 * A built-in page's content in the page's language. Previews show the
 * English draft: only published wording is sent for translation.
 */
async function loadLocalizedSitePage(key: string): Promise<LoadedSitePage> {
  const page = await loadSitePage(key);
  if (page.isPreview) return page;
  const localized = await localizeItem("sitePage", page, {
    id: (p) => p.def.key,
    label: (p) => p.def.title,
    source: (p) => ({ ...p.body, content: p.content, builderData: p.builderData }),
    replace: (p, source) => {
      const { content, builderData, ...body } = source as SitePageBody & { content: string; builderData: PageBuilderDocument | null };
      return { ...p, body, content, builderData };
    },
  });
  return localized ?? page;
}

/** A built-in page's content, deduplicated per request (layout, page and metadata share it). */
export const getSitePage = cache(loadLocalizedSitePage);

/** The section with this id, or the default one if the record lost it. */
export function sectionById(page: LoadedSitePage, id: string): SiteSection {
  return page.body.siteSections.find((s) => s.id === id) ?? page.def.sections.find((s) => s.id === id)!;
}
