import { isValidSafeUrl } from "@/lib/pageBuilderSafety";
import { SITE_ICON_NAMES } from "./icons";
import { ADDABLE_SECTION_TYPES, BUTTON_STYLE_VALUES, SECTION_TYPES, fieldsForVariant, type FieldSpec } from "./sectionTypes";
import type { SitePageDef } from "./registry";
import type { FieldValue, SitePageBody, SiteSection } from "./types";

/**
 * Validates and normalises a site page body. Returns cleaned content (unknown
 * keys dropped, strings trimmed of nothing but kept as typed) or a map of
 * field paths to messages an editor can act on.
 */

export type SitePageErrors = Record<string, string>;

const MAX_SECTIONS = 40;
const ID_PATTERN = /^[a-zA-Z0-9_-]{1,40}$/;

/** A link must be a site path ("/give"), an https:// address, mailto: or tel:. */
export function isValidSiteHref(value: string): boolean {
  const v = value.trim();
  if (!v) return false;
  if (v === "#" ) return false;
  if (!isValidSafeUrl(v)) return false;
  if (v.startsWith("https://")) {
    try {
      new URL(v);
    } catch {
      return false;
    }
  }
  return v.startsWith("/") || v.startsWith("https://") || v.startsWith("mailto:") || v.startsWith("tel:");
}

export function isValidSiteImageUrl(value: string): boolean {
  const v = value.trim();
  if (v.startsWith("/")) return !v.startsWith("//");
  if (!v.startsWith("https://")) return false;
  try {
    new URL(v);
    return true;
  } catch {
    return false;
  }
}

const HREF_MESSAGE = "Use a site path such as /give, or a full address starting with https://.";

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function checkString(path: string, value: unknown, max: number, required: boolean | undefined, errors: SitePageErrors): string {
  const s = asString(value);
  if (required && !s.trim()) errors[path] = "Required.";
  else if (s.length > max) errors[path] = `Keep this under ${max} characters.`;
  return s;
}

function checkHref(path: string, value: unknown, required: boolean | undefined, errors: SitePageErrors): string {
  const s = asString(value).trim();
  if (!s) {
    if (required) errors[path] = "Required.";
    return "";
  }
  if (!isValidSiteHref(s)) errors[path] = HREF_MESSAGE;
  return s;
}

function checkField(spec: FieldSpec, path: string, value: unknown, errors: SitePageErrors): FieldValue {
  switch (spec.kind) {
    case "text":
      return checkString(path, value, spec.max ?? 200, spec.required, errors);
    case "textarea":
      return checkString(path, value, spec.max ?? 2000, spec.required, errors);
    case "href":
      return checkHref(path, value, spec.required, errors);
    case "select": {
      const s = asString(value);
      if (s && !spec.options.some((o) => o.value === s)) errors[path] = "Choose one of the options.";
      return s;
    }
    case "icon": {
      const s = asString(value);
      if (s && !SITE_ICON_NAMES.includes(s)) errors[path] = "Choose one of the icons.";
      return s;
    }
    case "link": {
      const v = (value ?? {}) as Record<string, unknown>;
      const label = checkString(`${path}.label`, v.label, 120, spec.required, errors);
      const href = asString(v.href).trim();
      if (label.trim() && !href) errors[`${path}.href`] = "Add where this link goes.";
      else if (href && !isValidSiteHref(href)) errors[`${path}.href`] = HREF_MESSAGE;
      return { label, href };
    }
    case "image": {
      const v = (value ?? {}) as Record<string, unknown>;
      const url = asString(v.url).trim();
      const alt = asString(v.alt);
      if (url && !isValidSiteImageUrl(url)) errors[`${path}.url`] = "Upload an image or use an https:// address.";
      if (url && !alt.trim()) errors[`${path}.alt`] = "Describe the image for people who cannot see it.";
      if (alt.length > 300) errors[`${path}.alt`] = "Keep this under 300 characters.";
      return { url, alt };
    }
    case "buttons": {
      const list = Array.isArray(value) ? value : [];
      if (list.length > spec.max) errors[path] = `Use at most ${spec.max} buttons.`;
      return list.slice(0, spec.max).map((raw, i) => {
        const b = (raw ?? {}) as Record<string, unknown>;
        const label = checkString(`${path}.${i}.label`, b.label, 120, true, errors);
        const href = asString(b.href).trim();
        // An empty link is allowed only where the page fills it in (giving link, YouTube channel).
        if (href && !isValidSiteHref(href)) errors[`${path}.${i}.href`] = HREF_MESSAGE;
        const style = BUTTON_STYLE_VALUES.includes(b.style as never) ? (b.style as (typeof BUTTON_STYLE_VALUES)[number]) : "primary";
        return { label, href, style };
      });
    }
    case "items": {
      const list = Array.isArray(value) ? value : [];
      if (list.length > spec.max) errors[path] = `Use at most ${spec.max} ${spec.itemLabel.toLowerCase()}s.`;
      if (spec.min && list.length < spec.min) errors[path] = `Add at least ${spec.min} ${spec.itemLabel.toLowerCase()}.`;
      return list.slice(0, spec.max).map((raw, i) => {
        const item = (raw ?? {}) as Record<string, unknown>;
        const out: Record<string, string> = {};
        for (const sub of spec.fields) {
          const v = checkField(sub, `${path}.${i}.${sub.key}`, item[sub.key], errors);
          out[sub.key] = typeof v === "string" ? v : "";
        }
        return out;
      });
    }
  }
}

