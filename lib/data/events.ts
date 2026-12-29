import "server-only";

import { getAdminFirestore } from "@/lib/firebaseAdmin";
import { collections } from "@/lib/constants/collections";
import type { ChurchEvent } from "@/types/content";
import { PUBLISHED } from "@/types/shared";
import { nextOccurrence } from "@/lib/recurrence";
import { fromWallClock, toWallClock } from "@/lib/churchTime";
import { eventVisibleUntil } from "@/lib/eventTime";
import { endActionOf } from "@/lib/endActionRules";
import { logDataFallback, serializeData, withReadTimeout, type Serialized } from "./utils";
import { byId, localizeItem, localizeList } from "@/lib/translation/localize";

const SITEMAP_PAST_EVENT_GRACE_DAYS = 30;

/** Sets the church-time clock reading of `date` to "HH:MM", keeping its church-time date. */
export function applyTimeOverride(date: Date, timeOverride: string | null | undefined): Date {
  if (!timeOverride) return date;
  const m = timeOverride.match(/^(\d{2}):(\d{2})$/);
  if (!m) return date;
  const wall = toWallClock(date);
  return fromWallClock({ ...wall, hour: Number(m[1]), minute: Number(m[2]) });
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * One occurrence of a recurring event starting at `occurrence`: the HH:MM
 * overrides when set, else the first event's duration if it is under a day.
 * (Some events store the end of the whole series in endDateTime, which is
 * not the length of one meeting.)
 */
function occurrenceOf<T extends Serialized<ChurchEvent>>(event: T, occurrence: Date, durationMs: number | null): T {
  const start = applyTimeOverride(occurrence, event.recurrenceStartTime);
  let end: Date | null = null;
  if (event.recurrenceEndTime) {
    const sameDayEnd = applyTimeOverride(start, event.recurrenceEndTime);
    if (sameDayEnd > start) end = sameDayEnd;
  } else if (durationMs !== null && durationMs > 0 && durationMs <= DAY_MS) {
    end = new Date(start.getTime() + durationMs);
  }
  return { ...event, startDateTime: start.toISOString(), endDateTime: end ? end.toISOString() : null };
}

/**
 * The instance of `event` to show as upcoming at `now`, or null when it is
 * over. Single events stay listed until they end (or until the end of their
 * last day when no end time is set). Recurring events show the occurrence
 * that is going on now or comes next, with start and end moved to it.
 */
export function upcomingInstance<T extends Serialized<ChurchEvent>>(event: T, now: Date): T | null {
  const start = event.startDateTime ? new Date(event.startDateTime as string) : null;
  if (!start || Number.isNaN(start.getTime())) return null;

  if (event.recurring !== true || !event.recurrenceRule) {
    const visibleUntil = eventVisibleUntil(event);
    return visibleUntil && visibleUntil >= now ? event : null;
  }

  const end = event.endDateTime ? new Date(event.endDateTime as string) : null;
  const durationMs = end && !Number.isNaN(end.getTime()) ? end.getTime() - start.getTime() : null;

  // An occurrence lasts at most a day, so start looking a day back and step
  // forward past any occurrence that is already over.
  let after = new Date(now.getTime() - DAY_MS);
  for (let attempt = 0; attempt < 3; attempt++) {
    const next = nextOccurrence(event.recurrenceRule, start, after);
    if (!next) return null;
    const instance = occurrenceOf(event, next, durationMs);
    const visibleUntil = eventVisibleUntil(instance);
    if (visibleUntil && visibleUntil >= now) return instance;
    after = new Date(next.getTime() + 1);
  }
  return null;
}

/**
 * True once `event` is over: a single event after it stops being upcoming, a
 * recurring one after the last occurrence its rule allows. Items without a
 * valid start never end.
 */
export function eventHasEnded(event: Serialized<ChurchEvent>, now: Date): boolean {
  const start = event.startDateTime ? new Date(event.startDateTime as string) : null;
  if (!start || Number.isNaN(start.getTime())) return false;

  if (event.recurring === true && event.recurrenceRule) {
    // A series ends only when its rule says so. nextOccurrence gives up after
    // a fixed number of steps (about four years of a weekly series), and that
    // must not read as "over" for a series that never ends.
    if (event.endsNever === true) return false;
    const rule = String(event.recurrenceRule).toUpperCase().replace(/^RRULE:/, "");
    if (!/(^|;)\s*(COUNT|UNTIL)=/.test(rule)) return false;
    const until = rule.match(/UNTIL=(\d{4})(\d{2})(\d{2})/);
    if (until && now.getTime() < Date.UTC(Number(until[1]), Number(until[2]) - 1, Number(until[3]))) {
      return false;
    }
  }

  return upcomingInstance(event, now) === null;
}

function dateFromValue(value: unknown): Date | null {
  if (!value) {
    return null;
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value === "string") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  if (typeof value === "object" && value && "toDate" in value) {
    const timestamp = value as { toDate?: () => Date };
    return typeof timestamp.toDate === "function" ? dateFromValue(timestamp.toDate()) : null;
  }

  return null;
}

async function getUpcomingEventsEnglish(limit?: number): Promise<Serialized<ChurchEvent>[]> {
  try {
    const db = getAdminFirestore();
    const now = new Date();

    // Fetch all published events ordered by original start. We need to consider
    // recurring events whose original startDateTime is in the past but whose
    // next occurrence is still upcoming, so we cannot rely on the Firestore
    // `>= now` filter alone — we filter in memory below.
    const snapshot = await withReadTimeout(
      db
        .collection(collections.events)
        .where("status", "==", PUBLISHED)
        .orderBy("startDateTime", "asc")
        .get(),
    );

    const items: { event: Serialized<ChurchEvent>; effectiveStart: number }[] = [];

    for (const doc of snapshot.docs) {
      const raw = serializeData({
        id: doc.id,
        ...doc.data(),
      } as unknown as ChurchEvent);
      const instance = upcomingInstance(raw, now);
      if (instance) {
        items.push({ event: instance, effectiveStart: new Date(instance.startDateTime as string).getTime() });
      }
    }

    items.sort((a, b) => a.effectiveStart - b.effectiveStart);

    const sliced = typeof limit === "number" ? items.slice(0, limit) : items;
    return sliced.map((i) => i.event);
  } catch (error) {
    logDataFallback("getUpcomingEvents", error);
    return [];
  }
}

/**
 * Events for the homepage: featured upcoming events first, then the next
 * upcoming ones, up to `limit`, shown in date order.
 */
export async function getHomepageEvents(limit = 3): Promise<Serialized<ChurchEvent>[]> {
  const upcoming = await getUpcomingEvents();
  const featured = upcoming.filter((event) => event.featured === true);
  const others = upcoming.filter((event) => event.featured !== true);
  const chosen = new Set([...featured, ...others].slice(0, limit));
  return upcoming.filter((event) => chosen.has(event));
}

export async function getPublishedEventsForSitemap(): Promise<Serialized<ChurchEvent>[]> {
  try {
    const db = getAdminFirestore();
    const snapshot = await withReadTimeout(
      db
        .collection(collections.events)
        .where("status", "==", PUBLISHED)
        .orderBy("startDateTime", "desc")
        .get(),
    );

    const now = new Date();
    const cutoff = new Date(now);
    cutoff.setDate(cutoff.getDate() - SITEMAP_PAST_EVENT_GRACE_DAYS);

    return snapshot.docs
      .map((doc) => serializeData({ id: doc.id, ...doc.data() } as unknown as ChurchEvent))
      .filter((event) => {
        // Ended events with an end action are off the website.
        if (endActionOf(event) && eventHasEnded(event, now)) return false;
        const eventEnd = dateFromValue(event.endDateTime) ?? dateFromValue(event.startDateTime);
        return eventEnd ? eventEnd >= cutoff : true;
      });
  } catch (error) {
    logDataFallback("getPublishedEventsForSitemap", error);
    return [];
  }
}

async function getEventBySlugEnglish(slug: string): Promise<Serialized<ChurchEvent> | null> {
  try {
    const db = getAdminFirestore();
    const snapshot = await withReadTimeout(
      db
        .collection(collections.events)
        .where("status", "==", PUBLISHED)
        .where("slug", "==", slug)
        .limit(1)
        .get(),
    );

    if (snapshot.empty) return null;
    const event = serializeData(
      { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as unknown as ChurchEvent,
    );
    // Recurring events show their current or next occurrence; past events
    // keep their own dates so shared links still work, unless an end action
    // takes them off the website once they are over.
    const now = new Date();
    if (endActionOf(event) && eventHasEnded(event, now)) return null;
    return upcomingInstance(event, now) ?? event;
  } catch (error) {
    logDataFallback("getEventBySlug", error);
    return null;
  }
}

// Public pages get these in the page's language (lib/translation).
export async function getUpcomingEvents(...args: Parameters<typeof getUpcomingEventsEnglish>) {
  return localizeList("event", await getUpcomingEventsEnglish(...args), byId((item) => item.title));
}

export async function getEventBySlug(...args: Parameters<typeof getEventBySlugEnglish>) {
  return localizeItem("event", await getEventBySlugEnglish(...args), byId((item) => item.title));
}
