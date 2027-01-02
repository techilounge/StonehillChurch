/*
 * Page-builder document types. A stored document is sections → rows → columns
 * → blocks. Each block's `content` shape depends on its `type`, so PageBlock
 * is a union keyed by `type`: narrowing on `block.type` gives the matching
 * content fields.
 *
 * Content fields are optional because documents saved by older versions of the
 * builder omit fields that were added later; renderers supply the defaults.
 * Fields marked "legacy" are only read, never written, by the current editor.
 * `normalizePageBuilderDocument` (lib/pageBuilderDocument.ts) guarantees the
 * structure (arrays, ids, a content object per block) before rendering.
 */

import type { ButtonVariantProps } from "@/lib/buttonVariants";

type ButtonVariant = NonNullable<ButtonVariantProps["variant"]>;
type ButtonSize = NonNullable<ButtonVariantProps["size"]>;

export type HeadingLevel = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
export type ContentAlignment = "left" | "center" | "right" | "justify";

/** Per-corner radius values as typed in the inspector ("8", "8px", "50%"). */
export type CornerRadius = { tl?: string; tr?: string; br?: string; bl?: string };

export type HeadingContent = {
  text?: string;
  level?: HeadingLevel;
  alignment?: ContentAlignment;
  variant?: string;
};

export type ParagraphContent = {
  text?: string;
  alignment?: ContentAlignment;
  maxWidth?: string;
};

/** Media sizing written by the canvas resize handles. */
type ResizableMediaContent = {
  /** CSS width, e.g. "60%" or "320px". */
  width?: string;
  /** Pixel height, used only when lockAspectRatio is false. */
  height?: number;
  lockAspectRatio?: boolean;
  cornerRadius?: CornerRadius;
  cornerLinked?: boolean;
};

export type ImageContent = ResizableMediaContent & {
  url?: string;
  alt?: string;
  caption?: string;
  alignment?: ContentAlignment;
  widthStyle?: string;
  shadow?: boolean;
  aspectRatio?: string;
  focalPointX?: number;
  focalPointY?: number;
  focalPointAuto?: boolean;
};

export type ButtonPadding = { top?: string; right?: string; bottom?: string; left?: string };

export type ButtonContent = {
  label?: string;
  /** legacy label field */
  text?: string;
  url?: string;
  variant?: "primary" | "secondary" | "outline";
  /** Not written by the editor; "md" (the render default) adds no size class. */
  size?: ButtonSize | "md";
  alignment?: ContentAlignment;
  padding?: ButtonPadding;
  paddingLinked?: boolean;
  openInNewTab?: boolean;
};

export type VideoContent = ResizableMediaContent & {
  url?: string;
  title?: string;
  thumbnailFirst?: boolean;
};

export type DividerContent = {
  thickness?: number | string;
  color?: string;
  spacing?: string;
  /** Line style in the editor preview only; the public page draws a solid line. */
  style?: "solid" | "dashed" | "dotted";
};

export type SpacerContent = {
  /** CSS height, e.g. "2rem" or "64px". */
  height?: string;
  heightDesktop?: string;
  heightMobile?: string;
};

export type CardContent = {
  title?: string;
  subtitle?: string;
  /** Sanitized HTML. */
  description?: string;
  /** legacy description field */
  text?: string;
  imageUrl?: string;
  imageAlt?: string;
  buttonLabel?: string;
  /** legacy button label field */
  buttonText?: string;
  buttonUrl?: string;
  /** Not written by the editor. */
  buttonVariant?: ButtonVariant;
};

export type IconTextContent = {
  alignment?: ContentAlignment;
  icon?: string;
  iconUrl?: string;
  title?: string;
  description?: string;
  /** legacy description field */
  text?: string;
};

export type IconBoxContent = {
  variant?: "icon" | "image";
  icon?: string;
  iconUrl?: string;
  alt?: string;
  title?: string;
  description?: string;
  level?: HeadingLevel;
  url?: string;
  openInNewTab?: boolean;
  alignment?: "left" | "center" | "right";
  imageWidth?: string;
  imageHeight?: string;
  lockAspectRatio?: boolean;
  objectFit?: "cover" | "contain" | "fill";
  cornerRadius?: CornerRadius;
  cornerLinked?: boolean;
  shadowSize?: "none" | "sm" | "md" | "lg";
  border?: boolean;
  borderWidth?: number | string;
  borderColor?: string;
};

export type GoogleMapContent = {
  embedUrl?: string;
  height?: number;
  fullWidth?: boolean;
};

