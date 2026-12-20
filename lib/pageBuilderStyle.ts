/**
 * Style helpers shared by the public page-builder renderer and the editor
 * canvas, so the preview and the live page resolve spacing and backgrounds the
 * same way. Callers pass styles already sanitized (public renderer) or the
 * editor's working copy (canvas); nothing here validates values.
 */
import type { CSSProperties } from "react";
import { cssUrl, isValidSafeUrl, sanitizeStyle } from "@/lib/pageBuilderSafety";
import type { BackgroundType, DevicePreview, SectionStyle, StructuredPadding } from "@/types/pageBuilder";
import type { SpacingTokens } from "@/types/settings";

const TOKENS = ["xs", "sm", "md", "lg", "xl"] as const;

/** Style fields that hold per-device structured spacing. */
export type SpacingStyle = Pick<
  SectionStyle,
  | "paddingValues"
  | "paddingValuesTablet"
  | "paddingValuesMobile"
  | "marginValues"
  | "marginValuesTablet"
  | "marginValuesMobile"
>;

/**
 * CSS shorthand for structured spacing. A global spacing token resolves to its
 * CSS variable, so an edit in Settings → Design Tokens flows through every page.
 */
export function spacingShorthand(v: StructuredPadding | undefined): string | null {
  if (!v) return null;
  if (v.token && (TOKENS as readonly string[]).includes(v.token)) {
    const ref = `var(--pb-space-${v.token})`;
    return `${ref} ${ref} ${ref} ${ref}`;
  }
  const u = v.unit ?? "px";
  return `${v.top}${u} ${v.right}${u} ${v.bottom}${u} ${v.left}${u}`;
}

/** The spacing-token custom properties set on the page-builder root. */
export function spacingTokenVars(tokens: SpacingTokens): CSSProperties {
  const vars: Record<string, string> = {};
  for (const token of TOKENS) vars[`--pb-space-${token}`] = `${tokens[token]}px`;
  return vars as CSSProperties;
}

/** Smaller screens fall back to the next larger size that has a value. */
export function spacingForDevice(
  device: DevicePreview,
  desktop: StructuredPadding | undefined,
  tablet: StructuredPadding | undefined,
  mobile: StructuredPadding | undefined,
): StructuredPadding | undefined {
  if (device === "mobile") return mobile ?? tablet ?? desktop;
  if (device === "tablet") return tablet ?? desktop;
  return desktop;
}

/** Inline padding/margin for one device, as the editor canvas previews it. */
export function previewSpacingStyle(device: DevicePreview, style: SpacingStyle | undefined): CSSProperties {
  if (!style) return {};
  const p = spacingShorthand(
    spacingForDevice(device, style.paddingValues, style.paddingValuesTablet, style.paddingValuesMobile),
  );
  const m = spacingShorthand(
    spacingForDevice(device, style.marginValues, style.marginValuesTablet, style.marginValuesMobile),
  );
  return {
    ...(p ? { padding: p } : {}),
    ...(m ? { margin: m } : {}),
  };
}

/**
 * The active background variant. Documents saved before backgroundType existed
 * infer it from whichever value is set (gradient, then image, then color).
 */
export function effectiveBackgroundType(style: SectionStyle | undefined): BackgroundType {
  if (style?.backgroundType) return style.backgroundType;
  if (style?.backgroundGradient) return "gradient";
  if (style?.backgroundImage) return "image";
  if (style?.backgroundColor) return "color";
  return "none";
}

/**
 * Background fill for the editor canvas. Unlike the public page it skips the
 * default white (so the canvas grid stays visible), re-checks the image URL
 * (the working copy is unsanitized) and never uses `fixed` attachment, which
 * would pin the image to the editor viewport instead of the section.
 */
export function previewBackgroundFill(style: SectionStyle | undefined): CSSProperties {
  const type = effectiveBackgroundType(style);
  if (type === "color" && style?.backgroundColor && style.backgroundColor !== "#ffffff") {
    return { backgroundColor: style.backgroundColor };
  }
  if (type === "image" && style?.backgroundImage && isValidSafeUrl(style.backgroundImage)) {
    return {
      backgroundImage: cssUrl(style.backgroundImage),
      backgroundSize: style.backgroundSize ?? "cover",
      backgroundPosition: style.backgroundPosition ?? "center center",
      backgroundRepeat: style.backgroundRepeat ?? "no-repeat",
      backgroundAttachment: "scroll",
    };
  }
  if (type === "gradient" && style?.backgroundGradient) {
    const g = style.backgroundGradient;
    return { backgroundImage: `linear-gradient(${g.angle}deg, ${g.from}, ${g.to})` };
  }
  return {};
}

