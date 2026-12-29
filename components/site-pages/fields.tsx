import React from "react";
import Link from "@/components/i18n/LocaleLink";
import { buttonVariants } from "@/lib/buttonVariants";
import { cn } from "@/lib/utils";
import type { ButtonStyle, SectionItem, SiteButton, SiteImageValue, SiteLinkValue, SiteSection } from "@/lib/sitePages/types";

/** Readers that tolerate missing or malformed values in stored content. */
export function str(section: SiteSection, key: string): string {
  const v = section.fields[key];
  return typeof v === "string" ? v : "";
}

export function linkOf(section: SiteSection, key: string): SiteLinkValue {
  const v = section.fields[key] as Partial<SiteLinkValue> | undefined;
  return { label: typeof v?.label === "string" ? v.label : "", href: typeof v?.href === "string" ? v.href : "" };
}

export function imageOf(section: SiteSection, key: string): SiteImageValue {
  const v = section.fields[key] as Partial<SiteImageValue> | undefined;
  return { url: typeof v?.url === "string" ? v.url : "", alt: typeof v?.alt === "string" ? v.alt : "" };
}

export function buttonsOf(section: SiteSection, key: string): SiteButton[] {
  const v = section.fields[key];
  return Array.isArray(v) ? (v as SiteButton[]).filter((b) => b && typeof b.label === "string" && b.label) : [];
}

export function itemsOf(section: SiteSection, key: string): SectionItem[] {
  const v = section.fields[key];
  return Array.isArray(v) ? (v as SectionItem[]).filter((i) => i && typeof i === "object") : [];
}

export function isExternalHref(href: string): boolean {
  return /^https?:\/\//.test(href);
}

/** Extra classes each style adds on top of the base button classes. */
const STYLE_EXTRA: Record<ButtonStyle, string> = {
  primary: "",
  outline: "",
  outlineSubtle: "border-transparent hover:bg-slate-200/50",
  ghost: "text-slate-900/70 hover:text-slate-900",
  accent: "bg-stonehill-accent text-slate-900 hover:bg-stonehill-accent/90",
};

function styleVariant(style: ButtonStyle) {
  if (style === "outline" || style === "outlineSubtle") return "outline" as const;
  if (style === "ghost") return "ghost" as const;
  return undefined;
}

/**
 * Class string for a button. `size` and `layout` reproduce the classes each
 * page used: CTA bands are large and full width on phones, empty states use
 * the default size.
 */
export function buttonClass(style: ButtonStyle, size: "lg" | undefined, layout?: string): string {
  const variant = styleVariant(style);
  const base = buttonVariants({ ...(variant ? { variant } : {}), ...(size ? { size } : {}) });
  const extra = [layout, STYLE_EXTRA[style]].filter(Boolean).join(" ");
  return extra ? cn(base, extra) : cn(base);
}

export function SiteLink({
  href,
  className,
  children,
  newTabWhenExternal = true,
  ...rest
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
  newTabWhenExternal?: boolean;
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "className" | "children">) {
  if (isExternalHref(href) || href.startsWith("mailto:") || href.startsWith("tel:")) {
    const newTab = newTabWhenExternal && isExternalHref(href);
    return (
      <a href={href} className={className} {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className} {...rest}>
      {children}
    </Link>
  );
}

/** Renders **bold** spans inside plain text. */
export function InlineText({ text, boldClassName }: { text: string; boldClassName: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) =>
        /^\*\*[^*]+\*\*$/.test(part) ? (
          <span key={i} className={boldClassName}>
            {part.slice(2, -2)}
          </span>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        ),
      )}
    </>
  );
}

/** Splits text on blank lines into paragraphs. */
export function paragraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}