/** Latest episodes from a podcast's RSS feed (read on the server, cached for an hour). */
export type PodcastContent = {
  /** RSS feed address, usually ending in .xml or /rss. */
  feedUrl?: string;
  /** How many of the newest episodes to list (1–20, default 5). */
  maxEpisodes?: number;
  /** Show each episode's short description (default on). */
  showDescriptions?: boolean;
  /** Show the podcast's own title and description above the list (default on). */
  showShowInfo?: boolean;
};

export type GalleryImage = { url: string; alt?: string; caption?: string };

export type GalleryContent = {
  images?: GalleryImage[];
  columns?: number;
  gutter?: "sm" | "md" | "lg";
  rounded?: boolean;
  lightbox?: boolean;
};

export type CarouselContent = {
  images?: GalleryImage[];
  autoplay?: boolean;
  autoplaySpeedMs?: number;
  showArrows?: boolean;
  showDots?: boolean;
  transition?: "slide" | "fade";
  height?: number;
  rounded?: boolean;
  shadow?: boolean;
};

export type CountdownContent = {
  /** ISO date-time. */
  targetDateTime?: string;
  label?: string;
  style?: "boxed" | "inline";
  accentColor?: string;
  alignment?: "left" | "center" | "right";
};

export type CtaContent = {
  title?: string;
  subheading?: string;
  text?: string;
  buttonLabel?: string;
  /** legacy button label field */
  buttonText?: string;
  buttonUrl?: string;
  background?: string;
  /** legacy mirror of background */
  backgroundStyle?: string;
  backgroundImage?: string;
  padding?: "small" | "medium" | "large";
};

export type HtmlContent = {
  /** Sanitized with an allow-list before rendering. */
  html?: string;
};

export type RowBlockResponsive = {
  desktop?: "horizontal" | "stacked";
  tablet?: "horizontal" | "stacked" | "auto";
  mobile?: "horizontal" | "stacked";
};

/** A column inside a row block; same shape as a section column. */
export type RowBlockColumn = PageColumn;

export type RowBlockContent = {
  columns?: RowBlockColumn[];
  responsive?: RowBlockResponsive;
};

/** Content shape for each block type. */
export type BlockContentMap = {
  heading: HeadingContent;
  paragraph: ParagraphContent;
  image: ImageContent;
  button: ButtonContent;
  video: VideoContent;
  divider: DividerContent;
  spacer: SpacerContent;
  card: CardContent;
  iconText: IconTextContent;
  iconBox: IconBoxContent;
  googleMap: GoogleMapContent;
  podcast: PodcastContent;
  gallery: GalleryContent;
  carousel: CarouselContent;
  countdown: CountdownContent;
  cta: CtaContent;
  html: HtmlContent;
  row: RowBlockContent;
};

export type BlockType = keyof BlockContentMap;

/** Every block type, in the order the editor lists them. */
export const BLOCK_TYPES = [
  "heading",
  "paragraph",
  "image",
  "button",
  "video",
  "divider",
  "spacer",
  "card",
  "iconText",
  "iconBox",
  "googleMap",
  "podcast",
  "gallery",
  "carousel",
  "countdown",
  "cta",
  "html",
  "row",
] as const satisfies readonly BlockType[];

export type BlockStyle = {
  // Common styling props
  padding?: string;
  // Per-side padding override (used primarily by columns). When set, takes
  // precedence over the legacy `padding` class-name string on the renderer.
  // Tablet/Mobile variants are applied via media queries and fall back to
  // desktop when not set.
  paddingValues?: StructuredPadding;
  paddingValuesTablet?: StructuredPadding;
  paddingValuesMobile?: StructuredPadding;
  margin?: string;
  marginValues?: StructuredMargin;
  marginValuesTablet?: StructuredMargin;
  marginValuesMobile?: StructuredMargin;
  textAlign?: "left" | "center" | "right" | "justify";
  textColor?: string;
  backgroundColor?: string;
  alignItems?: "start" | "center" | "end" | "stretch";
  // Specific to some blocks
  fontSize?: string;
  fontWeight?: string;
  fontFamily?: string;
};

/** A block of one specific type. */
export type PageBlockOf<T extends BlockType> = {
  id: string; // Unique ID for the block instance
  type: T;
  content: BlockContentMap[T];
  style?: BlockStyle;
};

/** Any block; narrow on `type` to read its content. */
export type PageBlock = { [T in BlockType]: PageBlockOf<T> }[BlockType];

/** Content of any block type, for code that edits content generically. */
export type AnyBlockContent = BlockContentMap[BlockType];

/** An edit to a block from the inspector; a block's type never changes. */
export type BlockUpdate = { content?: AnyBlockContent; style?: BlockStyle };

export type PageColumn = {
  id: string;
  blocks: PageBlock[];
  width?: string; // e.g., "1/2", "1/3", "full", "auto"
  style?: BlockStyle;
};

