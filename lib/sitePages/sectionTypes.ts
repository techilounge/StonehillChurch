import { SITE_ICON_NAMES } from "./icons";
import { SERVICE_TIME_KEYS, SERVICE_TIME_LABELS } from "@/lib/siteInfo";
import type { ButtonStyle } from "./types";

/**
 * Field lists for each section type. The editor renders a form from these and
 * validateSiteSections() checks saved content against them, so adding a field
 * here is all it takes to make it editable.
 */

export type SelectOption = { value: string; label: string };

type BaseField = {
  key: string;
  label: string;
  help?: string;
  /** Show only for these variants of the section. */
  variants?: string[];
};

export type FieldSpec =
  | (BaseField & { kind: "text"; max?: number; required?: boolean })
  | (BaseField & { kind: "textarea"; max?: number; required?: boolean; formatting?: boolean })
  | (BaseField & { kind: "href"; required?: boolean })
  | (BaseField & { kind: "link"; required?: boolean })
  | (BaseField & { kind: "buttons"; max: number })
  | (BaseField & { kind: "image" })
  | (BaseField & { kind: "select"; options: SelectOption[] })
  | (BaseField & { kind: "icon" })
  | (BaseField & { kind: "items"; itemLabel: string; fields: FieldSpec[]; min?: number; max: number });

export type SectionTypeSpec = {
  label: string;
  description: string;
  fields: FieldSpec[];
  /** Designs an editor can choose when adding this section. */
  addVariants?: SelectOption[];
  /** Shown in the editor under the section's fields. */
  note?: string;
};

export const BUTTON_STYLES: SelectOption[] = [
  { value: "primary", label: "Filled" },
  { value: "outline", label: "Outline" },
  { value: "outlineSubtle", label: "Outline (no border)" },
  { value: "ghost", label: "Text only" },
  { value: "accent", label: "Gold" },
];

export const BUTTON_STYLE_VALUES = BUTTON_STYLES.map((s) => s.value) as ButtonStyle[];

const ICON_OPTIONS: SelectOption[] = SITE_ICON_NAMES.map((name) => ({ value: name, label: name }));
const TIME_OPTIONS: SelectOption[] = SERVICE_TIME_KEYS.map((key) => ({ value: key, label: SERVICE_TIME_LABELS[key] }));

const text = (key: string, label: string, extra: Partial<BaseField> & { max?: number; required?: boolean } = {}): FieldSpec => ({ kind: "text", key, label, max: 200, ...extra });
const area = (key: string, label: string, extra: Partial<BaseField> & { max?: number; formatting?: boolean } = {}): FieldSpec => ({ kind: "textarea", key, label, max: 2000, ...extra });
const link = (key: string, label: string, extra: Partial<BaseField> = {}): FieldSpec => ({ kind: "link", key, label, ...extra });
const buttons = (key: string, label: string, max: number, extra: Partial<BaseField> = {}): FieldSpec => ({ kind: "buttons", key, label, max, ...extra });

const EMPTY_STATE_HELP = "Shown only when there is nothing to list.";

/** Wording around a public form; what the form collects is not editable. */
const FORM_TEXT_FIELDS: FieldSpec[] = [
  { kind: "text", key: "submitLabel", label: "Send button", max: 60 },
  { kind: "textarea", key: "successMessage", label: "Message shown after sending", max: 400 },
  { kind: "textarea", key: "privacyNote", label: "Privacy note under the form (optional)", max: 600, help: "Leave empty to show no note." },
];

