import "server-only";

import { FieldValue } from "firebase-admin/firestore";
import type { DocumentData, Query } from "firebase-admin/firestore";
import { z } from "zod";
import type { AdminSession } from "@/lib/auth";
import { collections } from "@/lib/constants/collections";
import { getAdminFirestore } from "@/lib/firebaseAdmin";
import {
  hasPermission,
  type AdminPermission,
} from "@/lib/permissions";
import {
  announcementSchema,
  eventSchema,
  homepageSlideSchema,
  leaderSchema,
  leaderCategorySchema,
  ministrySchema,
  pageSchema,
  popupSchema,
  resourceSchema,
  sermonSchema,
  siteSettingSchema,
  safeParsePartialUpdate,
} from "@/lib/validators";
import { PUBLISHED } from "@/types/shared";
import type { SiteSettingDoc } from "@/types/settings";
import { normalizeAnnouncement } from "@/lib/announcements";
import { endScheduleChanged, isEndActionModule } from "@/lib/endActionRules";
import { isCriticalSiteSetting } from "@/lib/siteSettingsPermissions";
import { prepareAuditLogWrite } from "./auditLogs";
import { RESERVED_PAGE_SLUGS } from "@/lib/sitePages/registry";
import { CUSTOM_PAGE_DRAFT_FIELDS, pickDraftFields } from "@/lib/sitePages/draftFields";
import { draftRef, revisionsRef } from "./pageDrafts";
import { serializeData, type Serialized, withReadTimeout } from "./utils";

export const CMS_MODULES = [
  "homepageSlides",
  "sermons",
  "events",
  "ministries",
  "leaders",
  "leaderCategories",
  "announcements",
  "resources",
  "pages",
  "popups",
  "siteSettings",
] as const;

export type CmsModule = (typeof CMS_MODULES)[number];

export type CmsAction =
  | "read"
  | "create"
  | "update"
  | "publish"
  | "archive"
  | "delete";

type ModuleKind = "content" | "settings";
type LifecycleKind = "status" | "active" | "none";

type ModuleConfig = {
  collection: string;
  schema: z.ZodTypeAny;
  kind: ModuleKind;
  lifecycle: LifecycleKind;
  dateFields?: readonly string[];
  defaultOrderBy?: readonly [field: string, direction: "asc" | "desc"][];
};

const moduleConfigs = {
  homepageSlides: {
    collection: collections.homepageSlides,
    schema: homepageSlideSchema,
    kind: "content",
    lifecycle: "status",
    defaultOrderBy: [["sortOrder", "asc"]],
  },
  sermons: {
    collection: collections.sermons,
    schema: sermonSchema,
    kind: "content",
    lifecycle: "status",
    dateFields: ["sermonDate"],
    defaultOrderBy: [["sermonDate", "desc"]],
  },
  events: {
    collection: collections.events,
    schema: eventSchema,
    kind: "content",
    lifecycle: "status",
    dateFields: ["startDateTime", "endDateTime"],
    defaultOrderBy: [["startDateTime", "desc"]],
  },
  ministries: {
    collection: collections.ministries,
    schema: ministrySchema,
    kind: "content",
    lifecycle: "status",
    defaultOrderBy: [["sortOrder", "asc"]],
  },
  leaders: {
    collection: collections.leaders,
    schema: leaderSchema,
    kind: "content",
    lifecycle: "active",
    defaultOrderBy: [["sortOrder", "asc"]],
  },
  leaderCategories: {
    collection: collections.leaderCategories,
    schema: leaderCategorySchema,
    kind: "content",
    lifecycle: "none",
    defaultOrderBy: [["sortOrder", "asc"]],
  },
  announcements: {
    collection: collections.announcements,
    schema: announcementSchema,
    kind: "content",
    lifecycle: "status",
    dateFields: ["startDate", "endDate"],
    defaultOrderBy: [["startDate", "desc"]],
  },
  resources: {
    collection: collections.resources,
    schema: resourceSchema,
    kind: "content",
    lifecycle: "status",
    defaultOrderBy: [["createdAt", "desc"]],
  },
  pages: {
    collection: collections.pages,
    schema: pageSchema,
    kind: "content",
    lifecycle: "status",
    defaultOrderBy: [["updatedAt", "desc"]],
  },
  popups: {
    collection: collections.popups,
    schema: popupSchema,
    kind: "content",
    lifecycle: "status",
    dateFields: ["startTime", "endTime"],
    defaultOrderBy: [["updatedAt", "desc"]],
  },
  siteSettings: {
    collection: collections.siteSettings,
    schema: siteSettingSchema,
    kind: "settings",
    lifecycle: "none",
    defaultOrderBy: [["key", "asc"]],
  },
} as const satisfies Record<CmsModule, ModuleConfig>;

