"use client";

import * as React from "react";
import { SelectInput } from "@/components/forms/SelectInput";
import type { BlockStyle, PageBlock } from "@/types/pageBuilder";
import {
  APPROVED_BG_COLORS,
  APPROVED_FONT_SIZES,
  APPROVED_FONT_WEIGHTS,
  APPROVED_MARGIN,
  APPROVED_PADDING,
} from "@/lib/pageBuilderSafety";
import { InspectorGroup, TextColorControl } from "./InspectorGroup";
import { InspectorLabel } from "./InspectorLabel";

/** Blocks whose text the Typography settings affect. */
const TEXT_BLOCKS = new Set<PageBlock["type"]>([
  "heading", "paragraph", "html", "button", "card", "iconText", "iconBox", "countdown",
]);
/** Blocks where a block background and spacing make sense. */
const BOXED_BLOCKS = new Set<PageBlock["type"]>([
  "heading", "paragraph", "html", "button", "card", "iconText", "iconBox", "countdown", "image", "video", "gallery", "carousel", "googleMap", "podcast",
]);

const FONT_FAMILY_OPTIONS = [
  { value: "", label: "Default for this block" },
  { value: "heading", label: "Heading font" },
  { value: "sans", label: "Body font" },
  { value: "handwritten", label: "Handwritten" },
];
const SIZE_LABEL: Record<string, string> = {
  "text-xs": "Extra small", "text-sm": "Small", "text-base": "Normal", "text-lg": "Large", "text-xl": "Extra large",
  "text-2xl": "2XL", "text-3xl": "3XL", "text-4xl": "4XL", "text-5xl": "5XL", "text-6xl": "6XL",
};
const WEIGHT_LABEL: Record<string, string> = {
  "font-light": "Light", "font-normal": "Normal", "font-medium": "Medium", "font-semibold": "Semibold", "font-bold": "Bold",
};
const PADDING_LABEL: Record<string, string> = {
  "p-0": "None", "p-2": "Extra small (all sides)", "p-4": "Small (all sides)", "p-6": "Medium (all sides)", "p-8": "Large (all sides)",
  "py-0": "None (top & bottom)", "py-4": "Small (top & bottom)", "py-6": "Medium (top & bottom)", "py-8": "Large (top & bottom)",
  "py-12": "Extra large (top & bottom)", "py-16": "2XL (top & bottom)", "py-24": "3XL (top & bottom)",
};
const MARGIN_LABEL: Record<string, string> = {
  "m-0": "None", "m-2": "Extra small (all sides)", "m-4": "Small (all sides)", "m-6": "Medium (all sides)", "m-8": "Large (all sides)",
  "my-0": "None (top & bottom)", "my-4": "Small (top & bottom)", "my-8": "Large (top & bottom)", "my-12": "Extra large (top & bottom)",
};
const BG_LABEL: Record<string, string> = {
  "#ffffff": "White", "#fbfaf6": "Cream", "#1e3f66": "Navy", "#1c6b8d": "Blue", "#8eb5c7": "Light blue", "#e7ab10": "Gold", transparent: "None",
};

/** A select over approved preset values; keeps an unlisted stored value visible. */
function PresetSelect({
  id,
  label,
  tooltip,
  value,
  options,
  labels,
  onChange,
}: {
  id: string;
  label: string;
  tooltip: string;
  value: string | undefined;
  options: readonly string[];
  labels: Record<string, string>;
  onChange: (next: string | undefined) => void;
}) {
  const listed = options.filter((o) => o && labels[o]);
  const current = value ?? "";
  return (
    <div className="space-y-1.5">
      <InspectorLabel tooltip={tooltip}>{label}</InspectorLabel>
      <SelectInput id={id} value={current} onChange={(e) => onChange(e.target.value || undefined)}>
        <option value="">Default</option>
        {current && !listed.includes(current) && <option value={current}>Custom ({current})</option>}
        {listed.map((o) => (
          <option key={o} value={o}>
            {labels[o]}
          </option>
        ))}
      </SelectInput>
    </div>
  );
}

/**
 * Typography, spacing and background settings for a block. These use the
 * style presets the site already renders (block.style); values outside the
 * approved lists are dropped when saving, so only those are offered.
 */
