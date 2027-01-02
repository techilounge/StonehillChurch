import { z } from "zod";
import {
  ANNOUNCEMENT_CATEGORIES,
  deriveAnnouncementSummary,
  slugifyAnnouncementTitle,
} from "@/lib/announcements";
import {
  CSS_HEX_COLOR_RE,
  CSS_LENGTH_RE,
  getUnsafeUrlsInDocument,
  isValidSafeUrl,
} from "@/lib/pageBuilderSafety";
import type { BlockContentMap, BlockType, PageBlock, PageColumn } from "@/types/pageBuilder";
import { isAllowedMenuUrl } from "@/lib/menuTree";

/**
 * Plain-language default messages. These reach church visitors through public
 * form errors and editors through CMS field errors. Messages written on an
 * individual schema still take precedence; returning undefined falls back to
 * zod's built-in message.
 */
z.config({
  customError: (issue) => {
    switch (issue.code) {
      case "invalid_type":
        if (issue.input === undefined || issue.input === null) return "This field is required.";
        if (issue.expected === "int") return "Enter a whole number.";
        return undefined;
      case "too_small":
        if (issue.origin === "string") {
          return Number(issue.minimum) <= 1
            ? "This field is required."
            : `Must be at least ${issue.minimum} characters.`;
        }
        if (issue.origin === "number") return `Must be at least ${issue.minimum}.`;
        if (issue.origin === "array") return `Choose at least ${issue.minimum}.`;
        return undefined;
      case "too_big":
        if (issue.origin === "string") return `Must be at most ${issue.maximum} characters.`;
        if (issue.origin === "number") return `Must be at most ${issue.maximum}.`;
        if (issue.origin === "array") return `Choose at most ${issue.maximum}.`;
        return undefined;
      case "invalid_format":
        if (issue.format === "email") return "Enter a valid email address.";
        if (issue.format === "url") return "Enter a valid URL.";
        return undefined;
      case "invalid_union":
        // Dates are a union of ISO string and Date; other unions (such as
        // the public form's formType) keep zod's message.
        if (issue.input === undefined || issue.input === null || issue.input === "") {
          return "This field is required.";
        }
        return typeof issue.input === "string" || issue.input instanceof Date
          ? "Enter a valid date and time."
          : undefined;
      case "invalid_value":
        // zod 4 reports a missing enum/literal value here rather than as invalid_type.
        return issue.input === undefined || issue.input === null
          ? "This field is required."
          : "Choose one of the available options.";
      default:
        return undefined;
    }
  },
});

export const emailSchema = z.string().email();

/**
 * Optional free text. The admin form sends null for fields the editor never
 * touched; treat that like an empty string instead of "This field is
 * required." (SEO fields fall back to the title/description when blank.)
 */
const optionalText = (max: number) =>
  z.preprocess((value) => (value === null ? "" : value), z.string().trim().max(max).optional());

/** Optional image crop settings saved by the admin FocalPointPicker. */
const imageCropFields = {
  focalPointX: z.number().int().min(0).max(100).nullable().optional(),
  focalPointY: z.number().int().min(0).max(100).nullable().optional(),
  focalPointAuto: z.boolean().nullable().optional(),
  aspectRatio: z.enum(["default", "auto", "16:9", "4:3", "1:1"]).nullable().optional(),
};

/**
 * A link for a button: an internal path, https://, mailto: or tel:. A bare
 * domain ("www.example.org/register") gets https:// added, because that is
 * what editors mean and the public page refuses anything else.
 */
const buttonHrefSchema = z.preprocess(
  (value) => {
    if (value === "" || value === null || value === undefined) return null;
    if (typeof value !== "string") return value;
    const trimmed = value.trim();
    return /^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(trimmed) ? `https://${trimmed}` : trimmed;
  },
  z
    .string()
    .max(300)
    .refine((href) => isValidSafeUrl(href), {
      message: "Use a full https:// link, a page path starting with /, mailto: or tel:.",
    })
    .nullable(),
);

export const slugSchema = z
  .string()
  .min(2)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be kebab-case (lowercase, hyphens).");

export const urlSchema = z.string().url();
export const optionalUrlSchema = z.string().url().nullable();
export const configurableUrlSchema = z.union([z.string().url(), z.literal("")]);
export const configurableOptionalUrlSchema = z.union([z.string().url(), z.literal(""), z.null()]);
// Firebase download URLs for our own uploads pass 300 characters when the
// original file name is long, so leave generous room.
const mediaUrlTextSchema = z.string().max(1000);
export const httpsUrlSchema = z
  .string()
  .url()
  .refine((value) => value.startsWith("https://"), "URL must use HTTPS.");

export const userRoleSchema = z.enum(["SUPER_ADMIN", "ADMIN", "EDITOR", "VIEWER"]);
export const invitableUserRoleSchema = z.enum(["ADMIN", "EDITOR", "VIEWER"]);
export const userInviteStatusSchema = z.enum(["pending", "accepted", "expired", "revoked"]);
export const contentStatusSchema = z.enum(["draft", "published", "archived", "trashed"]);
export const endActionSchema = z.enum(["none", "draft", "archive", "trash"]);
export const formSubmissionStatusSchema = z.enum(["new", "in_review", "completed", "archived"]);
export const formTypeSchema = z.enum([
  "contact",
  "prayer_request",
  "volunteer",
  "announcement_request",
  "membership_transfer",
  "maintenance_request",
  "plan_your_visit",
]);

export const eventCategorySchema = z.enum([
  "worship",
  "fellowship",
  "outreach",
  "youth",
  "children",
  "prayer",
  "education",
  "music",
  "service",
  "special",
]);

export const ministryCategorySchema = z.enum([
  "children",
  "youth",
  "adults",
  "family",
  "outreach",
  "worship",
  "service",
  "education",
  "health",
]);

