/**
 * Style helpers shared by the public page-builder renderer and the editor
 * canvas, so the preview and the live page resolve spacing and backgrounds the
 * same way. Callers pass styles already sanitized (public renderer) or the
 * editor's working copy (canvas); nothing here validates values.
 */
import type { CSSProperties } from "react";
import { cssUrl, isValidSafeUrl } from "@/lib/pageBuilderSafety";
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
