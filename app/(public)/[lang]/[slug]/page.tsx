import { notFound, permanentRedirect } from "next/navigation";
import Link from "@/components/i18n/LocaleLink";
import { ArrowLeft } from "lucide-react";
import { getCustomPage } from "@/lib/data/customPages";
import { PreviewBanner } from "@/components/site-pages/PreviewBanner";
import { getLocale, getMessages } from "@/lib/i18n/server";
import { localizePath } from "@/lib/i18n/config";
import { getCachedSpacingTokens, getCachedMediaSettings, getCachedSiteSettings } from "@/lib/data/siteSettings";
import { DEFAULT_SITE_NAME, localeSeo, siteSettingsToSeoSettings } from "@/lib/seo";
import { cssUrl, isValidSafeUrl, sanitizeHtml } from "@/lib/pageBuilderSafety";
import { PageHero } from "@/components/public/PageHero";
import { ServerPageBuilder } from "@/components/shared/page-builder/ServerPageBuilder";
import type { PageBackground } from "@/types/content";

// Compute a CSS fill style for a page-level background. Mirrors the section
// renderer so authors get consistent behavior across both levels.
function pageBackgroundFill(bg: PageBackground | undefined): React.CSSProperties {
  if (!bg) return {};
  const type = bg.backgroundType
    ?? (bg.backgroundGradient ? "gradient" : bg.backgroundImage ? "image" : bg.backgroundColor ? "color" : "none");
  if (type === "color" && bg.backgroundColor) {
    return { backgroundColor: bg.backgroundColor };
  }
  if (type === "image" && bg.backgroundImage && isValidSafeUrl(bg.backgroundImage)) {
    return {
      backgroundImage: cssUrl(bg.backgroundImage),
      backgroundSize: bg.backgroundSize ?? "cover",
      backgroundPosition: bg.backgroundPosition ?? "center center",
      backgroundRepeat: bg.backgroundRepeat ?? "no-repeat",
      backgroundAttachment: bg.backgroundAttachment ?? "scroll",
    };
  }
  if (type === "gradient" && bg.backgroundGradient) {
    const g = bg.backgroundGradient;
    return { backgroundImage: `linear-gradient(${g.angle}deg, ${g.from}, ${g.to})` };
  }
  return {};
}

function pageBackgroundOverlay(bg: PageBackground | undefined): React.CSSProperties | null {
  if (!bg || !bg.backgroundImage || !isValidSafeUrl(bg.backgroundImage)) return null;
  const type = bg.backgroundType
    ?? (bg.backgroundGradient ? "gradient" : bg.backgroundImage ? "image" : bg.backgroundColor ? "color" : "none");
  if (type !== "image") return null;
  const op = typeof bg.overlayOpacity === "number" ? bg.overlayOpacity : 0;
  if (op <= 0) return null;
  return { backgroundColor: bg.overlayColor ?? "#000000", opacity: op };
}

// Incremental static regeneration: each page is rendered on its first visit,
// cached, and refreshed at most every 5 minutes. Saving, publishing,
// unpublishing or deleting a page flushes it straight away (see
// revalidateCmsModule in app/admin/cms/actions.ts). This used to be
// force-dynamic because regeneration crashed with DYNAMIC_SERVER_USAGE; the
// cause was a noStore() call in the shared public layout, now removed.
export const revalidate = 300;

// No pages are built ahead of time; each slug is rendered on demand.
export function generateStaticParams() {
  return [];
}

export default async function DynamicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [result, spacingTokens, mediaSettings] = await Promise.all([
    getCustomPage(slug),
    getCachedSpacingTokens(),
    getCachedMediaSettings(),
  ]);

  // Built-in pages live at their own routes (e.g. /home1 → /), and a renamed
  // page answers at its old address by redirecting to the new one.
  // Renamed pages keep the visitor's language.
  if (result.kind === "redirect") permanentRedirect(localizePath(result.to, await getLocale()));
  if (result.kind !== "page") notFound();
  const { page, isPreview } = result;
  const previewBanner = <PreviewBanner show={isPreview} />;

  // Optional dark-navy hero banner at the very top of the page, matching the
  // hardcoded /about and /our-beliefs pattern.
  const safeHeroImage = page.heroImageUrl && isValidSafeUrl(page.heroImageUrl)
    ? page.heroImageUrl
    : undefined;
  const hero = page.heroEnabled ? (
    <PageHero
      title={page.title}
      subtitle={page.heroSubtitle || undefined}
      imageUrl={safeHeroImage}
    />
  ) : null;

  // Optional "Back to ..." link rendered above the page content. The URL is
  // sanitized via isValidSafeUrl so a malicious value can never produce a
  // working javascript:/data: link, falling back to the home page instead.
  const backLinkEnabled = !!page.backLinkEnabled;
  const backLinkLabel = (page.backLinkLabel || (await getMessages()).common.backToHomePage).slice(0, 80);
  const backLinkHref = page.backLinkHref && isValidSafeUrl(page.backLinkHref)
    ? page.backLinkHref
    : "/";
  const backLink = backLinkEnabled ? (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
      <Link
        href={backLinkHref}
        className="inline-flex items-center gap-2 text-slate-900/60 hover:text-stonehill-accent font-medium transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        {backLinkLabel}
      </Link>
    </div>
  ) : null;

  const bgFill = pageBackgroundFill(page.pageBackground);
  const bgOverlay = pageBackgroundOverlay(page.pageBackground);
  const hasPageBg = Object.keys(bgFill).length > 0;

  // If page doesn't have builder data but has content, render simple HTML
  if (!page.builderData || !page.builderData.sections) {
    return (
      <div className={hasPageBg ? "relative" : undefined} style={bgFill}>
        {bgOverlay && (
          <div aria-hidden="true" style={bgOverlay} className="absolute inset-0 pointer-events-none" />
        )}
        <div className={hasPageBg ? "relative" : undefined}>
          {previewBanner}
          {hero}
          {backLink}
          <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6">
            <h1 className="text-4xl font-bold mb-6 font-display text-stonehill-primary">{page.title}</h1>
            <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(page.content) }} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <main className={hasPageBg ? "relative" : undefined} style={bgFill}>
      {bgOverlay && (
        <div aria-hidden="true" style={bgOverlay} className="absolute inset-0 pointer-events-none" />
      )}
      <div className={hasPageBg ? "relative" : undefined}>
        {previewBanner}
        {hero}
        {backLink}
        <ServerPageBuilder document={page.builderData} spacingTokens={spacingTokens} mediaSettings={mediaSettings} />
      </div>
    </main>
  );
}

// Generate metadata dynamically
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await getCustomPage(slug);

  if (result.kind !== "page") {
    return {
      // The site-wide title template adds "| Stonehill SDA Church".
      title: (await getMessages()).notFound.pageTitle,
    };
  }

  const { page, isPreview } = result;
  const seoSettings = siteSettingsToSeoSettings((await getCachedSiteSettings()) ?? {});
  // Canonical address in the page's language, hreflang links and og:locale.
  const seo = localeSeo(`/${page.slug}`, await getLocale(), seoSettings.siteUrl, !isPreview);
  const title = page.seoTitle || page.title;
  return {
    title,
    description: page.seoDescription || "",
    alternates: seo.alternates,
    openGraph: {
      title,
      description: page.seoDescription || undefined,
      url: seo.canonical,
      siteName: seoSettings.siteName || DEFAULT_SITE_NAME,
      type: "website",
      ...seo.openGraph,
    },
    // Drafts seen through a preview link are never indexed.
    ...(isPreview ? { robots: { index: false, follow: false } } : {}),
  };
}
