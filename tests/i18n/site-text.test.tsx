/**
 * I18N-002: the fixed site wording (buttons, form labels, messages for screen
 * readers, dates) in English, Spanish and Swahili.
 */
import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LOCALES } from "@/lib/i18n/config";
import { fill, intlLocale } from "@/lib/i18n/format";
import { MESSAGES, messagesFor } from "@/lib/i18n/messages";
import { en } from "@/lib/i18n/messages/en";
import { eventDateBadge, formatEventDate, formatEventTime } from "@/lib/eventTime";
import { churchLocalToIso } from "@/lib/churchTime";

vi.mock("server-only", () => ({}));

let pageLang = "en";
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useParams: () => ({ lang: pageLang }),
  useRouter: () => ({ push: () => {} }),
  useSearchParams: () => new URLSearchParams(),
  unstable_rethrow: () => {},
}));

let rootLang: string | undefined;
vi.mock("next/root-params", () => ({
  lang: async () => {
    if (rootLang === "throw") throw new Error("not a public route");
    return rootLang;
  },
}));

afterEach(() => {
  pageLang = "en";
  rootLang = undefined;
});

type Tree = { [key: string]: string | Tree };

function leaves(tree: Tree, prefix = ""): Map<string, string> {
  const out = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    const at = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") out.set(at, value);
    else for (const [k, v] of leaves(value, at)) out.set(k, v);
  }
  return out;
}

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("site wording dictionaries", () => {
  const english = leaves(en as unknown as Tree);

  it.each(LOCALES.filter((l) => l !== "en"))("%s has every English entry, none empty, with the same placeholders", (locale) => {
    const other = leaves(MESSAGES[locale] as unknown as Tree);
    expect([...other.keys()].sort()).toEqual([...english.keys()].sort());
    for (const [key, text] of other) {
      expect(text.trim(), key).not.toBe("");
      expect(placeholders(text), key).toEqual(placeholders(english.get(key)!));
    }
  });

  it("keeps required-field markers on the same labels", () => {
    for (const locale of LOCALES) {
      for (const [key, text] of leaves(MESSAGES[locale] as unknown as Tree)) {
        expect(text.endsWith(" *"), `${locale} ${key}`).toBe(english.get(key)!.endsWith(" *"));
      }
    }
  });

  it("falls back to English for an unknown language", () => {
    expect(messagesFor("fr")).toBe(en);
    expect(messagesFor(undefined)).toBe(en);
    expect(messagesFor("es").common.home).toBe("Inicio");
    expect(messagesFor("sw").common.home).toBe("Mwanzo");
  });

  it("fills placeholders and leaves unknown ones alone", () => {
    expect(fill("Play {title}", { title: "Hymn 1" })).toBe("Play Hymn 1");
    expect(fill("Slide {number} of {total}", { number: 2, total: 5 })).toBe("Slide 2 of 5");
    expect(fill("{missing} stays", {})).toBe("{missing} stays");
  });
});

describe("dates and times by language", () => {
  const event = {
    startDateTime: churchLocalToIso("2026-12-26T13:00"),
    endDateTime: churchLocalToIso("2026-12-26T14:30"),
  };

  it("keeps English output unchanged", () => {
    expect(intlLocale("en")).toBe("en-US");
    expect(formatEventDate(event)).toBe("Saturday, December 26, 2026");
    expect(formatEventTime(event)).toBe("1:00 PM – 2:30 PM");
    expect(eventDateBadge(event)).toEqual({ month: "DEC", day: "26" });
  });

  it("formats Spanish dates with 12-hour times", () => {
    expect(formatEventDate(event, "es")).toBe("sábado, 26 de diciembre de 2026");
    expect(formatEventTime(event, "es")).toMatch(/^1:00\sp\.\s?m\. – 2:30\sp\.\s?m\.$/);
    expect(eventDateBadge(event, "es")).toEqual({ month: "DIC", day: "26" });
  });

  it("formats Swahili dates", () => {
    expect(formatEventDate(event, "sw")).toBe("Jumamosi, 26 Desemba 2026");
    expect(eventDateBadge(event, "sw")?.month).toBe("DES");
  });

  it("translates all-day and to-be-announced events", () => {
    const day = { startDateTime: churchLocalToIso("2026-12-26"), endDateTime: null };
    expect(formatEventTime({ ...day, timeMode: "allDay" }, "es")).toBe("Todo el día");
    expect(formatEventTime({ ...day, timeMode: "tba" }, "sw")).toBe("Muda utatangazwa");
    expect(formatEventTime({ ...day, timeMode: "tba" })).toBe("Time to be announced");
  });
});

