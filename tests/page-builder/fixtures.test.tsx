/**
 * Compatibility fixtures: stored page-builder documents in every shape the site
 * has written (legacy section blocks, legacy section columns, current rows,
 * row blocks nested in columns, responsive spacing) plus the two published
 * production documents as of 2026-12-19. Each must keep rendering exactly as
 * recorded, so type or normalization changes cannot silently alter live pages.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PageBuilderRenderer } from "@/components/shared/page-builder/PageBuilderRenderer";
import { patternsCatalog } from "@/lib/page-builder-patterns";
import type { PageBuilderDocument } from "@/types/pageBuilder";

const FIXTURE_DIR = path.join(__dirname, "fixtures");

function loadFixtures(): Array<[string, PageBuilderDocument]> {
  return readdirSync(FIXTURE_DIR)
    .filter((file) => file.endsWith(".json"))
    .sort()
    .map((file) => [
      file.replace(/\.json$/, ""),
      JSON.parse(readFileSync(path.join(FIXTURE_DIR, file), "utf8")) as PageBuilderDocument,
    ]);
}

const fixtures = loadFixtures();

/** Puts each element on its own line so a snapshot diff points at the change. */
function render(document: PageBuilderDocument): string {
  return renderToStaticMarkup(<PageBuilderRenderer document={document} />).replace(/></g, ">\n<");
}

beforeAll(() => {
  // Countdown blocks read the clock while rendering.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-19T12:00:00.000Z"));
});

afterAll(() => {
  vi.useRealTimers();
});

describe("page-builder fixtures render as recorded", () => {
  it("has a fixture for every documented shape", () => {
    expect(fixtures.map(([name]) => name)).toEqual(
      expect.arrayContaining([
        "current-all-blocks",
        "legacy-blocks",
        "legacy-columns",
        "nested-row",
        "production-about",
        "production-pastors-corner",
        "responsive",
      ]),
    );
  });

  it.each(fixtures)("%s", (name, document) => {
    expect(render(document)).toMatchSnapshot();
  });

  it.each(patternsCatalog.map((pattern) => [pattern.id, pattern] as const))("pattern %s", (_id, pattern) => {
    expect(render({ version: "1.0", sections: pattern.sections })).toMatchSnapshot();
  });
});
