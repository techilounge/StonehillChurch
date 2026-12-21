import type { ContentStatus, EndAction } from "@/types/shared";

/**
 * End actions: what happens to a published event or announcement once it is
 * over. Plain helpers shared by the admin UI, the public data layer and the
 * scheduled job (lib/endActions.ts decides when an item is over).
 */

export const END_ACTION_MODULES = ["events", "announcements"] as const;

export type EndActionModule = (typeof END_ACTION_MODULES)[number];

export type AppliedEndAction = Exclude<EndAction, "none">;

/** The status each end action moves an item to. */
export const END_ACTION_STATUS: Record<AppliedEndAction, ContentStatus> = {
  draft: "draft",
  archive: "archived",
  trash: "trashed",
};

export const END_ACTION_LABELS: Record<EndAction, string> = {
  none: "Keep as is",
  draft: "Set as draft",
  archive: "Archive",
  trash: "Move to Trash",
};

export function isEndActionModule(module: string): module is EndActionModule {
  return (END_ACTION_MODULES as readonly string[]).includes(module);
}

/** The item's end action, or null when it is left as it is. */
export function endActionOf(doc: { endAction?: unknown }): AppliedEndAction | null {
  const action = doc.endAction;
  return action === "draft" || action === "archive" || action === "trash" ? action : null;
}

/** Fields that decide when an item ends, or what happens then. */
export const END_SCHEDULE_FIELDS: Record<EndActionModule, readonly string[]> = {
  events: [
    "endAction",
    "startDateTime",
    "endDateTime",
    "timeMode",
    "recurring",
    "recurrenceRule",
    "recurrenceStartTime",
    "recurrenceEndTime",
    "endsNever",
  ],
  announcements: ["endAction", "startDate", "endDate"],
};

function comparable(value: unknown): unknown {
  if (value instanceof Date) return value.getTime();
  if (typeof value === "object" && value !== null && "toDate" in value) {
    const toDate = (value as { toDate?: unknown }).toDate;
    if (typeof toDate === "function") return (toDate.call(value) as Date).getTime();
  }
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
    const time = Date.parse(value);
    if (!Number.isNaN(time)) return time;
  }
  return value ?? null;
}

/**
 * True when an edit changes when the item ends or what happens then, so an
 * end action that already ran should run again at the new end.
 */
export function endScheduleChanged(
  module: EndActionModule,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
): boolean {
  return END_SCHEDULE_FIELDS[module].some(
    (field) => comparable(before[field]) !== comparable(after[field]),
  );
}
