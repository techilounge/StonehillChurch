import React from "react";
import { Eye } from "lucide-react";
import { getMessages } from "@/lib/i18n/server";

/** Shown at the top of a page while its unpublished draft is being previewed. */
export async function PreviewBanner({ show }: { show: boolean }) {
  if (!show) return null;
  const t = await getMessages();
  return (
    <div role="status" className="sticky top-16 z-30 border-b border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-medium">
          <Eye className="h-4 w-4" aria-hidden="true" />
          {t.preview.message}
        </p>
        <form action="/api/page-preview/exit" method="post">
          <button type="submit" className="rounded-full border border-amber-400 bg-white px-3 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100">
            {t.preview.exit}
          </button>
        </form>
      </div>
    </div>
  );
}