describe("server language lookup", () => {
  it("reads the [lang] segment and falls back to English", async () => {
    const { getLocale, getMessages } = await import("@/lib/i18n/server");
    rootLang = "sw";
    expect(await getLocale()).toBe("sw");
    expect((await getMessages()).common.language).toBe("Lugha");
    rootLang = "xx";
    expect(await getLocale()).toBe("en");
    rootLang = undefined;
    expect(await getLocale()).toBe("en");
    rootLang = "throw";
    expect(await getLocale()).toBe("en");
  });
});

describe("public form messages", () => {
  it("translates server errors by code", async () => {
    const { submissionErrorText } = await import("@/components/forms/public/usePublicForm");
    const es = messagesFor("es");
    expect(submissionErrorText({ code: "RATE_LIMITED" }, es, false)).toBe(es.forms.errors.rateLimited);
    expect(submissionErrorText({ code: "APP_CHECK_FAILED" }, es, false)).toBe(es.forms.errors.verification);
    expect(submissionErrorText({ code: "SUBMISSION_FAILED" }, es, false)).toBe(es.forms.errors.generic);
    expect(submissionErrorText(undefined, es, false)).toBe(es.forms.errors.generic);
    expect(
      submissionErrorText({ code: "VALIDATION_ERROR", fieldErrors: { email: ["Invalid email address"] } }, es, false),
    ).toBe("Revise este campo: Correo electrónico.");
    // English keeps the server's detail.
    expect(
      submissionErrorText({ code: "VALIDATION_ERROR", fieldErrors: { email: ["Invalid email address"] } }, en, true),
    ).toBe("Please check this field: Email Address (Invalid email address).");
    expect(
      submissionErrorText({ code: "VALIDATION_ERROR", fieldErrors: { message: ["Required"] } }, es, false, { message: "Petición de oración" }),
    ).toBe("Revise este campo: Petición de oración.");
  });

  it("renders a form in the page's language and saves English values", async () => {
    const { VolunteerForm } = await import("@/components/forms/public/VolunteerForm");
    const { PrayerRequestForm } = await import("@/components/forms/public/PrayerRequestForm");
    pageLang = "es";
    const html = renderToStaticMarkup(<VolunteerForm />);
    expect(html).toContain("Nombre completo *");
    expect(html).toContain("Ministerio Infantil");
    expect(html).toContain('value="Children&#x27;s Ministry"');
    expect(html).toContain("Enviar formulario de voluntariado");
    expect(html).not.toContain("Full Name");

    pageLang = "sw";
    expect(renderToStaticMarkup(<PrayerRequestForm />)).toContain("Tuma ombi la maombi");

    pageLang = "en";
    const english = renderToStaticMarkup(<PrayerRequestForm submitLabel="Pray with us" />);
    expect(english).toContain("Full Name *");
    expect(english).toContain("Pray with us");
  });

  it("keeps hard-coded wording out of the public forms", () => {
    const dir = path.join(process.cwd(), "components/forms/public");
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith("Form.tsx"))) {
      const source = fs.readFileSync(path.join(dir, file), "utf8");
      expect(source, file).not.toMatch(/(label|description|placeholder|pendingText)="[^"]*[A-Za-z]/);
    }
  });
});
