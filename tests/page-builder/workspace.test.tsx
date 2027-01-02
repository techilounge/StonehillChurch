// @vitest-environment jsdom
/**
 * Page Builder workspace: undo/redo history, unsaved-changes tracking, deep
 * id regeneration on duplicate, section names and hidden sections (schema,
 * public renderer, podcast feeds), the structure labels and the workspace
 * helpers (tabs, field-error routing, recovery key).
 */
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { pageBuilderDocumentSchema } from "@/lib/validators";
import { EDITOR_TABS, fieldTab, recoveryKey } from "@/lib/pageBuilderWorkspace";
import type { PageBlock, PageBuilderDocument, PageBuilderRow, PageBuilderSection } from "@/types/pageBuilder";
import type { PageContent } from "@/types/content";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useParams: () => ({ lang: "en" }),
  useRouter: () => ({ push: () => {}, refresh: () => {} }),
  useSearchParams: () => new URLSearchParams(),
  unstable_rethrow: () => {},
}));

const {
  PageBuilderProvider,
  usePageBuilder,
  pushHistory,
  undoHistory,
  redoHistory,
  regenerateBlockIds,
  regenerateRowIds,
  collectElementIds,
  UNDO_LIMIT,
} = await import("@/components/admin/page-builder/PageBuilderContext");
const { PageBuilderRenderer } = await import("@/components/shared/page-builder/PageBuilderRenderer");
const { podcastFeedUrls } = await import("@/lib/podcast/server");
const { sectionDisplayName, sectionHint, blockSummary, countSectionBlocks, blockLabel } = await import(
  "@/components/admin/page-builder/sectionLabels"
);

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const heading = (id: string, text: string): PageBlock => ({ id, type: "heading", content: { text, level: "h2" } });

function section(id: string, blocks: PageBlock[], extra: Partial<PageBuilderSection> = {}): PageBuilderSection {
  return {
    id,
    type: "section",
    rows: [{ id: `${id}_row`, columns: [{ id: `${id}_col`, blocks }] }],
    ...extra,
  };
}

const nestedRowBlock: PageBlock = {
  id: "blk_row",
  type: "row",
  content: {
    columns: [
      { id: "ncol_a", width: "50%", blocks: [heading("nh_a", "Left")] },
      {
        id: "ncol_b",
        width: "50%",
        blocks: [
          {
            id: "blk_row_inner",
            type: "row",
            content: { columns: [{ id: "ncol_inner", width: "100%", blocks: [heading("nh_inner", "Deep")] }] },
          } as PageBlock,
        ],
      },
    ],
  },
} as PageBlock;

describe("edit history", () => {
  it("adds a step per edit, merges quick edits, and undo/redo walk it", () => {
    let h = { past: [] as number[], present: 0, future: [] as number[] };
    h = pushHistory(h, 1, false);
    h = pushHistory(h, 2, true); // merged into the step that made 1
    expect(h.past).toEqual([0]);
    expect(h.present).toBe(2);
    h = pushHistory(h, 3, false);
    expect(h.past).toEqual([0, 2]);
    h = undoHistory(h);
    expect(h.present).toBe(2);
    expect(h.future).toEqual([3]);
    h = undoHistory(h);
    expect(h.present).toBe(0);
    h = undoHistory(h); // nothing left: unchanged
    expect(h.present).toBe(0);
    h = redoHistory(h);
    h = redoHistory(h);
    expect(h.present).toBe(3);
    expect(redoHistory(h)).toBe(h);
  });

  it("a new edit clears redo, a no-op edit is ignored, and the history is capped", () => {
    let h = { past: [0], present: 1, future: [2] };
    expect(pushHistory(h, 1, false)).toBe(h);
    h = pushHistory(h, 5, false);
    expect(h.future).toEqual([]);
    let big = { past: [] as number[], present: 0, future: [] as number[] };
    for (let i = 1; i <= UNDO_LIMIT + 20; i++) big = pushHistory(big, i, false);
    expect(big.past.length).toBe(UNDO_LIMIT);
    expect(big.past[0]).toBe(20);
  });

  it("merging never folds into nothing: the first edit is always undoable", () => {
    const h = pushHistory({ past: [] as number[], present: 0, future: [] }, 1, true);
    expect(h.past).toEqual([0]);
  });
});

