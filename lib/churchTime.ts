/**
 * Wall-clock time in the church's time zone, independent of where the code
 * runs. Vercel runs in UTC and editors' browsers may not be in Central time,
 * so event times are always entered, repeated and displayed in
 * CHURCH_TIME_ZONE. Uses Intl only (no date library).
 */
import { CHURCH_TIME_ZONE } from "@/lib/utils";
import type { Locale } from "@/lib/i18n/config";
import { intlLocale, withClock } from "@/lib/i18n/format";

export { CHURCH_TIME_ZONE };

export type WallClock = {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number;
  minute: number;
};

const partsFormatters = new Map<string, Intl.DateTimeFormat>();

function partsFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = partsFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    partsFormatters.set(timeZone, formatter);
  }
  return formatter;
}

/** The wall-clock reading in `timeZone` at instant `date`. */
export function toWallClock(date: Date, timeZone = CHURCH_TIME_ZONE): WallClock & { second: number } {
  const parts: Record<string, number> = {};
  for (const part of partsFormatter(timeZone).formatToParts(date)) {
    if (part.type !== "literal") parts[part.type] = Number(part.value);
  }
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour === 24 ? 0 : parts.hour,
    minute: parts.minute,
    second: parts.second,
  };
}

/** Offset of `timeZone` from UTC at `date`, in milliseconds (Central: -5h or -6h). */
function offsetAt(date: Date, timeZone: string): number {
  const w = toWallClock(date, timeZone);
  const asUtc = Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute, w.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/**
 * The instant at which clocks in `timeZone` read the given wall-clock time.
 * A time skipped by a DST jump resolves to the instant an hour later; a
 * repeated time resolves to its first occurrence.
 */
export function fromWallClock(wall: WallClock, timeZone = CHURCH_TIME_ZONE): Date {
  const naive = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute);
  const first = naive - offsetAt(new Date(naive), timeZone);
  const second = naive - offsetAt(new Date(first), timeZone);
  if (first === second) return new Date(first);
  // Near a transition the two guesses differ; prefer the one that reads back
  // as the requested wall-clock time, else the later one (skipped hour).
  const check = toWallClock(new Date(Math.min(first, second)), timeZone);
  return check.hour === wall.hour && check.minute === wall.minute
    ? new Date(Math.min(first, second))
    : new Date(Math.max(first, second));
}

const pad = (n: number) => String(n).padStart(2, "0");

/** ISO instant → "YYYY-MM-DDTHH:MM" for <input type="datetime-local">, in church time. */
export function isoToChurchDatetimeLocal(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const w = toWallClock(date);
  return `${w.year}-${pad(w.month)}-${pad(w.day)}T${pad(w.hour)}:${pad(w.minute)}`;
}

/** ISO instant → "YYYY-MM-DD" for <input type="date">, in church time. */
export function isoToChurchDateInput(iso: string | null | undefined): string {
  return isoToChurchDatetimeLocal(iso).slice(0, 10);
}

/** "YYYY-MM-DDTHH:MM" or "YYYY-MM-DD" (midnight) in church time → ISO instant. */
export function churchLocalToIso(value: string): string | null {
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/);
  if (!m) return null;
  return fromWallClock({
    year: Number(m[1]),
    month: Number(m[2]),
    day: Number(m[3]),
    hour: m[4] ? Number(m[4]) : 0,
    minute: m[5] ? Number(m[5]) : 0,
  }).toISOString();
}

/** End of the church-time day containing `date` (23:59:59.999). */
export function endOfChurchDay(date: Date): Date {
  const w = toWallClock(date);
  const nextMidnight = fromWallClock({ year: w.year, month: w.month, day: w.day + 1, hour: 0, minute: 0 });
  return new Date(nextMidnight.getTime() - 1);
}

/** Formats an instant in church time, in the given site language (English by default). */
export function formatChurch(date: Date, options: Intl.DateTimeFormatOptions, locale?: Locale): string {
  return date.toLocaleString(intlLocale(locale), { ...withClock(options), timeZone: CHURCH_TIME_ZONE });
}
