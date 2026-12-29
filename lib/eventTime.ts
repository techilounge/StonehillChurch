/**
 * How an event's date and time read on the public site. Everything is shown
 * in the church's time zone, whatever time zone the server runs in.
 */
import { endOfChurchDay, formatChurch, toWallClock } from "@/lib/churchTime";
import type { Locale } from "@/lib/i18n/config";
import { messagesFor } from "@/lib/i18n/messages";

export type EventTimeMode = "timed" | "allDay" | "tba";

type EventTimeFields = {
  startDateTime?: unknown;
  endDateTime?: unknown;
  timeMode?: unknown;
};

export function toEventDate(value: unknown): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === "string" && value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  if (typeof value === "object" && value !== null && "toDate" in value) {
    const toDate = (value as { toDate?: unknown }).toDate;
    return typeof toDate === "function" ? toEventDate(toDate.call(value)) : null;
  }
  return null;
}

export function eventTimeMode(event: EventTimeFields): EventTimeMode {
  return event.timeMode === "allDay" || event.timeMode === "tba" ? event.timeMode : "timed";
}

function sameChurchDay(a: Date, b: Date): boolean {
  const x = toWallClock(a);
  const y = toWallClock(b);
  return x.year === y.year && x.month === y.month && x.day === y.day;
}

const LONG_DATE: Intl.DateTimeFormatOptions = { weekday: "long", month: "long", day: "numeric", year: "numeric" };
const TIME: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" };

/** "Saturday, December 26, 2026", or a range when the event spans days. */
export function formatEventDate(event: EventTimeFields, locale?: Locale): string {
  const start = toEventDate(event.startDateTime);
  if (!start) return "";
  const end = toEventDate(event.endDateTime);
  const startText = formatChurch(start, LONG_DATE, locale);
  if (!end || end <= start || sameChurchDay(start, end)) return startText;
  return `${startText} – ${formatChurch(end, LONG_DATE, locale)}`;
}

/** "7:00 PM – 8:30 PM", "7:00 PM", "All day" or "Time to be announced". */
export function formatEventTime(event: EventTimeFields, locale?: Locale): string {
  const mode = eventTimeMode(event);
  if (mode === "allDay") return messagesFor(locale).events.allDay;
  if (mode === "tba") return messagesFor(locale).events.tba;
  const start = toEventDate(event.startDateTime);
  if (!start) return "";
  const end = toEventDate(event.endDateTime);
  const startText = formatChurch(start, TIME, locale);
  if (!end || end <= start) return startText;
  const endText = formatChurch(end, TIME, locale);
  return endText === startText ? startText : `${startText} – ${endText}`;
}

/** Short month and day for date badges: { month: "DEC", day: "26" }. */
export function eventDateBadge(event: EventTimeFields, locale?: Locale): { month: string; day: string } | null {
  const start = toEventDate(event.startDateTime);
  if (!start) return null;
  return {
    // Spanish short months end in a period ("dic.") on some systems.
    month: formatChurch(start, { month: "short" }, locale).replace(/\.$/, "").toUpperCase(),
    day: formatChurch(start, { day: "2-digit" }, locale),
  };
}

/**
 * When an event stops being "upcoming": its end time, else the end of its
 * last day. A start time alone keeps the event listed for the rest of that
 * day, so it does not vanish the moment it begins.
 */
export function eventVisibleUntil(event: EventTimeFields): Date | null {
  const start = toEventDate(event.startDateTime);
  if (!start) return null;
  const end = toEventDate(event.endDateTime);
  if (end && end > start) {
    return eventTimeMode(event) === "timed" ? end : endOfChurchDay(end);
  }
  return endOfChurchDay(start);
}
