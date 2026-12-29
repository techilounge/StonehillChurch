import { ExternalLink } from "lucide-react";

/**
 * Marks a menu link that opens in a new tab or window: a small icon for
 * sighted visitors and words for screen readers (WCAG G201).
 */
export function NewTabCue({ label = "(opens in a new tab)" }: { label?: string }) {
  return (
    <>
      <ExternalLink className="ml-1 inline-block h-3 w-3 align-[-0.05em] opacity-60" aria-hidden="true" />
      <span className="sr-only"> {label}</span>
    </>
  );
}