export const announcementPrioritySchema = z.enum(["low", "normal", "high", "urgent"]);
export const announcementCategorySchema = z.enum(ANNOUNCEMENT_CATEGORIES);

export const resourceCategorySchema = z.enum([
  "bulletin",
  "study_guide",
  "form",
  "policy",
  "newsletter",
  "audio",
  "video",
  "other",
]);

export const siteSettingsGroupSchema = z.enum([
  "general",
  "contact",
  "social",
  "giving",
  "service_times",
  "seo",
  "design",
  "notifications",
  "media",
]);

export const auditActionSchema = z.enum([
  "create",
  "update",
  "delete",
  "publish",
  "unpublish",
  "archive",
  "trash",
  "restore",
  "end_action",
  "reorder",
  "login",
  "logout",
  "role_change",
  "user_update",
  "settings_update",
  "invite_create",
  "invite_resend",
  "invite_accept",
  "invite_revoke",
]);

const isoOrDate = z.union([z.string().datetime({ offset: true }), z.date()]);

// users
export const userSchema = z.object({
  uid: z.string().min(1),
  name: z.string().min(2).max(120),
  email: emailSchema,
  role: userRoleSchema,
  approved: z.boolean(),
  disabled: z.boolean(),
  photoUrl: urlSchema.nullable(),
});

// homepageSlides
export const homepageSlideSchema = z.object({
  title: z.string().min(2).max(120),
  subtitle: z.string().max(280),
  imageUrl: urlSchema,
  imageAlt: z.string().min(2).max(200),
  imageAlignment: z.enum(["center", "top", "bottom", "left", "right", "top center", "bottom center"]).default("center"),
  focalPointZoom: z.number().int().min(-40).max(40).default(0),
  focalPointX: z.number().int().min(0).max(100).optional(),
  focalPointY: z.number().int().min(0).max(100).optional(),
  focalPointAuto: z.boolean().optional(),
  aspectRatio: z.string().optional(),
  primaryCtaLabel: z.string().min(1).max(40),
  primaryCtaHref: z.string().min(1).max(300),
  secondaryCtaLabel: z.string().min(1).max(40).nullable(),
  secondaryCtaHref: z.string().min(1).max(300).nullable(),
  overlayOpacity: z.number().min(0).max(1),
  sortOrder: z.number().int().min(0),
  active: z.boolean(),
  status: contentStatusSchema,
});

// sermons
export const sermonSchema = z.object({
  title: z.string().min(2).max(180),
  slug: slugSchema,
  speaker: z.string().min(2).max(120),
  sermonDate: isoOrDate,
  scripture: z.string().min(2).max(200),
  series: z.string().max(120).nullable().optional(),
  description: optionalText(2000),
  youtubeUrl: urlSchema,
  youtubeVideoId: z.string().min(5).max(40),
  thumbnailUrl: urlSchema,
  thumbnailAlt: z.string().min(2).max(200),
  featured: z.boolean().optional(),
  status: contentStatusSchema,
  seoTitle: optionalText(70),
  seoDescription: optionalText(160),
});

// events
export const eventSchema = z
  .object({
    title: z.string().min(2).max(180),
    slug: slugSchema,
    startDateTime: isoOrDate,
    // "timed": startDateTime is the start instant. "allDay" / "tba": only the
    // date matters; startDateTime is midnight of that day in church time and
    // the public pages show "All day" / "Time to be announced".
    timeMode: z.enum(["timed", "allDay", "tba"]).nullable().optional(),
    // The end is optional: many single events have no announced end time.
    endDateTime: isoOrDate.nullable().optional(),
    endsNever: z.boolean().optional(),
    location: z.string().min(2).max(200),
    description: optionalText(4000),
    imageUrl: urlSchema,
    imageAlt: z.string().min(2).max(200),
    ...imageCropFields,
    registrationUrl: urlSchema.nullable().optional(),
    registrationOpenInNewTab: z.boolean().optional(),
    recurring: z.boolean().optional(),
    recurrenceRule: z.string().max(500).nullable().optional(),
    // "HH:MM" 24-hour strings; nullable so they can be cleared.
    recurrenceStartTime: z
      .string()
      .regex(/^\d{2}:\d{2}$/, "Expected HH:MM")
      .nullable()
      .optional(),
    recurrenceEndTime: z
      .string()
      .regex(/^\d{2}:\d{2}$/, "Expected HH:MM")
      .nullable()
      .optional(),
    category: eventCategorySchema,
    featured: z.boolean().optional(),
    endAction: endActionSchema.nullable().optional(),
    status: contentStatusSchema,
    seoTitle: optionalText(70),
    seoDescription: optionalText(160),
  })
  .refine(
    (data) => {
      if (data.endsNever === true) return true;
      if (data.endDateTime === null || data.endDateTime === undefined) return true;
      return (
        new Date(data.endDateTime as string | Date) >=
        new Date(data.startDateTime as string | Date)
      );
    },
    { message: "The end must be on or after the start.", path: ["endDateTime"] },
  );

// ministries schema moved below pageBuilderDocumentSchema to fix declaration order

// leaders
export const leaderSchema = z.object({
  name: z.string().min(2).max(120),
  title: z.string().min(2).max(120),
  photoUrl: urlSchema,
  photoAlt: z.string().min(2).max(200),
  focalPointX: z.number().int().min(0).max(100).optional(),
  focalPointY: z.number().int().min(0).max(100).optional(),
  focalPointAuto: z.boolean().optional(),
  aspectRatio: z.string().optional(),
  bio: z.string().min(10).max(2000),
  email: emailSchema,
  sortOrder: z.number().int().min(0),
  active: z.boolean(),
  // Category is optional; empty string means "Uncategorized". The form sends
  // "" when nothing is selected, so we accept any short string.
  category: z.string().max(80).optional(),
  // When true, this leader is featured in the homepage Welcome section
  // (capped at the first two flagged leaders by sortOrder).
  featuredOnHomepage: z.boolean().optional(),
});