export function validateSiteSections(sections: unknown, errors: SitePageErrors, prefix = "siteSections"): SiteSection[] {
  if (!Array.isArray(sections)) {
    errors[prefix] = "Sections are missing.";
    return [];
  }
  if (sections.length > MAX_SECTIONS) errors[prefix] = `Use at most ${MAX_SECTIONS} sections.`;
  const seen = new Set<string>();
  return sections.slice(0, MAX_SECTIONS).map((raw, index) => {
    const s = (raw ?? {}) as Record<string, unknown>;
    const path = `${prefix}.${index}`;
    const type = asString(s.type);
    const id = asString(s.id);
    const spec = SECTION_TYPES[type];
    if (!spec) errors[`${path}.type`] = "Unknown section type.";
    if (!ID_PATTERN.test(id) || seen.has(id)) errors[`${path}.id`] = "Section id is missing or repeated.";
    seen.add(id);
    const variant = typeof s.variant === "string" ? s.variant : undefined;
    const rawFields = (s.fields ?? {}) as Record<string, unknown>;
    const fields: Record<string, FieldValue> = {};
    if (spec) {
      for (const f of fieldsForVariant(spec, variant)) {
        fields[f.key] = checkField(f, `${path}.fields.${f.key}`, rawFields[f.key], errors);
      }
    }
    return { id, type, ...(variant ? { variant } : {}), ...(s.hidden === true ? { hidden: true } : {}), fields };
  });
}

export function validateSitePageBody(input: unknown): { ok: true; body: SitePageBody } | { ok: false; errors: SitePageErrors } {
  const errors: SitePageErrors = {};
  const v = (input ?? {}) as Record<string, unknown>;
  const heroIn = (v.hero ?? {}) as Record<string, unknown>;
  const title = checkString("title", v.title, 180, true, errors);
  if (title.trim().length > 0 && title.trim().length < 2) errors.title = "Use at least 2 characters.";
  const seoTitle = checkString("seoTitle", v.seoTitle, 70, false, errors);
  const seoDescription = checkString("seoDescription", v.seoDescription, 160, false, errors);
  const seoImage = asString(v.seoImage).trim();
  if (seoImage && !isValidSiteImageUrl(seoImage)) errors.seoImage = "Upload an image or use an https:// address.";
  const heroImageUrl = asString(heroIn.imageUrl).trim();
  const heroImageAlt = asString(heroIn.imageAlt);
  if (heroImageUrl && !isValidSiteImageUrl(heroImageUrl)) errors["hero.imageUrl"] = "Upload an image or use an https:// address.";
  if (heroImageUrl && !heroImageAlt.trim()) errors["hero.imageAlt"] = "Describe the image for people who cannot see it.";
  const hero = {
    title: checkString("hero.title", heroIn.title, 180, false, errors),
    subtitle: checkString("hero.subtitle", heroIn.subtitle, 300, false, errors),
    imageUrl: heroImageUrl,
    imageAlt: checkString("hero.imageAlt", heroImageAlt, 300, false, errors),
  };
  const siteSections = validateSiteSections(v.siteSections, errors);
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, body: { title, seoTitle, seoDescription, seoImage, hero, siteSections } };
}

/**
 * Full check of a built-in page's content against its definition: the page's
 * own sections must all be there (same kind and layout), extra sections must
 * be ones editors may add, required sections stay visible, and the section
 * the hero overlaps stays first.
 */
export function validateSitePageForDef(
  def: SitePageDef,
  input: unknown,
): { ok: true; body: SitePageBody } | { ok: false; errors: SitePageErrors } {
  const result = validateSitePageBody(input);
  const errors: SitePageErrors = result.ok ? {} : { ...result.errors };
  const body = result.ok ? result.body : null;
  const sections = body?.siteSections ?? (Array.isArray((input as { siteSections?: unknown })?.siteSections) ? ((input as { siteSections: SiteSection[] }).siteSections) : []);

  if (def.hero && body && !body.hero.title.trim()) errors["hero.title"] = "Enter the banner title.";

  const builtIns = new Map(def.sections.map((s) => [s.id, s]));
  const seen = new Set<string>();
  sections.forEach((section, i) => {
    if (!section || typeof section !== "object") return;
    seen.add(section.id);
    const builtIn = builtIns.get(section.id);
    if (builtIn) {
      if (builtIn.type !== section.type || (builtIn.variant ?? "") !== (section.variant ?? "")) {
        errors[`siteSections.${i}`] = "This built-in section cannot change its kind.";
      }
      if (def.requiredSections.includes(section.id) && section.hidden) {
        errors[`siteSections.${i}`] = "This section is part of the page and cannot be hidden.";
      }
      return;
    }
    if (!def.allowAddSections) {
      errors[`siteSections.${i}`] = "Sections cannot be added to this page.";
    } else if (!(ADDABLE_SECTION_TYPES as readonly string[]).includes(section.type)) {
      errors[`siteSections.${i}`] = "This kind of section cannot be added.";
    }
  });
  for (const id of builtIns.keys()) {
    if (!seen.has(id)) errors.siteSections = "A built-in section is missing. Reload the editor and try again.";
  }
  if (def.pinnedFirst && sections[0]?.id !== def.pinnedFirst) {
    errors.siteSections = "The main content section must stay first.";
  }

  if (Object.keys(errors).length > 0 || !body) return { ok: false, errors };
  return { ok: true, body };
}
