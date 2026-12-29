import "server-only";
import { getFirebaseAdminApp } from "@/lib/firebaseAdmin";

/**
 * Google Cloud Translation (v3) using the Firebase Admin service account,
 * which has the "Cloud Translation API User" role. No extra keys.
 *
 * Everything is sent as HTML so line breaks and "{year}"-style placeholders
 * survive: plain text is escaped, newlines become <br>, placeholders are
 * marked translate="no", and the result is turned back into plain text.
 */

/** Real HTML tags only, so text like "<name>" is still treated as plain text. */
const HTML_TAG = /<\/?(p|br|hr|strong|b|em|i|u|s|a|span|div|ul|ol|li|h[1-6]|blockquote|img|figure|figcaption|table|thead|tbody|tr|td|th|sup|sub|small|code|pre|iframe|section|article)(\s[^<>]*)?\/?>/i;
const MAX_ITEMS = 100;
const MAX_CHARS = 20_000;
const TIMEOUT_MS = 10_000;

export function looksLikeHtml(text: string): boolean {
  return HTML_TAG.test(text);
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function unescapeHtml(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

const protect = (html: string) => html.replace(/\{(\w+)\}/g, '<span translate="no">{$1}</span>');
const unprotect = (html: string) => html.replace(/<span translate="no">\s*(\{\w+\})\s*<\/span>/g, "$1");

/** What is sent to Google for one piece of text. */
export function encodeForTranslation(text: string): string {
  if (looksLikeHtml(text)) return protect(text);
  return protect(escapeHtml(text)).replace(/\r?\n/g, "<br>");
}

/** Google's answer turned back into the same kind of text that was sent. */
export function decodeTranslation(original: string, translated: string): string {
  const html = unprotect(translated);
  if (looksLikeHtml(original)) return html;
  return unescapeHtml(html.replace(/\s*<br\s*\/?>\s?/gi, "\n")).replace(/[ \t]+\n/g, "\n");
}

function chunk(texts: string[]): string[][] {
  const out: string[][] = [];
  let current: string[] = [];
  let size = 0;
  for (const text of texts) {
    if (current.length > 0 && (current.length >= MAX_ITEMS || size + text.length > MAX_CHARS)) {
      out.push(current);
      current = [];
      size = 0;
    }
    current.push(text);
    size += text.length;
  }
  if (current.length > 0) out.push(current);
  return out;
}

async function accessToken(): Promise<string> {
  const credential = getFirebaseAdminApp().options.credential;
  if (!credential) throw new Error("Firebase Admin has no credential for Cloud Translation.");
  return (await credential.getAccessToken()).access_token;
}

function projectId(): string {
  const id = process.env.FIREBASE_ADMIN_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!id) throw new Error("Missing Firebase project id for Cloud Translation.");
  return id;
}

/** English → target language, same order as given. Throws on any failure. */
export async function translateTexts(texts: string[], target: string): Promise<string[]> {
  if (texts.length === 0) return [];
  const token = await accessToken();
  const url = `https://translation.googleapis.com/v3/projects/${projectId()}:translateText`;
  const results: string[] = [];
  for (const group of chunk(texts)) {
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: group.map(encodeForTranslation),
        mimeType: "text/html",
        sourceLanguageCode: "en",
        targetLanguageCode: target,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) {
      throw new Error(`Cloud Translation answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
    }
    const data = (await res.json()) as { translations?: { translatedText?: string }[] };
    const translations = data.translations ?? [];
    if (translations.length !== group.length) throw new Error("Cloud Translation returned a different number of texts.");
    translations.forEach((t, i) => results.push(decodeTranslation(group[i], t.translatedText ?? "")));
  }
  return results;
}
