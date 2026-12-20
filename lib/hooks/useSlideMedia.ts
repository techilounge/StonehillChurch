"use client";

import { useCallback, useState } from "react";

/** Wraps `i` into 0..count-1, so slide lists loop. */
export function wrapIndex(i: number, count: number): number {
  return count > 0 ? ((i % count) + count) % count : 0;
}

export interface SlideMediaState {
  count: number;
  current: number;
  /** Slides whose media has finished loading (or failed). */
  loaded: ReadonlySet<number>;
  /** The visitor has pointed at, touched or focused the carousel. */
  intent: boolean;
  /** Whether a slide has media at all (a slide without it counts as loaded). */
  hasMedia: (index: number) => boolean;
}

/**
 * The slides whose media should be requested now. The current slide always
 * is. The slide ahead follows once the current slide's media has loaded, so
 * it is ready before autoplay or "next" shows it without competing with the
 * visible image, and a carousel whose visible image is still waiting to
 * scroll into view fetches nothing more. Pointing at or focusing the
 * carousel adds the slide behind, for "previous".
 */
export function slidesToShow({ count, current, loaded, intent, hasMedia }: SlideMediaState): number[] {
  if (count <= 0) return [];
  const at = wrapIndex(current, count);
  const show = new Set([at]);
  if (loaded.has(at) || !hasMedia(at)) show.add(wrapIndex(at + 1, count));
  if (intent) show.add(wrapIndex(at - 1, count));
  return [...show];
}

/**
 * Defers off-screen carousel media (PERF-001). Returns whether a slide
 * should render its media, a callback for when that media loads or fails,
 * and a callback for visitor intent. A slide that has rendered its media
 * keeps it, so a fade back to it never flashes or reloads.
 */
export function useSlideMedia(count: number, current: number, hasMedia: (index: number) => boolean) {
  const [shown, setShown] = useState<ReadonlySet<number>>(() => new Set([wrapIndex(current, count)]));
  const [loaded, setLoaded] = useState<ReadonlySet<number>>(() => new Set());
  const [intent, setIntent] = useState(false);

  const wanted = slidesToShow({ count, current, loaded, intent, hasMedia });
  if (wanted.some((i) => !shown.has(i))) {
    // Adjusting state while rendering (React's pattern for derived updates).
    setShown(new Set([...shown, ...wanted]));
  }

  const markLoaded = useCallback((index: number) => {
    setLoaded((prev) => (prev.has(index) ? prev : new Set(prev).add(index)));
  }, []);
  const showIntent = useCallback(() => setIntent(true), []);

  return {
    isShown: (index: number) => shown.has(index) || wanted.includes(index),
    markLoaded,
    showIntent,
  };
}
