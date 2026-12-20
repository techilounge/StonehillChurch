"use client";

import { useSyncExternalStore } from "react";

// One shared one-second clock for every countdown on the page. The timer runs
// only while something is subscribed.
let now = 0;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (timer === undefined) {
    // Refresh a value left over from an earlier subscription; React re-reads
    // the snapshot after subscribing, so this is picked up straight away.
    now = Date.now();
    timer = setInterval(() => {
      now = Date.now();
      listeners.forEach((notify) => notify());
    }, 1000);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer !== undefined) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

function getSnapshot(): number {
  if (now === 0) now = Date.now();
  return now;
}

function getServerSnapshot(): null {
  return null;
}

/**
 * The current time in milliseconds, updated every second, or `null` on the
 * server and during hydration. Server HTML can't know the visitor's clock
 * (and cached pages are older still), so render a placeholder for `null`;
 * the real value appears right after hydration without a mismatch.
 */
export function useNow(): number | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
