/**
 * Event times are entered, repeated and shown in church time (Central),
 * whatever time zone the code runs in. CI runs these in UTC and developers in
 * Central, so a hidden dependency on the machine's time zone fails one of them.
 */
import { describe, expect, it, vi } from "vitest";
import {
  churchLocalToIso,
  endOfChurchDay,
  fromWallClock,
  isoToChurchDateInput,
  isoToChurchDatetimeLocal,
  toWallClock,
} from "@/lib/churchTime";
import { nextOccurrence, defaultRecurrenceState } from "@/lib/recurrence";
import {
  eventDateBadge,
  eventVisibleUntil,
  formatEventDate,
  formatEventTime,
} from "@/lib/eventTime";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/firebaseAdmin", () => ({ getAdminFirestore: () => ({}) }));
const { applyTimeOverride, upcomingInstance: upcoming } = await import("@/lib/data/events");
// Test fixtures carry only the fields the logic reads.
const upcomingInstance = (event: object, now: Date) =>
  upcoming(event as Parameters<typeof upcoming>[0], now) as { startDateTime: unknown; endDateTime: unknown } | null;

const iso = (value: string) => new Date(value).toISOString();

describe("church time conversions", () => {
  it("reads Central wall-clock time in both DST states", () => {
    expect(toWallClock(new Date("2026-07-01T00:00:00Z"))).toMatchObject({ month: 6, day: 30, hour: 19 }); // CDT
    expect(toWallClock(new Date("2026-12-01T00:00:00Z"))).toMatchObject({ month: 11, day: 30, hour: 18 }); // CST
  });

  it("turns Central wall-clock time into the right instant", () => {
    expect(fromWallClock({ year: 2026, month: 7, day: 1, hour: 19, minute: 0 }).toISOString()).toBe("2026-07-02T00:00:00.000Z");
    expect(fromWallClock({ year: 2026, month: 12, day: 26, hour: 0, minute: 0 }).toISOString()).toBe("2026-12-26T06:00:00.000Z");
  });

  it("handles the DST change days", () => {
    // 2026-03-08 02:30 does not exist in Central; it resolves an hour later.
    expect(fromWallClock({ year: 2026, month: 3, day: 8, hour: 2, minute: 30 }).toISOString()).toBe("2026-03-08T08:30:00.000Z");
    // 2026-11-01 01:30 happens twice; the first (CDT) is used.
    expect(fromWallClock({ year: 2026, month: 11, day: 1, hour: 1, minute: 30 }).toISOString()).toBe("2026-11-01T06:30:00.000Z");
  });

  it("round-trips form input values", () => {
    expect(churchLocalToIso("2027-01-08T19:00")).toBe("2027-01-09T01:00:00.000Z");
    expect(isoToChurchDatetimeLocal("2027-01-09T01:00:00.000Z")).toBe("2027-01-08T19:00");
    expect(churchLocalToIso("2026-12-26")).toBe("2026-12-26T06:00:00.000Z");
    expect(isoToChurchDateInput("2026-12-26T06:00:00.000Z")).toBe("2026-12-26");
    expect(churchLocalToIso("26/12/2026")).toBeNull();
  });

  it("finds the end of the church day", () => {
    expect(endOfChurchDay(new Date("2026-12-26T18:30:00Z")).toISOString()).toBe("2026-12-27T05:59:59.999Z");
  });
});