export type SectionType = "section" | "row" | "columns" | "group";

export type BackgroundPosition =
  | "center center"
  | "top center"
  | "bottom center"
  | "left center"
  | "right center"
  | "top left"
  | "top right"
  | "bottom left"
  | "bottom right";

export type BackgroundSize = "cover" | "contain" | "auto";
export type BackgroundRepeat = "no-repeat" | "repeat" | "repeat-x" | "repeat-y";
export type BackgroundAttachment = "scroll" | "fixed";
export type BackgroundType = "none" | "color" | "image" | "gradient";

export type BackgroundGradient = {
  from: string; // "#RRGGBB"
  to: string; // "#RRGGBB"
  angle: number; // 0..360
};

export type PaddingUnit = "px" | "rem" | "%";

// Structured per-side spacing. Used for both padding (clamped 0..500) and
// margin (negative values allowed for hero overlap effects). `linked` is
// UI-only — the renderer ignores it. When `token` is set, all four sides
// resolve to the matching global spacing token (CSS `var(--pb-space-${token})`)
// and the numeric `top/right/bottom/left` values are kept as fallback only.
export type SpacingTokenRef = "xs" | "sm" | "md" | "lg" | "xl";

export type StructuredPadding = {
  top: number;
  right: number;
  bottom: number;
  left: number;
  unit?: PaddingUnit;
  linked?: boolean;
  token?: SpacingTokenRef;
};
export type StructuredMargin = StructuredPadding;

export type DevicePreview = "desktop" | "tablet" | "mobile";

export type SectionStyle = {
  padding?: string;
  // Per-side padding override. When set, takes precedence over the legacy
  // `padding` class-name string. The Tablet/Mobile variants are applied via
  // CSS media queries at render time and fall back to the desktop value
  // when not set.
  paddingValues?: StructuredPadding;
  paddingValuesTablet?: StructuredPadding;
  paddingValuesMobile?: StructuredPadding;
  margin?: string;
  // Structured per-side margin (allows negative values for overlap effects).
  marginValues?: StructuredMargin;
  marginValuesTablet?: StructuredMargin;
  marginValuesMobile?: StructuredMargin;
  // Selects which background variant is active. When undefined, the renderer
  // infers a sensible type from whichever of backgroundImage / backgroundColor
  // is set so pre-existing documents keep rendering as they did before.
  backgroundType?: BackgroundType;
  backgroundColor?: string;
  backgroundImage?: string;
  backgroundGradient?: BackgroundGradient;
  // Background image rendering controls. All optional; sensible defaults
  // (cover / center / no-repeat / scroll) are applied at render time.
  backgroundPosition?: BackgroundPosition;
  backgroundSize?: BackgroundSize;
  backgroundRepeat?: BackgroundRepeat;
  backgroundAttachment?: BackgroundAttachment;
  // Optional solid color overlay rendered above the background image but
  // below the section's content. overlayOpacity is a number from 0 to 1.
  overlayColor?: string;
  overlayOpacity?: number;
  textColor?: string;
  layoutWidth?: "full" | "content";
  verticalSpacing?: string;
  mobileStacking?: "stack" | "reverse" | "keep";
  alignItems?: "start" | "center" | "end" | "stretch";
  justifyContent?: "start" | "center" | "end" | "between" | "around";
};

export type RowLayout = "1-col" | "2-col" | "3-col" | "4-col" | "left-sidebar" | "right-sidebar";

export type PageBuilderRow = {
  id: string;
  columns: PageColumn[];
  layout?: RowLayout;
  // Rows reuse SectionStyle so editors get the same padding/background/alignment
  // controls they're used to at the section level.
  style?: SectionStyle;
};

export type PageBuilderSection = {
  id: string;
  type: SectionType;
  // Preferred shape: a section is a vertical stack of rows, each row contains
  // columns. `rows` is optional so legacy documents that store columns/blocks
  // directly on the section continue to render via the migration shim.
  rows?: PageBuilderRow[];
  // Legacy shape — still honored by readers and migrated to a single row on
  // load. New writes should populate `rows` and leave these undefined.
  columns?: PageColumn[];
  blocks?: PageBlock[];
  style?: SectionStyle;
  layout?: RowLayout;
  /** Editor-only label shown in the structure list; never rendered on the site. */
  name?: string;
  /** Hidden sections stay in the document but are not shown to visitors. */
  hidden?: boolean;
};

export type PatternTemplate = {
  id: string;
  name: string;
  description?: string;
  category: "hero" | "about" | "feature" | "call_to_action" | "general";
  sections: PageBuilderSection[];
};

export type PageBuilderDocument = {
  version: "1.0";
  sections: PageBuilderSection[];
};