export const SECTION_TYPES: Record<string, SectionTypeSpec> = {
  heroCarousel: {
    label: "Slideshow",
    description: "The rotating banner at the top of the home page.",
    fields: [],
    note: "The slides themselves are managed under Homepage Slides.",
  },
  quickLinks: {
    label: "Quick links",
    description: "A row of shortcut cards.",
    fields: [
      text("eyebrow", "Small heading"),
      text("heading", "Heading"),
      {
        kind: "items", key: "items", label: "Links", itemLabel: "Link", max: 12,
        fields: [text("title", "Title", { required: true }), text("description", "Description"), { kind: "href", key: "href", label: "Link to", required: true }, { kind: "icon", key: "icon", label: "Icon" }],
      },
    ],
    note: "The card that links to /live turns red with a Live badge while the church is streaming.",
  },
  welcome: {
    label: "Welcome",
    description: "Welcome text with the featured leaders' photos.",
    fields: [
      text("eyebrow", "Handwritten word"),
      text("heading", "Heading"),
      area("paragraph", "Left paragraph"),
      buttons("buttons", "Buttons", 3),
      area("rightParagraph1", "Right paragraph 1"),
      area("rightParagraph2", "Right paragraph 2"),
      link("readMore", "Link under the right paragraphs"),
    ],
    note: "The photos are the leaders marked “Featured on Homepage” under Leaders.",
  },
  thisSabbath: {
    label: "Service cards",
    description: "Cards for each weekly gathering, with times from Settings.",
    fields: [
      text("heading", "Heading"),
      area("intro", "Intro"),
      {
        kind: "items", key: "items", label: "Cards", itemLabel: "Card", max: 8,
        fields: [
          text("title", "Title", { required: true }),
          { kind: "select", key: "time", label: "Time (from Settings → Service Times)", options: TIME_OPTIONS },
          area("text", "Text", { max: 500 }),
          { kind: "icon", key: "icon", label: "Icon" },
          { kind: "select", key: "highlight", label: "Highlighted (dark card)", options: [{ value: "no", label: "No" }, { value: "yes", label: "Yes" }] },
        ],
      },
    ],
  },
  latestSermon: {
    label: "Latest sermon",
    description: "The newest sermon with links to watch.",
    fields: [
      text("heading", "Heading"),
      area("text", "Text"),
      text("liveButtonLabel", "Watch live button"),
      link("browseButton", "Second button"),
      text("emptyHeading", "Heading when there are no sermons", { help: EMPTY_STATE_HELP }),
      text("emptyText", "Text when there are no sermons", { help: EMPTY_STATE_HELP }),
    ],
    note: "The sermon comes from Sermons.",
  },
  ministriesPreview: {
    label: "Featured ministries",
    description: "Ministries marked as featured.",
    fields: [
      text("heading", "Heading"),
      area("text", "Text"),
      link("viewAll", "View all link"),
      area("emptyText", "Text when none are featured", { help: EMPTY_STATE_HELP }),
      link("emptyButton", "Button when none are featured", { help: EMPTY_STATE_HELP }),
    ],
    note: "The ministries come from Ministries.",
  },
  eventsPreview: {
    label: "Upcoming events",
    description: "The next few events.",
    fields: [
      text("heading", "Heading"),
      area("text", "Text"),
      link("viewAll", "View all link"),
      area("emptyText", "Text when there are no events", { help: EMPTY_STATE_HELP }),
    ],
    note: "The events come from Events.",
  },
  announcementsPreview: {
    label: "Featured announcements",
    description: "Announcements marked “Feature on Homepage”. Hidden when there are none.",
    fields: [text("heading", "Heading"), area("text", "Text"), link("viewAll", "View all link")],
    note: "The announcements come from Announcements.",
  },
  connectCards: {
    label: "Connect cards",
    description: "Cards linking to ways to get in touch.",
    fields: [
      text("heading", "Heading"),
      area("intro", "Intro"),
      {
        kind: "items", key: "items", label: "Cards", itemLabel: "Card", max: 8,
        fields: [
          text("title", "Title", { required: true }),
          area("text", "Text", { max: 500 }),
          { kind: "href", key: "href", label: "Link to", required: true },
          { kind: "icon", key: "icon", label: "Icon" },
          { kind: "select", key: "color", label: "Icon colour", options: [{ value: "red", label: "Red" }, { value: "blue", label: "Blue" }, { value: "primary", label: "Green" }, { value: "accent", label: "Gold" }] },
        ],
      },
    ],
  },
  locationMap: {
    label: "Location and map",
    description: "Address, service times, phone and email from Settings, with a map.",
    fields: [
      text("heading", "Heading"),
      area("intro", "Intro"),
      text("addressLabel", "Address label"),
      text("serviceTimesLabel", "Service times label"),
      text("directionsLabel", "Directions button"),
      text("mapHeading", "Map placeholder heading"),
      text("loadMapLabel", "Load map button"),
    ],
    note: "The address, times, phone and email come from Settings so they match on every page.",
  },
  cardGrid: {
    label: "Cards",
    description: "A heading with a row of cards.",
    addVariants: [{ value: "features", label: "Cards on a white band" }],
    fields: [
      { kind: "icon", key: "icon", label: "Icon above the heading", variants: ["give"] },
      text("heading", "Heading"),
      area("intro", "Intro"),
      {
        kind: "items", key: "items", label: "Cards", itemLabel: "Card", max: 9,
        fields: [
          { kind: "icon", key: "icon", label: "Icon" },
          text("title", "Title", { required: true }),
          area("text", "Text", { max: 600 }),
          text("buttonLabel", "Button label (optional)"),
          { kind: "href", key: "buttonHref", label: "Button link", help: "On the Give page, leave this empty to use the giving link from Settings." },
        ],
      },
    ],
  },
  ctaBand: {
    label: "Call-to-action band",
    description: "A heading with buttons.",
    addVariants: [
      { value: "bordered", label: "White band" },
      { value: "plain", label: "Light grey band" },
    ],
    fields: [text("heading", "Heading"), area("text", "Text", { variants: ["bordered"] }), buttons("buttons", "Buttons", 4)],
  },
  formSection: {
    label: "Form",
    description: "The page's form with a heading and intro.",
    fields: [
      text("heading", "Heading"),
      area("text", "Intro", { variants: ["standard", "notice"], formatting: true, help: "Wrap words in **double asterisks** to make them bold." }),
      area("quote", "Quote", { variants: ["quote"] }),
      text("citation", "Quote reference", { variants: ["quote"] }),
      ...FORM_TEXT_FIELDS,
    ],
    note: "The form's questions, checks and where submissions go are part of the site and are not changed here.",
  },
  contactMain: {
    label: "Contact details and form",
    description: "Contact details from Settings beside the contact form.",
    fields: [
      text("heading", "Heading"),
      area("intro", "Intro"),
      text("visitLabel", "Address label"),
      text("callLabel", "Phone label"),
      text("emailLabel", "Email label"),
      text("timesLabel", "Service times label"),
      text("linksHeading", "Links heading"),
      { kind: "items", key: "links", label: "Links", itemLabel: "Link", max: 8, fields: [text("label", "Label", { required: true }), { kind: "href", key: "href", label: "Link to", required: true }] },
      text("formHeading", "Form heading"),
      ...FORM_TEXT_FIELDS,
    ],
    note: "The address, phone, email and times come from Settings.",
  },
  visitMain: {
    label: "Visit details and form",
    description: "Service times and location from Settings beside the visit form.",
    fields: [text("heading", "Heading"), text("timesLabel", "Service times label"), text("locationLabel", "Location label"), text("formHeading", "Form heading"), area("formIntro", "Form intro"), ...FORM_TEXT_FIELDS],
    note: "The times and address come from Settings.",
  },
  joinUs: {
    label: "Join us",
    description: "Service times and location from Settings, with buttons.",
    fields: [
      text("heading", "Heading"),
      text("timesLabel", "Service times label"),
      text("locationLabel", "Location label"),
      text("ctaHeading", "Right-hand heading"),
      area("ctaText", "Right-hand text"),
      buttons("buttons", "Buttons", 3),
    ],
    note: "The times and address come from Settings.",
  },
  liveMain: {
    label: "Livestream",
    description: "The livestream player with service times and a prayer link.",
    fields: [
      text("streamTitle", "Player heading"),
      text("offlineHeading", "Heading when no live video is set"),
      area("offlineText", "Text when no live video is set"),
      text("offlineButtonLabel", "Button when no live video is set"),
      text("watchButtonLabel", "Watch on YouTube button"),
      text("channelButtonLabel", "Channel button"),
      text("channelFallbackLabel", "Channel button when no channel is set"),
      text("timesHeading", "Service times heading"),
      text("prayerHeading", "Prayer heading"),
      area("prayerText", "Prayer text"),
      link("prayerButton", "Prayer button"),
      area("note", "Note under the sidebar"),
    ],
    note: "The video and channel come from YouTube settings; times come from Settings.",
  },
  liveRecent: {
    label: "Recent videos",
    description: "The latest YouTube uploads, or recent sermons.",
    fields: [text("eyebrow", "Small heading"), text("heading", "Heading"), link("browseButton", "Button"), text("openLabel", "Link under each video"), area("emptyText", "Text when there is nothing to show", { help: EMPTY_STATE_HELP })],
  },
  dynamicList: {
    label: "List",
    description: "Items from another part of the CMS.",
    fields: [
      text("heading", "Heading above the list", { variants: ["bulletins"] }),
      text("groupFallback", "Group name for leaders without a category", { variants: ["leaders"] }),
      link("backLink", "Back link", { variants: ["resources"] }),
      text("downloadLabel", "Download button", { variants: ["resources", "bulletins"] }),
      text("openLabel", "Open link button", { variants: ["resources", "bulletins"] }),
      text("addedLabel", "Date label", { variants: ["bulletins"] }),
      text("emptyHeading", "Heading when the list is empty", { help: EMPTY_STATE_HELP }),
      area("emptyText", "Text when the list is empty", { help: EMPTY_STATE_HELP }),
      buttons("emptyButtons", "Buttons when the list is empty", 2, { variants: ["events", "ministries", "sermons", "announcements", "leaders"], help: "On the Sermons page, leave the link empty to use the YouTube channel." }),
    ],
  },
  pageContent: {
    label: "Page content",
    description: "The page's main content.",
    fields: [text("backLinkLabel", "Back link", { variants: ["about"] })],
    note: "Edit the content itself with “Edit content” at the top of this page.",
  },
  notFoundLinks: {
    label: "Helpful links",
    description: "Text and buttons shown when a page cannot be found.",
    fields: [area("text", "Text"), buttons("buttons", "Buttons", 6)],
  },
  detailFrame: {
    label: "Detail page labels",
    description: "Headings and labels around each item's own content.",
    fields: [
      text("backLabel", "Back link"),
      text("contentHeading", "Content heading", { variants: ["event", "sermon", "ministry"] }),
      text("dateLabel", "Date label", { variants: ["event"] }),
      text("timeLabel", "Time label", { variants: ["event", "ministry"] }),
      text("locationLabel", "Location label", { variants: ["event"] }),
      text("registerLabel", "Register button", { variants: ["event"] }),
      text("leaderLabel", "Leader label", { variants: ["ministry"] }),
      text("emailLabel", "Email label", { variants: ["ministry"] }),
      text("categoryLabel", "Category label", { variants: ["ministry"] }),
      text("ctaFallbackLabel", "Button label when the ministry has none", { variants: ["ministry"] }),
      text("seriesTemplate", "Series line", { variants: ["sermon"], help: "{series} is replaced with the series name." }),
      area("endedNotice", "Notice on ended announcements", { variants: ["announcement"] }),
    ],
    note: "The item's own title, text, image and dates come from its section of the CMS.",
  },
  textBlock: {
    label: "Text",
    description: "A heading, paragraphs and optional buttons.",
    addVariants: [
      { value: "white", label: "White band" },
      { value: "slate", label: "Light grey band" },
    ],
    fields: [text("heading", "Heading"), area("body", "Text", { max: 6000, formatting: true, help: "Leave a blank line between paragraphs. Wrap words in **double asterisks** to make them bold." }), buttons("buttons", "Buttons", 3)],
  },
  imageText: {
    label: "Image with text",
    description: "A picture beside a heading and text.",
    addVariants: [
      { value: "imageLeft", label: "Image on the left" },
      { value: "imageRight", label: "Image on the right" },
    ],
    fields: [{ kind: "image", key: "image", label: "Image" }, text("heading", "Heading"), area("body", "Text", { max: 4000, formatting: true, help: "Leave a blank line between paragraphs." }), buttons("buttons", "Buttons", 2)],
  },
  faq: {
    label: "Questions and answers",
    description: "An accordion of questions.",
    addVariants: [{ value: "default", label: "Questions and answers" }],
    fields: [
      text("heading", "Heading"),
      area("intro", "Intro"),
      { kind: "items", key: "items", label: "Questions", itemLabel: "Question", max: 30, min: 1, fields: [text("question", "Question", { required: true, max: 300 }), area("answer", "Answer", { max: 3000 })] },
    ],
  },
  siteChrome: {
    label: "Header and footer",
    description: "Text in the site header, footer and live banner.",
    fields: [
      text("giveLabel", "Header Give button"),
      { kind: "href", key: "giveHref", label: "Header Give button link", required: true },
      text("copyright", "Copyright line", { help: "{year} is replaced with the current year." }),
      text("adminLinkLabel", "Footer admin link"),
      text("liveBannerTitle", "Live banner title"),
      text("liveBannerMessage", "Live banner message"),
      text("liveBannerCta", "Live banner button"),
    ],
    note: "Church name, tagline, logo, address and social links are under Settings. Navigation and footer columns are under Menus.",
  },
};

/** Section types an editor may add to a page. */
export const ADDABLE_SECTION_TYPES = ["textBlock", "imageText", "cardGrid", "ctaBand", "faq"] as const;

export function fieldsForVariant(spec: SectionTypeSpec, variant: string | undefined): FieldSpec[] {
  return spec.fields.filter((f) => !f.variants || (variant !== undefined && f.variants.includes(variant)));
}
