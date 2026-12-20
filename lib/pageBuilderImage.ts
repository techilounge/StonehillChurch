import { getImageProps } from "next/image";

/**
 * Hosts the Next.js image optimizer accepts (`images.remotePatterns` in
 * next.config.ts; a test keeps the two lists in step).
 */
export const OPTIMIZABLE_IMAGE_HOSTS = [
  "images.unsplash.com",
  "i.ytimg.com",
  "firebasestorage.googleapis.com",
  "storage.googleapis.com",
] as const;

/** Typical `sizes` for page-builder images (content is at most 1280px wide). */
export const PB_SIZES = {
  content: "(min-width: 1280px) 1280px, 100vw",
  half: "(min-width: 768px) 50vw, 100vw",
  third: "(min-width: 768px) 33vw, 50vw",
  screen: "100vw",
} as const;

function canOptimize(src: string): boolean {
  let url: URL;
  try {
    // Root-relative paths are local images; "//host" is another site.
    if (src.startsWith("/") && !src.startsWith("//")) url = new URL(src, "http://local.invalid");
    else {
      url = new URL(src);
      if (url.protocol !== "https:" || !(OPTIMIZABLE_IMAGE_HOSTS as readonly string[]).includes(url.hostname)) return false;
    }
  } catch {
    return false;
  }
  // The optimizer refuses SVG and would flatten animated GIFs.
  let path = url.pathname;
  try {
    path = decodeURIComponent(path);
  } catch {
    // keep the raw path
  }
  return !/\.(svg|gif)$/i.test(path);
}

/**
 * `src`, `srcSet` and `sizes` for a page-builder `<img>` (PERF-003): resized
 * copies from `/_next/image` when the host allows it, otherwise the original
 * URL. Only these attributes change, so the element and its layout do not.
 */
export function pbImageProps(src: string, sizes: string): { src: string; srcSet?: string; sizes?: string } {
  if (!src || !canOptimize(src)) return { src };
  const { props } = getImageProps({ src, alt: "", fill: true, sizes });
  return { src: props.src, srcSet: props.srcSet, sizes: props.sizes };
}
