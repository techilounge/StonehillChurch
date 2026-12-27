"use client";

import * as React from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/shared/Button";

const CHECK_EVERY_MS = 5 * 60 * 1000;

/**
 * Tells editors when the admin has been updated since this tab was opened.
 * An old tab keeps running the old screens (Vercel serves it the deployment it
 * loaded), so saving from it could use outdated editors. The bar never reloads
 * by itself, so unsaved work is not lost.
 */
export function NewVersionBar({ version }: { version: string }) {
  const [stale, setStale] = React.useState(false);

  React.useEffect(() => {
    if (!version) return;
    let cancelled = false;
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        // No cookies: Vercel then answers from the current production
        // deployment rather than the one this tab was loaded from.
        const res = await fetch("/api/version", { cache: "no-store", credentials: "omit" });
        if (!res.ok) return;
        const data = (await res.json()) as { version?: unknown };
        if (!cancelled && typeof data.version === "string" && data.version && data.version !== version) setStale(true);
      } catch {
        // Offline or blocked: try again later.
      }
    };
    const timer = window.setInterval(check, CHECK_EVERY_MS);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    void check();
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, [version]);

  if (!stale) return null;
  return (
    <div role="status" className="fixed inset-x-0 bottom-0 z-50 border-t border-amber-300 bg-amber-50 px-4 py-3 shadow-lg md:left-72">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 text-sm text-amber-900">
        <span>
          <strong>The admin has been updated.</strong> Save any changes you are making, then reload to use the new version.
        </span>
        <Button type="button" variant="primary" size="sm" onClick={() => window.location.reload()}>
          <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" /> Reload now
        </Button>
      </div>
    </div>
  );
}