// leaderCategories
export const leaderCategorySchema = z.object({
  name: z.string().min(2).max(80),
  sortOrder: z.number().int().min(0),
});

// announcements
export const announcementSchema = z
  .object({
    title: z.string().min(2).max(160),
    slug: slugSchema.optional(),
    summary: optionalText(300),
    body: z.string().min(5).max(2000),
    category: announcementCategorySchema.optional(),
    startDate: isoOrDate,
    endDate: isoOrDate,
    priority: announcementPrioritySchema,
    endAction: endActionSchema.nullable().optional(),
    publishToWebsite: z.boolean().optional(),
    showInAnnouncementBar: z.boolean().optional(),
    showOnHomepage: z.boolean().optional(),
    ctaLabel: z.preprocess(
      (value) => (value === "" ? null : value),
      z.string().trim().min(1).max(40).nullable(),
    ),
    ctaHref: buttonHrefSchema,
    openInNewTab: z.boolean().optional(),
    ...imageCropFields,
    imageUrl: z.preprocess(
      (value) => (value === "" ? null : value),
      urlSchema.nullable(),
    ),
    imageAlt: z.preprocess(
      (value) => (value === "" ? null : value),
      z.string().trim().min(2).max(200).nullable(),
    ),
    status: contentStatusSchema,
    seoTitle: optionalText(70),
    seoDescription: optionalText(160),
  })
  .superRefine((data, context) => {
    if (new Date(data.endDate as string | Date) < new Date(data.startDate as string | Date)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "End date must be on or after start date.",
        path: ["endDate"],
      });
    }

    const hasCtaLabel = Boolean(data.ctaLabel?.trim());
    const hasCtaHref = Boolean(data.ctaHref?.trim());
    if (hasCtaLabel && !hasCtaHref) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Action URL is required when an action label is provided.",
        path: ["ctaHref"],
      });
    }
    if (hasCtaHref && !hasCtaLabel) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Action label is required when an action URL is provided.",
        path: ["ctaLabel"],
      });
    }

    if (data.imageUrl && (!data.imageAlt || data.imageAlt.trim().length < 8)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Meaningful image alt text of at least 8 characters is required.",
        path: ["imageAlt"],
      });
    }
  })
  .transform((data) => ({
    ...data,
    slug: data.slug ?? slugifyAnnouncementTitle(data.title),
    summary: data.summary?.trim() || deriveAnnouncementSummary(data.body),
    category: data.category ?? "general",
    publishToWebsite: data.publishToWebsite ?? true,
    showInAnnouncementBar: data.showInAnnouncementBar ?? true,
    showOnHomepage: data.showOnHomepage ?? false,
    seoTitle: data.seoTitle ?? "",
    seoDescription: data.seoDescription ?? "",
  }));

// resources
export const resourceSchema = z
  .object({
    title: z.string().min(2).max(180),
    slug: slugSchema,
    category: resourceCategorySchema,
    description: z.string().max(2000),
    fileUrl: urlSchema.nullable(),
    externalUrl: urlSchema.nullable(),
    status: contentStatusSchema,
    seoTitle: optionalText(70),
    seoDescription: optionalText(160),
  })
  .refine((data) => data.fileUrl !== null || data.externalUrl !== null, {
    message: "Either fileUrl or externalUrl must be provided",
    path: ["fileUrl"],
  });

// mediaAssets
export const mediaAssetSchema = z.object({
  filename: z.string().min(1).max(200),
  originalFilename: z.string().min(1).max(255),
  url: urlSchema,
  storagePath: z.string().min(1).max(500),
  altText: z.string().max(200),
  mimeType: z.string().min(3).max(100),
  size: z.number().int().nonnegative(),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  uploadedBy: z.string().min(1).nullable(),
  compressed: z.boolean(),
  originalSize: z.number().int().nonnegative().nullable(),
  compressedSize: z.number().int().nonnegative().nullable(),
});

// formSubmissions
export const formSubmissionPayloadSchema: z.ZodType<
  Record<string, string | number | boolean | string[] | null>
> = z.record(
  z.string(),
  z.union([
    z.string(),
    z.number(),
    z.boolean(),
    z.array(z.string()),
    z.null(),
  ]),
);

export const formSubmissionSchema = z.object({
  formType: formTypeSchema,
  name: z.string().min(2).max(120),
  email: emailSchema.nullable(),
  phone: z.string().min(7).max(40).nullable(),
  subject: z.string().max(200).nullable(),
  message: z.string().min(5).max(4000),
  payloadJson: formSubmissionPayloadSchema,
  status: formSubmissionStatusSchema,
  assignedTo: z.string().min(1).nullable(),
  internalNotes: z.string().max(4000),
});

// public-facing form input schemas (no status/assignedTo/internalNotes)
const optionalFormText = (max = 4000) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.string().trim().max(max).optional(),
  );

const nullableFormText = (max = 4000) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? null : value),
    z.string().trim().max(max).nullable().optional(),
  );

const requiredFormText = (min: number, max: number) => z.string().trim().min(min).max(max);

const formArraySchema = z.preprocess(
  (value) => {
    if (typeof value === "string" && value.trim()) {
      return [value.trim()];
    }
    return value;
  },
  z.array(z.string().trim().min(1).max(120)).max(20).optional(),
);

const basePublicFormSchema = z.object({
  name: z.string().min(2).max(120),
  email: emailSchema,
  phone: optionalFormText(40),
  subject: optionalFormText(200),
});

export const contactFormSchema = basePublicFormSchema.extend({
  formType: z.literal("contact"),
  message: z.string().min(10).max(4000),
});

export const prayerRequestFormSchema = basePublicFormSchema.extend({
  formType: z.literal("prayer_request"),
  message: z.string().min(5).max(4000),
  shareWithPrayerTeam: z.boolean().default(true),
  confidential: z.boolean().default(false),
});

