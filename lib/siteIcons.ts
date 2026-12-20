import type { Metadata } from "next";
import { OPTIMIZABLE_IMAGE_HOSTS } from "@/lib/pageBuilderImage";

/**
 * Site icons (UI-001). The defaults in public/ are generated from the church
 * logo by scripts/generate-icons.mjs. A favicon chosen in Settings → General
 * still wins; when it is a large upload on an allowed host, browsers get a
 * small copy from the image optimizer instead of the original file.
 */
export function siteIcons(customFavicon: unknown): NonNullable<Metadata["icons"]> {
  const apple = "/apple-touch-icon.png";
  const custom = typeof customFavicon === "string" ? customFavicon.trim() : "";
  if (!custom) {
    return {
      icon: [
        { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
        { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
      ],
      apple,
    };
  }
  return { icon: [{ url: resized(custom, 64) }, { url: resized(custom, 256), sizes: "256x256" }], apple };
}

function resized(url: string, width: 64 | 256): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname as (typeof OPTIMIZABLE_IMAGE_HOSTS)[number];
    if (parsed.protocol === "https:" && OPTIMIZABLE_IMAGE_HOSTS.includes(host) && !/\.(svg|ico|gif)$/i.test(decodeURIComponent(parsed.pathname))) {
      return `/_next/image?url=${encodeURIComponent(url)}&w=${width}&q=75`;
    }
  } catch {
    // Relative or malformed: use as given.
  }
  return url;
}
