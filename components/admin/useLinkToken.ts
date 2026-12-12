"use client";

import { useEffect, useState } from "react";
import { readLinkToken } from "@/lib/linkToken";

/**
 * Takes the one-time token out of the address bar and keeps it in memory, so
 * it does not stay in browser history. `undefined` until the URL has been
 * read, then the token, or null when the link has none.
 */
export function useLinkToken(): string | null | undefined {
  const [token, setToken] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    function capture() {
      const found = readLinkToken(window.location);
      if (found) {
        setToken(found);
        window.history.replaceState(null, "", window.location.pathname);
      } else {
        // Keep a token captured earlier: the effect runs twice in development.
        setToken((current) => current ?? null);
      }
    }

    capture();
    // Pasting another link into the same tab only changes the fragment, which
    // does not reload the page.
    window.addEventListener("hashchange", capture);
    return () => window.removeEventListener("hashchange", capture);
  }, []);

  return token;
}
