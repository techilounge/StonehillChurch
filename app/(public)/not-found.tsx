import Link from "next/link";
import { PageHero } from "@/components/public/PageHero";
import { Button } from "@/components/shared/Button";

// Shown inside the site header and footer when a public page calls notFound(),
// e.g. an unknown CMS slug or a removed event or sermon.
export default function NotFound() {
  return (
    <main className="flex min-h-[60vh] flex-col bg-slate-50">
      <PageHero title="Page not found" subtitle="We couldn't find the page you were looking for." />
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 px-6 py-16 text-center">
        <p className="text-lg text-slate-700">
          It may have moved or no longer exists. These pages might help:
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/">Home</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/events">Events</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/sermons">Sermons</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/contact">Contact us</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