export const volunteerFormSchema = basePublicFormSchema.extend({
  formType: z.literal("volunteer"),
  areas: formArraySchema,
  availability: optionalFormText(1000),
  message: z.string().min(5).max(4000),
});

export const announcementRequestFormSchema = basePublicFormSchema.extend({
  formType: z.literal("announcement_request"),
  announcementTitle: requiredFormText(2, 160),
  announcementBody: requiredFormText(5, 2000),
  requestedStartDate: optionalFormText(80),
  requestedEndDate: optionalFormText(80),
  message: z.string().max(4000).default("Announcement request submitted."),
});

export const membershipTransferFormSchema = basePublicFormSchema.extend({
  formType: z.literal("membership_transfer"),
  transferDirection: z.enum(["to_stonehill", "from_stonehill", "other"]).default("to_stonehill"),
  currentChurch: nullableFormText(200),
  receivingChurch: nullableFormText(200),
  message: z.string().min(5).max(4000),
});

export const maintenanceRequestFormSchema = basePublicFormSchema.extend({
  formType: z.literal("maintenance_request"),
  location: requiredFormText(2, 200),
  issue: requiredFormText(5, 2000),
  urgency: z.enum(["low", "normal", "high", "urgent"]).default("normal"),
  message: z.string().max(4000).default("Maintenance request submitted."),
});

export const planYourVisitFormSchema = basePublicFormSchema.extend({
  formType: z.literal("plan_your_visit"),
  visitDate: requiredFormText(2, 100),
  numberOfAdults: z.number().int().min(1).max(100).default(1),
  numberOfChildren: z.number().int().min(0).max(100).default(0),
  message: z.string().max(4000).default(""),
});

export const publicFormSubmissionSchema = z.discriminatedUnion("formType", [
  contactFormSchema,
  prayerRequestFormSchema,
  volunteerFormSchema,
  announcementRequestFormSchema,
  membershipTransferFormSchema,
  maintenanceRequestFormSchema,
  planYourVisitFormSchema,
]);

export const formSubmissionStatusUpdateSchema = z.object({
  status: formSubmissionStatusSchema,
  assignedTo: z.string().trim().min(1).max(160).nullable().optional(),
  internalNotes: z.string().trim().max(4000).optional(),
});

// userInvites
export const userInviteSchema = z.object({
  email: emailSchema,
  name: z.string().min(2).max(120).nullable(),
  role: invitableUserRoleSchema,
  tokenHash: z.string().length(64),
  status: userInviteStatusSchema,
  expiresAt: isoOrDate,
  invitedByUid: z.string().min(1),
  invitedByEmail: emailSchema.nullable(),
  acceptedByUid: z.string().min(1).nullable(),
  revokedByUid: z.string().min(1).nullable(),
  resendMessageId: z.string().min(1).nullable(),
});

// siteSettings
const siteSettingPrimitiveSchema = z.union([z.string(), z.number(), z.boolean(), z.null(), z.array(z.string())]);

// Allow up to two levels of nesting so structured configs
// (e.g. { height: { mode, preset, customValue, unit } }) pass validation.
const siteSettingNestedRecordSchema = z.record(
  z.string(),
  z.union([
    siteSettingPrimitiveSchema,
    z.record(z.string(), siteSettingPrimitiveSchema),
  ]),
);

export const siteSettingValueSchema: z.ZodType<
  | string
  | number
  | boolean
  | null
  | string[]
  | Record<string, string | number | boolean | null | string[] | Record<string, string | number | boolean | null | string[]>>
> = z.union([
  z.string(),
  z.number(),
  z.boolean(),
  z.null(),
  z.array(z.string()),
  siteSettingNestedRecordSchema,
]);

export const siteSettingSchema = z.object({
  key: z.string().min(1).max(80),
  value: siteSettingValueSchema,
  group: siteSettingsGroupSchema,
  critical: z.boolean().optional(),
});

// page builder
export const blockTypeSchema = z.enum([
  "heading",
  "paragraph",
  "image",
  "button",
  "video",
  "divider",
  "spacer",
  "card",
  "cta",
  "iconText",
  "iconBox",
  "googleMap",
  "podcast",
  "gallery",
  "carousel",
  "countdown",
  "html",
  "row",
]);

const paddingValuesValidator = z
  .object({
    top: z.number().min(0).max(500),
    right: z.number().min(0).max(500),
    bottom: z.number().min(0).max(500),
    left: z.number().min(0).max(500),
    unit: z.enum(["px", "rem", "%"]).optional(),
    linked: z.boolean().optional(),
    token: z.enum(["xs", "sm", "md", "lg", "xl"]).optional(),
  })
  .optional();

const marginValuesValidator = z
  .object({
    top: z.number().min(-500).max(500),
    right: z.number().min(-500).max(500),
    bottom: z.number().min(-500).max(500),
    left: z.number().min(-500).max(500),
    unit: z.enum(["px", "rem", "%"]).optional(),
    linked: z.boolean().optional(),
    token: z.enum(["xs", "sm", "md", "lg", "xl"]).optional(),
  })
  .optional();

export const blockStyleSchema = z.object({
  padding: z.string().max(80).optional(),
  paddingValues: paddingValuesValidator,
  paddingValuesTablet: paddingValuesValidator,
  paddingValuesMobile: paddingValuesValidator,
  margin: z.string().max(80).optional(),
  marginValues: marginValuesValidator,
  marginValuesTablet: marginValuesValidator,
  marginValuesMobile: marginValuesValidator,
  textAlign: z.enum(["left", "center", "right", "justify"]).optional(),
  textColor: z.string().max(40).optional(),
  backgroundColor: z.string().max(40).optional(),
  fontSize: z.string().max(40).optional(),
  fontWeight: z.string().max(40).optional(),
  fontFamily: z.string().max(40).optional(),
  alignItems: z.enum(["start", "center", "end", "stretch"]).optional(),
});

