import "server-only";

import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { revalidatePath, revalidateTag } from "next/cache";
import { revalidatePublicLayout, revalidatePublicRoute } from "@/lib/publicRevalidate";
import type { AdminSession } from "@/lib/auth";
import { collections } from "@/lib/constants/collections";
import { getAdminFirestore } from "@/lib/firebaseAdmin";
import { hasPermission, type AdminPermission } from "@/lib/permissions";
import { getUnsafeUrlsInDocument, sanitizeDocumentStyles } from "@/lib/pageBuilderSafety";
import { PUBLISHED } from "@/types/shared";
import type { PageBuilderDocument } from "@/types/pageBuilder";
import { getSitePageDef, SITE_PAGES, type SitePageDef } from "@/lib/sitePages/registry";
import { SITE_PAGE_DRAFT_FIELDS, pickDraftFields } from "@/lib/sitePages/draftFields";
import { newPreviewToken } from "@/lib/sitePages/previewToken";
import { validateSitePageForDef, type SitePageErrors } from "@/lib/sitePages/validate";
import type { SitePageBody } from "@/lib/sitePages/types";
import { applyRecordFields, defaultSitePageBody } from "./sitePages";
import { draftRef, revisionsRef } from "./pageDrafts";
import { prepareAuditLogWrite } from "./auditLogs";
import { serializeData, withReadTimeout } from "./utils";

/**
 * Admin side of Pages for the built-in site pages: seeding their records,
 * drafts, preview links, publishing with revision snapshots, and restoring.
 * Every change is written together with its audit-log entry.
 */

