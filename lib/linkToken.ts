/**
 * One-time tokens (admin invites, password resets) travel in the URL fragment:
 * `/admin/invite#token=...`. Browsers never send the fragment to a server, so
 * the token stays out of access logs and Referer headers.
 */
export function buildTokenLink(origin: string, path: string, token: string): string {
  const url = new URL(path, origin);
  url.hash = new URLSearchParams({ token }).toString();
  return url.toString();
}

/**
 * Reads the token from a link. Also accepts the older `?token=` form so links
 * emailed before the switch keep working until they expire.
 */
export function readLinkToken(location: { hash: string; search: string }): string | null {
  const fromHash = new URLSearchParams(location.hash.replace(/^#/, "")).get("token")?.trim();
  const fromQuery = new URLSearchParams(location.search).get("token")?.trim();
  return fromHash || fromQuery || null;
}
