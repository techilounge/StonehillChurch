"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { InspectorLabel } from "./InspectorLabel";

// Which groups are open survives switching between elements, so the panel
// does not jump back to its defaults every time something else is selected.
const openState = new Map<string, boolean>();

/** A collapsible group of settings in the right-hand panel. */
export function InspectorGroup({
  title,
  description,
  defaultOpen = true,
  badge,
  children,
}: {
  title: string;
  description?: string;
  defaultOpen?: boolean;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(() => openState.get(title) ?? defaultOpen);
  const id = React.useId();
  return (
    <section className="border-b border-slate-200 last:border-b-0" aria-labelledby={`${id}-h`}>
      <h3 id={`${id}-h`} className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-p`}
          onClick={() => {
            openState.set(title, !open);
            setOpen(!open);
          }}
          className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-semibold text-slate-900 hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-stonehill-accent"
        >
          <span className="flex items-center gap-2">
            {title}
            {badge}
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-500 motion-safe:transition-transform ${open ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </button>
      </h3>
      <div id={`${id}-p`} hidden={!open} className="space-y-5 px-4 pb-5 pt-1">
        {description && <p className="text-xs text-slate-600">{description}</p>}
        {children}
      </div>
    </section>
  );
}

// Only these colors survive saving (see APPROVED_TEXT_COLORS), so the control
// offers exactly these.
const TEXT_SWATCHES = [
  { value: "#17201d", label: "Dark" },
  { value: "#ffffff", label: "White" },
  { value: "#1e3f66", label: "Navy" },
  { value: "#e7ab10", label: "Gold" },
];

/** Text color for a section, row or column; empty means the page default. */
export function TextColorControl({
  value,
  onChange,
}: {
  value: string | undefined;
  onChange: (next: string | undefined) => void;
}) {
  const current = value && value !== "inherit" ? value.toLowerCase() : undefined;
  return (
    <div className="space-y-2">
      <InspectorLabel tooltip="Color of the text inside. Blocks with their own color keep it. Default uses the site's normal text color.">
        Text color
      </InspectorLabel>
      <div role="radiogroup" aria-label="Text color" className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          role="radio"
          aria-checked={!current}
          onClick={() => onChange(undefined)}
          className={`h-8 rounded-full border px-3 text-xs font-medium ${!current ? "border-stonehill-accent bg-stonehill-accent/10 text-stonehill-primary" : "border-slate-300 text-slate-700 hover:border-slate-400"}`}
        >
          Default
        </button>
        {TEXT_SWATCHES.map((s) => (
          <button
            key={s.value}
            type="button"
            role="radio"
            aria-checked={current === s.value}
            onClick={() => onChange(s.value)}
            title={s.label}
            className={`h-8 w-8 rounded-full border border-slate-300 ${current === s.value ? "ring-2 ring-stonehill-accent ring-offset-2" : ""}`}
            style={{ backgroundColor: s.value }}
          >
            <span className="sr-only">{s.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