export class SitePageError extends Error {
  code: string;
  status: number;
  fieldErrors?: SitePageErrors;
  constructor(code: string, message: string, status = 400, fieldErrors?: SitePageErrors) {
    super(message);
    this.name = "SitePageError";
    this.code = code;
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

type RecordData = Record<string, unknown>;

function requirePermission(actor: AdminSession, permission: AdminPermission) {
  if (!hasPermission(actor, permission)) {
    throw new SitePageError("FORBIDDEN", "You do not have permission to do this.", 403);
  }
}

function pagesCollection() {
  return getAdminFirestore().collection(collections.pages);
}

function asString(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function toIso(v: unknown): string | null {
  if (v && typeof (v as { toDate?: unknown }).toDate === "function") return (v as { toDate: () => Date }).toDate().toISOString();
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "string") return v;
  return null;
}

/** Record id a built-in page gets when it is seeded. */
export function systemRecordId(def: SitePageDef): string {
  return def.adoptRecordId ?? `site-${def.key}`;
}

/** The fields a draft or revision holds, read from a record. */
function liveFieldsOf(data: RecordData): RecordData {
  return pickDraftFields(data, SITE_PAGE_DRAFT_FIELDS);
}

/** The record values for a body (and the About/Beliefs body content). */
function recordFieldsOf(body: SitePageBody, extra: { builderData?: PageBuilderDocument | null; content?: string }): RecordData {
  const out: RecordData = {
    title: body.title,
    seoTitle: body.seoTitle,
    seoDescription: body.seoDescription,
    seoImage: body.seoImage,
    hero: body.hero,
    siteSections: body.siteSections,
  };
  if (extra.builderData !== undefined) out.builderData = extra.builderData;
  if (extra.content !== undefined) out.content = extra.content;
  return out;
}

/** Refreshes the cached public pages a built-in page appears on. */
export function revalidateSitePage(def: SitePageDef) {
  revalidatePath("/admin/pages");
  switch (def.kind) {
    case "global":
      revalidatePublicLayout();
      return;
    case "template":
      switch (def.key) {
        case "event-detail":
          revalidatePublicRoute("/events/[slug]");
          return;
        case "sermon-detail":
          revalidatePublicRoute("/sermons/[slug]");
          return;
        case "ministry-detail":
          revalidatePublicRoute("/ministries/[slug]");
          return;
        case "announcement-detail":
          revalidatePublicRoute("/announcements/[slug]");
          return;
      }
      return;
    case "page":
      if (def.key === "not-found") {
        // The 404 page renders inside any public route.
        revalidatePublicLayout();
        return;
      }
      revalidatePublicRoute(def.route);
      revalidateTag("menus", { expire: 0 });
      return;
  }
}

// ---------------------------------------------------------------------------
// Listing and seeding
// ---------------------------------------------------------------------------

export type AdminPageRow = {
  id: string | null;
  title: string;
  route: string;
  kind: "page" | "template" | "global" | "custom";
  systemKey: string | null;
  status: string;
  hasDraft: boolean;
  canUnpublish: boolean;
  updatedAt: string | null;
  slug: string;
};

const KIND_ORDER: Record<AdminPageRow["kind"], number> = { page: 0, custom: 1, template: 2, global: 3 };

export async function listAdminPages(actor: AdminSession): Promise<AdminPageRow[]> {
  requirePermission(actor, "content:read");
  const snapshot = await withReadTimeout(pagesCollection().get());
  const rows: AdminPageRow[] = [];
  const seenKeys = new Set<string>();
  for (const doc of snapshot.docs) {
    const data = doc.data();
    const def = typeof data.systemKey === "string" ? getSitePageDef(data.systemKey) : undefined;
    if (def) seenKeys.add(def.key);
    rows.push({
      id: doc.id,
      title: asString(data.title) || def?.title || "Untitled page",
      route: def ? def.route : `/${asString(data.slug)}`,
      kind: def ? def.kind : "custom",
      systemKey: def?.key ?? null,
      status: asString(data.status) || "draft",
      hasDraft: data.hasDraft === true,
      canUnpublish: def ? def.canUnpublish : true,
      updatedAt: toIso(data.updatedAt),
      slug: asString(data.slug),
    });
  }
  // Built-in pages whose record has not been created yet still show, with
  // their default content.
  for (const def of SITE_PAGES) {
    if (seenKeys.has(def.key)) continue;
    rows.push({
      id: null,
      title: def.title,
      route: def.route,
      kind: def.kind,
      systemKey: def.key,
      status: "default",
      hasDraft: false,
      canUnpublish: def.canUnpublish,
      updatedAt: null,
      slug: def.slug,
    });
  }
  const order = new Map(SITE_PAGES.map((d, i) => [d.key, i]));
  return rows.sort((a, b) => {
    const k = KIND_ORDER[a.kind] - KIND_ORDER[b.kind];
    if (k !== 0) return k;
    if (a.systemKey && b.systemKey) return (order.get(a.systemKey) ?? 0) - (order.get(b.systemKey) ?? 0);
    return a.title.localeCompare(b.title);
  });
}

/**
 * Creates the Pages record of every built-in page that does not have one
 * yet. Existing records named by `adoptRecordId` (Home, About, Our Beliefs)
 * become those pages' records; what they showed before is kept unchanged and
 * their previous values are saved as a revision. Returns how many records
 * were created or adopted.
 */
export async function ensureSitePages(actor: AdminSession): Promise<number> {
  requirePermission(actor, "content:publish");
  const db = getAdminFirestore();
  const snapshot = await withReadTimeout(pagesCollection().get());
  const byId = new Map(snapshot.docs.map((d) => [d.id, d.data()]));
  const existingKeys = new Set(snapshot.docs.map((d) => d.data().systemKey).filter((k): k is string => typeof k === "string"));

  const batch = db.batch();
  let count = 0;
  for (const def of SITE_PAGES) {
    if (existingKeys.has(def.key)) continue;
    const id = systemRecordId(def);
    const ref = pagesCollection().doc(id);
    const old = byId.get(id);
    const defaults = defaultSitePageBody(def);

    if (old && typeof old.systemKey !== "string") {
      // Adopt the existing record, keeping what the page shows today.
      const oldTitle = asString(old.title);
      const isHome = def.key === "home";
      const title = isHome ? def.title : oldTitle || def.title;
      const previousSlugs = Array.from(
        new Set([...(Array.isArray(old.previousSlugs) ? (old.previousSlugs as string[]) : []), ...(def.previousSlugs ?? []), ...(asString(old.slug) && old.slug !== def.slug ? [asString(old.slug)] : [])]),
      );
      batch.set(revisionsRef(id).doc(), {
        action: "adopt",
        fields: old,
        status: old.status ?? null,
        createdAt: FieldValue.serverTimestamp(),
        createdBy: actor.uid,
        note: "Values before this record became a built-in page.",
      });
      batch.set(
        ref,
        {
          systemKey: def.key,
          route: def.route,
          slug: def.slug,
          previousSlugs,
          title,
          seoTitle: isHome ? def.seoTitle : asString(old.seoTitle),
          seoDescription: isHome ? def.seoDescription : asString(old.seoDescription) || def.seoDescription,
          seoImage: asString(old.seoImage),
          hero: def.hero ? { ...defaults.hero, title: isHome ? defaults.hero.title : oldTitle || defaults.hero.title } : null,
          siteSections: defaults.siteSections,
          hasDraft: false,
          updatedAt: FieldValue.serverTimestamp(),
          updatedBy: actor.uid,
        },
        { merge: true },
      );
      const audit = prepareAuditLogWrite({ actor, action: "update", targetType: "pages", targetId: id, targetName: title, metadata: { seeded: "adopted", systemKey: def.key } });
      batch.set(audit.ref, audit.data);
      count++;
      continue;
    }
    if (old) continue; // id taken by another built-in record; leave it alone

    batch.set(ref, {
      systemKey: def.key,
      route: def.route,
      slug: def.slug,
      previousSlugs: def.previousSlugs ?? [],
      title: defaults.title,
      content: "",
      seoTitle: defaults.seoTitle,
      seoDescription: defaults.seoDescription,
      seoImage: "",
      hero: def.hero ? defaults.hero : null,
      siteSections: defaults.siteSections,
      status: PUBLISHED,
      publishedAt: FieldValue.serverTimestamp(),
      hasDraft: false,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      createdBy: actor.uid,
      updatedBy: actor.uid,
    });
    const audit = prepareAuditLogWrite({ actor, action: "create", targetType: "pages", targetId: id, targetName: defaults.title, metadata: { seeded: "created", systemKey: def.key } });
    batch.set(audit.ref, audit.data);
    count++;
  }
  if (count > 0) {
    await batch.commit();
    revalidatePath("/admin/pages");
  }
  return count;
}

// ---------------------------------------------------------------------------
// Editor data
// ---------------------------------------------------------------------------

export type SitePageEditorData = {
  id: string;
  defKey: string;
  status: string;
  live: { body: SitePageBody; builderData: PageBuilderDocument | null; content: string };
  draft: { body: SitePageBody; builderData: PageBuilderDocument | null; content: string; updatedAt: string | null } | null;
  previewLink: { expiresAt: string | null } | null;
  revisions: { id: string; action: string; createdAt: string | null; createdBy: string | null; title: string }[];
  updatedAt: string | null;
  slug: string;
};

async function loadSystemRecord(id: string): Promise<{ id: string; data: RecordData; def: SitePageDef }> {
  const snapshot = await withReadTimeout(pagesCollection().doc(id).get());
  const data = snapshot.data();
  if (!snapshot.exists || !data) throw new SitePageError("NOT_FOUND", "This page could not be found.", 404);
  const def = typeof data.systemKey === "string" ? getSitePageDef(data.systemKey) : undefined;
  if (!def) throw new SitePageError("NOT_SYSTEM_PAGE", "This is not a built-in page.", 400);
  return { id: snapshot.id, data, def };
}

function bodyFrom(def: SitePageDef, fields: RecordData) {
  return {
    body: applyRecordFields(def, defaultSitePageBody(def), fields),
    builderData: (fields.builderData as PageBuilderDocument | undefined) ?? null,
    content: asString(fields.content),
  };
}

function plain<T>(value: T): T {
  return JSON.parse(JSON.stringify(serializeData(value as Record<string, unknown>))) as T;
}

export async function getSitePageEditorData(id: string, actor: AdminSession): Promise<SitePageEditorData> {
  requirePermission(actor, "content:read");
  const { data, def } = await loadSystemRecord(id);
  const [draftSnap, revisionSnap] = await Promise.all([
    withReadTimeout(draftRef(id).get()),
    withReadTimeout(revisionsRef(id).orderBy("createdAt", "desc").limit(20).get()),
  ]);
  const draftData = draftSnap.data();
  const draftFields = draftData?.fields && typeof draftData.fields === "object" ? (draftData.fields as RecordData) : null;
  const token = draftData?.previewToken as { expiresAt?: unknown } | undefined;
  const expiresAt = token ? toIso(token.expiresAt) : null;
  return plain({
    id,
    defKey: def.key,
    status: asString(data.status),
    live: bodyFrom(def, data),
    draft: draftFields ? { ...bodyFrom(def, { ...liveFieldsOf(data), ...draftFields }), updatedAt: toIso(draftData?.updatedAt) } : null,
    previewLink: token && expiresAt && Date.parse(expiresAt) > Date.now() ? { expiresAt } : null,
    revisions: revisionSnap.docs.map((d) => {
      const r = d.data();
      const fields = (r.fields ?? {}) as RecordData;
      return { id: d.id, action: asString(r.action), createdAt: toIso(r.createdAt), createdBy: asString(r.createdBy) || null, title: asString(fields.title) };
    }),
    updatedAt: toIso(data.updatedAt),
    slug: asString(data.slug),
  });
}

// ---------------------------------------------------------------------------
// Drafts
// ---------------------------------------------------------------------------

export type SitePageDraftInput = {
  body?: unknown;
  builderData?: unknown;
  content?: unknown;
};

function checkBuilderData(value: unknown): PageBuilderDocument {
  const doc = value as PageBuilderDocument;
  if (!doc || typeof doc !== "object" || !Array.isArray(doc.sections)) {
    throw new SitePageError("VALIDATION_ERROR", "The page layout could not be read.", 400);
  }
  const unsafe = getUnsafeUrlsInDocument(doc.sections);
  if (unsafe.length > 0) {
    throw new SitePageError("VALIDATION_ERROR", `Remove these unsafe links first: ${unsafe.join(", ")}`, 400);
  }
  return JSON.parse(JSON.stringify({ ...doc, sections: sanitizeDocumentStyles(doc.sections) }));
}

function checkContent(value: unknown): string {
  if (typeof value !== "string") throw new SitePageError("VALIDATION_ERROR", "The page text could not be read.", 400);
  if (value.length > 100_000) throw new SitePageError("VALIDATION_ERROR", "The page text is too long.", 400, { content: "Shorten the text." });
  return value;
}

/** Validates draft input and returns the complete set of draft fields. */
async function draftFieldsFor(id: string, data: RecordData, def: SitePageDef, input: SitePageDraftInput): Promise<RecordData> {
  const existing = (await withReadTimeout(draftRef(id).get())).data();
  const base: RecordData = { ...liveFieldsOf(data), ...((existing?.fields as RecordData | undefined) ?? {}) };
  const next: RecordData = { ...base };
  if (input.body !== undefined) {
    const result = validateSitePageForDef(def, input.body);
    if (!result.ok) throw new SitePageError("VALIDATION_ERROR", "Some fields need attention before this can be saved.", 400, result.errors);
    Object.assign(next, recordFieldsOf(result.body, {}));
  }
  if (input.builderData !== undefined) next.builderData = checkBuilderData(input.builderData);
  if (input.content !== undefined) next.content = checkContent(input.content);
  return next;
}

export async function saveSitePageDraft(id: string, input: SitePageDraftInput, actor: AdminSession): Promise<void> {
  requirePermission(actor, "content:update");
  const { data, def } = await loadSystemRecord(id);
  const fields = await draftFieldsFor(id, data, def, input);
  const db = getAdminFirestore();
  const batch = db.batch();
  batch.set(
    draftRef(id),
    { fields, updatedAt: FieldValue.serverTimestamp(), updatedBy: actor.uid },
    { mergeFields: ["fields", "updatedAt", "updatedBy"] },
  );
  batch.update(pagesCollection().doc(id), { hasDraft: true });
  const audit = prepareAuditLogWrite({ actor, action: "update", targetType: "pages", targetId: id, targetName: asString(fields.title), metadata: { draft: "saved" } });
  batch.set(audit.ref, audit.data);
  await batch.commit();
  revalidatePath("/admin/pages");
}

export async function discardSitePageDraft(id: string, actor: AdminSession): Promise<void> {
  requirePermission(actor, "content:update");
  const { data } = await loadSystemRecord(id);
  const db = getAdminFirestore();
  const batch = db.batch();
  batch.set(draftRef(id), { fields: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp(), updatedBy: actor.uid }, { merge: true });
  batch.update(pagesCollection().doc(id), { hasDraft: false });
  const audit = prepareAuditLogWrite({ actor, action: "update", targetType: "pages", targetId: id, targetName: asString(data.title), metadata: { draft: "discarded" } });
  batch.set(audit.ref, audit.data);
  await batch.commit();
  revalidatePath("/admin/pages");
}

// ---------------------------------------------------------------------------
// Publishing
// ---------------------------------------------------------------------------

/**
 * Publishes the page's draft (or `input`, saved as the draft first). The
 * live values it replaces are kept as a revision so they can be restored.
 */
export async function publishSitePage(id: string, actor: AdminSession, input?: SitePageDraftInput): Promise<void> {
  requirePermission(actor, "content:publish");
  const { data, def } = await loadSystemRecord(id);
  const existingDraft = (await withReadTimeout(draftRef(id).get())).data();
  const hasStoredDraft = !!(existingDraft?.fields && typeof existingDraft.fields === "object");
  const hasInput = !!input && (input.body !== undefined || input.builderData !== undefined || input.content !== undefined);
  let fields: RecordData | null = null;
  if (hasInput) fields = await draftFieldsFor(id, data, def, input!);
  else if (hasStoredDraft) {
    // Re-check a stored draft before it goes live.
    const merged = { ...liveFieldsOf(data), ...(existingDraft!.fields as RecordData) };
    const result = validateSitePageForDef(def, applyRecordFields(def, defaultSitePageBody(def), merged));
    if (!result.ok) throw new SitePageError("VALIDATION_ERROR", "Some fields need attention before this can be published.", 400, result.errors);
    fields = { ...merged, ...recordFieldsOf(result.body, {}) };
  }
  if (!fields && data.status === PUBLISHED) {
    throw new SitePageError("NO_CHANGES", "There are no unpublished changes to publish.", 400);
  }

  const db = getAdminFirestore();
  const batch = db.batch();
  batch.set(revisionsRef(id).doc(), {
    action: "publish",
    fields: liveFieldsOf(data),
    status: data.status ?? null,
    createdAt: FieldValue.serverTimestamp(),
    createdBy: actor.uid,
  });
  batch.set(
    pagesCollection().doc(id),
    {
      ...(fields ?? {}),
      status: PUBLISHED,
      publishedAt: data.status === PUBLISHED ? data.publishedAt ?? FieldValue.serverTimestamp() : FieldValue.serverTimestamp(),
      hasDraft: false,
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: actor.uid,
    },
    { merge: true },
  );
  if (existingDraft) batch.set(draftRef(id), { fields: FieldValue.delete() }, { merge: true });
  const audit = prepareAuditLogWrite({
    actor,
    action: "publish",
    targetType: "pages",
    targetId: id,
    targetName: asString(fields?.title ?? data.title),
    metadata: { systemKey: def.key, changedFields: fields ? Object.keys(fields).sort() : [] },
  });
  batch.set(audit.ref, audit.data);
  await batch.commit();
  revalidateSitePage(def);
}

/** Takes a page offline. Visitors get the "page not found" page at its route. */
export async function unpublishSitePage(id: string, confirmTitle: string, actor: AdminSession): Promise<void> {
  requirePermission(actor, "content:publish");
  const { data, def } = await loadSystemRecord(id);
  if (!def.canUnpublish) {
    throw new SitePageError("CANNOT_UNPUBLISH", "The site cannot work without this page, so it cannot be unpublished.", 400);
  }
  if (confirmTitle.trim() !== asString(data.title).trim()) {
    throw new SitePageError("CONFIRMATION_REQUIRED", `Type the page title exactly to take ${def.route} offline.`, 400, { confirmTitle: "Type the page title exactly." });
  }
  const db = getAdminFirestore();
  const batch = db.batch();
  batch.set(pagesCollection().doc(id), { status: "draft", publishedAt: null, updatedAt: FieldValue.serverTimestamp(), updatedBy: actor.uid }, { merge: true });
  const audit = prepareAuditLogWrite({ actor, action: "unpublish", targetType: "pages", targetId: id, targetName: asString(data.title), metadata: { systemKey: def.key, route: def.route } });
  batch.set(audit.ref, audit.data);
  await batch.commit();
  revalidateSitePage(def);
}

/** Loads a revision into the draft, to be checked and published. */
export async function restoreSitePageRevision(id: string, revisionId: string, actor: AdminSession): Promise<void> {
  requirePermission(actor, "content:update");
  const { data, def } = await loadSystemRecord(id);
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(revisionId)) throw new SitePageError("NOT_FOUND", "That version could not be found.", 404);
  const revision = (await withReadTimeout(revisionsRef(id).doc(revisionId).get())).data();
  if (!revision) throw new SitePageError("NOT_FOUND", "That version could not be found.", 404);
  const revFields = (revision.fields ?? {}) as RecordData;
  // Normalise against the page's current definition (an adopted record's
  // old values carry no sections, so its sections come from the defaults).
  const body = applyRecordFields(def, defaultSitePageBody(def), { ...liveFieldsOf(data), ...pickDraftFields(revFields, SITE_PAGE_DRAFT_FIELDS) });
  const fields: RecordData = {
    ...liveFieldsOf(data),
    ...recordFieldsOf(body, {}),
    ...(revFields.builderData !== undefined ? { builderData: revFields.builderData } : {}),
    ...(typeof revFields.content === "string" ? { content: revFields.content } : {}),
  };
  const db = getAdminFirestore();
  const batch = db.batch();
  batch.set(draftRef(id), { fields, updatedAt: FieldValue.serverTimestamp(), updatedBy: actor.uid }, { mergeFields: ["fields", "updatedAt", "updatedBy"] });
  batch.update(pagesCollection().doc(id), { hasDraft: true });
  const audit = prepareAuditLogWrite({ actor, action: "update", targetType: "pages", targetId: id, targetName: asString(data.title), metadata: { draft: "restored", revisionId } });
  batch.set(audit.ref, audit.data);
  await batch.commit();
  revalidatePath("/admin/pages");
}

// ---------------------------------------------------------------------------
// Preview links (built-in and custom pages)
// ---------------------------------------------------------------------------

async function requirePageExists(id: string): Promise<RecordData> {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) throw new SitePageError("NOT_FOUND", "This page could not be found.", 404);
  const snapshot = await withReadTimeout(pagesCollection().doc(id).get());
  const data = snapshot.data();
  if (!snapshot.exists || !data) throw new SitePageError("NOT_FOUND", "This page could not be found.", 404);
  return data;
}

