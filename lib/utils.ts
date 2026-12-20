import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * The church's time zone (Pflugerville, TX). Format timestamps with it so the
 * server (UTC on Vercel) and every browser render the same text; formatting
 * without a time zone makes React hydration fail near midnight.
 */
export const CHURCH_TIME_ZONE = "America/Chicago";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(value: string | Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

/** The message of a thrown Error, or the fallback for anything else (or an empty message). */
export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}
