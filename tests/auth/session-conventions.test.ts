/**
 * Guards the admin session conventions (see the header of
 * lib/api/adminSession.ts) by reading the source tree:
 *
 * - API route handlers authenticate with requireAdminSessionForRequest.
 * - Pages, layouts and server actions use getCurrentAdminSession.
 * - Signed-in admin pages live in app/admin/(console), whose layout always
 *   checks the session; only the signed-out pages sit outside it.
 * - Every permission is checked somewhere, so none is dead weight.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ADMIN_PERMISSIONS } from "@/lib/permissions";

const ROOT = path.resolve(__dirname, "../..");

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const rel = (file: string) => path.relative(ROOT, file).split(path.sep).join("/");
const read = (file: string) => readFileSync(file, "utf8");

const apiRoutes = walk(path.join(ROOT, "app/api")).filter((f) => f.endsWith("route.ts"));

// Handlers reachable without an admin session on purpose ("file METHOD");
// each does its own checks (App Check, rate limits, one-time tokens).
const PUBLIC_HANDLERS = new Set([
  "app/api/admin/password-reset/route.ts POST",
  "app/api/admin/password-reset/route.ts PATCH", // completes a reset with its one-time token
  "app/api/admin/users/invites/accept/route.ts POST",
  "app/api/admin/users/invites/lookup/route.ts POST",
  "app/api/auth/route.ts POST", // exchanges a Firebase ID token for a session
  "app/api/auth/route.ts DELETE", // sign-out
  "app/api/forms/route.ts POST", // public form submissions
  "app/api/live-status/route.ts GET",
]);

/** Splits a route file into its exported handlers and their bodies. */
function handlers(file: string): Array<{ key: string; body: string }> {
  const source = read(path.join(ROOT, file));
  const parts = source.split(/(?=export async function (?:GET|POST|PUT|PATCH|DELETE)\b)/);
  return parts
    .map((body) => ({ method: body.match(/^export async function (\w+)/)?.[1], body }))
    .filter((h): h is { method: string; body: string } => Boolean(h.method))
    .map((h) => ({ key: `${file} ${h.method}`, body: h.body }));
}

const allHandlers = apiRoutes.map(rel).flatMap(handlers);

describe("API routes", () => {
  it.each(apiRoutes.map(rel))("%s does not use the page helper", (file) => {
    expect(read(path.join(ROOT, file))).not.toContain("getCurrentAdminSession");
  });

  it.each(allHandlers.filter((h) => !PUBLIC_HANDLERS.has(h.key)).map((h) => [h.key, h.body]))(
    "%s checks the admin session",
    (_key, body) => {
      expect(body).toMatch(/requireAdminSessionForRequest\((?:request|req), "[a-z_:]+"\)/);
    },
  );

  it("the public list only names handlers that exist", () => {
    const existing = new Set(allHandlers.map((h) => h.key));
    expect([...PUBLIC_HANDLERS].filter((k) => !existing.has(k))).toEqual([]);
  });
});

describe("admin pages", () => {
  const SIGNED_OUT = [
    "app/admin/invite/page.tsx",
    "app/admin/login/page.tsx",
    "app/admin/reset-password/page.tsx",
  ];
  const OUTSIDE_CONSOLE_ALLOWED = new Set([
    ...SIGNED_OUT,
    "app/admin/page.tsx", // redirects to the dashboard, which is in (console)
    "app/admin/cms/actions.ts", // server actions; each checks the session
  ]);

  it("signed-in pages are all inside the (console) group", () => {
    const outside = walk(path.join(ROOT, "app/admin"))
      .map(rel)
      .filter((f) => !f.startsWith("app/admin/(console)/"))
      .filter((f) => !OUTSIDE_CONSOLE_ALLOWED.has(f));
    expect(outside).toEqual([]);
  });

  it.each(["app/admin/page.tsx", ...SIGNED_OUT])("%s renders per request (needed for the CSP nonce)", (file) => {
    expect(read(path.join(ROOT, file))).toMatch(/export const dynamic = "force-dynamic"/);
  });

  it("the console layout checks the session without path exemptions", () => {
    const layout = read(path.join(ROOT, "app/admin/(console)/layout.tsx"));
    expect(layout).toContain('getCurrentAdminSession("admin:access")');
    expect(layout).toMatch(/export const dynamic = "force-dynamic"/);
    expect(layout).not.toMatch(/isAdmin\w*Path/);
    expect(walk(path.join(ROOT, "app/admin")).map(rel)).not.toContain("app/admin/layout.tsx");
  });

  // Server actions are public POST endpoints, so each must check for itself.
  const actionFiles = walk(path.join(ROOT, "app"))
    .filter((f) => /\.(ts|tsx)$/.test(f) && /^["']use server["']/m.test(read(f)))
    .map(rel);

  it("finds the server action files", () => {
    expect(actionFiles).toEqual(expect.arrayContaining(["app/admin/cms/actions.ts"]));
  });

  it.each(actionFiles)("every action in %s checks the session", (file) => {
    const parts = read(path.join(ROOT, file)).split(/(?=export async function )/).slice(1);
    expect(parts.length).toBeGreaterThan(0);
    for (const body of parts) {
      expect(body).toMatch(/getCurrentAdminSession\(/);
    }
  });
});

describe("permissions", () => {
  const sources = ["app", "components", "lib"]
    .flatMap((dir) => walk(path.join(ROOT, dir)))
    .filter((f) => /\.(ts|tsx)$/.test(f) && rel(f) !== "lib/permissions.ts")
    .map(read)
    .join("\n");

  it.each([...ADMIN_PERMISSIONS])("%s is checked somewhere", (permission) => {
    expect(sources).toContain(`"${permission}"`);
  });
});