/**
 * Creates a shareable preview link (replacing any earlier one). The token is
 * returned once; only its hash is stored.
 */
export async function createPagePreviewLink(id: string, actor: AdminSession): Promise<{ path: string; expiresAt: string }> {
  requirePermission(actor, "content:update");
  const data = await requirePageExists(id);
  const { token, hash, expiresAt } = newPreviewToken();
  const db = getAdminFirestore();
  const batch = db.batch();
  batch.set(draftRef(id), { previewToken: { hash, expiresAt: Timestamp.fromDate(expiresAt), createdBy: actor.uid } }, { merge: true });
  const audit = prepareAuditLogWrite({ actor, action: "update", targetType: "pages", targetId: id, targetName: asString(data.title), metadata: { previewLink: "created", expiresAt: expiresAt.toISOString() } });
  batch.set(audit.ref, audit.data);
  await batch.commit();
  return { path: `/api/page-preview?page=${encodeURIComponent(id)}&token=${token}`, expiresAt: expiresAt.toISOString() };
}

export async function revokePagePreviewLink(id: string, actor: AdminSession): Promise<void> {
  requirePermission(actor, "content:update");
  const data = await requirePageExists(id);
  const db = getAdminFirestore();
  const batch = db.batch();
  batch.set(draftRef(id), { previewToken: FieldValue.delete() }, { merge: true });
  const audit = prepareAuditLogWrite({ actor, action: "update", targetType: "pages", targetId: id, targetName: asString(data.title), metadata: { previewLink: "revoked" } });
  batch.set(audit.ref, audit.data);
  await batch.commit();
}

