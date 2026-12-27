import "server-only";

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Shareable preview links. The link carries a random token; the page's record
 * stores only its SHA-256 hash and an expiry, so a leaked database export does
 * not leak working links, and replacing or clearing the hash revokes the link.
 */

export const PREVIEW_COOKIE = "sh_page_preview";
export const PREVIEW_DAYS = 7;

export type StoredPreviewToken = { hash: string; expiresAt: unknown; createdBy?: string };

export function newPreviewToken(): { token: string; hash: string; expiresAt: Date } {
  const token = randomBytes(24).toString("base64url");
  return { token, hash: hashPreviewToken(token), expiresAt: new Date(Date.now() + PREVIEW_DAYS * 24 * 60 * 60 * 1000) };
}

export function hashPreviewToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function expiryOf(value: unknown): number {
  if (value && typeof (value as { toMillis?: unknown }).toMillis === "function") return (value as { toMillis: () => number }).toMillis();
  if (value instanceof Date) return value.getTime();
  if (typeof value === "string") return Date.parse(value);
  return 0;
}

export function previewTokenValid(token: string, stored: unknown, now = Date.now()): boolean {
  if (!token || !stored || typeof stored !== "object") return false;
  const { hash, expiresAt } = stored as StoredPreviewToken;
  if (typeof hash !== "string" || hash.length !== 64) return false;
  if (!(expiryOf(expiresAt) > now)) return false;
  const a = Buffer.from(hashPreviewToken(token), "hex");
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Cookie value: "<recordId>.<token>". */
export function previewCookieValue(recordId: string, token: string): string {
  return `${recordId}.${token}`;
}

export function previewCookieMatches(cookie: string | undefined, recordId: string, stored: unknown): boolean {
  if (!cookie) return false;
  const dot = cookie.indexOf(".");
  if (dot <= 0) return false;
  if (cookie.slice(0, dot) !== recordId) return false;
  return previewTokenValid(cookie.slice(dot + 1), stored);
}
