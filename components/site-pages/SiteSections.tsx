import React from "react";
import Image from "next/image";
import Link from "@/components/i18n/LocaleLink";
import { ChevronDown, ExternalLink, Heart } from "lucide-react";
import { PageHero } from "@/components/public/PageHero";
import { LocationMapSection } from "@/components/public/LocationMapSection";
import { Button } from "@/components/shared/Button";
import { siteIcon } from "@/lib/sitePages/icons";
import { getGivingUrl } from "@/lib/siteInfo";
import type { SiteHero as SiteHeroValue, SiteSection } from "@/lib/sitePages/types";
import {
  buttonClass,
  buttonsOf,
  imageOf,
  InlineText,
  isExternalHref,
  itemsOf,
  paragraphs,
  SiteLink,
  str,
} from "./fields";

type Settings = Record<string, unknown>;

export type SiteSectionsProps = {
  sections: SiteSection[];
  settings?: Settings;
  /** The page's form, shown inside its form section, given that section's wording. */
  form?: (section: SiteSection) => React.ReactNode;
  /**
   * Renders the page's own built-in sections (lists, contact details…).
   * Return undefined to fall back to the shared renderers.
   */
  render?: (section: SiteSection) => React.ReactNode | undefined;
};

export function SiteHero({ hero, hasOverlap = false }: { hero: SiteHeroValue; hasOverlap?: boolean }) {
  return (
    <PageHero
      title={hero.title}
      subtitle={hero.subtitle || undefined}
      imageUrl={hero.imageUrl || undefined}
      imageAlt={hero.imageAlt || undefined}
      hasOverlap={hasOverlap}
    />
  );
}

/** Visible sections in order. */
export function visibleSections(sections: SiteSection[]): SiteSection[] {
  return sections.filter((s) => !s.hidden);
}

export function SiteSections({ sections, settings, form, render }: SiteSectionsProps) {
  return (
    <>
      {visibleSections(sections).map((section) => {
        const custom = render?.(section);
        return <React.Fragment key={section.id}>{custom !== undefined ? custom : <SharedSection section={section} settings={settings} form={form} />}</React.Fragment>;
      })}
    </>
  );
}

function SharedSection({ section, settings, form }: { section: SiteSection; settings?: Settings; form?: (section: SiteSection) => React.ReactNode }) {
  switch (section.type) {
    case "cardGrid":
      return section.variant === "give" ? <GiveCards section={section} settings={settings} /> : <FeatureCards section={section} />;
    case "ctaBand":
      return <CtaBand section={section} />;
    case "formSection":
      return <FormSection section={section} form={form} />;
    case "notFoundLinks":
      return <NotFoundLinks section={section} />;
    case "locationMap":
      return <LocationMapSection settings={(settings ?? {}) as Record<string, string | undefined>} section={section} />;
    case "textBlock":
      return <TextBlock section={section} />;
    case "imageText":
      return <ImageText section={section} />;
    case "faq":
      return <Faq section={section} />;
    default:
      return null;
  }
}

/** Large buttons, full width on phones (call-to-action bands). */
export function CtaButtons({ section, field = "buttons", layout = "w-full sm:w-auto" }: { section: SiteSection; field?: string; layout?: string }) {
  return (
    <>
      {buttonsOf(section, field).map((b, i) => (
        <SiteLink key={i} href={b.href || "/"} className={buttonClass(b.style, "lg", layout)}>
          {b.label}
        </SiteLink>
      ))}
    </>
  );
}

export function CtaBand({ section }: { section: SiteSection }) {
  const heading = str(section, "heading");
  const text = str(section, "text");
  const hasButtons = buttonsOf(section, "buttons").length > 0;
  if (section.variant === "bordered") {
    return (
      <section className="py-16 bg-white border-t border-slate-200 overflow-hidden">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center space-y-8">
          {heading && <h2 className="text-3xl font-bold tracking-tight text-stonehill-primary">{heading}</h2>}
          {text && <p className="text-slate-900/80 text-lg max-w-2xl mx-auto">{text}</p>}
          {hasButtons && (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <CtaButtons section={section} />
            </div>
          )}
        </div>
      </section>
    );
  }
  return (
    <section className="py-16 bg-slate-50 overflow-hidden">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center space-y-8">
        {heading && <h2 className="text-3xl font-bold tracking-tight text-slate-900">{heading}</h2>}
        {hasButtons && (
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <CtaButtons section={section} />
          </div>
        )}
      </div>
    </section>
  );
}