// ---------------------------------------------------------------------------
// Custom pages (page builder): drafts of published pages
// ---------------------------------------------------------------------------

async function loadCustomRecord(id: string): Promise<RecordData> {
  const data = await requirePageExists(id);
  if (typeof data.systemKey === "string") throw new SitePageError("SYSTEM_PAGE", "This is a built-in page.", 400);
  return data;
}

export type CustomPageDraftState = {
  fields: RecordData | null;
  updatedAt: string | null;
  previewLink: { expiresAt: string | null } | null;
};

export async function getCustomPageDraft(id: string, actor: AdminSession): Promise<CustomPageDraftState> {
  requirePermission(actor, "content:read");
  await loadCustomRecord(id);
  const data = (await withReadTimeout(draftRef(id).get())).data();
  const fields = data?.fields && typeof data.fields === "object" ? (data.fields as RecordData) : null;
  const token = data?.previewToken as { expiresAt?: unknown } | undefined;
  const expiresAt = token ? toIso(token.expiresAt) : null;
  return plain({
    fields,
    updatedAt: toIso(data?.updatedAt),
    previewLink: token && expiresAt && Date.parse(expiresAt) > Date.now() ? { expiresAt } : null,
  });
}

/**
 * Saves changes to a published custom page without changing the live page.
 * (Unpublished pages are saved directly; they are not public yet.)
 */