// Block content. One schema per block type, mirroring types/pageBuilder.ts.
// Objects are loose so fields written by other builder versions survive a
// save. Values that end up in inline CSS must be a single length or a hex
// color; link and image URLs are checked for the whole document below.
const pbText = (max: number) => z.string().max(max).optional();
const pbUrl = z.string().max(2000).optional();
const pbBool = z.boolean().optional();
const pbNumber = (min: number, max: number) => z.number().min(min).max(max).optional();
const pbCssLength = z
  .string()
  .trim()
  .regex(CSS_LENGTH_RE, "Use a single size such as 200px, 50% or 2rem.")
  .optional();
const pbCssColor = z.string().regex(CSS_HEX_COLOR_RE, "Use a hex color such as #e7ab10.").optional();
const pbHeadingLevel = z.enum(["h1", "h2", "h3", "h4", "h5", "h6"]).optional();
const pbAlignment = z.enum(["left", "center", "right", "justify"]).optional();
const pbAlignmentLCR = z.enum(["left", "center", "right"]).optional();
const pbCornerRadius = z
  .looseObject({ tl: pbText(12), tr: pbText(12), br: pbText(12), bl: pbText(12) })
  .optional();
const pbResizableMedia = {
  width: pbCssLength,
  height: pbNumber(0, 10000),
  lockAspectRatio: pbBool,
  cornerRadius: pbCornerRadius,
  cornerLinked: pbBool,
};
const pbImages = z
  .array(z.looseObject({ url: z.string().max(2000), alt: pbText(300), caption: pbText(500) }))
  .max(100)
  .optional();

const blockContentSchemas = {
  heading: z.looseObject({ text: pbText(500), level: pbHeadingLevel, alignment: pbAlignment, variant: pbText(40) }),
  paragraph: z.looseObject({ text: pbText(20000), alignment: pbAlignment, maxWidth: pbText(40) }),
  image: z.looseObject({
    ...pbResizableMedia,
    url: pbUrl,
    alt: pbText(300),
    caption: pbText(500),
    alignment: pbAlignment,
    widthStyle: pbText(40),
    shadow: pbBool,
    aspectRatio: pbText(20),
    focalPointX: pbNumber(0, 100),
    focalPointY: pbNumber(0, 100),
    focalPointAuto: pbBool,
  }),
  button: z.looseObject({
    label: pbText(120),
    text: pbText(120),
    url: pbUrl,
    variant: z.enum(["primary", "secondary", "outline"]).optional(),
    size: z.enum(["default", "sm", "lg", "icon", "md"]).optional(),
    alignment: pbAlignment,
    padding: z
      .looseObject({ top: pbCssLength, right: pbCssLength, bottom: pbCssLength, left: pbCssLength })
      .optional(),
    paddingLinked: pbBool,
    openInNewTab: pbBool,
  }),
  video: z.looseObject({ ...pbResizableMedia, url: pbUrl, title: pbText(200), thumbnailFirst: pbBool }),
  divider: z.looseObject({
    thickness: z.union([z.number().min(0).max(100), z.string().trim().regex(CSS_LENGTH_RE)]).optional(),
    color: pbText(40),
    spacing: pbText(40),
    style: z.enum(["solid", "dashed", "dotted"]).optional(),
  }),
  spacer: z.looseObject({ height: pbCssLength, heightDesktop: pbText(20), heightMobile: pbText(20) }),
  card: z.looseObject({
    title: pbText(200),
    subtitle: pbText(200),
    description: pbText(5000),
    text: pbText(5000),
    imageUrl: pbUrl,
    imageAlt: pbText(300),
    buttonLabel: pbText(120),
    buttonText: pbText(120),
    buttonUrl: pbUrl,
    buttonVariant: z.enum(["default", "primary", "secondary", "outline", "ghost", "link", "destructive"]).optional(),
  }),
  iconText: z.looseObject({
    alignment: pbAlignment,
    icon: pbText(40),
    iconUrl: pbUrl,
    title: pbText(200),
    description: pbText(2000),
    text: pbText(2000),
  }),
  iconBox: z.looseObject({
    variant: z.enum(["icon", "image"]).optional(),
    icon: pbText(40),
    iconUrl: pbUrl,
    alt: pbText(300),
    title: pbText(200),
    description: pbText(2000),
    level: pbHeadingLevel,
    url: pbUrl,
    openInNewTab: pbBool,
    alignment: pbAlignmentLCR,
    imageWidth: pbCssLength,
    imageHeight: pbCssLength,
    lockAspectRatio: pbBool,
    objectFit: z.enum(["cover", "contain", "fill"]).optional(),
    cornerRadius: pbCornerRadius,
    cornerLinked: pbBool,
    shadowSize: z.enum(["none", "sm", "md", "lg"]).optional(),
    border: pbBool,
    borderWidth: z.union([z.number(), z.string().max(10)]).optional(),
    borderColor: pbCssColor,
  }),
  googleMap: z.looseObject({ embedUrl: pbUrl, height: pbNumber(0, 5000), fullWidth: pbBool }),
  podcast: z.looseObject({
    feedUrl: pbUrl,
    maxEpisodes: z.number().int().min(1).max(20).optional(),
    showDescriptions: pbBool,
    showShowInfo: pbBool,
  }),
  gallery: z.looseObject({
    images: pbImages,
    columns: z.number().int().min(1).max(6).optional(),
    gutter: z.enum(["sm", "md", "lg"]).optional(),
    rounded: pbBool,
    lightbox: pbBool,
  }),
  carousel: z.looseObject({
    images: pbImages,
    autoplay: pbBool,
    autoplaySpeedMs: pbNumber(0, 60000),
    showArrows: pbBool,
    showDots: pbBool,
    transition: z.enum(["slide", "fade"]).optional(),
    height: pbNumber(0, 5000),
    rounded: pbBool,
    shadow: pbBool,
  }),
  countdown: z.looseObject({
    targetDateTime: pbText(40),
    label: pbText(200),
    style: z.enum(["boxed", "inline"]).optional(),
    accentColor: pbCssColor,
    alignment: pbAlignmentLCR,
  }),
  cta: z.looseObject({
    title: pbText(200),
    subheading: pbText(200),
    text: pbText(2000),
    buttonLabel: pbText(120),
    buttonText: pbText(120),
    buttonUrl: pbUrl,
    background: pbText(20),
    backgroundStyle: pbText(20),
    backgroundImage: pbUrl,
    padding: z.enum(["small", "medium", "large"]).optional(),
  }),
  html: z.looseObject({ html: pbText(50000) }),
  row: z.looseObject({
    get columns() {
      return z.array(pageColumnSchema).max(12).optional();
    },
    responsive: z
      .looseObject({
        desktop: z.enum(["horizontal", "stacked"]).optional(),
        tablet: z.enum(["horizontal", "stacked", "auto"]).optional(),
        mobile: z.enum(["horizontal", "stacked"]).optional(),
      })
      .optional(),
  }),
};