describe("duplicating gives every nested element a new id", () => {
  let n = 0;
  const makeId = (p: string) => `${p}_new${++n}`;

  it("regenerates ids inside nested Row blocks at every depth", () => {
    const copy = regenerateBlockIds(nestedRowBlock, makeId);
    const before = collectElementIds([section("s", [nestedRowBlock])]);
    const after = collectElementIds([section("t", [copy])]);
    for (const id of ["blk_row", "ncol_a", "nh_a", "ncol_b", "blk_row_inner", "ncol_inner", "nh_inner"]) {
      expect(before.has(id)).toBe(true);
      expect(after.has(id)).toBe(false);
    }
    // Content is unchanged.
    expect(JSON.stringify(copy).includes("Deep")).toBe(true);
  });

  it("regenerates row, column and block ids of a row", () => {
    const row: PageBuilderRow = { id: "r1", columns: [{ id: "c1", blocks: [nestedRowBlock] }] };
    const copy = regenerateRowIds(row, makeId);
    const ids = collectElementIds([{ id: "x", type: "section", rows: [copy] }]);
    expect([...ids].filter((id) => ["r1", "c1", "blk_row", "nh_inner"].includes(id))).toEqual([]);
  });
});

describe("section name and hidden flag", () => {
  const doc = (extra: Partial<PageBuilderSection>): PageBuilderDocument => ({
    version: "1.0",
    sections: [section("s1", [heading("h1", "Welcome")], extra)],
  });

  it("the schema keeps them, and older documents without them still pass", () => {
    const parsed = pageBuilderDocumentSchema.parse(doc({ name: "Hero", hidden: true }));
    expect(parsed.sections[0].name).toBe("Hero");
    expect(parsed.sections[0].hidden).toBe(true);
    const legacy = pageBuilderDocumentSchema.parse(doc({}));
    expect(legacy.sections[0].name).toBeUndefined();
    expect(legacy.sections[0].hidden).toBeUndefined();
  });

  it("the schema rejects an over-long name and a non-boolean hidden flag", () => {
    expect(pageBuilderDocumentSchema.safeParse(doc({ name: "x".repeat(81) })).success).toBe(false);
    expect(pageBuilderDocumentSchema.safeParse(doc({ hidden: "yes" as unknown as boolean })).success).toBe(false);
  });

  it("visitors never see a hidden section or its name", () => {
    const html = renderToStaticMarkup(
      <PageBuilderRenderer
        document={{
          version: "1.0",
          sections: [
            section("s1", [heading("h1", "Visible heading")], { name: "Editor label A" }),
            section("s2", [heading("h2", "Secret heading")], { hidden: true }),
          ],
        }}
      />,
    );
    expect(html).toContain("Visible heading");
    expect(html).not.toContain("Secret heading");
    expect(html).not.toContain("Editor label A");
  });

  it("feeds used only in hidden sections are not downloaded", () => {
    const podcast = (id: string, feedUrl: string) =>
      ({ id, type: "podcast", content: { feedUrl, maxEpisodes: 5 } }) as PageBlock;
    const urls = podcastFeedUrls({
      version: "1.0",
      sections: [
        section("s1", [podcast("p1", "https://example.org/visible.xml")]),
        section("s2", [podcast("p2", "https://example.org/hidden.xml")], { hidden: true }),
      ],
    });
    expect(urls).toEqual(["https://example.org/visible.xml"]);
  });
});