export function BlockStyleGroups({
  block,
  onChange,
}: {
  block: PageBlock;
  onChange: (style: BlockStyle) => void;
}) {
  const style = block.style ?? {};
  const set = (patch: Partial<BlockStyle>) => {
    const next: BlockStyle = { ...style, ...patch };
    for (const k of Object.keys(patch) as (keyof BlockStyle)[]) {
      if (next[k] === undefined || next[k] === "") delete next[k];
    }
    onChange(next);
  };
  const isText = TEXT_BLOCKS.has(block.type);
  const isBoxed = BOXED_BLOCKS.has(block.type);
  if (!isText && !isBoxed) return null;
  const typographySet = !!(style.fontFamily || style.fontSize || style.fontWeight || style.textColor);
  const spacingSet = !!(style.padding || style.margin);
  const set_ = (v: boolean) =>
    v ? <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">Set</span> : null;

  return (
    <>
      {isText && (
        <InspectorGroup title="Typography" defaultOpen={false} badge={set_(typographySet)}>
          <div className="space-y-1.5">
            <InspectorLabel tooltip="Which of the site's fonts this block uses.">Font</InspectorLabel>
            <SelectInput
              value={style.fontFamily ?? ""}
              onChange={(e) => set({ fontFamily: e.target.value || undefined })}
            >
              {FONT_FAMILY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </SelectInput>
          </div>
          <PresetSelect
            id={`fs-${block.id}`}
            label="Text size"
            tooltip="Overrides the block's normal text size on every screen size."
            value={style.fontSize}
            options={APPROVED_FONT_SIZES}
            labels={SIZE_LABEL}
            onChange={(fontSize) => set({ fontSize })}
          />
          <PresetSelect
            id={`fw-${block.id}`}
            label="Text weight"
            tooltip="How bold the text is."
            value={style.fontWeight}
            options={APPROVED_FONT_WEIGHTS}
            labels={WEIGHT_LABEL}
            onChange={(fontWeight) => set({ fontWeight })}
          />
          <TextColorControl value={style.textColor} onChange={(textColor) => set({ textColor })} />
        </InspectorGroup>
      )}

      {isBoxed && (
        <InspectorGroup title="Spacing" defaultOpen={false} badge={set_(spacingSet)}>
          <PresetSelect
            id={`pad-${block.id}`}
            label="Padding"
            tooltip="Space inside the block, between its edge and its content. Most useful with a background color."
            value={style.padding}
            options={APPROVED_PADDING}
            labels={PADDING_LABEL}
            onChange={(padding) => set({ padding })}
          />
          <PresetSelect
            id={`mar-${block.id}`}
            label="Margin"
            tooltip="Space outside the block, pushing the blocks above and below away."
            value={style.margin}
            options={APPROVED_MARGIN}
            labels={MARGIN_LABEL}
            onChange={(margin) => set({ margin })}
          />
        </InspectorGroup>
      )}

      {isBoxed && (
        <InspectorGroup title="Background" defaultOpen={false} badge={set_(!!style.backgroundColor)}>
          <div className="space-y-2">
            <InspectorLabel tooltip="A color behind this block only. Add padding so the text doesn't touch the edge.">
              Background color
            </InspectorLabel>
            <div role="radiogroup" aria-label="Block background color" className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                role="radio"
                aria-checked={!style.backgroundColor}
                onClick={() => set({ backgroundColor: undefined })}
                className={`h-8 rounded-full border px-3 text-xs font-medium ${!style.backgroundColor ? "border-stonehill-accent bg-stonehill-accent/15 text-stonehill-primary" : "border-slate-300 text-slate-700 hover:border-slate-400"}`}
              >
                Default
              </button>
              {APPROVED_BG_COLORS.filter((c) => c !== "transparent").map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={style.backgroundColor === c}
                  onClick={() => set({ backgroundColor: c })}
                  title={BG_LABEL[c] ?? c}
                  className={`h-8 w-8 rounded-full border border-slate-300 ${style.backgroundColor === c ? "ring-2 ring-stonehill-accent ring-offset-2" : ""}`}
                  style={{ backgroundColor: c }}
                >
                  <span className="sr-only">{BG_LABEL[c] ?? c}</span>
                </button>
              ))}
            </div>
          </div>
        </InspectorGroup>
      )}
    </>
  );
}