// Compile-time check: every schema produces content its TypeScript type accepts.
const blockContentSchemasMatchTypes: { [T in BlockType]: z.ZodType<BlockContentMap[T]> } = blockContentSchemas;
void blockContentSchemasMatchTypes;

const blockOf = <T extends BlockType>(type: T) =>
  z.object({
    id: z.string().min(1).max(80),
    type: z.literal(type),
    content: blockContentSchemas[type],
    style: blockStyleSchema.optional(),
  });

/** One block; `type` selects the content schema. Row blocks nest columns. */
export const pageBlockSchema: z.ZodType<PageBlock> = z.lazy(() =>
  z.discriminatedUnion("type", [
    blockOf("heading"),
    blockOf("paragraph"),
    blockOf("image"),
    blockOf("button"),
    blockOf("video"),
    blockOf("divider"),
    blockOf("spacer"),
    blockOf("card"),
    blockOf("iconText"),
    blockOf("iconBox"),
    blockOf("googleMap"),
    blockOf("podcast"),
    blockOf("gallery"),
    blockOf("carousel"),
    blockOf("countdown"),
    blockOf("cta"),
    blockOf("html"),
    blockOf("row"),
  ]),
);

export const pageColumnSchema: z.ZodType<PageColumn> = z.object({
  id: z.string().min(1).max(80),
  blocks: z.array(pageBlockSchema),
  width: z.string().max(40).optional(),
  style: blockStyleSchema.optional(),
});

export const sectionTypeSchema = z.enum(["section", "row", "columns", "group"]);

export const sectionStyleSchema = z.object({
  padding: z.string().max(80).optional(),
  paddingValues: paddingValuesValidator,
  paddingValuesTablet: paddingValuesValidator,
  paddingValuesMobile: paddingValuesValidator,
  margin: z.string().max(80).optional(),
  marginValues: marginValuesValidator,
  marginValuesTablet: marginValuesValidator,
  marginValuesMobile: marginValuesValidator,
  backgroundType: z.enum(["none", "color", "image", "gradient"]).optional(),
  backgroundColor: z.string().max(40).optional(),
  backgroundImage: mediaUrlTextSchema.optional(),
  backgroundGradient: z
    .object({
      from: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      to: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      angle: z.number().min(0).max(360),
    })
    .optional(),
  backgroundPosition: z
    .enum([
      "center center",
      "top center",
      "bottom center",
      "left center",
      "right center",
      "top left",
      "top right",
      "bottom left",
      "bottom right",
    ])
    .optional(),
  backgroundSize: z.enum(["cover", "contain", "auto"]).optional(),
  backgroundRepeat: z.enum(["no-repeat", "repeat", "repeat-x", "repeat-y"]).optional(),
  backgroundAttachment: z.enum(["scroll", "fixed"]).optional(),
  overlayColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  overlayOpacity: z.number().min(0).max(1).optional(),
  textColor: z.string().max(40).optional(),
  layoutWidth: z.enum(["full", "content"]).optional(),
  verticalSpacing: z.string().max(40).optional(),
  mobileStacking: z.enum(["stack", "reverse", "keep"]).optional(),
  alignItems: z.enum(["start", "center", "end", "stretch"]).optional(),
  justifyContent: z.enum(["start", "center", "end", "between", "around"]).optional(),
});

export const pageBuilderRowSchema = z.object({
  id: z.string().min(1).max(80),
  layout: z.enum(["1-col", "2-col", "3-col", "4-col", "left-sidebar", "right-sidebar"]).optional(),
  columns: z.array(pageColumnSchema),
  style: sectionStyleSchema.optional(),
});

export const pageBuilderSectionSchema = z.object({
  id: z.string().min(1).max(80),
  type: sectionTypeSchema,
  layout: z.enum(["1-col", "2-col", "3-col", "4-col", "left-sidebar", "right-sidebar"]).optional(),
  // Preferred shape — a section is a stack of rows.
  rows: z.array(pageBuilderRowSchema).optional(),
  // Legacy fields are still accepted for backward compatibility with documents
  // that pre-date the rows model.
  columns: z.array(pageColumnSchema).optional(),
  blocks: z.array(pageBlockSchema).optional(),
  style: sectionStyleSchema.optional(),
  // Editor-only label and visibility (both optional; older documents have neither).
  name: z.string().trim().max(80).optional(),
  hidden: z.boolean().optional(),
});

export const patternTemplateSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(120),
  description: z.string().max(500).optional(),
  category: z.enum(["hero", "about", "feature", "call_to_action", "general"]),
  sections: z.array(pageBuilderSectionSchema),
});

