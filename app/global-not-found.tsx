import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { RootDocument } from "./rootDocument";

// Unmatched addresses outside the public site (e.g. /admin/typo). Public
// addresses never reach this page: proxy.ts sends them to the language
// routes, where the "Page not found" page from Pages is shown.
export const metadata: Metadata = {
  title: "Page not found | Stonehill SDA Church",
  robots: { index: false, follow: false },
};

export default function GlobalNotFound() {
  return (
    <RootDocument lang="en">
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 p-6 text-center">
        <h1 className="font-display text-3xl text-stonehill-dark">Page not found</h1>
        <p className="text-slate-600">The page you are looking for does not exist.</p>
        <Link href="/" className="font-semibold text-stonehill-primary underline">
          Go to the home page
        </Link>
      </main>
    </RootDocument>
  );
}
