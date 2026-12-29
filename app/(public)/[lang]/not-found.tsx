import { SiteHero, SiteSections } from "@/components/site-pages/SiteSections";
import { PreviewBanner } from "@/components/site-pages/PreviewBanner";
import { getSitePage } from "@/lib/data/sitePages";

// Shown inside the site header and footer when a public page calls notFound(),
// e.g. an unknown CMS slug or a removed event or sermon. The wording is the
// "Page not found (404)" record under Pages.
export default async function NotFound() {
  const page = await getSitePage("not-found");
  return (
    <main className="flex min-h-[60vh] flex-col bg-slate-50">
      <PreviewBanner show={page.isPreview} />
      <SiteHero hero={page.body.hero} />
      <SiteSections sections={page.body.siteSections} />
    </main>
  );
}