export const pageBuilderDocumentSchema = z
  .object({
    version: z.literal("1.0"),
    sections: z.array(pageBuilderSectionSchema),
  })
  .superRefine((doc, ctx) => {
    // Same check the editor runs before saving; repeated here so a direct
    // request cannot store a link or image the public page would refuse.
    for (const problem of getUnsafeUrlsInDocument(doc.sections)) {
      ctx.addIssue({
        code: "custom",
        path: ["sections"],
        message: `Use a full https:// link, a page path starting with /, mailto: or tel: (${problem}).`,
      });
    }
  });

// ministries
export const ministrySchema = z.object({
  name: z.string().min(2).max(120),
  slug: slugSchema,
  category: ministryCategorySchema,
  shortDescription: z.string().min(10).max(280),
  longDescription: z.string().max(4000).optional(),
  // Optional: the public page hides the leader when it is empty.
  leaderName: optionalText(120),
  leaderEmail: emailSchema,
  meetingTime: z.string().max(160).optional(),
  imageUrl: urlSchema,
  imageAlt: z.string().min(2).max(200),
  focalPointX: z.number().int().min(0).max(100).optional(),
  focalPointY: z.number().int().min(0).max(100).optional(),
  focalPointAuto: z.boolean().optional(),
  aspectRatio: z.string().optional(),
  ctaLabel: z.string().min(1).max(40),
  ctaHref: z.string().min(1).max(300),
  openInNewTab: z.boolean().optional().default(false),
  featured: z.boolean().optional(),
  status: contentStatusSchema,
  sortOrder: z.number().int().min(0),
  seoTitle: optionalText(70),
  seoDescription: optionalText(160),
  builderData: pageBuilderDocumentSchema.optional(),
});

// pages
export const pageSectionSchema = z.object({
  type: z.enum(["hero", "richText", "imageText", "cards", "cta"]),
  heading: z.string().max(200).nullable(),
  body: z.string().max(8000).nullable(),
  imageUrl: urlSchema.nullable(),
  href: z.string().max(300).nullable(),
  cta: z.string().max(80).nullable(),
});