export type CmsDocument = Serialized<Record<string, unknown>>;

export class CmsAdminError extends Error {
  code: string;
  status: number;
  fieldErrors?: Record<string, string[]>;

  constructor(
    code: string,
    message: string,
    status = 400,
    fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "CmsAdminError";
    this.code = code;
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export function isCmsModule(module: string): module is CmsModule {
  return (CMS_MODULES as readonly string[]).includes(module);
}

function getConfig(module: CmsModule): ModuleConfig {
  return moduleConfigs[module];
}

function requiredPermission(config: ModuleConfig, action: CmsAction): AdminPermission {
  if (config.kind === "settings") {
    return action === "read" ? "settings:manage" : "settings:manage";
  }

  switch (action) {
    case "read":
      return "content:read";
    case "create":
      return "content:create";
    case "update":
      return "content:update";
    case "publish":
      return "content:publish";
    case "archive":
    case "delete":
      return "content:delete";
  }
}

function assertActorPermission(
  actor: AdminSession,
  config: ModuleConfig,
  action: CmsAction,
): void {
  const permission = requiredPermission(config, action);

  if (!hasPermission(actor, permission)) {
    throw new CmsAdminError(
      "FORBIDDEN",
      "You do not have permission to perform this CMS action.",
      403,
    );
  }
}

function assertCriticalSettingPermission(
  actor: AdminSession,
  setting: Record<string, unknown>,
): void {
  if (
    isCriticalSiteSetting(setting) &&
    !hasPermission(actor, "settings:critical:manage")
  ) {
    throw new CmsAdminError(
      "FORBIDDEN",
      "Only a Super Admin can change security-sensitive settings.",
      403,
    );
  }
}

function normalizeSiteSettingSecurity(
  setting: Record<string, unknown>,
): Record<string, unknown> {
  return {
    ...setting,
    critical: isCriticalSiteSetting(setting),
  };
}

function normalizeId(id: string): string {
  const trimmed = id.trim();

  if (!trimmed || trimmed.length > 200 || /[/?#[\]]/.test(trimmed)) {
    throw new CmsAdminError("INVALID_ID", "Document id is invalid.", 400);
  }

  return trimmed;
}

function parseDateValue(value: unknown, field: string): Date {
  if (value instanceof Date) {
    return value;
  }

  // Handle Firestore Timestamp objects gracefully
  if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate();
  }

  if (typeof value === "string") {
    const parsed = new Date(value);

    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  throw new CmsAdminError(
    "VALIDATION_ERROR",
    `${field} must be a valid date.`,
    400,
    { [field]: ["Must be a valid date."] },
  );
}

function normalizeDateFields(
  data: Record<string, unknown>,
  dateFields: readonly string[] | undefined,
): Record<string, unknown> {
  const next = { ...data };

  for (const field of dateFields ?? []) {
    if (typeof next[field] !== "undefined" && next[field] !== null) {
      next[field] = parseDateValue(next[field], field);
    }
  }

  return next;
}

function cleanFieldErrors(
  fieldErrors: Record<string, string[] | undefined>,
): Record<string, string[]> {
  return Object.fromEntries(
    Object.entries(fieldErrors).filter((entry): entry is [string, string[]] =>
      Array.isArray(entry[1]),
    ),
  );
}

function validateFullData(
  config: ModuleConfig,
  input: unknown,
): Record<string, unknown> {
  const normalizedInput =
    typeof input === "object" && input !== null
      ? normalizeDateFields(input as Record<string, unknown>, config.dateFields)
      : input;

  const parsed = config.schema.safeParse(normalizedInput);

  if (!parsed.success) {
    console.error(`[CMS Validation Error] full validation failed for module: ${config.collection}`, {
      input: normalizedInput,
      errors: z.flattenError(parsed.error).fieldErrors
    });
    throw new CmsAdminError(
      "VALIDATION_ERROR",
      "Some fields need attention before this form can be saved.",
      400,
      cleanFieldErrors(z.flattenError(parsed.error).fieldErrors),
    );
  }

  return parsed.data as Record<string, unknown>;
}

function validatePartialData(
  config: ModuleConfig,
  input: unknown,
): Record<string, unknown> {
  const normalizedInput =
    typeof input === "object" && input !== null
      ? normalizeDateFields(input as Record<string, unknown>, config.dateFields)
      : input;

  const parsed = safeParsePartialUpdate(config.schema, normalizedInput);

  if (!parsed.success) {
    console.error(`[CMS Validation Error] partial validation failed for module: ${config.collection}`, {
      input: normalizedInput,
      errors: z.flattenError(parsed.error).fieldErrors
    });
    throw new CmsAdminError(
      "VALIDATION_ERROR",
      "Some fields need attention before this form can be saved.",
      400,
      cleanFieldErrors(z.flattenError(parsed.error).fieldErrors),
    );
  }

  return parsed.data as Record<string, unknown>;
}

function patchFromMergedData(
  patch: Record<string, unknown>,
  merged: Record<string, unknown>,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.keys(patch)
      .filter((key) => Object.prototype.hasOwnProperty.call(merged, key))
      .map((key) => [key, merged[key]]),
  );
}

function requireEditableByEditor(
  actor: AdminSession,
  config: ModuleConfig,
  existing: Record<string, unknown>,
  next: Record<string, unknown>,
): void {
  if (hasPermission(actor, "content:publish")) {
    return;
  }

  if (config.lifecycle !== "status") {
    return;
  }

  if (existing.status !== "draft" || next.status !== "draft") {
    throw new CmsAdminError(
      "FORBIDDEN",
      "Editors can only create or update draft content.",
      403,
    );
  }
}

function requirePublishAllowed(
  actor: AdminSession,
  next: Record<string, unknown>,
): void {
  if (next.status === PUBLISHED && !hasPermission(actor, "content:publish")) {
    throw new CmsAdminError(
      "FORBIDDEN",
      "Publishing content requires publish permission.",
      403,
    );
  }
}

function createdAuditPatch(actor: AdminSession, data: Record<string, unknown>) {
  return {
    ...data,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
    createdBy: actor.uid,
    updatedBy: actor.uid,
  };
}

function updatedAuditPatch(actor: AdminSession, data: Record<string, unknown>) {
  return {
    ...data,
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: actor.uid,
  };
}

function publishAuditPatch(
  config: ModuleConfig,
  existing: Record<string, unknown> | null,
  next: Record<string, unknown>,
): Record<string, unknown> {
  if (config.lifecycle !== "status") {
    return {};
  }

  if (next.status === PUBLISHED && existing?.status !== PUBLISHED) {
    return { publishedAt: FieldValue.serverTimestamp() };
  }

  if (next.status === "draft") {
    return { publishedAt: null };
  }

  return {};
}

function serializeDocument(module: CmsModule, id: string, data: DocumentData): CmsDocument {
  const normalized =
    module === "announcements"
      ? normalizeAnnouncement(data as Record<string, unknown>)
      : (data as Record<string, unknown>);
  return serializeData({ id, ...normalized } as Record<string, unknown>);
}

function auditTargetName(data: Record<string, unknown>): string | null {
  for (const key of ["title", "name", "key", "label", "email"]) {
    const value = data[key];
    if (typeof value === "string" && value.trim()) return value.trim().slice(0, 200);
  }
  return null;
}

function changedFieldMetadata(data: Record<string, unknown>): Record<string, unknown> {
  return { changedFields: Object.keys(data).sort() };
}

async function assertUniqueAnnouncementSlug(
  slug: unknown,
  excludeId?: string,
): Promise<void> {
  if (typeof slug !== "string") return;

  const collection = getAdminFirestore().collection(collections.announcements);
  const [slugMatches, matchingId] = await Promise.all([
    withReadTimeout(collection.where("slug", "==", slug).limit(2).get()),
    withReadTimeout(collection.doc(slug).get()),
  ]);
  const conflict =
    slugMatches.docs.some((doc) => doc.id !== excludeId) ||
    (matchingId.exists && matchingId.id !== excludeId);

  if (conflict) {
    throw new CmsAdminError(
      "DUPLICATE_SLUG",
      "Another announcement already uses this URL slug.",
      409,
      { slug: ["Choose a unique URL slug."] },
    );
  }
}

/**
 * Built-in site pages (records with a systemKey) are edited through their
 * own editor (lib/data/sitePagesAdmin.ts), which keeps their sections,
 * drafts and revisions consistent. The generic actions must not change them.
 */
function assertNotSystemPage(module: CmsModule, data: Record<string, unknown>): void {
  if (module === "pages" && typeof data.systemKey === "string") {
    throw new CmsAdminError(
      "SYSTEM_PAGE",
      "This is a built-in page. Open it from Pages to edit, publish or unpublish it. Built-in pages cannot be deleted.",
      400,
    );
  }
}

/** Custom page slugs must be unique and not belong to a built-in page. */
async function assertUsablePageSlug(slug: unknown, excludeId?: string): Promise<void> {
  if (typeof slug !== "string" || !slug) return;
  if (RESERVED_PAGE_SLUGS.has(slug)) {
    throw new CmsAdminError("RESERVED_SLUG", "This address belongs to a built-in page.", 409, {
      slug: ["Choose another URL slug; this one is used by a built-in page."],
    });
  }
  const matches = await withReadTimeout(
    getAdminFirestore().collection(collections.pages).where("slug", "==", slug).limit(3).get(),
  );
  if (matches.docs.some((doc) => doc.id !== excludeId)) {
    throw new CmsAdminError("DUPLICATE_SLUG", "Another page already uses this URL slug.", 409, {
      slug: ["Choose a unique URL slug."],
    });
  }
}

/**
 * Removing a live custom page takes its address offline, so the editor must
 * type the page title to confirm.
 */
function assertRemovalConfirmed(module: CmsModule, data: Record<string, unknown>, confirmTitle?: string): void {
  if (module !== "pages" || data.status !== PUBLISHED) return;
  const title = typeof data.title === "string" ? data.title.trim() : "";
  if ((confirmTitle ?? "").trim() !== title) {
    const slug = typeof data.slug === "string" ? data.slug : "";
    throw new CmsAdminError(
      "CONFIRMATION_REQUIRED",
      `This page is live at /${slug}. Type its title to confirm removing it.`,
      400,
      { confirmTitle: ["Type the page title exactly."] },
    );
  }
}

/** Validates custom page fields (used for drafts of published pages). */
export function validatePageFields(input: unknown): Record<string, unknown> {
  return pickDraftFields(validatePartialData(getConfig("pages"), input), CUSTOM_PAGE_DRAFT_FIELDS);
}

async function getRawDocument(
  module: CmsModule,
  id: string,
): Promise<{ id: string; data: Record<string, unknown> } | null> {
  const config = getConfig(module);
  const doc = await withReadTimeout(
    getAdminFirestore().collection(config.collection).doc(normalizeId(id)).get(),
  );

  if (!doc.exists) {
    return null;
  }

  return { id: doc.id, data: doc.data() ?? {} };
}

function applyOrdering(query: Query, config: ModuleConfig): Query {
  let nextQuery = query;

  for (const [field, direction] of config.defaultOrderBy ?? []) {
    nextQuery = nextQuery.orderBy(field, direction);
  }

  return nextQuery;
}

export async function listCmsDocuments(
  module: CmsModule,
  actor: AdminSession,
  options?: { status?: string; limit?: number },
): Promise<CmsDocument[]> {
  const config = getConfig(module);
  assertActorPermission(actor, config, "read");

  let query: Query = getAdminFirestore().collection(config.collection);

  if (
    config.lifecycle === "status" &&
    options?.status &&
    ["draft", "published", "archived", "trashed"].includes(options.status)
  ) {
    query = query.where("status", "==", options.status);
  }

  query = applyOrdering(query, config);

  if (typeof options?.limit === "number") {
    query = query.limit(Math.min(Math.max(options.limit, 1), 100));
  }

  const snapshot = await withReadTimeout(query.get());
  return snapshot.docs.map((doc) => serializeDocument(module, doc.id, doc.data()));
}

export async function getCmsDocument(
  module: CmsModule,
  id: string,
  actor: AdminSession,
): Promise<CmsDocument | null> {
  const config = getConfig(module);
  assertActorPermission(actor, config, "read");

  const doc = await getRawDocument(module, id);
  return doc ? serializeDocument(module, doc.id, doc.data) : null;
}

export async function createCmsDocument(
  module: CmsModule,
  input: unknown,
  actor: AdminSession,
  options?: { id?: string },
): Promise<CmsDocument> {
  const config = getConfig(module);
  assertActorPermission(actor, config, "create");

  const validatedData = validateFullData(config, input);
  const data =
    module === "siteSettings"
      ? normalizeSiteSettingSecurity(validatedData)
      : validatedData;

  if (module === "siteSettings") {
    assertCriticalSettingPermission(actor, data);
  }

  if (config.kind === "content") {
    requirePublishAllowed(actor, data);
    requireEditableByEditor(actor, config, { status: "draft" }, data);
  }

  if (module === "announcements") {
    await assertUniqueAnnouncementSlug(data.slug);
  }
  if (module === "pages") {
    if (typeof (input as Record<string, unknown> | null)?.systemKey === "string") {
      throw new CmsAdminError("SYSTEM_PAGE", "Built-in pages cannot be created here.", 400);
    }
    await assertUsablePageSlug(data.slug);
  }

  const docId =
    options?.id ??
    (module === "siteSettings" && typeof data.key === "string"
      ? data.key
      : module === "announcements" && typeof data.slug === "string"
        ? data.slug
        : undefined);
  const db = getAdminFirestore();
  const docRef = docId
    ? db.collection(config.collection).doc(normalizeId(docId))
    : db.collection(config.collection).doc();

  const auditData =
    config.kind === "settings"
      ? {
          ...data,
          updatedAt: FieldValue.serverTimestamp(),
          updatedBy: actor.uid,
        }
      : {
          ...createdAuditPatch(actor, data),
          ...publishAuditPatch(config, null, data),
        };

  const audit = prepareAuditLogWrite({
    actor,
    action: "create",
    targetType: module,
    targetId: docRef.id,
    targetName: auditTargetName(data),
    metadata: changedFieldMetadata(data),
  });
  const batch = db.batch();

  if (module === "announcements") batch.create(docRef, auditData);
  else batch.set(docRef, auditData, { merge: false });
  batch.set(audit.ref, audit.data);

  try {
    await batch.commit();
  } catch (error) {
    if (module === "announcements") {
      const code =
        typeof error === "object" && error !== null && "code" in error
          ? String((error as { code?: unknown }).code)
          : "";
      if (code === "6" || code === "already-exists") {
        throw new CmsAdminError(
          "DUPLICATE_SLUG",
          "Another announcement already uses this URL slug.",
          409,
          { slug: ["Choose a unique URL slug."] },
        );
      }
    }
    throw error;
  }
  const created = await getRawDocument(module, docRef.id);

  if (!created) {
    throw new CmsAdminError("CREATE_FAILED", "Document was not created.", 500);
  }

  return serializeDocument(module, created.id, created.data);
}

export async function updateCmsDocument(
  module: CmsModule,
  id: string,
  input: unknown,
  actor: AdminSession,
): Promise<CmsDocument> {
  const config = getConfig(module);
  assertActorPermission(actor, config, "update");

  const existing = await getRawDocument(module, id);

  if (!existing) {
    throw new CmsAdminError("NOT_FOUND", "CMS document not found.", 404);
  }
  assertNotSystemPage(module, existing.data);

  const patch = validatePartialData(config, input);
  const validatedMerged = validateFullData(config, { ...existing.data, ...patch });
  const merged =
    module === "siteSettings"
      ? normalizeSiteSettingSecurity(validatedMerged)
      : validatedMerged;
  const parsedPatch = patchFromMergedData(patch, merged);

  if (Object.keys(parsedPatch).length === 0) {
    throw new CmsAdminError(
      "NO_CHANGES",
      "No valid CMS fields were provided for update.",
      400,
    );
  }

  if (module === "siteSettings") {
    assertCriticalSettingPermission(actor, merged);
  }

  const normalizedPatch =
    module === "siteSettings"
      ? { ...parsedPatch, critical: merged.critical }
      : parsedPatch;

  if (config.kind === "content") {
    requirePublishAllowed(actor, merged);
    requireEditableByEditor(actor, config, existing.data, merged);
  }

  if (module === "announcements") {
    await assertUniqueAnnouncementSlug(merged.slug, existing.id);
  }

  // Custom pages: a renamed live page keeps answering at its old address;
  // publishing keeps the replaced version as a revision and clears the draft.
  const pageExtras: Record<string, unknown> = {};
  const wasLive = existing.data.status === PUBLISHED;
  if (module === "pages") {
    if (merged.slug !== existing.data.slug) await assertUsablePageSlug(merged.slug, existing.id);
    if (wasLive && typeof existing.data.slug === "string" && existing.data.slug && merged.slug !== existing.data.slug) {
      pageExtras.previousSlugs = FieldValue.arrayUnion(existing.data.slug);
    }
    if (merged.status === PUBLISHED) pageExtras.hasDraft = false;
  }

  // An end action that already ran runs again only if the end has changed.
  const endActionReset =
    isEndActionModule(module) &&
    existing.data.endActionAppliedAt &&
    endScheduleChanged(module, existing.data, merged)
      ? { endActionAppliedAt: null }
      : {};

  const db = getAdminFirestore();
  const docRef = db.collection(config.collection).doc(existing.id);
  const batch = db.batch();
  batch.set(
    docRef,
    {
      ...updatedAuditPatch(actor, normalizedPatch),
      ...publishAuditPatch(config, existing.data, merged),
      ...endActionReset,
      ...pageExtras,
    },
    { merge: true },
  );
  if (module === "pages" && merged.status === PUBLISHED) {
    if (wasLive) {
      batch.set(revisionsRef(existing.id).doc(), {
        action: "publish",
        fields: pickDraftFields(existing.data, [...CUSTOM_PAGE_DRAFT_FIELDS, "slug"]),
        status: existing.data.status ?? null,
        createdAt: FieldValue.serverTimestamp(),
        createdBy: actor.uid,
      });
    }
    batch.set(draftRef(existing.id), { fields: FieldValue.delete() }, { merge: true });
  }
  const audit = prepareAuditLogWrite({
    actor,
    action: "update",
    targetType: module,
    targetId: existing.id,
    targetName: auditTargetName(merged),
    metadata: changedFieldMetadata(normalizedPatch),
  });
  batch.set(audit.ref, audit.data);
  await batch.commit();

  const updated = await getRawDocument(module, existing.id);

  if (!updated) {
    throw new CmsAdminError("UPDATE_FAILED", "Document was not updated.", 500);
  }

  return serializeDocument(module, updated.id, updated.data);
}

export async function publishCmsDocument(
  module: CmsModule,
  id: string,
  actor: AdminSession,
): Promise<CmsDocument> {
  const config = getConfig(module);

  if (config.lifecycle !== "status") {
    throw new CmsAdminError("UNSUPPORTED_LIFECYCLE", "This module cannot be published.", 400);
  }

  assertActorPermission(actor, config, "publish");

  const existing = await getRawDocument(module, id);

  if (!existing) {
    throw new CmsAdminError("NOT_FOUND", "CMS document not found.", 404);
  }
  assertNotSystemPage(module, existing.data);

  const db = getAdminFirestore();
  const docRef = db.collection(config.collection).doc(existing.id);
  const batch = db.batch();
  batch.set(
    docRef,
    {
      status: PUBLISHED,
      publishedAt:
        existing.data.status === PUBLISHED
          ? existing.data.publishedAt ?? FieldValue.serverTimestamp()
          : FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: actor.uid,
    },
    { merge: true },
  );
  const audit = prepareAuditLogWrite({
    actor,
    action: "publish",
    targetType: module,
    targetId: existing.id,
    targetName: auditTargetName(existing.data),
  });
  batch.set(audit.ref, audit.data);
  await batch.commit();

  const updated = await getRawDocument(module, existing.id);

  if (!updated) {
    throw new CmsAdminError("PUBLISH_FAILED", "Document was not published.", 500);
  }

  return serializeDocument(module, updated.id, updated.data);
}

/**
 * Takes a published item off the website by returning it to draft. Needs the
 * same permission as publishing.
 */
export async function unpublishCmsDocument(
  module: CmsModule,
  id: string,
  actor: AdminSession,
): Promise<CmsDocument> {
  const config = getConfig(module);

  if (config.lifecycle !== "status") {
    throw new CmsAdminError("UNSUPPORTED_LIFECYCLE", "This module cannot be unpublished.", 400);
  }

  assertActorPermission(actor, config, "publish");

  const existing = await getRawDocument(module, id);

  if (!existing) {
    throw new CmsAdminError("NOT_FOUND", "CMS document not found.", 404);
  }
  assertNotSystemPage(module, existing.data);

  const db = getAdminFirestore();
  const batch = db.batch();
  batch.set(
    db.collection(config.collection).doc(existing.id),
    {
      status: "draft",
      publishedAt: null,
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: actor.uid,
    },
    { merge: true },
  );
  const audit = prepareAuditLogWrite({
    actor,
    action: "unpublish",
    targetType: module,
    targetId: existing.id,
    targetName: auditTargetName(existing.data),
  });
  batch.set(audit.ref, audit.data);
  await batch.commit();

  const updated = await getRawDocument(module, existing.id);

  if (!updated) {
    throw new CmsAdminError("UNPUBLISH_FAILED", "Document was not unpublished.", 500);
  }

  return serializeDocument(module, updated.id, updated.data);
}

export async function archiveCmsDocument(
  module: CmsModule,
  id: string,
  actor: AdminSession,
  options?: { confirmTitle?: string },
): Promise<CmsDocument> {
  const config = getConfig(module);
  assertActorPermission(actor, config, "archive");

  if (config.kind === "settings") {
    throw new CmsAdminError("UNSUPPORTED_LIFECYCLE", "Settings cannot be archived.", 400);
  }

  const existing = await getRawDocument(module, id);

  if (!existing) {
    throw new CmsAdminError("NOT_FOUND", "CMS document not found.", 404);
  }

  assertNotSystemPage(module, existing.data);
  assertRemovalConfirmed(module, existing.data, options?.confirmTitle);

  const patch =
    config.lifecycle === "active"
      ? { active: false }
      : config.lifecycle === "status"
        ? { status: "archived" }
        : {};

  const db = getAdminFirestore();
  const docRef = db.collection(config.collection).doc(existing.id);
  const batch = db.batch();
  batch.set(docRef, updatedAuditPatch(actor, patch), { merge: true });
  const audit = prepareAuditLogWrite({
    actor,
    action: "archive",
    targetType: module,
    targetId: existing.id,
    targetName: auditTargetName(existing.data),
  });
  batch.set(audit.ref, audit.data);
  await batch.commit();

  const updated = await getRawDocument(module, existing.id);

  if (!updated) {
    throw new CmsAdminError("ARCHIVE_FAILED", "Document was not archived.", 500);
  }

  return serializeDocument(module, updated.id, updated.data);
}

/**
 * Takes an item out of the Trash (or the archive) and returns it to draft, so
 * it can be checked before it is published again. Needs the same permission
 * as archiving.
 */
export async function restoreCmsDocument(
  module: CmsModule,
  id: string,
  actor: AdminSession,
): Promise<CmsDocument> {
  const config = getConfig(module);
  assertActorPermission(actor, config, "archive");

  if (config.lifecycle !== "status") {
    throw new CmsAdminError("UNSUPPORTED_LIFECYCLE", "This module cannot be restored.", 400);
  }

  const existing = await getRawDocument(module, id);

  if (!existing) {
    throw new CmsAdminError("NOT_FOUND", "CMS document not found.", 404);
  }

  assertNotSystemPage(module, existing.data);
  if (existing.data.status !== "trashed" && existing.data.status !== "archived") {
    throw new CmsAdminError("NOT_RESTORABLE", "Only trashed or archived items can be restored.", 400);
  }

  const db = getAdminFirestore();
  const batch = db.batch();
  batch.set(
    db.collection(config.collection).doc(existing.id),
    updatedAuditPatch(actor, { status: "draft", publishedAt: null }),
    { merge: true },
  );
  const audit = prepareAuditLogWrite({
    actor,
    action: "restore",
    targetType: module,
    targetId: existing.id,
    targetName: auditTargetName(existing.data),
    metadata: { from: existing.data.status },
  });
  batch.set(audit.ref, audit.data);
  await batch.commit();

  const updated = await getRawDocument(module, existing.id);

  if (!updated) {
    throw new CmsAdminError("RESTORE_FAILED", "Document was not restored.", 500);
  }

  return serializeDocument(module, updated.id, updated.data);
}

export async function deleteCmsDocument(
  module: CmsModule,
  id: string,
  actor: AdminSession,
  options?: { hardDelete?: boolean; confirmTitle?: string },
): Promise<{ id: string; archived: boolean; deleted: boolean; document?: CmsDocument }> {
  const config = getConfig(module);
  assertActorPermission(actor, config, "delete");

  if (!options?.hardDelete && config.kind === "content") {
    const document = await archiveCmsDocument(module, id, actor, { confirmTitle: options?.confirmTitle });
    return { id: document.id, archived: true, deleted: false, document };
  }

  const normalizedId = normalizeId(id);
  const existing = await getRawDocument(module, normalizedId);

  if (!existing) {
    throw new CmsAdminError("NOT_FOUND", "CMS document not found.", 404);
  }

  if (module === "siteSettings") {
    assertCriticalSettingPermission(actor, existing.data);
  }
  assertNotSystemPage(module, existing.data);
  assertRemovalConfirmed(module, existing.data, options?.confirmTitle);

  const db = getAdminFirestore();
  const batch = db.batch();
  batch.delete(db.collection(config.collection).doc(normalizedId));
  // A page's unpublished draft and preview link go with it. Its revision
  // history (pages/{id}/revisions) is kept for recovery.
  if (module === "pages") batch.delete(draftRef(normalizedId));
  const audit = prepareAuditLogWrite({
    actor,
    action: "delete",
    targetType: module,
    targetId: normalizedId,
    targetName: auditTargetName(existing.data),
  });
  batch.set(audit.ref, audit.data);
  await batch.commit();
  return { id: normalizedId, archived: false, deleted: true };
}

export async function upsertSiteSetting(
  input: SiteSettingDoc,
  actor: AdminSession,
): Promise<CmsDocument> {
  return createCmsDocument("siteSettings", input, actor, { id: input.key });
}

/**
 * Batch-update the `sortOrder` field for a list of documents.
 * `orderedIds` is the full ordered array of document IDs — each entry
 * gets `sortOrder = index`.
 */
export async function reorderCmsDocuments(
  module: CmsModule,
  orderedIds: string[],
  actor: AdminSession,
): Promise<void> {
  const config = getConfig(module);
  assertActorPermission(actor, config, "update");

  if (orderedIds.length === 0) return;

  const db = getAdminFirestore();
  const batch = db.batch();

  for (let i = 0; i < orderedIds.length; i++) {
    const docRef = db.collection(config.collection).doc(normalizeId(orderedIds[i]));
    batch.update(docRef, {
      sortOrder: i,
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: actor.uid,
    });
  }

  const audit = prepareAuditLogWrite({
    actor,
    action: "reorder",
    targetType: module,
    targetId: null,
    metadata: { documentCount: orderedIds.length },
  });
  batch.set(audit.ref, audit.data);

  await batch.commit();
}