export async function saveCustomPageDraft(id: string, input: unknown, actor: AdminSession): Promise<void> {
  requirePermission(actor, "content:update");
  const data = await loadCustomRecord(id);
  const { validatePageFields } = await import("./adminCms");
  let fields: RecordData;
  try {
    fields = validatePageFields(input);
  } catch (error) {
    const e = error as { message?: string; fieldErrors?: Record<string, string[]> };
    const fieldErrors = e.fieldErrors ? Object.fromEntries(Object.entries(e.fieldErrors).map(([k, v]) => [k, v.join(" ")])) : undefined;
    throw new SitePageError("VALIDATION_ERROR", e.message || "Some fields need attention.", 400, fieldErrors);
  }
  if (fields.builderData !== undefined) fields.builderData = checkBuilderData(fields.builderData);
  const db = getAdminFirestore();
  const batch = db.batch();
  batch.set(draftRef(id), { fields, updatedAt: FieldValue.serverTimestamp(), updatedBy: actor.uid }, { mergeFields: ["fields", "updatedAt", "updatedBy"] });
  batch.update(pagesCollection().doc(id), { hasDraft: true });
  const audit = prepareAuditLogWrite({ actor, action: "update", targetType: "pages", targetId: id, targetName: asString(fields.title ?? data.title), metadata: { draft: "saved" } });
  batch.set(audit.ref, audit.data);
  await batch.commit();
  revalidatePath("/admin/pages");
}

export async function discardCustomPageDraft(id: string, actor: AdminSession): Promise<void> {
  requirePermission(actor, "content:update");
  const data = await loadCustomRecord(id);
  const db = getAdminFirestore();
  const batch = db.batch();
  batch.set(draftRef(id), { fields: FieldValue.delete() }, { merge: true });
  batch.update(pagesCollection().doc(id), { hasDraft: false });
  const audit = prepareAuditLogWrite({ actor, action: "update", targetType: "pages", targetId: id, targetName: asString(data.title), metadata: { draft: "discarded" } });
  batch.set(audit.ref, audit.data);
  await batch.commit();
  revalidatePath("/admin/pages");
}