describe("recurring events repeat in church time", () => {
  it("keeps 7 PM Central across the end of DST", () => {
    const anchor = new Date(churchLocalToIso("2026-10-28T19:00")!); // a Wednesday, CDT
    const next = nextOccurrence("FREQ=WEEKLY;BYDAY=WE", anchor, new Date("2026-10-29T01:00:00Z"));
    expect(next?.toISOString()).toBe("2026-11-05T01:00:00.000Z"); // Wed Nov 4, 7 PM CST
    expect(isoToChurchDatetimeLocal(next!.toISOString())).toBe("2026-11-04T19:00");
  });

  it("uses the Central weekday, not the UTC one", () => {
    // Tuesday 9 PM Central is already Wednesday in UTC.
    const anchor = new Date("2026-05-13T02:00:00Z");
    const next = nextOccurrence("FREQ=WEEKLY;BYDAY=TU", anchor, new Date("2026-05-14T00:00:00Z"));
    expect(isoToChurchDatetimeLocal(next!.toISOString())).toBe("2026-05-19T21:00");
  });

  it("treats UNTIL as the end of that day in church time", () => {
    const anchor = new Date(churchLocalToIso("2026-12-02T19:00")!);
    const rule = "FREQ=WEEKLY;BYDAY=WE;UNTIL=20261216T235959Z";
    expect(nextOccurrence(rule, anchor, new Date("2026-12-16T12:00:00Z"))?.toISOString()).toBe("2026-12-17T01:00:00.000Z");
    expect(nextOccurrence(rule, anchor, new Date("2026-12-17T02:00:00Z"))).toBeNull();
  });

  it("monthly by position and daily rules", () => {
    const anchor = new Date(churchLocalToIso("2026-01-03T10:00")!); // first Saturday
    const firstSat = nextOccurrence("FREQ=MONTHLY;BYDAY=1SA", anchor, new Date("2026-06-02T00:00:00Z"));
    expect(isoToChurchDatetimeLocal(firstSat!.toISOString())).toBe("2026-06-06T10:00");
    const daily = nextOccurrence("FREQ=DAILY;COUNT=3", anchor, new Date("2026-01-10T00:00:00Z"));
    expect(daily).toBeNull();
  });

  it("keeps old daily and weekly series visible without walking from their anchor", () => {
    const dailyAnchor = new Date(churchLocalToIso("2019-01-01T07:00")!);
    const daily = nextOccurrence(
      "FREQ=DAILY",
      dailyAnchor,
      new Date(churchLocalToIso("2026-12-22T08:00")!),
    );
    expect(isoToChurchDatetimeLocal(daily!.toISOString())).toBe("2026-12-23T07:00");

    const weeklyAnchor = new Date(churchLocalToIso("2019-01-05T10:00")!);
    const weekly = nextOccurrence(
      "FREQ=WEEKLY;BYDAY=SA",
      weeklyAnchor,
      new Date(churchLocalToIso("2026-12-22T08:00")!),
    );
    expect(isoToChurchDatetimeLocal(weekly!.toISOString())).toBe("2026-12-26T10:00");
  });

  it("keeps COUNT exact when a daily search jumps past 1,500 occurrences", () => {
    const anchor = new Date(churchLocalToIso("2020-01-01T07:00")!);
    const withinCount = nextOccurrence(
      "FREQ=DAILY;COUNT=1800",
      anchor,
      new Date(churchLocalToIso("2024-11-01T08:00")!),
    );
    expect(isoToChurchDatetimeLocal(withinCount!.toISOString())).toBe("2024-11-02T07:00");

    expect(
      nextOccurrence(
        "FREQ=DAILY;COUNT=1800",
        anchor,
        new Date(churchLocalToIso("2025-01-01T08:00")!),
      ),
    ).toBeNull();
  });

  it("keeps COUNT exact for an old weekly rule with several weekdays", () => {
    const anchor = new Date(churchLocalToIso("2020-01-01T07:00")!); // Wednesday
    const after = new Date(churchLocalToIso("2025-01-01T08:00")!);
    const unlimited = nextOccurrence("FREQ=WEEKLY;BYDAY=MO,FR", anchor, after);
    const counted = nextOccurrence("FREQ=WEEKLY;BYDAY=MO,FR;COUNT=600", anchor, after);
    expect(counted?.toISOString()).toBe(unlimited?.toISOString());

    expect(
      nextOccurrence(
        "FREQ=WEEKLY;BYDAY=MO,FR;COUNT=600",
        anchor,
        new Date(churchLocalToIso("2026-01-01T08:00")!),
      ),
    ).toBeNull();
  });

  it("defaults the editor's weekday from church time", () => {
    expect(defaultRecurrenceState(new Date("2026-05-13T02:00:00Z")).byDay).toEqual(["TU"]);
  });

  it("applies HH:MM overrides in church time", () => {
    expect(applyTimeOverride(new Date("2026-12-24T03:00:00Z"), "19:00").toISOString()).toBe("2026-12-24T01:00:00.000Z");
  });
});

