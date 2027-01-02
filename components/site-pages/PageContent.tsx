import React from "react";
import Link from "@/components/i18n/LocaleLink";
import { ArrowLeft } from "lucide-react";
import { PageBuilderRenderer } from "@/components/shared/page-builder/PageBuilderRenderer";
import { ServerPageBuilder } from "@/components/shared/page-builder/ServerPageBuilder";
import { formatPageContent } from "@/lib/contentFormatting";
import { sanitizeHtml } from "@/lib/pageBuilderSafety";
import type { PageBuilderDocument } from "@/types/pageBuilder";
import type { SiteSection } from "@/lib/sitePages/types";
import { str } from "./fields";

type BuilderProps = {
  builderData: PageBuilderDocument | null;
  content: string;
  spacingTokens: React.ComponentProps<typeof PageBuilderRenderer>["spacingTokens"];
  mediaSettings: React.ComponentProps<typeof PageBuilderRenderer>["mediaSettings"];
};

function hasBuilder(builderData: PageBuilderDocument | null): builderData is PageBuilderDocument {
  return !!builderData?.sections?.length;
}

function ContentBox({ content }: { content: string }) {
  return (
    <div className="bg-white rounded-3xl shadow-xs p-8 md:p-12 border border-slate-200">
      <div
        className="prose prose-lg max-w-none prose-headings:text-stonehill-primary prose-h2:text-3xl prose-p:text-slate-900/80 prose-a:text-stonehill-accent hover:prose-a:text-stonehill-accent/80 leading-relaxed"
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(formatPageContent(content)) }}
      />
    </div>
  );
}

/**
 * The About page body: its page-builder layout (or HTML content), under a
 * back link, overlapping the hero.
 */
export function AboutContent({ section, builderData, content, spacingTokens, mediaSettings }: BuilderProps & { section: SiteSection }) {
  const backLabel = str(section, "backLinkLabel");
  const back = backLabel ? (
    <Link
      href="/"
      className="inline-flex items-center gap-2 text-slate-900/60 hover:text-stonehill-accent font-medium transition-colors"
    >
      <ArrowLeft className="w-4 h-4" />
      {backLabel}
    </Link>
  ) : null;

  if (hasBuilder(builderData)) {
    return (
      <div className="-mt-16 md:-mt-24 relative z-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8">{back}</div>
        <ServerPageBuilder document={builderData} spacingTokens={spacingTokens} mediaSettings={mediaSettings} />
      </div>
    );
  }
  return (
    <section className="py-16 md:py-24 bg-white overflow-hidden -mt-16 md:-mt-24 relative z-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        {/* Back Link */}
        {back && <div className="mb-6">{back}</div>}
        <ContentBox content={content} />
      </div>
    </section>
  );
}

/** The Our Beliefs body: its HTML content in a card (or a page-builder layout). */
export function BeliefsContent({ builderData, content, spacingTokens, mediaSettings }: BuilderProps) {
  if (hasBuilder(builderData)) {
    return <ServerPageBuilder document={builderData} spacingTokens={spacingTokens} mediaSettings={mediaSettings} />;
  }
  return (
    <section className="py-16 md:py-24 bg-white overflow-hidden">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <ContentBox content={content} />
      </div>
    </section>
  );
}
