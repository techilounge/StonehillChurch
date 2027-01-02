/** Feed-address check for the Podcast block; no parser, so it is safe in the browser bundle. */
/** Most episodes a block can show, and how many the parser keeps. */
export const MAX_PODCAST_EPISODES = 20;
export const DEFAULT_PODCAST_EPISODES = 5;

const BLOCKED_HOST = /(^|\.)(localhost|local|internal|localdomain|home|lan)$/i;

/**
 * Whether a pasted feed address may be fetched by the server: an http(s) web
 * address on a named host with the default port and no login. IP addresses and
 * local names are refused so the server cannot be pointed at its own network.
 */
export function checkFeedUrl(raw: string | null | undefined): { ok: true; url: URL } | { ok: false; reason: string } {
  const value = (raw ?? "").trim();
  if (!value) return { ok: false, reason: "Paste the podcast's RSS feed address (it usually ends in .xml or /rss)." };
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { ok: false, reason: "This is not a web address." };
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return { ok: false, reason: "The feed address must start with https://." };
  if (url.username || url.password) return { ok: false, reason: "The feed address must not contain a user name or password." };
  if (url.port) return { ok: false, reason: "The feed address must not name a port." };
  const host = url.hostname.replace(/\.$/, "");
  const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith("[") || host.includes(":");
  if (isIp || !host.includes(".") || BLOCKED_HOST.test(host)) {
    return { ok: false, reason: "The feed must be on a public website (not an IP address or local name)." };
  }
  return { ok: true, url };
}