const baseEvent = {
  id: "e1",
  title: "Event",
  slug: "event",
  location: "Stonehill SDA Church",
  recurring: false,
  recurrenceRule: null,
} as const;

describe("what the public pages show", () => {
  it("a timed event with an end", () => {
    const event = { startDateTime: iso("2027-01-09T01:00:00Z"), endDateTime: iso("2027-01-09T02:30:00Z") };
    expect(formatEventDate(event)).toBe("Friday, January 8, 2027");
    expect(formatEventTime(event)).toBe("7:00 PM – 8:30 PM");
    expect(eventDateBadge(event)).toEqual({ month: "JAN", day: "08" });
  });

  it("a timed event without an end", () => {
    expect(formatEventTime({ startDateTime: iso("2027-01-09T01:00:00Z"), endDateTime: null })).toBe("7:00 PM");
  });

  it("all-day and time-to-be-announced events", () => {
    const day = { startDateTime: churchLocalToIso("2026-12-26"), endDateTime: null };
    expect(formatEventDate({ ...day, timeMode: "tba" })).toBe("Saturday, December 26, 2026");
    expect(formatEventTime({ ...day, timeMode: "tba" })).toBe("Time to be announced");
    expect(formatEventTime({ ...day, timeMode: "allDay" })).toBe("All day");
    expect(
      formatEventDate({ ...day, timeMode: "allDay", endDateTime: churchLocalToIso("2026-12-28") }),
    ).toBe("Saturday, December 26, 2026 – Monday, December 28, 2026");
  });

  it("an event stays listed for the rest of its day, and all-day events through their last day", () => {
    const tba = { startDateTime: churchLocalToIso("2026-12-26"), endDateTime: null, timeMode: "tba" };
    expect(eventVisibleUntil(tba)?.toISOString()).toBe("2026-12-27T05:59:59.999Z");
    const multi = { ...tba, timeMode: "allDay", endDateTime: churchLocalToIso("2026-12-28") };
    expect(eventVisibleUntil(multi)?.toISOString()).toBe("2026-12-29T05:59:59.999Z");
  });
});

describe("upcoming events", () => {
  it("a single event is listed until it is over", () => {
    const event = { ...baseEvent, startDateTime: iso("2026-12-26T18:30:00Z"), endDateTime: null };
    expect(upcomingInstance(event, new Date("2026-12-26T20:00:00Z"))).not.toBeNull();
    expect(upcomingInstance(event, new Date("2026-12-27T07:00:00Z"))).toBeNull();
  });

  it("the production prayer meeting shows the next Wednesday at 7–8 PM Central", () => {
    // Stored values as of 2026-12-19: the anchor is Tue 9 PM Central and the
    // end field holds the end of the series, not one meeting.
    const prayer = {
      ...baseEvent,
      recurring: true,
      recurrenceRule: "FREQ=WEEKLY;BYDAY=WE",
      recurrenceStartTime: "19:00",
      recurrenceEndTime: "20:00",
      startDateTime: iso("2026-05-13T02:00:00Z"),
      endDateTime: iso("2026-09-13T03:30:00Z"),
    };
    const shown = upcomingInstance(prayer, new Date("2026-12-19T22:00:00Z"))!;
    expect(formatEventDate(shown)).toBe("Wednesday, December 23, 2026");
    expect(formatEventTime(shown)).toBe("7:00 PM – 8:00 PM");
  });

  it("a recurring event that is happening now is still shown", () => {
    const weekly = {
      ...baseEvent,
      recurring: true,
      recurrenceRule: "FREQ=WEEKLY;BYDAY=WE",
      startDateTime: churchLocalToIso("2026-12-02T19:00"),
      endDateTime: churchLocalToIso("2026-12-02T20:00"),
    };
    const duringMeeting = new Date(churchLocalToIso("2026-12-23T19:30")!);
    expect(isoToChurchDatetimeLocal(upcomingInstance(weekly, duringMeeting)!.startDateTime as string)).toBe("2026-12-23T19:00");
    const afterMeeting = new Date(churchLocalToIso("2026-12-23T20:30")!);
    expect(isoToChurchDatetimeLocal(upcomingInstance(weekly, afterMeeting)!.startDateTime as string)).toBe("2026-12-30T19:00");
  });
});