export const pageSchema = z.object({
  title: z.string().min(2).max(180),
  slug: slugSchema,
  content: z.string().max(20000),
  sections: z.array(pageSectionSchema),
  builderData: pageBuilderDocumentSchema.optional(),
  seoTitle: optionalText(70),
  seoDescription: optionalText(160),
  status: contentStatusSchema,
  // Optional "Back to ..." link rendered above the builder content. URL safety
  // is also enforced by isValidSafeUrl on render so a bad value never produces
  // a working javascript:/data: link.
  backLinkEnabled: z.boolean().optional(),
  backLinkHref: z.string().max(300).optional(),
  backLinkLabel: z.string().max(80).optional(),
  // Optional dark-navy page-hero banner (matches /about, /our-beliefs, etc.).
  // When enabled, renders <PageHero> with the page title plus an optional
  // handwritten subtitle and background image.
  heroEnabled: z.boolean().optional(),
  heroSubtitle: z.string().max(200).optional(),
  heroImageUrl: mediaUrlTextSchema.optional(),
  // Optional page-level background — same field shape as the section background
  // panel so the inspector can drive both.
  pageBackground: z
    .object({
      backgroundType: z.enum(["none", "color", "image", "gradient"]).optional(),
      backgroundColor: z.string().max(40).optional(),
      backgroundImage: mediaUrlTextSchema.optional(),
      backgroundGradient: z
        .object({
          from: z.string().regex(/^#[0-9a-fA-F]{6}$/),
          to: z.string().regex(/^#[0-9a-fA-F]{6}$/),
          angle: z.number().min(0).max(360),
        })
        .optional(),
      backgroundPosition: z
        .enum([
          "center center",
          "top center",
          "bottom center",
          "left center",
          "right center",
          "top left",
          "top right",
          "bottom left",
          "bottom right",
        ])
        .optional(),
      backgroundSize: z.enum(["cover", "contain", "auto"]).optional(),
      backgroundRepeat: z.enum(["no-repeat", "repeat", "repeat-x", "repeat-y"]).optional(),
      backgroundAttachment: z.enum(["scroll", "fixed"]).optional(),
      overlayColor: z
        .string()
        .regex(/^#[0-9a-fA-F]{6}$/)
        .optional(),
      overlayOpacity: z.number().min(0).max(1).optional(),
    })
    .optional(),
});

// popups
export const popupMediaTypeSchema = z.enum(["image", "video"]);
export const popupAnimationStyleSchema = z.enum(["fade", "scale", "fade-scale"]);
export const popupBackdropStyleSchema = z.enum(["solid", "blur", "gradient"]);
export const popupWidthPresetSchema = z.enum(["auto", "small", "medium", "large"]);
export const popupHeightPresetSchema = z.enum(["auto", "fit", "scroll"]);
export const popupTriggerTypeSchema = z.enum(["image", "button", "link"]);
export const popupCaptionAlignmentSchema = z.enum(["left", "center", "right"]);
export const popupFrequencyModeSchema = z.enum(["every", "once", "interval"]);
export const popupFrequencyIntervalUnitSchema = z.enum(["minutes", "hours", "days"]);

export const popupSchema = z
  .object({
    title: z.string().min(2).max(160),
    mediaType: popupMediaTypeSchema,
    imageUrl: urlSchema.nullable(),
    imageAlt: z.string().min(2).max(200).nullable(),
    videoUrl: urlSchema.nullable(),
    videoAutoplay: z.boolean(),
    videoMuted: z.boolean(),
    videoLoop: z.boolean(),
    videoMaintain16x9: z.boolean(),
    startTime: isoOrDate.nullable(),
    endTime: isoOrDate.nullable(),
    animationStyle: popupAnimationStyleSchema,
    animationDurationMs: z.number().int().min(100).max(2000),
    backdropStyle: popupBackdropStyleSchema,
    backdropOpacity: z.number().min(0).max(1),
    backdropBlur: z.number().min(0).max(40),
    widthPreset: popupWidthPresetSchema,
    heightPreset: popupHeightPresetSchema,
    triggerType: popupTriggerTypeSchema,
    triggerLabel: z.string().min(1).max(80).nullable(),
    captionText: z.string().max(500).nullable(),
    captionShow: z.boolean(),
    captionAlignment: popupCaptionAlignmentSchema,
    frequencyMode: popupFrequencyModeSchema,
    frequencyIntervalValue: z.number().int().min(1).max(10000).nullable(),
    frequencyIntervalUnit: popupFrequencyIntervalUnitSchema.nullable(),
    status: contentStatusSchema,
  })
  .refine(
    (data) => {
      if (!data.startTime || !data.endTime) return true;
      return new Date(data.endTime as string | Date) > new Date(data.startTime as string | Date);
    },
    { message: "endTime must be after startTime", path: ["endTime"] },
  )
  .refine(
    (data) => data.mediaType !== "image" || Boolean(data.imageUrl),
    { message: "Image is required for image popups", path: ["imageUrl"] },
  )
  .refine(
    (data) => data.mediaType !== "video" || Boolean(data.videoUrl),
    { message: "Video URL is required for video popups", path: ["videoUrl"] },
  )
  .refine(
    (data) =>
      data.frequencyMode !== "interval" ||
      (data.frequencyIntervalValue !== null && data.frequencyIntervalValue >= 1),
    {
      message: "Interval value is required when frequency is 'Show on Time Interval'.",
      path: ["frequencyIntervalValue"],
    },
  )
  .refine(
    (data) => data.frequencyMode !== "interval" || data.frequencyIntervalUnit !== null,
    {
      message: "Interval unit is required when frequency is 'Show on Time Interval'.",
      path: ["frequencyIntervalUnit"],
    },
  );

// youtubeSettings
export const youtubeSettingsSchema = z.object({
  channelId: z.string().max(80),
  channelUrl: configurableUrlSchema,
  liveStreamUrl: configurableOptionalUrlSchema,
  uploadsPlaylistId: z.string().max(80).nullable(),
  featuredVideoId: z.string().max(40).nullable(),
  autoFetchLatestSermons: z.boolean(),
  showLiveBanner: z.boolean(),
});

// auditLogs
export const auditLogSchema = z.object({
  actorUid: z.string().min(1),
  actorEmail: emailSchema.nullable(),
  actorRole: userRoleSchema,
  action: auditActionSchema,
  targetType: z.string().min(1).max(80),
  targetId: z.string().min(1).max(200).nullable(),
  targetName: z.string().max(200).nullable(),
  metadata: z.record(z.string(), z.unknown()),
  createdAt: z.unknown(),
});

// menus
export const menuLocationSchema = z.enum(["header", "footer"]);

// "/page", "#", http(s), mailto: or tel: links only (no javascript: etc.).
const menuUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine((url) => isAllowedMenuUrl(url), "Use a site path like /give, or a full https:// link.");

const menuChildItemSchema = z.object({
  id: z.string().min(1).max(80),
  label: z.string().min(1).max(80),
  url: menuUrlSchema,
  openInNewTab: z.boolean(),
  children: z.array(z.any()).max(0).default([]),
});

export const menuItemSchema = z.object({
  id: z.string().min(1).max(80),
  label: z.string().min(1).max(80),
  url: menuUrlSchema,
  openInNewTab: z.boolean(),
  children: z.array(menuChildItemSchema).max(20).default([]),
});

export const menuDocumentSchema = z.object({
  location: menuLocationSchema,
  items: z.array(menuItemSchema).max(30),
});

export const collectionSchemas = {
  users: userSchema,
  homepageSlides: homepageSlideSchema,
  sermons: sermonSchema,
  events: eventSchema,
  ministries: ministrySchema,
  leaders: leaderSchema,
  leaderCategories: leaderCategorySchema,
  announcements: announcementSchema,
  resources: resourceSchema,
  mediaAssets: mediaAssetSchema,
  formSubmissions: formSubmissionSchema,
  siteSettings: siteSettingSchema,
  pages: pageSchema,
  popups: popupSchema,
  youtubeSettings: youtubeSettingsSchema,
  auditLogs: auditLogSchema,
} as const;

export type CollectionSchemaName = keyof typeof collectionSchemas;

/**
 * Validates a CMS partial update (the patch) before it is merged over the
 * existing document; the merged result is then validated in full.
 *
 * - Only keys present in the input are returned. zod 4 applies `.default()`
 *   values even to omitted keys of a `.partial()` object, which would silently
 *   overwrite stored values on merge (e.g. resetting a slide focal point).
 * - Object schemas with refinements cannot be made partial in zod 4. As under
 *   zod 3 (where refined schemas were not ZodObjects), their patch passes
 *   through and relies on the full validation of the merged document.
 */
export function safeParsePartialUpdate(
  schema: z.ZodTypeAny,
  input: unknown,
): z.ZodSafeParseResult<Record<string, unknown>> {
  let partial: z.ZodTypeAny = z.looseObject({});
  if (schema instanceof z.ZodObject) {
    try {
      partial = schema.partial();
    } catch {
      // Refined object schema: keep the pass-through behavior.
    }
  }

  const result = partial.safeParse(input);
  if (!result.success || typeof input !== "object" || input === null) {
    return result as z.ZodSafeParseResult<Record<string, unknown>>;
  }

  const sent = new Set(Object.keys(input));
  const data = Object.fromEntries(
    Object.entries(result.data as Record<string, unknown>).filter(([key]) => sent.has(key)),
  );
  return { success: true, data };
}
