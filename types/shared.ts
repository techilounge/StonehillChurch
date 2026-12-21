import type { FieldValue, Timestamp } from "firebase-admin/firestore";

export const PUBLISHED = "published";

// "trashed": in the admin Trash, hidden everywhere until restored or deleted.
export const CONTENT_STATUSES = ["draft", PUBLISHED, "archived", "trashed"] as const;

export type ContentStatus = (typeof CONTENT_STATUSES)[number];

/**
 * What happens to a published event or announcement once it has ended.
 * "none" (or no value) leaves it as it is.
 */
export const END_ACTIONS = ["none", "draft", "archive", "trash"] as const;

export type EndAction = (typeof END_ACTIONS)[number];

export const FORM_SUBMISSION_STATUSES = [
  "new",
  "in_review",
  "completed",
  "archived",
] as const;

export type FormSubmissionStatus = (typeof FORM_SUBMISSION_STATUSES)[number];

export type FirestoreTimestampLike = Timestamp | FieldValue | Date | string | null;

export type AuditFields = {
  createdAt: FirestoreTimestampLike;
  updatedAt: FirestoreTimestampLike;
  createdBy: string | null;
  updatedBy: string | null;
};

export type WithId<T> = T & { id: string };