describe("structure labels", () => {
  it("uses the section name, else its number, with the first heading as a hint", () => {
    const s = section("s1", [heading("h1", "<b>Our</b> mission statement for the whole wide world today")]);
    expect(sectionDisplayName(s, 2)).toBe("Section 3");
    expect(sectionHint(s)).toBe("Our mission statement for the whole wid…");
    const named = { ...s, name: "  Mission  " };
    expect(sectionDisplayName(named, 2)).toBe("Mission");
    expect(sectionHint(named)).toBe("");
  });

  it("counts nested blocks and summarizes blocks in plain words", () => {
    expect(countSectionBlocks(section("s", [nestedRowBlock, heading("h", "x")]))).toBe(5);
    expect(blockSummary({ id: "b", type: "button", content: { label: "Give", url: "/give" } } as PageBlock)).toBe("Give");
    expect(blockLabel("iconBox")).toBe("Icon box");
    expect(blockLabel("row")).toBe("Columns");
  });
});

describe("workspace helpers", () => {
  it("has the four editor areas in order", () => {
    expect(EDITOR_TABS.map((t) => t.label)).toEqual(["Page Builder", "Content Details", "SEO & Metadata", "Page Settings"]);
  });

  it("sends each server field error to the tab that holds the field", () => {
    expect(fieldTab("pages", "seoDescription")).toBe("seo");
    expect(fieldTab("pages", "status")).toBe("settings");
    expect(fieldTab("pages", "builderData.sections.0.id")).toBe("builder");
    expect(fieldTab("pages", "slug")).toBe("content");
    expect(fieldTab("ministries", "sortOrder")).toBe("settings");
    expect(fieldTab("ministries", "leaderEmail")).toBe("content");
    expect(fieldTab("ministries", "somethingNew")).toBe("content");
  });

  it("keeps one recovery copy per document", () => {
    expect(recoveryKey("pages", "abc")).toBe("stonehill:pb-recovery:pages:abc");
    expect(recoveryKey("ministries", undefined)).toBe("stonehill:pb-recovery:ministries:new");
    expect(recoveryKey("pages", "abc", "about")).toBe("stonehill:pb-recovery:site:about");
  });
});