function GiveCards({ section, settings }: { section: SiteSection; settings?: Settings }) {
  const heading = str(section, "heading");
  const intro = str(section, "intro");
  const iconName = str(section, "icon");
  const givingUrl = getGivingUrl(settings);
  return (
    <section className="py-16 md:py-24 overflow-hidden">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {(iconName || heading || intro) && (
          <div className="text-center mb-16">
            {iconName && React.createElement(siteIcon(iconName, Heart), { className: "w-16 h-16 text-stonehill-primary mx-auto mb-6" })}
            {heading && <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900 mb-6">{heading}</h2>}
            {intro && <p className="text-lg text-slate-900/80 max-w-2xl mx-auto leading-relaxed">{intro}</p>}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {itemsOf(section, "items").map((item, index) => {
            const Icon = siteIcon(item.icon);
            const href = item.buttonHref || givingUrl;
            const external = isExternalHref(href);
            return (
              <div key={index} className="bg-white p-8 rounded-3xl shadow-xs border border-slate-200 flex flex-col items-center text-center hover:shadow-md hover:-translate-y-1 transition-all duration-300">
                <div className="bg-stonehill-primary/10 w-20 h-20 rounded-full flex items-center justify-center mb-6 text-stonehill-primary ring-1 ring-slate-200">
                  <Icon className="w-10 h-10" />
                </div>
                <h3 className="text-2xl font-bold tracking-tight text-slate-900 mb-4">{item.title}</h3>
                <p className="text-slate-900/80 mb-8 grow">{item.text}</p>
                {item.buttonLabel && (
                  <SiteLink
                    href={href}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-stonehill-accent px-6 py-3.5 font-semibold text-slate-900 shadow-xs transition-colors hover:bg-stonehill-accent/90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-stonehill-accent focus-visible:ring-offset-2"
                  >
                    {item.buttonLabel}
                    {external && <ExternalLink className="h-4 w-4" aria-hidden="true" />}
                  </SiteLink>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function FeatureCards({ section }: { section: SiteSection }) {
  const heading = str(section, "heading");
  const intro = str(section, "intro");
  return (
    <section className="py-16 md:py-24 bg-white overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
        {heading && <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-6 text-stonehill-primary">{heading}</h2>}
        {intro && <p className="text-lg text-slate-900/80 leading-relaxed mb-12 max-w-4xl mx-auto">{intro}</p>}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left max-w-5xl mx-auto">
          {itemsOf(section, "items").map((item, index) => {
            const Icon = siteIcon(item.icon);
            return (
              <div key={index} className="bg-slate-50 p-6 rounded-2xl border border-slate-200 shadow-xs">
                <div className="w-12 h-12 bg-stonehill-primary/10 text-stonehill-primary rounded-full flex items-center justify-center mb-4">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold tracking-tight mb-2 text-slate-900">{item.title}</h3>
                <p className="text-slate-900/80">{item.text}</p>
                {item.buttonLabel && item.buttonHref && (
                  <SiteLink href={item.buttonHref} className={`${buttonClass("outline", undefined)} mt-4`}>
                    {item.buttonLabel}
                  </SiteLink>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** The wording a page passes to its form component. */
export function formText(section: SiteSection) {
  return { submitLabel: str(section, "submitLabel") || undefined, successMessage: str(section, "successMessage") || undefined };
}

/** Optional note an editor can add under a form. */
export function PrivacyNote({ section }: { section: SiteSection }) {
  const note = str(section, "privacyNote");
  return note ? <p className="mt-6 text-sm leading-relaxed text-slate-500 whitespace-pre-line">{note}</p> : null;
}

function FormSection({ section, form }: { section: SiteSection; form?: (section: SiteSection) => React.ReactNode }) {
  const heading = str(section, "heading");
  return (
    <section className="py-16 md:py-24 overflow-hidden">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          {section.variant === "quote" ? (
            <>
              {heading && <h2 className="text-3xl font-bold tracking-tight mb-6 text-stonehill-primary">{heading}</h2>}
              {str(section, "quote") && (
                <blockquote className="border-l-4 border-stonehill-accent pl-6 italic text-slate-900/80 bg-white p-6 rounded-r-2xl mb-10 shadow-xs text-lg leading-relaxed text-left">
                  <p className="m-0">
                    {str(section, "quote")} <br />
                    {str(section, "citation") && (
                      <span className="font-semibold text-sm uppercase tracking-wider text-stonehill-primary mt-2 block">{str(section, "citation")}</span>
                    )}
                  </p>
                </blockquote>
              )}
            </>
          ) : section.variant === "notice" ? (
            <>
              {heading && <h2 className="text-3xl font-bold tracking-tight mb-4 text-stonehill-primary">{heading}</h2>}
              {str(section, "text") && (
                <div className="bg-white border-l-4 border-stonehill-accent p-6 rounded-r-2xl shadow-xs text-left">
                  <p className="text-lg text-slate-900/80 leading-relaxed m-0">
                    <InlineText text={str(section, "text")} boldClassName="font-semibold text-slate-900" />
                  </p>
                </div>
              )}
            </>
          ) : (
            <>
              {heading && <h2 className="text-3xl font-bold tracking-tight mb-4 text-stonehill-primary">{heading}</h2>}
              {str(section, "text") && (
                <p className="text-lg text-slate-900/80 leading-relaxed max-w-2xl mx-auto">
                  <InlineText text={str(section, "text")} boldClassName="font-semibold text-slate-900" />
                </p>
              )}
            </>
          )}
        </div>

        <div className="bg-white p-8 rounded-3xl shadow-xs border border-slate-200">
          {form?.(section)}
          <PrivacyNote section={section} />
        </div>
      </div>
    </section>
  );
}

function NotFoundLinks({ section }: { section: SiteSection }) {
  const text = str(section, "text");
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 px-6 py-16 text-center">
      {text && <p className="text-lg text-slate-700">{text}</p>}
      <div className="flex flex-wrap justify-center gap-3">
        {buttonsOf(section, "buttons").map((b, i) => (
          <Button key={i} variant={b.style === "outline" || b.style === "outlineSubtle" ? "outline" : b.style === "ghost" ? "ghost" : undefined} asChild>
            {isExternalHref(b.href) ? (
              <a href={b.href} target="_blank" rel="noopener noreferrer">
                {b.label}
              </a>
            ) : (
              <Link href={b.href || "/"}>{b.label}</Link>
            )}
          </Button>
        ))}
      </div>
    </div>
  );
}

function Paragraphs({ text, className }: { text: string; className: string }) {
  return (
    <>
      {paragraphs(text).map((p, i) => (
        <p key={i} className={className}>
          <InlineText text={p} boldClassName="font-semibold text-slate-900" />
        </p>
      ))}
    </>
  );
}

function TextBlock({ section }: { section: SiteSection }) {
  const heading = str(section, "heading");
  const hasButtons = buttonsOf(section, "buttons").length > 0;
  return (
    <section className={`py-16 overflow-hidden ${section.variant === "slate" ? "bg-slate-50" : "bg-white border-t border-slate-200"}`}>
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        {heading && <h2 className="text-3xl font-bold tracking-tight text-stonehill-primary mb-6">{heading}</h2>}
        <div className="space-y-4">
          <Paragraphs text={str(section, "body")} className="text-lg text-slate-900/80 leading-relaxed whitespace-pre-line" />
        </div>
        {hasButtons && (
          <div className="mt-8 flex flex-col sm:flex-row gap-4">
            <CtaButtons section={section} />
          </div>
        )}
      </div>
    </section>
  );
}

function ImageText({ section }: { section: SiteSection }) {
  const image = imageOf(section, "image");
  const heading = str(section, "heading");
  const hasButtons = buttonsOf(section, "buttons").length > 0;
  const imageRight = section.variant === "imageRight";
  return (
    <section className="py-16 md:py-24 bg-white overflow-hidden">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
        {image.url && (
          <div className={`relative aspect-4/3 w-full overflow-hidden rounded-3xl border border-slate-200 bg-slate-50 shadow-xs ${imageRight ? "md:order-2" : ""}`}>
            <Image src={image.url} alt={image.alt} fill className="object-cover" sizes="(max-width: 768px) 100vw, 50vw" />
          </div>
        )}
        <div className={image.url ? "" : "md:col-span-2"}>
          {heading && <h2 className="text-3xl font-bold tracking-tight text-stonehill-primary mb-6">{heading}</h2>}
          <div className="space-y-4">
            <Paragraphs text={str(section, "body")} className="text-lg text-slate-900/80 leading-relaxed whitespace-pre-line" />
          </div>
          {hasButtons && (
            <div className="mt-8 flex flex-col sm:flex-row gap-4">
              <CtaButtons section={section} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Faq({ section }: { section: SiteSection }) {
  const heading = str(section, "heading");
  const intro = str(section, "intro");
  return (
    <section className="py-16 md:py-24 bg-white overflow-hidden">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        {heading && <h2 className="text-3xl font-bold tracking-tight text-stonehill-primary mb-4 text-center">{heading}</h2>}
        {intro && <p className="text-lg text-slate-900/80 leading-relaxed mb-10 text-center">{intro}</p>}
        <div className="space-y-4">
          {itemsOf(section, "items").map((item, index) => (
            <details key={index} className="group rounded-2xl border border-slate-200 bg-slate-50 p-6 shadow-xs">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold text-slate-900 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-stonehill-accent [&::-webkit-details-marker]:hidden">
                {item.question}
                <ChevronDown className="h-5 w-5 shrink-0 text-stonehill-primary transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="mt-4 text-slate-900/80 leading-relaxed whitespace-pre-line">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
