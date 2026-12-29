/**
 * I18N-003: CMS content translated automatically, stored per language and
 * correctable by editors.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { applyUnits, describePath, extractUnits, textHash } from "@/lib/translation/units";
import { addTranslations, entryStatus, resolveUnits, type StoredUnit } from "@/lib/translation/resolve";

vi.mock("server-only", () => ({}));

describe("which text is translated", () => {
  it("takes prose fields and leaves links, images and settings alone", () => {
    const units = extractUnits("event", {
      title: "Potluck",
      location: "Fellowship Hall",
      description: "Bring a dish.",
      imageUrl: "https://example.com/a.jpg",
      registrationUrl: "https://example.com",
      slug: "potluck",
      seoTitle: "",
    });
    expect(units.map((u) => u.path)).toEqual(["title", "location", "description"]);
  });

  it("skips text without letters (numbers, symbols)", () => {
    expect(extractUnits("leader", { title: "123", bio: "—" })).toEqual([]);
  });

  it("walks built-in page sections by their field types", () => {
    const units = extractUnits("sitePage", {
      title: "Give",
      hero: { title: "Give", subtitle: "Thank you", imageUrl: "/x.jpg", imageAlt: "" },
      siteSections: [
        {
          id: "s1",
          type: "faq",
          fields: { heading: "Questions", items: [{ question: "Why?", answer: "Because." }] },
        },
        { id: "s2", type: "unknownType", fields: { heading: "Ignored" } },
      ],
    });
    const paths = units.map((u) => u.path);
    expect(paths).toContain("hero.title");
    expect(paths).toContain("siteSections.0.fields.items.0.question");
    expect(paths).toContain("siteSections.0.fields.items.0.answer");
    expect(paths.some((p) => p.startsWith("siteSections.1"))).toBe(false);
  });

  it("walks page-builder blocks for text keys only", () => {
    const units = extractUnits("page", {
      title: "Youth",
      builderData: {
        sections: [
          {
            id: "a",
            style: { backgroundColor: "#fff" },
            rows: [{ columns: [{ blocks: [{ id: "b", type: "button", content: { label: "Join", url: "/join", variant: "primary" } }] }] }],
          },
        ],
      },
    });
    expect(units).toEqual([
      { path: "title", text: "Youth" },
      { path: "builderData.sections.0.rows.0.columns.0.blocks.0.content.label", text: "Join" },
    ]);
  });

  it("translates menu labels at every level and the site tagline", () => {
    const menu = extractUnits("menu", { items: [{ label: "About", url: "/about", children: [{ label: "Beliefs", url: "/our-beliefs", children: [] }] }] });
    expect(menu.map((u) => u.path)).toEqual(["items.0.label", "items.0.children.0.label"]);
    expect(extractUnits("settings", { "general.tagline": "Welcome", "contact.email": "a@b.org" })).toEqual([{ path: "general.tagline", text: "Welcome" }]);
  });

  it("puts translations back without changing the original", () => {
    const source = { id: "1", title: "Hello", hero: { title: "Hi" } };
    const out = applyUnits("sitePage", source, new Map([["title", "Hola"], ["hero.title", "Qué tal"], ["missing.path", "x"]]));
    expect(out).toEqual({ id: "1", title: "Hola", hero: { title: "Qué tal" } });
    expect(source.title).toBe("Hello");
    const settings = applyUnits("settings", { "general.tagline": "Welcome" }, new Map([["general.tagline", "Bienvenidos"]]));
    expect(settings).toEqual({ "general.tagline": "Bienvenidos" });
  });

  it("names fields readably for editors", () => {
    expect(describePath("title")).toBe("Title");
    expect(describePath("siteSections.2.fields.items.0.title")).toBe("Section 3 › Item 1 › Title");
    expect(describePath("items.1.children.0.label")).toBe("Item 2 › Submenu 1 › Label");
    expect(describePath("general.tagline")).toBe("Tagline");
  });
});

describe("matching stored translations", () => {
  const unit = (path: string, text: string) => ({ path, text });
  const stored = (path: string, source: string, es?: StoredUnit["es"]): StoredUnit => ({ path, source, hash: textHash(source), ...(es ? { es } : {}) });

  it("asks for new text and reuses translations of unchanged text", () => {
    const r1 = resolveUnits([unit("title", "Hello")], [], "es");
    expect(r1.missing).toEqual([unit("title", "Hello")]);
    const saved = addTranslations(r1.next, "es", [{ path: "title", text: "Hola", source: "Hello" }]);

    const r2 = resolveUnits([unit("title", "Hello")], saved, "es");
    expect(r2.missing).toEqual([]);
    expect(r2.replacements.get("title")).toBe("Hola");
    expect(r2.changed).toBe(false);
  });

  it("translates again when the English changes", () => {
    const saved = [stored("title", "Hello", { text: "Hola", sourceHash: textHash("Hello") })];
    const r = resolveUnits([unit("title", "Good morning")], saved, "es");
    expect(r.missing.map((u) => u.text)).toEqual(["Good morning"]);
    expect(r.replacements.has("title")).toBe(false);
  });

  it("keeps an editor's correction when the English changes, flagged for checking", () => {
    const saved = [stored("title", "Hello", { text: "¡Hola!", sourceHash: textHash("Hello"), edited: true })];
    const r = resolveUnits([unit("title", "Hello there")], saved, "es");
    expect(r.missing).toEqual([]);
    expect(r.replacements.get("title")).toBe("¡Hola!");
    expect(r.next[0].es).toMatchObject({ edited: true, stale: true });
    expect(entryStatus(r.next[0], "es")).toBe("stale");
    // A fresh machine translation never replaces the correction.
    expect(addTranslations(r.next, "es", [{ path: "title", text: "Hola", source: "Hello there" }])[0].es?.text).toBe("¡Hola!");
  });

  it("follows text that moved to another place on the page", () => {
    const saved = [stored("siteSections.0.fields.heading", "Welcome", { text: "Bienvenidos", sourceHash: textHash("Welcome") })];
    const r = resolveUnits([unit("siteSections.1.fields.heading", "Welcome")], saved, "es");
    expect(r.missing).toEqual([]);
    expect(r.replacements.get("siteSections.1.fields.heading")).toBe("Bienvenidos");
  });

  it("drops removed automatic text but keeps removed corrections", () => {
    const saved = [
      stored("a", "Gone", { text: "Ido", sourceHash: textHash("Gone") }),
      stored("b", "Kept", { text: "Guardado", sourceHash: textHash("Kept"), edited: true }),
    ];
    const r = resolveUnits([], saved, "es");
    expect(r.next.map((u) => u.path)).toEqual(["b"]);
    expect(r.changed).toBe(true);
  });

  it("leaves the other language untouched", () => {
    const saved = [{ ...stored("title", "Hello"), sw: { text: "Habari", sourceHash: textHash("Hello") } }];
    const r = resolveUnits([unit("title", "Hello")], saved, "es");
    expect(r.next[0].sw?.text).toBe("Habari");
  });

  it("reports statuses for the admin list", () => {
    const u = stored("t", "Hello", { text: "Hola", sourceHash: textHash("Hello") });
    expect(entryStatus(u, "es")).toBe("auto");
    expect(entryStatus(u, "sw")).toBe("missing");
    expect(entryStatus({ ...u, es: { ...u.es!, edited: true } }, "es")).toBe("edited");
  });
});

describe("sending text to Google", () => {
  it("keeps line breaks, placeholders and special characters in plain text", async () => {
    const { encodeForTranslation, decodeTranslation } = await import("@/lib/translation/google");
    const text = "© {year} Stonehill & friends\nAll rights <reserved>";
    const sent = encodeForTranslation(text);
    expect(sent).toBe('© <span translate="no">{year}</span> Stonehill &amp; friends<br>All rights &lt;reserved&gt;');
    const back = decodeTranslation(text, '© <span translate="no">{year}</span> Stonehill &amp; amigos <br> Todos los derechos &lt;reservados&gt;');
    expect(back).toBe("© {year} Stonehill & amigos\nTodos los derechos <reservados>");
  });

  it("sends HTML content as HTML and returns it as HTML", async () => {
    const { encodeForTranslation, decodeTranslation } = await import("@/lib/translation/google");
    const html = "<p>Join <strong>us</strong> &amp; pray</p>";
    expect(encodeForTranslation(html)).toBe(html);
    expect(decodeTranslation(html, "<p>Únase <strong>a nosotros</strong> &amp; ore</p>")).toBe("<p>Únase <strong>a nosotros</strong> &amp; ore</p>");
  });
});

describe("localizing content for a page", () => {
  const translateTexts = vi.fn(async (texts: string[], target: string) => texts.map((t) => `[${target}] ${t}`));
  const docs = new Map<string, unknown>();

  beforeEach(() => {
    translateTexts.mockClear();
    docs.clear();
    vi.resetModules();
    vi.doMock("@/lib/translation/google", () => ({ translateTexts }));
    const ref = (id: string) => ({ id });
    const db = {
      collection: () => ({ doc: ref }),
      getAll: async (...refs: { id: string }[]) =>
        refs.map((r) => ({ exists: docs.has(r.id), data: () => docs.get(r.id) })),
      runTransaction: async (fn: (tx: unknown) => Promise<void>) =>
        fn({
          get: async (r: { id: string }) => ({ exists: docs.has(r.id), data: () => docs.get(r.id) }),
          set: (r: { id: string }, data: unknown) => docs.set(r.id, data),
        }),
    };
    vi.doMock("@/lib/firebaseAdmin", () => ({ getAdminFirestore: () => db }));
    vi.doMock("firebase-admin/firestore", () => ({ FieldValue: { serverTimestamp: () => "now" } }));
  });

  it("translates once, then serves the stored translation", async () => {
    const { localizeList, byId } = await import("@/lib/translation/localize");
    const events = [{ id: "e1", title: "Potluck", imageUrl: "/a.jpg" }];
    const first = await localizeList("event", events, byId((e) => e.title), "es");
    expect(first[0]).toEqual({ id: "e1", title: "[es] Potluck", imageUrl: "/a.jpg" });
    expect(events[0].title).toBe("Potluck");
    expect(translateTexts).toHaveBeenCalledTimes(1);

    const second = await localizeList("event", events, byId((e) => e.title), "es");
    expect(second[0].title).toBe("[es] Potluck");
    expect(translateTexts).toHaveBeenCalledTimes(1);
    expect(docs.get("event--e1")).toMatchObject({ kind: "event", refId: "e1", label: "Potluck" });
  });

  it("returns English untouched and calls nothing for English pages", async () => {
    const { localizeList, byId } = await import("@/lib/translation/localize");
    const events = [{ id: "e1", title: "Potluck" }];
    expect(await localizeList("event", events, byId((e) => e.title), "en")).toBe(events);
    expect(translateTexts).not.toHaveBeenCalled();
  });

  it("falls back to English when Google fails", async () => {
    translateTexts.mockRejectedValueOnce(new Error("quota"));
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { localizeList, byId } = await import("@/lib/translation/localize");
    const out = await localizeList("event", [{ id: "e2", title: "Picnic" }], byId((e) => e.title), "sw");
    expect(out[0].title).toBe("Picnic");
    spy.mockRestore();
  });

  it("can be switched off", async () => {
    vi.stubEnv("TRANSLATION_DISABLED", "1");
    const { localizeList, byId } = await import("@/lib/translation/localize");
    const out = await localizeList("event", [{ id: "e3", title: "Hike" }], byId((e) => e.title), "es");
    expect(out[0].title).toBe("Hike");
    expect(translateTexts).not.toHaveBeenCalled();
    vi.unstubAllEnvs();
  });
});