describe("editor state (provider)", () => {
  type Ctx = ReturnType<typeof usePageBuilder>;
  let container: HTMLDivElement | null = null;
  let root: ReturnType<typeof createRoot> | null = null;

  afterEach(() => {
    act(() => root?.unmount());
    container?.remove();
    container = null;
    root = null;
  });

  function mount(initial: Partial<PageContent>, canModifyLayout = true): { current: Ctx } {
    const ref = { current: null as unknown as Ctx };
    function Probe() {
      ref.current = usePageBuilder();
      return null;
    }
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => {
      root!.render(
        <PageBuilderProvider initialData={initial} canModifyLayout={canModifyLayout}>
          <Probe />
        </PageBuilderProvider>,
      );
    });
    return ref;
  }

  const start: Partial<PageContent> = {
    title: "Start",
    builderData: { version: "1.0", sections: [section("s1", [heading("h1", "One")]), section("s2", [heading("h2", "Two")])] },
  };

  it("starts clean, becomes dirty on an edit and clean again when undone", () => {
    const ctx = mount(start);
    expect(ctx.current.isDirty).toBe(false);
    expect(ctx.current.canUndo).toBe(false);
    act(() => ctx.current.handleDuplicateSection("s1"));
    expect(ctx.current.formData.builderData!.sections).toHaveLength(3);
    expect(ctx.current.isDirty).toBe(true);
    act(() => ctx.current.undo());
    expect(ctx.current.formData.builderData!.sections).toHaveLength(2);
    expect(ctx.current.isDirty).toBe(false);
    act(() => ctx.current.redo());
    expect(ctx.current.formData.builderData!.sections).toHaveLength(3);
  });

  it("a duplicated section has no id in common with the original", () => {
    const ctx = mount(start);
    act(() => ctx.current.handleDuplicateSection("s1"));
    const [orig, dup] = ctx.current.formData.builderData!.sections;
    const a = collectElementIds([orig]);
    const b = collectElementIds([dup]);
    expect([...b].filter((id) => a.has(id))).toEqual([]);
    expect(ctx.current.selectedElementId).toBe(dup.id);
  });

  it("separate structural edits are separate undo steps; removing and reordering undo cleanly", () => {
    const ctx = mount(start);
    act(() => ctx.current.handleReorderSections(0, 1));
    act(() => ctx.current.handleRemoveSection("s1"));
    expect(ctx.current.formData.builderData!.sections.map((s) => s.id)).toEqual(["s2"]);
    act(() => ctx.current.undo());
    expect(ctx.current.formData.builderData!.sections.map((s) => s.id)).toEqual(["s2", "s1"]);
    act(() => ctx.current.undo());
    expect(ctx.current.formData.builderData!.sections.map((s) => s.id)).toEqual(["s1", "s2"]);
  });

  it("out-of-range reorders change nothing and add no undo step", () => {
    const ctx = mount(start);
    act(() => ctx.current.handleReorderSections(0, 5));
    act(() => ctx.current.handleReorderSections(-1, 0));
    expect(ctx.current.canUndo).toBe(false);
  });

  it("quick typing merges into one undo step", () => {
    const ctx = mount(start);
    act(() => ctx.current.setFormData((p) => ({ ...p, title: "S" })));
    act(() => ctx.current.setFormData((p) => ({ ...p, title: "St" })));
    act(() => ctx.current.setFormData((p) => ({ ...p, title: "Sta" })));
    act(() => ctx.current.undo());
    expect(ctx.current.formData.title).toBe("Start");
  });

  it("markSaved makes the current state the clean one", () => {
    const ctx = mount(start);
    act(() => ctx.current.setFormData((p) => ({ ...p, title: "Changed" })));
    expect(ctx.current.isDirty).toBe(true);
    act(() => ctx.current.markSaved(ctx.current.formData));
    expect(ctx.current.isDirty).toBe(false);
    act(() => ctx.current.undo());
    expect(ctx.current.isDirty).toBe(true);
  });

  it("inserts a new section at the requested position", () => {
    const ctx = mount(start);
    act(() => ctx.current.handleAddSection(1));
    const ids = ctx.current.formData.builderData!.sections.map((s) => s.id);
    expect(ids[0]).toBe("s1");
    expect(ids[2]).toBe("s2");
    expect(ctx.current.selectedElementId).toBe(ids[1]);
  });

  it("drops a selection that undo removed", () => {
    const ctx = mount(start);
    act(() => ctx.current.handleAddSection());
    expect(ctx.current.selectedElementId).not.toBeNull();
    act(() => ctx.current.undo());
    expect(ctx.current.selectedElementId).toBeNull();
  });

  it("hiding is its own undo step even right after typing a name", () => {
    const ctx = mount(start);
    act(() => ctx.current.handleUpdateSection("s1", { name: "Hero" }));
    act(() => ctx.current.handleUpdateSection("s1", { hidden: true }));
    act(() => ctx.current.undo());
    const s1 = ctx.current.formData.builderData!.sections[0];
    expect(s1.hidden).toBeUndefined();
    expect(s1.name).toBe("Hero");
  });

  it("editor accounts cannot change the structure", () => {
    const ctx = mount(start, false);
    act(() => ctx.current.handleAddSection());
    act(() => ctx.current.handleDuplicateSection("s1"));
    act(() => ctx.current.handleRemoveSection("s1"));
    act(() => ctx.current.requestRemoveSection("s1"));
    expect(ctx.current.formData.builderData!.sections.map((s) => s.id)).toEqual(["s1", "s2"]);
    expect(ctx.current.canUndo).toBe(false);
  });
});

describe("loading a saved document", () => {
  it("keeps the section name and hidden flag (and drops bad values)", async () => {
    const { normalizePageBuilderDocument } = await import("@/lib/pageBuilderDocument");
    const doc = normalizePageBuilderDocument({
      version: "1.0",
      sections: [
        { id: "a", type: "section", name: "  Welcome  ", hidden: true, rows: [] },
        { id: "b", type: "section", name: 42, hidden: "yes", rows: [] },
      ],
    });
    expect(doc.sections[0].name).toBe("Welcome");
    expect(doc.sections[0].hidden).toBe(true);
    expect(doc.sections[1].name).toBeUndefined();
    expect(doc.sections[1].hidden).toBeUndefined();
  });
});