/** Image-background overlay for the editor canvas, or null when there is none. */
export function previewOverlayStyle(style: SectionStyle | undefined): CSSProperties | null {
  if (effectiveBackgroundType(style) !== "image") return null;
  const opacity = typeof style?.overlayOpacity === "number" ? style.overlayOpacity : 0;
  if (opacity <= 0) return null;
  return { backgroundColor: style?.overlayColor ?? "#000000", opacity };
}

/*
 * Block style presets (CMS-002). Blocks keep their style inline, so that it
 * overrides each block's own classes (a heading's size, for example). The
 * presets are Tailwind names, which mean nothing inside a style attribute,
 * so each approved name is translated to the CSS Tailwind would produce.
 */
const PADDING_CSS: Record<string, CSSProperties> = {
  "py-0": { paddingTop: 0, paddingBottom: 0 },
  "py-4": { paddingTop: "1rem", paddingBottom: "1rem" },
  "py-6": { paddingTop: "1.5rem", paddingBottom: "1.5rem" },
  "py-8": { paddingTop: "2rem", paddingBottom: "2rem" },
  "py-12": { paddingTop: "3rem", paddingBottom: "3rem" },
  "py-16": { paddingTop: "4rem", paddingBottom: "4rem" },
  "py-24": { paddingTop: "6rem", paddingBottom: "6rem" },
  "p-0": { padding: 0 },
  "p-2": { padding: "0.5rem" },
  "p-4": { padding: "1rem" },
  "p-6": { padding: "1.5rem" },
  "p-8": { padding: "2rem" },
};
const MARGIN_CSS: Record<string, CSSProperties> = {
  "my-0": { marginTop: 0, marginBottom: 0 },
  "my-4": { marginTop: "1rem", marginBottom: "1rem" },
  "my-8": { marginTop: "2rem", marginBottom: "2rem" },
  "my-12": { marginTop: "3rem", marginBottom: "3rem" },
  "m-0": { margin: 0 },
  "m-2": { margin: "0.5rem" },
  "m-4": { margin: "1rem" },
  "m-6": { margin: "1.5rem" },
  "m-8": { margin: "2rem" },
};
const FONT_SIZE_CSS: Record<string, CSSProperties> = {
  "text-xs": { fontSize: "0.75rem", lineHeight: "1rem" },
  "text-sm": { fontSize: "0.875rem", lineHeight: "1.25rem" },
  "text-base": { fontSize: "1rem", lineHeight: "1.5rem" },
  "text-lg": { fontSize: "1.125rem", lineHeight: "1.75rem" },
  "text-xl": { fontSize: "1.25rem", lineHeight: "1.75rem" },
  "text-2xl": { fontSize: "1.5rem", lineHeight: "2rem" },
  "text-3xl": { fontSize: "1.875rem", lineHeight: "2.25rem" },
  "text-4xl": { fontSize: "2.25rem", lineHeight: "2.5rem" },
  "text-5xl": { fontSize: "3rem", lineHeight: "1" },
  "text-6xl": { fontSize: "3.75rem", lineHeight: "1" },
};
const FONT_WEIGHT_CSS: Record<string, CSSProperties> = {
  "font-light": { fontWeight: 300 },
  "font-normal": { fontWeight: 400 },
  "font-medium": { fontWeight: 500 },
  "font-semibold": { fontWeight: 600 },
  "font-bold": { fontWeight: 700 },
};

/** Inline CSS for a block's approved padding, margin, font-size and font-weight presets. */
export function blockPresetStyles(style: {
  padding?: string;
  margin?: string;
  fontSize?: string;
  fontWeight?: string;
}): CSSProperties {
  const pick = (table: Record<string, CSSProperties>, key: string | undefined) =>
    (key && Object.hasOwn(table, key) ? table[key] : undefined) ?? {};
  return {
    ...pick(PADDING_CSS, style.padding),
    ...pick(MARGIN_CSS, style.margin),
    ...pick(FONT_SIZE_CSS, style.fontSize),
    ...pick(FONT_WEIGHT_CSS, style.fontWeight),
  };
}

/** CSS font stack for a block's approved font-family preset. */
export function blockFontFamily(family: string | undefined): string | undefined {
  switch (family) {
    case "heading": return "var(--font-display)";
    case "handwritten": return "var(--font-handwritten)";
    case "sans": return "var(--font-sans)";
    default: return undefined;
  }
}

/**
 * Inline CSS for a block's stored style: presets, text colour, background and
 * font. Shared by the public renderer and the editor preview so they match.
 * Unapproved values are dropped by sanitizeStyle.
 */
export function blockInlineStyles(style: unknown): CSSProperties {
  const clean = sanitizeStyle(style, true) || {};
  return {
    ...blockPresetStyles(clean),
    color: clean.textColor,
    backgroundColor: clean.backgroundColor,
    fontFamily: blockFontFamily(clean.fontFamily),
  };
}
