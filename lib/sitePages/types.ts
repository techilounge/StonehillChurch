/**
 * Content model for the site's built-in pages (Home, Give, Contact, Events…).
 *
 * The layout of each page stays in code so it looks exactly as designed; what
 * a church editor would change (copy, images, links, buttons, which sections
 * show and in what order) lives in the page's Pages record as a list of
 * sections. Each section has a type, and the type's field list (sectionTypes.ts)
 * drives both the editor form and validation.
 */

export type ButtonStyle = "primary" | "outline" | "outlineSubtle" | "ghost" | "accent";

export type SiteButton = { label: string; href: string; style: ButtonStyle };
export type SiteLinkValue = { label: string; href: string };
export type SiteImageValue = { url: string; alt: string };

/** One repeated item (a card, a quick link, a question…): plain field values. */
export type SectionItem = Record<string, string>;

export type FieldValue = string | SiteButton[] | SiteLinkValue | SiteImageValue | SectionItem[];

export type SiteSection = {
  /** Stable id, unique within the page. */
  id: string;
  type: string;
  /** Selects one of the type's designs; fixed for built-in sections. */
  variant?: string;
  hidden?: boolean;
  fields: Record<string, FieldValue>;
};

export type SiteHero = {
  title: string;
  subtitle: string;
  imageUrl: string;
  imageAlt: string;
};

/** The editable part of a site page, published or draft. */
export type SitePageBody = {
  title: string;
  seoTitle: string;
  seoDescription: string;
  seoImage: string;
  hero: SiteHero;
  siteSections: SiteSection[];
};
