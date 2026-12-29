/**
 * Cache invalidation guards (PERF-002).
 *
 * 1. revalidatePath(pattern, "page" | "layout") only works when `pattern` is
 *    the route file path inside app/, route groups included. A pattern that
 *    names no route file is silently ignored, so editors' changes would wait
 *    for the 5-minute ISR window.
 * 2. The public site is cached (ISR). A dynamic read anywhere in the shared
 *    public layout's data path makes every public page render per request,
 *    and throws DYNAMIC_SERVER_USAGE when a cached page regenerates.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(__dirname, "../..");

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) out.push(...sourceFiles(full));
    else if (/\.(ts|tsx)$/.test(name)) out.push(full);
  }
  return out;
}

const rel = (file: string) => path.relative(ROOT, file).replace(/\\/g, "/");

describe("revalidatePath route patterns", () => {
  const calls: { file: string; pattern: string; type: string }[] = [];
  for (const file of [...sourceFiles(path.join(ROOT, "app")), ...sourceFiles(path.join(ROOT, "lib"))]) {
    const text = readFileSync(file, "utf8");
    for (const m of text.matchAll(/revalidatePath\(\s*["'`]([^"'`]+)["'`]\s*,\s*["'](page|layout)["']\s*\)/g)) {
      calls.push({ file: rel(file), pattern: m[1], type: m[2] });
    }
  }

  it("finds the pattern calls it is meant to check", () => {
    expect(calls.length).toBeGreaterThanOrEqual(1);
  });

  it.each(calls.map((c) => [`${c.pattern} (${c.type}) in ${c.file}`, c] as const))(
    "%s names a real route file",
    (_label, call) => {
      const dir = path.join(ROOT, "app", ...call.pattern.split("/").filter(Boolean));
      const hasFile = ["tsx", "ts", "jsx", "js"].some((ext) => existsSync(path.join(dir, `${call.type}.${ext}`)));
      expect(hasFile, `app${call.pattern === "/" ? "" : call.pattern}/${call.type}.tsx does not exist`).toBe(true);
    },
  );

  it("does not pass a bracketed pattern without a type (that call does nothing)", () => {
    const offenders: string[] = [];
    for (const file of [...sourceFiles(path.join(ROOT, "app")), ...sourceFiles(path.join(ROOT, "lib"))]) {
      const text = readFileSync(file, "utf8");
      for (const m of text.matchAll(/revalidatePath\(\s*["'`]([^"'`]*\[[^"'`]*)["'`]\s*\)/g)) offenders.push(`${rel(file)}: ${m[1]}`);
    }
    expect(offenders).toEqual([]);
  });
});

describe("public routes refreshed for every language", () => {
  const routeFile = (route: string) =>
    path.join(ROOT, "app", "(public)", "[lang]", ...route.split("/").filter(Boolean), "page.tsx");

  const calls: { file: string; route: string }[] = [];
  for (const file of [...sourceFiles(path.join(ROOT, "app")), ...sourceFiles(path.join(ROOT, "lib"))]) {
    const text = readFileSync(file, "utf8");
    for (const m of text.matchAll(/revalidatePublicRoute\(\s*["'`]([^"'`]+)["'`]\s*\)/g)) calls.push({ file: rel(file), route: m[1] });
  }

  it("finds the calls", () => {
    expect(calls.length).toBeGreaterThanOrEqual(20);
  });

  it.each(calls.map((c) => [`${c.route} in ${c.file}`, c] as const))("%s names a real public page", (_l, call) => {
    expect(existsSync(routeFile(call.route)), `${rel(routeFile(call.route))} does not exist`).toBe(true);
  });

  it("every built-in page's route (Pages registry) is a real public page", async () => {
    const { SITE_PAGES: SITE_PAGE_DEFS } = await import("@/lib/sitePages/registry");
    const routes = SITE_PAGE_DEFS.filter((d) => d.kind === "page" && d.key !== "not-found").map((d) => d.route);
    expect(routes.length).toBeGreaterThan(15);
    for (const route of routes) expect(existsSync(routeFile(route)), route).toBe(true);
  });

  it("no public page is refreshed by address (that misses the language copies)", () => {
    const offenders: string[] = [];
    for (const file of [...sourceFiles(path.join(ROOT, "app")), ...sourceFiles(path.join(ROOT, "lib"))]) {
      const text = readFileSync(file, "utf8");
      for (const m of text.matchAll(/revalidatePath\(\s*["'`](\/[^"'`]*)["'`]\s*\)/g)) {
        if (!m[1].startsWith("/admin")) offenders.push(`${rel(file)}: ${m[1]}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});

describe("public pages stay cacheable", () => {
  // Data loaders and components rendered by the shared (public) layout or its
  // cached pages. /live is the one public page that is meant to be dynamic.
  const files = [
    ...sourceFiles(path.join(ROOT, "lib", "data")),
    ...sourceFiles(path.join(ROOT, "components", "public")),
    ...sourceFiles(path.join(ROOT, "components", "layout")),
    ...sourceFiles(path.join(ROOT, "app", "(public)")).filter((f) => !rel(f).startsWith("app/(public)/[lang]/live/")),
  ];

  // Page previews: draftMode() is false while a page is prerendered or
  // regenerated, and these loaders read the preview cookie only once a preview
  // link has turned Draft Mode on (that request is rendered fresh anyway).
  const PREVIEW_LOADERS = ["lib/data/pageDrafts.ts"];

  it("reads the preview cookie only when Draft Mode is on", () => {
    for (const file of PREVIEW_LOADERS) {
      const text = readFileSync(path.join(ROOT, file), "utf8");
      const guard = text.indexOf("if (!draft.isEnabled) return null;");
      expect(guard, file).toBeGreaterThan(-1);
      expect(text.indexOf("cookies()"), file).toBeGreaterThan(guard);
      expect(text.split("cookies()").length - 1, file).toBe(1);
    }
  });

  it("has no request-time reads or cache opt-outs", () => {
    const pattern = /\b(unstable_noStore|noStore\(|connection\(\)|cookies\(\)|headers\(\)|draftMode\(\))|force-dynamic|cache:\s*["']no-store["']/;
    const offenders = files
      .filter((file) => !PREVIEW_LOADERS.includes(rel(file)))
      .map((file) => ({ file: rel(file), line: readFileSync(file, "utf8").split(/\r?\n/).find((l) => pattern.test(l) && !/^\s*(\/\/|\*)/.test(l)) }))
      .filter((x) => x.line)
      .map((x) => `${x.file}: ${x.line!.trim()}`);
    expect(offenders).toEqual([]);
  });

  it("covers the files that broke caching before", () => {
    const names = files.map(rel);
    expect(names).toContain("lib/data/popups.ts");
    expect(names).toContain("app/(public)/[lang]/[slug]/page.tsx");
  });
});
