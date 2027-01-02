import * as React from "react";
import { MousePointerClick } from "lucide-react";
import { InspectorGroup, TextColorControl } from "./InspectorGroup";
import { BlockStyleGroups } from "./BlockStyleGroups";
import { blockLabel, sectionDisplayName } from "./sectionLabels";
import { SelectInput } from "@/components/forms/SelectInput";
import { TextInput } from "@/components/forms/TextInput";
import { TextArea } from "@/components/forms/TextArea";
import { Button } from "@/components/shared/Button";
import { BackgroundPanel } from "./BackgroundPanel";
import { InspectorLabel } from "./InspectorLabel";
import { PodcastInspector } from "./PodcastInspector";
import { MarginControl, PaddingControlV2 } from "./SpacingControl";
import { usePageBuilder } from "./PageBuilderContext";
import type {
  BlockStyle,
  ButtonContent,
  ImageContent,
  CarouselContent,
  ContentAlignment,
  CountdownContent,
  CtaContent,
  GalleryContent,
  GalleryImage,
  HeadingLevel,
  IconBoxContent,
  PageBlock,
  PageBuilderRow,
  PageBuilderSection,
  PageColumn,
  RowBlockResponsive,
  SectionStyle,
} from "@/types/pageBuilder";
import { MediaSelectorDialog } from "@/components/admin/media/MediaSelectorDialog";
import { altForPickedImage, type PickedMedia } from "@/lib/mediaAlt";
import { isValidSafeUrl, isValidGoogleMapsEmbedUrl, spacerHeight } from "@/lib/pageBuilderSafety";
import { extractYouTubeVideoId } from "@/lib/youtube";
import { FocalPointPicker } from "@/components/admin/shared/FocalPointPicker";

/** A <select>'s value, typed as the union its fixed <option>s offer. */
function optionValue<T extends string>(e: React.ChangeEvent<HTMLSelectElement>): T {
  return e.target.value as T;
}

function findBlockRecursively(
  blocks: PageBlock[],
  targetBlockId: string,
): { block: PageBlock; columnId?: string } | null {
  for (const b of blocks) {
    if (b.id === targetBlockId) {
      return { block: b };
    }
    if (b.type === "row" && b.content?.columns) {
      for (const col of b.content.columns) {
        const found = findBlockRecursively(col.blocks ?? [], targetBlockId);
        if (found) {
          return {
            block: found.block,
            columnId: found.columnId || col.id,
          };
        }
      }
    }
  }
  return null;
}

function findColumnRecursively(
  blocks: PageBlock[],
  targetColumnId: string,
): PageColumn | null {
  for (const b of blocks) {
    if (b.type === "row" && b.content?.columns) {
      for (const col of b.content.columns) {
        if (col.id === targetColumnId) {
          return col;
        }
        const found = findColumnRecursively(col.blocks ?? [], targetColumnId);
        if (found) return found;
      }
    }
  }
  return null;
}

export function BuilderInspector() {
  const {
    formData,
    selectedElementId,
    setSelectedElementId,
    devicePreview,
    handleUpdateSection,
    handleChangeSectionLayout,
    handleUpdateBlock,
    handleUpdateRow,
    handleChangeRowLayout,
    handleUpdateColumn,
  } = usePageBuilder();
  const builderData = formData.builderData || { version: "1.0", sections: [] };

  const [isMediaOpen, setIsMediaOpen] = React.useState(false);
  const [mediaTarget, setMediaTarget] = React.useState<{
    sectionId: string;
    blockId: string;
    field: string;
    columnId?: string;
  } | null>(null);

  // Resolve the selected element. It can be a section, row, or block — the
  // block can live either directly on the section (legacy), inside
  // section.columns (legacy), or inside section.rows[].columns[].
  let selectedSection: PageBuilderSection | undefined;
  let selectedRow: PageBuilderRow | undefined;
  let selectedBlock: PageBlock | undefined;
  let selectedColumn: PageColumn | undefined;
  let selectedColumnId: string | undefined;

  outer: for (const section of builderData.sections) {
    if (section.id === selectedElementId) {
      selectedSection = section;
      break outer;
    }

    // Search direct blocks
    if (section.blocks) {
      const found = findBlockRecursively(section.blocks, selectedElementId || "");
      if (found) {
        selectedSection = section;
        selectedBlock = found.block;
        selectedColumnId = found.columnId;
        break outer;
      }
    }

    if (section.columns) {
      for (const col of section.columns) {
        if (col.id === selectedElementId) {
          selectedSection = section;
          selectedColumn = col;
          selectedColumnId = col.id;
          break outer;
        }
        
        const nestedCol = findColumnRecursively(col.blocks ?? [], selectedElementId || "");
        if (nestedCol) {
          selectedSection = section;
          selectedColumn = nestedCol;
          selectedColumnId = nestedCol.id;
          break outer;
        }

        const found = findBlockRecursively(col.blocks ?? [], selectedElementId || "");
        if (found) {
          selectedSection = section;
          selectedBlock = found.block;
          selectedColumnId = found.columnId || col.id;
          break outer;
        }
      }
    }

    if (section.rows) {
      for (const row of section.rows) {
        if (row.id === selectedElementId) {
          selectedSection = section;
          selectedRow = row;
          break outer;
        }
        for (const col of row.columns) {
          if (col.id === selectedElementId) {
            selectedSection = section;
            selectedRow = row;
            selectedColumn = col;
            selectedColumnId = col.id;
            break outer;
          }

          const nestedCol = findColumnRecursively(col.blocks ?? [], selectedElementId || "");
          if (nestedCol) {
            selectedSection = section;
            selectedRow = row;
            selectedColumn = nestedCol;
            selectedColumnId = nestedCol.id;
            break outer;
          }

          const found = findBlockRecursively(col.blocks ?? [], selectedElementId || "");
          if (found) {
            selectedSection = section;
            selectedRow = row;
            selectedBlock = found.block;
            selectedColumnId = found.columnId || col.id;
            break outer;
          }
        }
      }
    }
  }

  const handleMediaSelect = (url: string, media: PickedMedia) => {
    if (mediaTarget && selectedBlock && selectedBlock.id === mediaTarget.blockId) {
      const { sectionId, blockId, field, columnId } = mediaTarget;
      // Sentinel "images[]" appends to the gallery/carousel images array
      // instead of setting a single field.
      if (field === "images[]") {
        if (selectedBlock.type !== "gallery" && selectedBlock.type !== "carousel") return;
        const current = Array.isArray(selectedBlock.content.images) ? selectedBlock.content.images : [];
        handleUpdateBlock(sectionId, blockId, {
          content: { ...selectedBlock.content, images: [...current, { url, alt: altForPickedImage({ previousUrl: "", previousAlt: "", pickedUrl: url, media }), caption: "" }] },
        }, columnId);
        return;
      }
      // Image fields that have alt text take it from the media library.
      const altKey = field === "url" && selectedBlock.type === "image" ? "alt"
        : field === "imageUrl" && selectedBlock.type === "card" ? "imageAlt"
        : field === "iconUrl" && selectedBlock.type === "iconBox" ? "alt"
        : null;
      const content = selectedBlock.content as Record<string, unknown>;
      const alt = altKey
        ? { [altKey]: altForPickedImage({ previousUrl: content[field] as string | undefined, previousAlt: content[altKey] as string | undefined, pickedUrl: url, media }) }
        : {};
      handleUpdateBlock(sectionId, blockId, {
        content: {
          ...selectedBlock.content,
          [field]: url,
          ...alt,
        }
      }, columnId);
    }
  };

  const heading = selectedBlock
    ? `${blockLabel(selectedBlock.type)} block`
    : selectedColumn
      ? "Column"
      : selectedRow
        ? "Row"
        : selectedSection
          ? sectionDisplayName(selectedSection, builderData.sections.indexOf(selectedSection))
          : "Settings";

  if (!selectedElementId || !selectedSection) {
    return (
      <div className="flex h-full w-full flex-col overflow-y-auto bg-white">
        <div className="sticky top-0 z-[1] border-b border-slate-200 bg-white px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-900">Settings</h2>
        </div>
        <div className="flex flex-col items-center px-6 py-12 text-center">
          <MousePointerClick className="mb-3 h-8 w-8 text-slate-300" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-800">Nothing selected</p>
          <p className="mt-1 text-sm text-slate-600">
            Click a section, row, column or block on the canvas, or pick one in Page structure, to see its settings here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col overflow-y-auto bg-white">
      <div className="sticky top-0 z-[1] border-b border-slate-200 bg-white px-4 py-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {selectedBlock ? "Block" : selectedColumn ? "Column" : selectedRow ? "Row" : "Section"} settings
        </p>
        <div className="flex items-center justify-between gap-2">
          <h2 className="truncate text-sm font-semibold text-slate-900">{heading}</h2>
          <button
            type="button"
            onClick={() => setSelectedElementId(null)}
            className="shrink-0 rounded px-1.5 py-0.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            Deselect
          </button>
        </div>
        {devicePreview !== "desktop" && (
          <p className="mt-2 rounded-md bg-amber-50 px-2 py-1.5 text-xs text-amber-900">
            Editing <strong>{devicePreview}</strong> spacing. Values you change here apply to {devicePreview} only; the rest comes from desktop.
          </p>
        )}
      </div>

      <div>
        {selectedBlock ? (
          <>
            <InspectorGroup title="Content">
              <BlockInspector
                sectionId={selectedSection.id}
                block={selectedBlock}
                onChange={(updates) => handleUpdateBlock(selectedSection!.id, selectedBlock!.id, updates, selectedColumnId)}
                onOpenMediaSelector={(field) => {
                  setMediaTarget({
                    sectionId: selectedSection!.id,
                    blockId: selectedBlock!.id,
                    field,
                    columnId: selectedColumnId,
                  });
                  setIsMediaOpen(true);
                }}
              />
            </InspectorGroup>
            <BlockStyleGroups
              block={selectedBlock}
              onChange={(style) => handleUpdateBlock(selectedSection!.id, selectedBlock!.id, { style }, selectedColumnId)}
            />
            <BlockEffectsGroup
              block={selectedBlock}
              onChange={(updates) => handleUpdateBlock(selectedSection!.id, selectedBlock!.id, updates, selectedColumnId)}
            />
            <AdvancedGroup id={selectedElementId} />
          </>
        ) : selectedColumn ? (
          <>
            <ColumnInspector
              column={selectedColumn}
              onChange={(updates) =>
                handleUpdateColumn(
                  selectedSection.id,
                  selectedColumn!.id,
                  updates,
                  selectedRow?.id,
                )
              }
            />
            <AdvancedGroup id={selectedElementId} />
          </>
        ) : selectedRow ? (
          <>
            <RowInspector
              row={selectedRow}
              onChange={(updates) => handleUpdateRow(selectedSection!.id, selectedRow!.id, updates)}
              onLayoutChange={(layout) => handleChangeRowLayout(selectedSection!.id, selectedRow!.id, layout)}
            />
            <AdvancedGroup id={selectedElementId} />
          </>
        ) : (
          <>
            <SectionInspector
              section={selectedSection}
              index={builderData.sections.indexOf(selectedSection)}
              onChange={(updates) => handleUpdateSection(selectedSection!.id, updates)}
              onLayoutChange={(layout) => handleChangeSectionLayout(selectedSection!.id, layout)}
            />
            <AdvancedGroup id={selectedElementId} />
          </>
        )}
      </div>

      <MediaSelectorDialog
        isOpen={isMediaOpen}
        onClose={() => {
          setIsMediaOpen(false);
          setMediaTarget(null);
        }}
        onSelect={handleMediaSelect}
      />
    </div>
  );
}

/** Writes a padding/margin value into the field for the given device. */
function spacingField(
  kind: "padding" | "margin",
  device: "desktop" | "tablet" | "mobile",
  next: SectionStyle["paddingValues"],
): Partial<SectionStyle> {
  const base = kind === "padding" ? "paddingValues" : "marginValues";
  const key = (device === "desktop" ? base : device === "tablet" ? `${base}Tablet` : `${base}Mobile`) as keyof SectionStyle;
  return { [key]: next } as Partial<SectionStyle>;
}

function hasResponsiveOverrides(style: SectionStyle | undefined): boolean {
  return !!(style?.paddingValuesTablet || style?.paddingValuesMobile || style?.marginValuesTablet || style?.marginValuesMobile);
}

/** Lists and clears the tablet/mobile spacing overrides of an element. */
function ResponsiveGroup({ style, onChange }: { style: SectionStyle | undefined; onChange: (next: SectionStyle) => void }) {
  const { devicePreview, setDevicePreview } = usePageBuilder();
  const rows: { device: "tablet" | "mobile"; padding: boolean; margin: boolean }[] = [
    { device: "tablet", padding: !!style?.paddingValuesTablet, margin: !!style?.marginValuesTablet },
    { device: "mobile", padding: !!style?.paddingValuesMobile, margin: !!style?.marginValuesMobile },
  ];
  const any = hasResponsiveOverrides(style);
  return (
    <InspectorGroup
      title="Responsive"
      defaultOpen={false}
      badge={any ? <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">Overrides</span> : null}
      description="Tablet and mobile use the desktop spacing unless you give them their own. Switch device in the toolbar (or in a spacing control) to edit a device's values; switching device never changes any value."
    >
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.device} className="flex items-center justify-between gap-2 rounded-md border border-slate-200 px-3 py-2 text-xs">
            <span>
              <span className="font-semibold capitalize text-slate-900">{r.device}</span>
              <span className="ml-1.5 text-slate-600">
                {r.padding || r.margin
                  ? `Own ${[r.padding && "padding", r.margin && "margin"].filter(Boolean).join(" and ")}`
                  : "Inherits desktop"}
              </span>
            </span>
            <span className="flex items-center gap-2">
              {devicePreview !== r.device && (
                <button type="button" className="font-medium text-stonehill-primary underline-offset-2 hover:underline" onClick={() => setDevicePreview(r.device)}>
                  Edit
                </button>
              )}
              {(r.padding || r.margin) && (
                <button
                  type="button"
                  className="font-medium text-red-700 hover:underline"
                  onClick={() => {
                    const suffix = r.device === "tablet" ? "Tablet" : "Mobile";
                    const next = { ...style };
                    delete next[`paddingValues${suffix}` as keyof SectionStyle];
                    delete next[`marginValues${suffix}` as keyof SectionStyle];
                    onChange(next);
                  }}
                >
                  Reset
                </button>
              )}
            </span>
          </li>
        ))}
      </ul>
    </InspectorGroup>
  );
}

function AdvancedGroup({ id }: { id: string }) {
  const [copied, setCopied] = React.useState(false);
  return (
    <InspectorGroup title="Advanced" defaultOpen={false}>
      <div className="space-y-1.5">
        <InspectorLabel tooltip="The element's internal identifier. Support may ask for it; you never need to change it.">Element ID</InspectorLabel>
        <div className="flex items-center gap-2">
          <code className="min-w-0 flex-1 break-all rounded bg-slate-50 px-2 py-1 text-xs text-slate-700">{id}</code>
          <button
            type="button"
            className="shrink-0 text-xs font-medium text-stonehill-primary hover:underline"
            onClick={() => {
              void navigator.clipboard?.writeText(id).then(() => {
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1500);
              });
            }}
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
    </InspectorGroup>
  );
}

function SectionInspector({ section, index, onChange, onLayoutChange }: {
  section: PageBuilderSection,
  index: number,
  onChange: (updates: Partial<PageBuilderSection>) => void,
  onLayoutChange: (layout: NonNullable<PageBuilderSection["layout"]>) => void,
}) {
  const { canModifyLayout } = usePageBuilder();
  // Sections that have been migrated to the rows shape configure layout
  // per row, so the legacy section-level layout/alignment controls are
  // hidden in that case.
  const usesRows = !!section.rows && section.rows.length > 0;
  return (
    <>
      <InspectorGroup title="Content">
        <div className="space-y-1.5">
          <InspectorLabel tooltip="A label to find this section in Page structure. Visitors never see it.">Section name</InspectorLabel>
          <TextInput
            value={section.name ?? ""}
            maxLength={80}
            placeholder={`Section ${index + 1}`}
            disabled={!canModifyLayout}
            onChange={(e) => onChange({ name: e.target.value ? e.target.value.slice(0, 80) : undefined })}
          />
        </div>
        <label className="flex items-start gap-2 text-sm text-slate-900">
          <input
            type="checkbox"
            checked={!section.hidden}
            disabled={!canModifyLayout}
            onChange={(e) => onChange({ hidden: e.target.checked ? undefined : true })}
            className="mt-0.5 h-4 w-4 rounded-sm border-slate-300 text-stonehill-accent focus:ring-stonehill-accent"
          />
          <span>
            <span className="font-semibold">Show this section to visitors</span>
            <span className="block text-xs text-slate-600">Untick to hide it from the site without deleting it.</span>
          </span>
        </label>
        {usesRows && (
          <p className="text-xs text-slate-600">
            Add text, images and buttons with <strong>Add Block</strong> inside the section on the canvas; select a block to edit it.
          </p>
        )}
      </InspectorGroup>

      <InspectorGroup title="Layout">
        {!usesRows && (
          <div className="space-y-1.5">
            <InspectorLabel tooltip="How this section's content is split horizontally. Mobile stacks every column.">Layout Structure</InspectorLabel>
            <SelectInput
              value={section.layout || "1-col"}
              onChange={(e) => onLayoutChange(e.target.value as NonNullable<PageBuilderSection["layout"]>)}
            >
              <option value="1-col">Single Column</option>
              <option value="2-col">Two Columns (1:1)</option>
              <option value="3-col">Three Columns (1:1:1)</option>
              <option value="4-col">Four Columns (1:1:1:1)</option>
              <option value="left-sidebar">Left Sidebar (1:3)</option>
              <option value="right-sidebar">Right Sidebar (3:1)</option>
            </SelectInput>
          </div>
        )}

        {!usesRows && section.layout && section.layout !== "1-col" && (
          <div className="space-y-1.5">
            <InspectorLabel tooltip="How columns of different heights line up vertically. Stretch makes them equal height.">Column Vertical Alignment</InspectorLabel>
            <SelectInput
              value={section.style?.alignItems || "start"}
              onChange={(e) => onChange({ style: { ...section.style, alignItems: e.target.value as NonNullable<PageBuilderSection["style"]>["alignItems"] } })}
            >
              <option value="start">Top — auto height (recommended)</option>
              <option value="stretch">Stretch — equal height</option>
              <option value="center">Center</option>
              <option value="end">Bottom</option>
            </SelectInput>
            <p className="text-xs text-slate-500">Top lets each column shrink to its own content. Stretch forces all columns to equal height.</p>
          </div>
        )}

        <div className="space-y-1.5">
          <InspectorLabel tooltip="Boxed keeps content inside the page's max width. Full width stretches the section across the whole screen (useful for hero strips and image bands).">Content width</InspectorLabel>
          <div role="radiogroup" aria-label="Content width" className="grid grid-cols-2 gap-2">
            {([
              { value: "content", label: "Boxed", hint: "Centered, page width" },
              { value: "full", label: "Full width", hint: "Edge to edge" },
            ] as const).map((o) => {
              const active = (section.style?.layoutWidth || "content") === o.value;
              return (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChange({ style: { ...section.style, layoutWidth: o.value } })}
                  className={`rounded-lg border p-2 text-left ${active ? "border-stonehill-accent bg-stonehill-accent/5 ring-1 ring-stonehill-accent" : "border-slate-200 hover:border-slate-300"}`}
                >
                  <span className={`mb-1.5 block h-6 rounded-sm bg-slate-100 ${o.value === "content" ? "mx-3" : ""}`} aria-hidden="true">
                    <span className={`block h-full rounded-sm ${active ? "bg-stonehill-accent/40" : "bg-slate-300"}`} />
                  </span>
                  <span className="block text-xs font-semibold text-slate-900">{o.label}</span>
                  <span className="block text-[11px] text-slate-600">{o.hint}</span>
                </button>
              );
            })}
          </div>
        </div>
      </InspectorGroup>

      <InspectorGroup title="Spacing">
      <PaddingControlV2
        desktop={section.style?.paddingValues}
        tablet={section.style?.paddingValuesTablet}
        mobile={section.style?.paddingValuesMobile}
        onChange={(device, next) =>
          onChange({ style: { ...section.style, ...spacingField("padding", device, next) } })
        }
        tooltip="Space inside the section, between its edge and its content. Tablet and mobile use the desktop value until you set their own."
      />

      <MarginControl
        desktop={section.style?.marginValues}
        tablet={section.style?.marginValuesTablet}
        mobile={section.style?.marginValuesMobile}
        onChange={(device, next) =>
          onChange({ style: { ...section.style, ...spacingField("margin", device, next) } })
        }
        tooltip="Space outside the section, pushing neighbours away (negative values pull them closer). Tablet and mobile use the desktop value until you set their own."
      />
      </InspectorGroup>

      <InspectorGroup title="Typography" defaultOpen={false}>
        <TextColorControl
          value={section.style?.textColor}
          onChange={(textColor) => onChange({ style: { ...section.style, textColor } })}
        />
      </InspectorGroup>

      <InspectorGroup title="Background" defaultOpen={false}>
        <BackgroundPanel
          value={section.style}
          onChange={(nextStyle) => onChange({ style: nextStyle })}
        />
      </InspectorGroup>

      <ResponsiveGroup style={section.style} onChange={(style) => onChange({ style })} />
    </>
  );
}

function RowInspector({ row, onChange, onLayoutChange }: {
  row: PageBuilderRow,
  onChange: (updates: Partial<PageBuilderRow>) => void,
  onLayoutChange: (layout: NonNullable<PageBuilderRow["layout"]>) => void,
}) {
  const isMultiCol = row.columns.length > 1;
  return (
    <>
      <InspectorGroup title="Layout">
        <div className="space-y-1.5">
          <InspectorLabel tooltip="How this row's columns are split. Mobile always stacks them into a single column.">Row Layout</InspectorLabel>
          <SelectInput
            value={row.layout || "1-col"}
            onChange={(e) => onLayoutChange(e.target.value as NonNullable<PageBuilderRow["layout"]>)}
          >
            <option value="1-col">Single Column</option>
            <option value="2-col">Two Columns (1:1)</option>
            <option value="3-col">Three Columns (1:1:1)</option>
            <option value="4-col">Four Columns (1:1:1:1)</option>
            <option value="left-sidebar">Left Sidebar (1:3)</option>
            <option value="right-sidebar">Right Sidebar (3:1)</option>
          </SelectInput>
          <p className="text-xs text-slate-500">Drag the bar between columns in the canvas to fine-tune widths.</p>
        </div>

        {isMultiCol && (
          <div className="space-y-1.5">
            <InspectorLabel tooltip="How columns of different heights line up vertically. Stretch makes them equal height.">Column Vertical Alignment</InspectorLabel>
            <SelectInput
              value={row.style?.alignItems || "start"}
              onChange={(e) => onChange({ style: { ...row.style, alignItems: e.target.value as NonNullable<PageBuilderRow["style"]>["alignItems"] } })}
            >
              <option value="start">Top — auto height (recommended)</option>
              <option value="stretch">Stretch — equal height</option>
              <option value="center">Center</option>
              <option value="end">Bottom</option>
            </SelectInput>
          </div>
        )}
      </InspectorGroup>

      <InspectorGroup title="Spacing">
      <PaddingControlV2
        desktop={row.style?.paddingValues}
        tablet={row.style?.paddingValuesTablet}
        mobile={row.style?.paddingValuesMobile}
        onChange={(device, next) =>
          onChange({ style: { ...row.style, ...spacingField("padding", device, next) } })
        }
        tooltip="Space inside the row, between its edge and its content. Tablet and mobile use the desktop value until you set their own."
      />

      <MarginControl
        desktop={row.style?.marginValues}
        tablet={row.style?.marginValuesTablet}
        mobile={row.style?.marginValuesMobile}
        onChange={(device, next) =>
          onChange({ style: { ...row.style, ...spacingField("margin", device, next) } })
        }
        tooltip="Space outside the row, pushing neighbours away (negative values pull them closer). Tablet and mobile use the desktop value until you set their own."
      />
      </InspectorGroup>

      <InspectorGroup title="Typography" defaultOpen={false}>
        <TextColorControl
          value={row.style?.textColor}
          onChange={(textColor) => onChange({ style: { ...row.style, textColor } })}
        />
      </InspectorGroup>

      <InspectorGroup title="Background" defaultOpen={false}>
        <BackgroundPanel
          value={row.style}
          onChange={(nextStyle) => onChange({ style: nextStyle })}
        />
      </InspectorGroup>

      <ResponsiveGroup style={row.style} onChange={(style) => onChange({ style })} />
    </>
  );
}

function ColumnInspector({
  column,
  onChange,
}: {
  column: PageColumn;
  onChange: (updates: Partial<PageColumn>) => void;
}) {
  return (
    <>
      <InspectorGroup title="Spacing">
      <PaddingControlV2
        desktop={column.style?.paddingValues}
        tablet={column.style?.paddingValuesTablet}
        mobile={column.style?.paddingValuesMobile}
        onChange={(device, next) =>
          onChange({
            style: {
              ...column.style,
              ...(device === "desktop"
                ? { paddingValues: next }
                : device === "tablet"
                  ? { paddingValuesTablet: next }
                  : { paddingValuesMobile: next }),
            },
          })
        }
        tooltip="Per-side padding for this column. Switch the device tabs to set tablet/mobile overrides."
      />

      <MarginControl
        desktop={column.style?.marginValues}
        tablet={column.style?.marginValuesTablet}
        mobile={column.style?.marginValuesMobile}
        onChange={(device, next) =>
          onChange({
            style: {
              ...column.style,
              ...(device === "desktop"
                ? { marginValues: next }
                : device === "tablet"
                  ? { marginValuesTablet: next }
                  : { marginValuesMobile: next }),
            },
          })
        }
        tooltip="Per-side margin for this column (negative values allowed)."
      />

      </InspectorGroup>

      <InspectorGroup title="Layout">
      <div className="space-y-1.5">
        <InspectorLabel tooltip="Alignment of the elements and text inside the column.">Content Horizontal Alignment</InspectorLabel>
        <SelectInput
          value={column.style?.textAlign || "left"}
          onChange={(e) => onChange({ style: { ...column.style, textAlign: optionValue<NonNullable<ContentAlignment>>(e) } })}
        >
          <option value="left">Left</option>
          <option value="center">Center</option>
          <option value="right">Right</option>
          <option value="justify">Justify</option>
        </SelectInput>
      </div>

      </InspectorGroup>

      <InspectorGroup title="Background" defaultOpen={false}>
      <BackgroundPanel
        value={column.style}
        onChange={(nextStyle) => onChange({ style: nextStyle })}
      />
      </InspectorGroup>
    </>
  );
}

function BlockInspector({
  sectionId,
  block,
  onChange,
  onOpenMediaSelector
}: {
  sectionId: string,
  block: PageBlock,
  onChange: (updates: Partial<PageBlock>) => void,
  onOpenMediaSelector: (field: string) => void
}) {
  // Called unconditionally: hooks must run in the same order on every render,
  // and the inspector re-renders with different block types.
  const { handleAddNestedColumn, handleRemoveNestedColumn } = usePageBuilder();

  return (
    <>
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Block Type</label>
        <div className="text-sm font-medium capitalize">{block.type}</div>
      </div>

      {["heading", "paragraph", "image", "button"].includes(block.type) && (
        <div className="space-y-1.5">
          <InspectorLabel tooltip="Horizontal alignment of this block within its column.">Block Alignment</InspectorLabel>
          <SelectInput
            value={block.style?.textAlign || ("alignment" in block.content ? block.content.alignment : undefined) || "left"}
            onChange={(e) => onChange({
              style: {
                ...block.style,
                textAlign: optionValue<NonNullable<ContentAlignment>>(e)
              }
            })}
          >
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="right">Right</option>
            <option value="justify">Justify</option>
          </SelectInput>
        </div>
      )}

      {block.type === "heading" && (
        <>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Text</label>
            <TextInput 
              value={block.content.text || ""} 
              onChange={(e) => onChange({ content: { ...block.content, text: e.target.value } })}
            />
            {(!block.content.text || block.content.text.trim() === "") && (
              <p className="text-xs text-yellow-600 font-medium mt-1">⚠️ Heading text is recommended.</p>
            )}
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Level</label>
            <SelectInput 
              value={block.content.level || "h2"} 
              onChange={(e) => onChange({ content: { ...block.content, level: optionValue<NonNullable<HeadingLevel>>(e) } })}
            >
              <option value="h1">H1</option>
              <option value="h2">H2</option>
              <option value="h3">H3</option>
              <option value="h4">H4</option>
              <option value="h5">H5</option>
              <option value="h6">H6</option>
            </SelectInput>
          </div>
        </>
      )}

      {block.type === "paragraph" && (
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Text</label>
          <TextArea 
            value={block.content.text || ""} 
            onChange={(e) => onChange({ content: { ...block.content, text: e.target.value } })}
            rows={5}
          />
          {(!block.content.text || block.content.text.trim() === "") && (
            <p className="text-xs text-yellow-600 font-medium mt-1">⚠️ Paragraph text is recommended.</p>
          )}
        </div>
      )}

      {block.type === "button" && (
        <>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Label</label>
            <TextInput 
              value={block.content.label || block.content.text || ""} 
              onChange={(e) => onChange({ content: { ...block.content, label: e.target.value, text: e.target.value } })}
            />
            {(!block.content.label || block.content.label.trim() === "") && (
              <p className="text-xs text-yellow-600 font-medium mt-1">⚠️ Button label is required.</p>
            )}
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">URL</label>
            <TextInput 
              value={block.content.url || ""} 
              onChange={(e) => onChange({ content: { ...block.content, url: e.target.value } })}
              placeholder="e.g. /contact or https://..."
            />
            {!block.content.url || block.content.url.trim() === "" ? (
              <p className="text-xs text-yellow-600 font-medium mt-1">⚠️ Button URL is required.</p>
            ) : !isValidSafeUrl(block.content.url) ? (
              <p className="text-xs text-red-600 font-medium mt-1">⚠️ Unsafe URL. Use an internal path (starting with /) or secure https:// URL.</p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Variant</label>
            <SelectInput
              value={block.content.variant || "primary"}
              onChange={(e) => onChange({ content: { ...block.content, variant: e.target.value } })}
            >
              <option value="primary">Primary</option>
              <option value="secondary">Secondary</option>
              <option value="outline">Outline</option>
            </SelectInput>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <input
              type="checkbox"
              checked={!!block.content.openInNewTab}
              onChange={(e) => onChange({ content: { ...block.content, openInNewTab: e.target.checked } })}
              className="h-3.5 w-3.5 rounded-sm border-slate-300 text-stonehill-accent focus:ring-stonehill-accent"
            />
            Open in new tab
          </label>
          <ButtonPaddingControl
            content={block.content}
            onContentChange={(u) => onChange({ content: { ...block.content, ...u } })}
          />
        </>
      )}

      {block.type === "image" && (
        <>
          <div className="space-y-1.5">
            <InspectorLabel tooltip="Paste a URL (https://...) or click Browse to pick from the Media library. Internal paths like /images/foo.jpg also work.">Image Source</InspectorLabel>
            <div className="flex gap-2">
              <TextInput
                value={block.content.url || ""}
                onChange={(e) => onChange({ content: { ...block.content, url: e.target.value } })}
                placeholder="Image URL"
                className="flex-1"
              />
              <Button 
                type="button" 
                variant="outline" 
                size="sm" 
                onClick={() => onOpenMediaSelector("url")}
                className="shrink-0"
              >
                Browse
              </Button>
            </div>
            {!block.content.url || block.content.url.trim() === "" ? (
              <p className="text-xs text-yellow-600 font-medium mt-1">⚠️ Image source is required.</p>
            ) : !isValidSafeUrl(block.content.url) ? (
              <p className="text-xs text-red-600 font-medium mt-1">⚠️ Unsafe image URL. Use an internal path or secure https:// URL.</p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Alt Text</label>
            <TextInput 
              value={block.content.alt || ""} 
              onChange={(e) => onChange({ content: { ...block.content, alt: e.target.value } })}
              placeholder="Describe the image for screen readers"
            />
            {(!block.content.alt || block.content.alt.trim() === "") && (
              <p className="text-xs text-yellow-600 font-medium mt-1">⚠️ Alt text is required for accessibility.</p>
            )}
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Caption</label>
            <TextInput
              value={block.content.caption || ""}
              onChange={(e) => onChange({ content: { ...block.content, caption: e.target.value } })}
              placeholder="Optional image caption"
            />
          </div>
          <div className="space-y-1.5">
            <InspectorLabel tooltip="Locked keeps the original proportions when you drag the corner handle. Free lets you set width and height independently (may stretch the image).">Resize Behavior</InspectorLabel>
            <SelectInput
              value={block.content.lockAspectRatio === false ? "free" : "locked"}
              onChange={(e) => onChange({ content: { ...block.content, lockAspectRatio: e.target.value !== "free", ...(e.target.value !== "free" ? { height: undefined } : {}) } })}
            >
              <option value="locked">Lock aspect ratio</option>
              <option value="free">Free resize (unlock ratio)</option>
            </SelectInput>
            <p className="text-xs text-slate-500">Drag the handles on the image in the canvas to resize it.</p>
            {(block.content.width || block.content.height) && (
              <button
                type="button"
                onClick={() => onChange({ content: { ...block.content, width: undefined, height: undefined } })}
                className="text-xs font-medium text-stonehill-accent hover:underline"
              >
                Reset to default size
              </button>
            )}
          </div>

          {block.content.url && (
            <div className="space-y-1.5 pt-2 border-t border-slate-100 mt-2">
              <FocalPointPicker
                imageUrl={block.content.url}
                focalPointX={block.content.focalPointX}
                focalPointY={block.content.focalPointY}
                focalPointAuto={block.content.focalPointAuto}
                aspectRatio={block.content.aspectRatio}
                defaultAspectRatio="auto"
                onChange={(updates) => {
                  onChange({
                    content: {
                      ...block.content,
                      ...updates,
                    },
                  });
                }}
              />
            </div>
          )}
        </>
      )}

      {block.type === "spacer" && (
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Height</label>
          <SelectInput
            value={spacerHeight(block.content)}
            onChange={(e) => {
              // Older spacers stored Tailwind class names; replace them with the chosen length.
              const { heightDesktop: _d, heightMobile: _m, ...rest } = block.content;
              void _d;
              void _m;
              onChange({ content: { ...rest, height: e.target.value } });
            }}
          >
            <option value="1rem">Small (1rem)</option>
            <option value="2rem">Medium (2rem)</option>
            <option value="4rem">Large (4rem)</option>
            <option value="8rem">X-Large (8rem)</option>
          </SelectInput>
        </div>
      )}

      {block.type === "video" && (
        <>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Video Title</label>
            <TextInput 
              value={block.content.title || ""} 
              onChange={(e) => onChange({ content: { ...block.content, title: e.target.value } })}
              placeholder="e.g. Sabbath Worship Service"
            />
            {(!block.content.title || block.content.title.trim() === "") && (
              <p className="text-xs text-yellow-600 font-medium mt-1">⚠️ Video title is recommended.</p>
            )}
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">YouTube URL</label>
            <TextInput 
              value={block.content.url || ""} 
              onChange={(e) => onChange({ content: { ...block.content, url: e.target.value } })}
              placeholder="e.g. https://www.youtube.com/watch?v=..."
            />
            {!block.content.url || block.content.url.trim() === "" ? (
              <p className="text-xs text-yellow-600 font-medium mt-1">⚠️ YouTube URL is required.</p>
            ) : !extractYouTubeVideoId(block.content.url) ? (
              <p className="text-xs text-red-600 font-medium mt-1">⚠️ Invalid YouTube URL. Cannot extract video ID.</p>
            ) : !isValidSafeUrl(block.content.url) ? (
              <p className="text-xs text-red-600 font-medium mt-1">⚠️ Unsafe URL.</p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <InspectorLabel tooltip="Locked keeps the original proportions when you drag the corner handle. Free lets you set width and height independently (may stretch the image).">Resize Behavior</InspectorLabel>
            <SelectInput
              value={block.content.lockAspectRatio === false ? "free" : "locked"}
              onChange={(e) => onChange({ content: { ...block.content, lockAspectRatio: e.target.value !== "free", ...(e.target.value !== "free" ? { height: undefined } : {}) } })}
            >
              <option value="locked">Maintain 16:9 ratio</option>
              <option value="free">Free resize (unlock ratio)</option>
            </SelectInput>
            <p className="text-xs text-slate-500">Drag the handles on the video in the canvas to resize it.</p>
            {(block.content.width || block.content.height) && (
              <button
                type="button"
                onClick={() => onChange({ content: { ...block.content, width: undefined, height: undefined } })}
                className="text-xs font-medium text-stonehill-accent hover:underline"
              >
                Reset to default size
              </button>
            )}
          </div>
        </>
      )}

      {block.type === "card" && (
        <>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Title</label>
            <TextInput 
              value={block.content.title || ""} 
              onChange={(e) => onChange({ content: { ...block.content, title: e.target.value } })}
            />
            {(!block.content.title || block.content.title.trim() === "") && (
              <p className="text-xs text-yellow-600 font-medium mt-1">⚠️ Card title is recommended.</p>
            )}
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Subtitle</label>
            <TextInput 
              value={block.content.subtitle || ""} 
              onChange={(e) => onChange({ content: { ...block.content, subtitle: e.target.value } })}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Description</label>
            <TextArea 
              value={block.content.description || block.content.text || ""} 
              onChange={(e) => onChange({ content: { ...block.content, description: e.target.value, text: e.target.value } })}
              rows={4}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Image URL</label>
            <div className="flex gap-2">
              <TextInput 
                value={block.content.imageUrl || ""} 
                onChange={(e) => onChange({ content: { ...block.content, imageUrl: e.target.value } })}
                placeholder="Image source URL"
                className="flex-1"
              />
              <Button 
                type="button" 
                variant="outline" 
                size="sm" 
                onClick={() => onOpenMediaSelector("imageUrl")}
                className="shrink-0"
              >
                Browse
              </Button>
            </div>
            {block.content.imageUrl && !isValidSafeUrl(block.content.imageUrl) && (
              <p className="text-xs text-red-600 font-medium mt-1">⚠️ Unsafe image URL.</p>
            )}
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Image Alt Text</label>
            <TextInput 
              value={block.content.imageAlt || ""} 
              onChange={(e) => onChange({ content: { ...block.content, imageAlt: e.target.value } })}
              placeholder="Describe card image"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Button Label</label>
            <TextInput 
              value={block.content.buttonLabel || block.content.buttonText || ""} 
              onChange={(e) => onChange({ content: { ...block.content, buttonLabel: e.target.value, buttonText: e.target.value } })}
            />
            {block.content.buttonUrl && (!block.content.buttonLabel || block.content.buttonLabel.trim() === "") && (
              <p className="text-xs text-yellow-600 font-medium mt-1">⚠️ Button label is required if URL is set.</p>
            )}
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Button URL</label>
            <TextInput 
              value={block.content.buttonUrl || ""} 
              onChange={(e) => onChange({ content: { ...block.content, buttonUrl: e.target.value } })}
              placeholder="e.g. /learn-more"
            />
            {block.content.buttonUrl && !isValidSafeUrl(block.content.buttonUrl) && (
              <p className="text-xs text-red-600 font-medium mt-1">⚠️ Unsafe URL. Use an internal path or secure https:// URL.</p>
            )}
          </div>
        </>
      )}

      {block.type === "iconText" && (
        <>
          <div className="space-y-1.5">
            <label htmlFor={`${block.id}-icon`} className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Icon (emoji)</label>
            <TextInput 
              id={`${block.id}-icon`}
              value={block.content.icon || ""} 
              onChange={(e) => onChange({ content: { ...block.content, icon: e.target.value } })}
              placeholder="e.g. ⭐ 📅 📍"
            />
            <p className="text-xs text-slate-500">Paste an emoji (Windows: Win + . ; Mac: Ctrl + Cmd + Space). An icon image, if set, is shown instead.</p>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Icon Image URL</label>
            <div className="flex gap-2">
              <TextInput 
                value={block.content.iconUrl || ""} 
                onChange={(e) => onChange({ content: { ...block.content, iconUrl: e.target.value } })}
                placeholder="Optional icon image URL"
                className="flex-1"
              />
              <Button 
                type="button" 
                variant="outline" 
                size="sm" 
                onClick={() => onOpenMediaSelector("iconUrl")}
                className="shrink-0"
              >
                Browse
              </Button>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Title</label>
            <TextInput 
              value={block.content.title || ""} 
              onChange={(e) => onChange({ content: { ...block.content, title: e.target.value } })}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Description</label>
            <TextArea 
              value={block.content.description || block.content.text || ""} 
              onChange={(e) => onChange({ content: { ...block.content, description: e.target.value, text: e.target.value } })}
              rows={3}
            />
          </div>
        </>
      )}

      {block.type === "iconBox" && (
        <>
          <div className="space-y-1.5">
            <InspectorLabel tooltip="Switch between a simple icon/emoji and a full image at the top of the box. Image mode adds size controls here and border, corner and shadow controls under Borders &amp; Effects.">Top Element</InspectorLabel>
            <SelectInput
              value={block.content.variant || "icon"}
              onChange={(e) => onChange({ content: { ...block.content, variant: e.target.value } })}
            >
              <option value="icon">Icon / Emoji</option>
              <option value="image">Image</option>
            </SelectInput>
          </div>

          {block.content.variant === "image" ? (
            <>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Image</label>
                <div className="flex gap-2">
                  <TextInput
                    value={block.content.iconUrl || ""}
                    onChange={(e) => onChange({ content: { ...block.content, iconUrl: e.target.value } })}
                    placeholder="Image URL"
                    className="flex-1"
                  />
                  <Button type="button" variant="outline" size="sm" onClick={() => onOpenMediaSelector("iconUrl")} className="shrink-0">
                    Browse
                  </Button>
                </div>
                {block.content.iconUrl && !isValidSafeUrl(block.content.iconUrl) && (
                  <p className="text-xs text-red-600 font-medium mt-1">⚠️ Unsafe image URL.</p>
                )}
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Alt Text</label>
                <TextInput
                  value={block.content.alt || ""}
                  onChange={(e) => onChange({ content: { ...block.content, alt: e.target.value } })}
                  placeholder="Describe the image for screen readers"
                />
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <label htmlFor={`${block.id}-icon`} className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Icon (emoji or a letter)</label>
                <TextInput
                  id={`${block.id}-icon`}
                  value={block.content.icon || ""}
                  onChange={(e) => onChange({ content: { ...block.content, icon: e.target.value } })}
                  placeholder="e.g. ⭐ or A"
                />
                <p className="text-xs text-slate-500">Paste an emoji (Windows: Win + . ; Mac: Ctrl + Cmd + Space). An icon image, if set, is shown instead.</p>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Icon Image (optional)</label>
                <div className="flex gap-2">
                  <TextInput
                    value={block.content.iconUrl || ""}
                    onChange={(e) => onChange({ content: { ...block.content, iconUrl: e.target.value } })}
                    placeholder="Icon image URL"
                    className="flex-1"
                  />
                  <Button type="button" variant="outline" size="sm" onClick={() => onOpenMediaSelector("iconUrl")} className="shrink-0">
                    Browse
                  </Button>
                </div>
                <p className="text-xs text-slate-500">If set, the image overrides the emoji.</p>
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Title</label>
            <TextInput
              value={block.content.title || ""}
              onChange={(e) => onChange({ content: { ...block.content, title: e.target.value } })}
            />
          </div>
          <div className="space-y-1.5">
            <InspectorLabel tooltip="Heading level (H1–H6). H1 is largest; use it once per page for SEO. H3 is a safe default for cards inside other content.">Title Level</InspectorLabel>
            <SelectInput
              value={block.content.level || "h3"}
              onChange={(e) => onChange({ content: { ...block.content, level: optionValue<NonNullable<HeadingLevel>>(e) } })}
            >
              <option value="h1">H1</option>
              <option value="h2">H2</option>
              <option value="h3">H3</option>
              <option value="h4">H4</option>
              <option value="h5">H5</option>
              <option value="h6">H6</option>
            </SelectInput>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Description</label>
            <TextArea
              value={block.content.description || ""}
              onChange={(e) => onChange({ content: { ...block.content, description: e.target.value } })}
              rows={4}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Alignment</label>
            <SelectInput
              value={block.content.alignment || "center"}
              onChange={(e) => onChange({ content: { ...block.content, alignment: optionValue<NonNullable<IconBoxContent["alignment"]>>(e) } })}
            >
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </SelectInput>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Link URL (optional)</label>
            <TextInput
              value={block.content.url || ""}
              onChange={(e) => onChange({ content: { ...block.content, url: e.target.value } })}
              placeholder="e.g. /ministries or https://..."
            />
            {block.content.url && !isValidSafeUrl(block.content.url) && (
              <p className="text-xs text-red-600 font-medium mt-1">⚠️ Unsafe URL. Use an internal path or secure https:// URL.</p>
            )}
            {block.content.url && (
              <label className="flex items-center gap-2 text-xs font-medium text-slate-600 mt-2">
                <input
                  type="checkbox"
                  checked={!!block.content.openInNewTab}
                  onChange={(e) => onChange({ content: { ...block.content, openInNewTab: e.target.checked } })}
                  className="h-3.5 w-3.5 rounded-sm border-slate-300 text-stonehill-accent focus:ring-stonehill-accent"
                />
                Open in new tab
              </label>
            )}
          </div>

          <div className="pt-4 mt-2 border-t border-slate-200 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Image Styling</h4>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <span className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider">Width</span>
                <TextInput
                  value={block.content.imageWidth || ""}
                  onChange={(e) => onChange({ content: { ...block.content, imageWidth: e.target.value } })}
                  placeholder="e.g. 200px, 50%"
                />
              </div>
              <div className="space-y-1">
                <span className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider">Height</span>
                <TextInput
                  value={block.content.lockAspectRatio === true ? "auto" : (block.content.imageHeight || "")}
                  onChange={(e) => onChange({ content: { ...block.content, imageHeight: e.target.value } })}
                  placeholder="e.g. 200px"
                  disabled={block.content.lockAspectRatio === true}
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <input
                type="checkbox"
                checked={block.content.lockAspectRatio === true}
                onChange={(e) => onChange({
                  content: {
                    ...block.content,
                    lockAspectRatio: e.target.checked,
                    // Clear an explicit height when locking; height becomes auto.
                    ...(e.target.checked ? { imageHeight: undefined } : {}),
                  },
                })}
                className="h-3.5 w-3.5 rounded-sm border-slate-300 text-stonehill-accent focus:ring-stonehill-accent"
              />
              Maintain aspect ratio (lock height to image's natural ratio)
            </label>

            <div className="space-y-1.5">
              <InspectorLabel popover="How the image fills its box when its proportions don't match.\n\n• Cover — fills the box, crops the overflow (most common)\n• Contain — fits entirely inside, may leave empty space\n• Fill — stretches to fill exactly (can distort)\n• None — original size\n• Scale-down — smaller of None or Contain">Object Fit</InspectorLabel>
              <SelectInput
                value={block.content.objectFit || "cover"}
                onChange={(e) => onChange({ content: { ...block.content, objectFit: optionValue<NonNullable<IconBoxContent["objectFit"]>>(e) } })}
                disabled={block.content.lockAspectRatio === true}
              >
                <option value="cover">Cover — crop to fill</option>
                <option value="contain">Contain — fit entirely</option>
                <option value="fill">Fill — stretch</option>
                <option value="scale-down">Scale down</option>
              </SelectInput>
              <p className="text-xs text-slate-500">Only applies when aspect ratio is unlocked.</p>
            </div>
          </div>
        </>
      )}

      {block.type === "googleMap" && (
        <>
          <div className="space-y-1.5">
            <InspectorLabel popover="Paste the `src` from Google Maps' Share → Embed a map → iframe code. The URL must start with `https://www.google.com/maps/embed?` — any other URL is rejected for safety.">Embed URL</InspectorLabel>
            <TextArea
              value={block.content.embedUrl || ""}
              onChange={(e) => onChange({ content: { ...block.content, embedUrl: e.target.value } })}
              placeholder="https://www.google.com/maps/embed?pb=..."
              rows={3}
            />
            {!block.content.embedUrl ? (
              <p className="text-xs text-yellow-600 font-medium mt-1">⚠️ Embed URL is required.</p>
            ) : !isValidGoogleMapsEmbedUrl(block.content.embedUrl) ? (
              <p className="text-xs text-red-600 font-medium mt-1">⚠️ Must be a Google Maps embed URL (https://www.google.com/maps/embed?...).</p>
            ) : null}
            <p className="text-xs text-slate-500">
              In Google Maps: Share → Embed a map → Copy HTML and paste the value of the <code>src=&quot;…&quot;</code> attribute here.
            </p>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Height (px)</label>
            <TextInput
              type="number"
              value={typeof block.content.height === "number" ? String(block.content.height) : ""}
              onChange={(e) => onChange({ content: { ...block.content, height: e.target.value === "" ? undefined : Math.max(150, Math.min(1200, Number(e.target.value))) } })}
              placeholder="400"
            />
          </div>
          <div className="space-y-1.5">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <input
                type="checkbox"
                checked={!!block.content.fullWidth}
                onChange={(e) => onChange({ content: { ...block.content, fullWidth: e.target.checked } })}
                className="h-3.5 w-3.5 rounded-sm border-slate-300 text-stonehill-accent focus:ring-stonehill-accent"
              />
              Full width (break out of the centered content container)
            </label>
          </div>
        </>
      )}

      {block.type === "podcast" && (
        <PodcastInspector content={block.content} onChange={(content) => onChange({ content })} />
      )}

      {block.type === "gallery" && (() => {
        const images: GalleryImage[] = Array.isArray(block.content.images) ? block.content.images : [];
        const setImages = (next: typeof images) => onChange({ content: { ...block.content, images: next } });
        const updateImage = (idx: number, updates: Partial<{ url: string; alt: string; caption: string }>) => {
          const next = images.map((img, i) => (i === idx ? { ...img, ...updates } : img));
          setImages(next);
        };
        return (
          <>
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Images ({images.length})</label>
              <div className="space-y-2">
                {images.map((img, i) => (
                  <div key={i} className="flex gap-2 p-2 border border-slate-200 rounded-md bg-slate-50">
                    <div className="w-12 h-12 shrink-0 bg-slate-200 rounded-sm overflow-hidden flex items-center justify-center">
                      {img.url ? (
                        <img src={img.url} alt={img.alt || ""} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-[10px] text-slate-400">No URL</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <TextInput
                        value={img.alt || ""}
                        onChange={(e) => updateImage(i, { alt: e.target.value })}
                        placeholder="Alt text"
                      />
                      <TextInput
                        value={img.caption || ""}
                        onChange={(e) => updateImage(i, { caption: e.target.value })}
                        placeholder="Caption (optional)"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setImages(images.filter((_, j) => j !== i))}
                      className="self-start text-xs text-red-600 hover:underline"
                      title="Remove image"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => onOpenMediaSelector("images[]")}>
                + Add image
              </Button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Columns</label>
              <SelectInput
                value={String(block.content.columns || 3)}
                onChange={(e) => onChange({ content: { ...block.content, columns: Number(e.target.value) } })}
              >
                <option value="2">2 columns</option>
                <option value="3">3 columns</option>
                <option value="4">4 columns</option>
              </SelectInput>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Spacing (gutter)</label>
              <SelectInput
                value={block.content.gutter || "md"}
                onChange={(e) => onChange({ content: { ...block.content, gutter: optionValue<NonNullable<GalleryContent["gutter"]>>(e) } })}
              >
                <option value="sm">Small</option>
                <option value="md">Medium</option>
                <option value="lg">Large</option>
              </SelectInput>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <input
                type="checkbox"
                checked={!!block.content.lightbox}
                onChange={(e) => onChange({ content: { ...block.content, lightbox: e.target.checked } })}
                className="h-3.5 w-3.5 rounded-sm border-slate-300 text-stonehill-accent focus:ring-stonehill-accent"
              />
              Open full-size image in lightbox on click
            </label>
          </>
        );
      })()}

      {block.type === "carousel" && (() => {
        const images: GalleryImage[] = Array.isArray(block.content.images) ? block.content.images : [];
        const setImages = (next: typeof images) => onChange({ content: { ...block.content, images: next } });
        const updateImage = (idx: number, updates: Partial<{ url: string; alt: string }>) => {
          setImages(images.map((img, i) => (i === idx ? { ...img, ...updates } : img)));
        };
        return (
          <>
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Slides ({images.length})</label>
              <div className="space-y-2">
                {images.map((img, i) => (
                  <div key={i} className="flex gap-2 p-2 border border-slate-200 rounded-md bg-slate-50">
                    <div className="w-12 h-12 shrink-0 bg-slate-200 rounded-sm overflow-hidden">
                      {img.url ? (
                        <img src={img.url} alt={img.alt || ""} className="w-full h-full object-cover" />
                      ) : null}
                    </div>
                    <TextInput
                      value={img.alt || ""}
                      onChange={(e) => updateImage(i, { alt: e.target.value })}
                      placeholder="Alt text"
                      className="flex-1"
                    />
                    <button
                      type="button"
                      onClick={() => setImages(images.filter((_, j) => j !== i))}
                      className="self-start text-xs text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => onOpenMediaSelector("images[]")}>
                + Add slide
              </Button>
            </div>

            <div className="space-y-1.5">
              <InspectorLabel tooltip="How one slide gives way to the next. Fade is gentlest; Slide pushes the previous image off-screen.">Transition</InspectorLabel>
              <SelectInput
                value={block.content.transition || "slide"}
                onChange={(e) => onChange({ content: { ...block.content, transition: optionValue<NonNullable<CarouselContent["transition"]>>(e) } })}
              >
                <option value="slide">Slide</option>
                <option value="fade">Fade</option>
              </SelectInput>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Height (px)</label>
              <TextInput
                type="number"
                value={typeof block.content.height === "number" ? String(block.content.height) : ""}
                onChange={(e) => onChange({ content: { ...block.content, height: e.target.value === "" ? undefined : Math.max(160, Math.min(800, Number(e.target.value))) } })}
                placeholder="480"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <input
                type="checkbox"
                checked={block.content.autoplay !== false}
                onChange={(e) => onChange({ content: { ...block.content, autoplay: e.target.checked } })}
                className="h-3.5 w-3.5 rounded-sm border-slate-300 text-stonehill-accent focus:ring-stonehill-accent"
              />
              Autoplay
            </label>
            {block.content.autoplay !== false && (
              <div className="space-y-1.5 ml-6">
                <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Autoplay speed (ms)</label>
                <TextInput
                  type="number"
                  value={typeof block.content.autoplaySpeedMs === "number" ? String(block.content.autoplaySpeedMs) : ""}
                  onChange={(e) => onChange({ content: { ...block.content, autoplaySpeedMs: e.target.value === "" ? undefined : Math.max(1000, Math.min(20000, Number(e.target.value))) } })}
                  placeholder="5000"
                />
              </div>
            )}
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <input
                type="checkbox"
                checked={block.content.showArrows !== false}
                onChange={(e) => onChange({ content: { ...block.content, showArrows: e.target.checked } })}
                className="h-3.5 w-3.5 rounded-sm border-slate-300 text-stonehill-accent focus:ring-stonehill-accent"
              />
              Show navigation arrows
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <input
                type="checkbox"
                checked={block.content.showDots !== false}
                onChange={(e) => onChange({ content: { ...block.content, showDots: e.target.checked } })}
                className="h-3.5 w-3.5 rounded-sm border-slate-300 text-stonehill-accent focus:ring-stonehill-accent"
              />
              Show pagination dots
            </label>
          </>
        );
      })()}

      {block.type === "countdown" && (
        <>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Target date &amp; time</label>
            <TextInput
              type="datetime-local"
              value={(() => {
                const v = block.content.targetDateTime;
                if (!v) return "";
                const d = new Date(v);
                if (isNaN(d.getTime())) return "";
                // datetime-local expects YYYY-MM-DDTHH:mm (local)
                const pad = (n: number) => String(n).padStart(2, "0");
                return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
              })()}
              onChange={(e) => onChange({ content: { ...block.content, targetDateTime: e.target.value ? new Date(e.target.value).toISOString() : undefined } })}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Label (optional)</label>
            <TextInput
              value={block.content.label || ""}
              onChange={(e) => onChange({ content: { ...block.content, label: e.target.value } })}
              placeholder="Event starts in"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Style</label>
            <SelectInput
              value={block.content.style || "boxed"}
              onChange={(e) => onChange({ content: { ...block.content, style: optionValue<NonNullable<CountdownContent["style"]>>(e) } })}
            >
              <option value="boxed">Boxed (day / hr / min / sec cards)</option>
              <option value="inline">Inline (single line)</option>
            </SelectInput>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Alignment</label>
            <SelectInput
              value={block.content.alignment || "center"}
              onChange={(e) => onChange({ content: { ...block.content, alignment: optionValue<NonNullable<CountdownContent["alignment"]>>(e) } })}
            >
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </SelectInput>
          </div>
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Accent Color</span>
            <div className="flex flex-wrap gap-2">
              {[
                { value: "#e7ab10", label: "Gold (Accent)" },
                { value: "#1e3f66", label: "Navy (Primary)" },
                { value: "#1c6b8d", label: "Blue (Secondary)" },
                { value: "#17201d", label: "Dark" },
              ].map((color) => (
                <button
                  key={color.value}
                  type="button"
                  className={`w-7 h-7 rounded border transition-all ${
                    (block.content.accentColor || "#e7ab10") === color.value
                      ? "border-stonehill-accent ring-2 ring-stonehill-accent ring-offset-1 scale-110"
                      : "border-slate-200 hover:scale-105"
                  }`}
                  style={{ backgroundColor: color.value }}
                  onClick={() => onChange({ content: { ...block.content, accentColor: color.value } })}
                  title={color.label}
                />
              ))}
            </div>
          </div>
        </>
      )}

      {block.type === "cta" && (
        <>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Subheading (optional)</label>
            <TextInput
              value={block.content.subheading || ""}
              onChange={(e) => onChange({ content: { ...block.content, subheading: e.target.value } })}
              placeholder="e.g. Don't miss it"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Title</label>
            <TextInput
              value={block.content.title || ""}
              onChange={(e) => onChange({ content: { ...block.content, title: e.target.value } })}
            />
            {(!block.content.title || block.content.title.trim() === "") && (
              <p className="text-xs text-yellow-600 font-medium mt-1">⚠️ CTA title is recommended.</p>
            )}
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Description Text</label>
            <TextArea
              value={block.content.text || ""}
              onChange={(e) => onChange({ content: { ...block.content, text: e.target.value } })}
              rows={3}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Button Label</label>
            <TextInput 
              value={block.content.buttonLabel || block.content.buttonText || ""} 
              onChange={(e) => onChange({ content: { ...block.content, buttonLabel: e.target.value, buttonText: e.target.value } })}
            />
            {block.content.buttonUrl && (!block.content.buttonLabel || block.content.buttonLabel.trim() === "") && (
              <p className="text-xs text-yellow-600 font-medium mt-1">⚠️ Button label is required if URL is set.</p>
            )}
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Button URL</label>
            <TextInput 
              value={block.content.buttonUrl || ""} 
              onChange={(e) => onChange({ content: { ...block.content, buttonUrl: e.target.value } })}
              placeholder="e.g. /join-us"
            />
            {block.content.buttonUrl && !isValidSafeUrl(block.content.buttonUrl) && (
              <p className="text-xs text-red-600 font-medium mt-1">⚠️ Unsafe URL. Use an internal path or secure https:// URL.</p>
            )}
          </div>
          <div className="space-y-1.5">
            <InspectorLabel tooltip="Color theme for the CTA. Light uses the soft brand background; the others use brand-dark or accent colors with white text. Overridden if you set a Background Image below.">Background Style</InspectorLabel>
            <SelectInput 
              value={block.content.background || block.content.backgroundStyle || "primary"} 
              onChange={(e) => onChange({ content: { ...block.content, background: e.target.value, backgroundStyle: e.target.value } })}
            >
              <option value="primary">Stonehill Navy (Primary)</option>
              <option value="accent">Stonehill Gold (Accent)</option>
              <option value="light">Stonehill Cream (Light)</option>
            </SelectInput>
          </div>
          <div className="space-y-1.5">
            <InspectorLabel tooltip="Optional photo behind the CTA. A dark overlay is added automatically so light text stays readable.">Background Image (optional)</InspectorLabel>
            <div className="flex gap-2">
              <TextInput
                value={block.content.backgroundImage || ""}
                onChange={(e) => onChange({ content: { ...block.content, backgroundImage: e.target.value } })}
                placeholder="Image URL"
                className="flex-1"
              />
              <Button type="button" variant="outline" size="sm" onClick={() => onOpenMediaSelector("backgroundImage")} className="shrink-0">
                Browse
              </Button>
            </div>
            {block.content.backgroundImage && !isValidSafeUrl(block.content.backgroundImage) && (
              <p className="text-xs text-red-600 font-medium mt-1">⚠️ Unsafe URL.</p>
            )}
            {block.content.backgroundImage && (
              <p className="text-xs text-slate-500">A dark overlay is added automatically so text stays readable.</p>
            )}
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Padding</label>
            <SelectInput
              value={block.content.padding || "medium"}
              onChange={(e) => onChange({ content: { ...block.content, padding: optionValue<NonNullable<CtaContent["padding"]>>(e) } })}
            >
              <option value="small">Small</option>
              <option value="medium">Medium (default)</option>
              <option value="large">Large</option>
            </SelectInput>
          </div>
        </>
      )}

      {block.type === "row" && (() => {
        const cols = block.content.columns || [];
        const responsive = block.content.responsive || { desktop: "horizontal", tablet: "auto", mobile: "stacked" };
        
        return (
          <>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-900 uppercase tracking-wider">Columns ({cols.length})</label>
                <button
                  type="button"
                  onClick={() => handleAddNestedColumn(sectionId, block.id)}
                  disabled={cols.length >= 4}
                  className="px-2 py-1 text-xs font-semibold bg-stonehill-accent hover:bg-stonehill-accent/90 text-white rounded-sm transition-colors disabled:opacity-50"
                >
                  + Add Column
                </button>
              </div>

              {cols.length === 0 ? (
                <p className="text-xs text-slate-500 italic">No columns in this row.</p>
              ) : (
                <div className="space-y-3">
                  {cols.map((col, colIdx) => (
                    <div key={col.id || colIdx} className="p-2 border border-slate-200 rounded-md bg-slate-50 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700">Column {colIdx + 1}</span>
                        {cols.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveNestedColumn(sectionId, block.id, col.id)}
                            className="text-xs text-red-655 hover:underline text-red-500 hover:text-red-700"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <div className="space-y-1">
                        <span className="block text-[10px] uppercase font-bold text-slate-400">Width</span>
                        <TextInput
                          value={col.width || ""}
                          onChange={(e) => {
                            const nextCols = cols.map((c) =>
                              c.id === col.id ? { ...c, width: e.target.value } : c
                            );
                            onChange({
                              content: {
                                ...block.content,
                                columns: nextCols,
                              }
                            });
                          }}
                          placeholder="e.g. 50%"
                        />
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const nextCols = cols.map((c) => ({ ...c, width: `${100 / cols.length}%` }));
                      onChange({
                        content: {
                          ...block.content,
                          columns: nextCols,
                        }
                      });
                    }}
                    className="text-xs font-semibold text-stonehill-accent hover:underline"
                  >
                    Equalize column widths
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-3 border-t border-slate-100 pt-4">
              <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">Responsive Layout Options</h4>

              <div className="space-y-1.5">
                <InspectorLabel tooltip="Layout direction on large screens (desktop).">Desktop</InspectorLabel>
                <SelectInput
                  value={responsive.desktop || "horizontal"}
                  onChange={(e) => onChange({
                    content: {
                      ...block.content,
                      responsive: {
                        ...responsive,
                        desktop: optionValue<NonNullable<RowBlockResponsive["desktop"]>>(e)
                      }
                    }
                  })}
                >
                  <option value="horizontal">Side by Side (Horizontal)</option>
                  <option value="stacked">Stacked (Vertical)</option>
                </SelectInput>
              </div>

              <div className="space-y-1.5">
                <InspectorLabel tooltip="Layout direction on medium screens (tablet). Auto inherits from desktop.">Tablet</InspectorLabel>
                <SelectInput
                  value={responsive.tablet || "auto"}
                  onChange={(e) => onChange({
                    content: {
                      ...block.content,
                      responsive: {
                        ...responsive,
                        tablet: optionValue<NonNullable<RowBlockResponsive["tablet"]>>(e)
                      }
                    }
                  })}
                >
                  <option value="auto">Auto (Responsive)</option>
                  <option value="horizontal">Side by Side (Horizontal)</option>
                  <option value="stacked">Stacked (Vertical)</option>
                </SelectInput>
              </div>

              <div className="space-y-1.5">
                <InspectorLabel tooltip="Layout direction on small screens (mobile). Stacked is recommended.">Mobile</InspectorLabel>
                <SelectInput
                  value={responsive.mobile || "stacked"}
                  onChange={(e) => onChange({
                    content: {
                      ...block.content,
                      responsive: {
                        ...responsive,
                        mobile: optionValue<NonNullable<RowBlockResponsive["mobile"]>>(e)
                      }
                    }
                  })}
                >
                  <option value="stacked">Stacked (Vertical)</option>
                  <option value="horizontal">Side by Side (Horizontal)</option>
                </SelectInput>
              </div>

              <div className="space-y-1.5 border-t border-slate-100 pt-3 mt-3">
                <InspectorLabel tooltip="How columns of different heights line up vertically. Stretch makes them equal height.">Column Vertical Alignment</InspectorLabel>
                <SelectInput
                  value={block.style?.alignItems || "start"}
                  onChange={(e) => onChange({
                    style: {
                      ...block.style,
                      alignItems: optionValue<NonNullable<BlockStyle["alignItems"]>>(e)
                    }
                  })}
                >
                  <option value="start">Top — auto height (recommended)</option>
                  <option value="stretch">Stretch — equal height</option>
                  <option value="center">Center</option>
                  <option value="end">Bottom</option>
                </SelectInput>
              </div>
            </div>
          </>
        );
      })()}

      {block.type === "divider" && (
        <div className="text-sm text-slate-500 py-4 text-center border-t border-slate-100 font-sans">
          Divider block has no content configuration.
        </div>
      )}
    </>
  );
}

/** Per-corner border-radius controls for image/video blocks. */
const BORDER_COLORS = [
  { value: "#e7ab10", label: "Gold (Accent)" },
  { value: "#1e3f66", label: "Navy (Primary)" },
  { value: "#1c6b8d", label: "Blue (Secondary)" },
  { value: "#8eb5c7", label: "Light Blue" },
  { value: "#fbfaf6", label: "Cream" },
  { value: "#ffffff", label: "White" },
  { value: "#17201d", label: "Dark" },
];

function EffectCheckbox({ checked, onChange, children }: { checked: boolean; onChange: (checked: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-3.5 w-3.5 rounded-sm border-slate-300 text-stonehill-accent focus:ring-stonehill-accent"
      />
      {children}
    </label>
  );
}

/**
 * Corner radius, shadow and border settings, for the block types that have
 * them. Nothing is shown for other blocks.
 */
function BlockEffectsGroup({ block, onChange }: { block: PageBlock; onChange: (updates: Partial<PageBlock>) => void }) {
  let body: React.ReactNode = null;
  if (block.type === "image") {
    body = (
      <>
        <CornerRadiusControl content={block.content} onContentChange={(u) => onChange({ content: { ...block.content, ...u } })} />
        <EffectCheckbox checked={!!block.content.shadow} onChange={(v) => onChange({ content: { ...block.content, shadow: v } })}>
          Drop shadow
        </EffectCheckbox>
      </>
    );
  } else if (block.type === "video") {
    body = <CornerRadiusControl content={block.content} onContentChange={(u) => onChange({ content: { ...block.content, ...u } })} />;
  } else if (block.type === "iconBox" && block.content.variant === "image") {
    const c = block.content;
    body = (
      <>
        <CornerRadiusControl content={c} onContentChange={(u) => onChange({ content: { ...c, ...u } })} />
        <div className="space-y-1.5">
          <InspectorLabel tooltip="Drop shadow beneath the image. Subtle shadows add depth; large shadows draw the eye.">Shadow</InspectorLabel>
          <SelectInput
            value={c.shadowSize || "none"}
            onChange={(e) => onChange({ content: { ...c, shadowSize: optionValue<NonNullable<IconBoxContent["shadowSize"]>>(e) } })}
          >
            <option value="none">None</option>
            <option value="sm">Small</option>
            <option value="md">Medium</option>
            <option value="lg">Large</option>
          </SelectInput>
        </div>
        <div className="space-y-1.5">
          <EffectCheckbox checked={!!c.border} onChange={(v) => onChange({ content: { ...c, border: v } })}>
            Show border
          </EffectCheckbox>
          {c.border && (
            <>
              <div className="space-y-1.5">
                <span className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider">Border Color</span>
                <div className="flex flex-wrap gap-2">
                  {BORDER_COLORS.map((color) => (
                    <button
                      key={color.value}
                      type="button"
                      className={`w-7 h-7 rounded border transition-all ${
                        (c.borderColor || "#e7ab10") === color.value
                          ? "border-stonehill-accent ring-2 ring-stonehill-accent ring-offset-1 scale-110"
                          : "border-slate-200 hover:scale-105"
                      }`}
                      style={{ backgroundColor: color.value }}
                      onClick={() => onChange({ content: { ...c, borderColor: color.value } })}
                      title={color.label}
                      aria-label={`Border color: ${color.label}`}
                      aria-pressed={(c.borderColor || "#e7ab10") === color.value}
                    />
                  ))}
                </div>
              </div>
              <div className="space-y-1">
                <span className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider">Border Width (px)</span>
                <TextInput
                  type="number"
                  aria-label="Border width in pixels"
                  value={typeof c.borderWidth === "number" ? String(c.borderWidth) : ""}
                  onChange={(e) =>
                    onChange({
                      content: {
                        ...c,
                        borderWidth: e.target.value === "" ? undefined : Math.max(0, Math.min(20, Number(e.target.value))),
                      },
                    })
                  }
                  placeholder="2"
                />
              </div>
            </>
          )}
        </div>
      </>
    );
  } else if (block.type === "gallery") {
    body = (
      <EffectCheckbox checked={block.content.rounded !== false} onChange={(v) => onChange({ content: { ...block.content, rounded: v } })}>
        Rounded corners
      </EffectCheckbox>
    );
  } else if (block.type === "carousel") {
    body = (
      <>
        <EffectCheckbox checked={block.content.rounded !== false} onChange={(v) => onChange({ content: { ...block.content, rounded: v } })}>
          Rounded corners
        </EffectCheckbox>
        <EffectCheckbox checked={!!block.content.shadow} onChange={(v) => onChange({ content: { ...block.content, shadow: v } })}>
          Drop shadow
        </EffectCheckbox>
      </>
    );
  }
  if (!body) return null;
  return (
    <InspectorGroup title="Borders & Effects" defaultOpen={false}>
      <div className="space-y-4">{body}</div>
    </InspectorGroup>
  );
}

function CornerRadiusControl({
  content,
  onContentChange,
}: {
  content: Pick<ImageContent, "cornerRadius" | "cornerLinked">;
  onContentChange: (updates: Pick<ImageContent, "cornerRadius" | "cornerLinked">) => void;
}) {
  const cr = content.cornerRadius || {};
  const linked = content.cornerLinked !== false;
  const cornerVal = (key: "tl" | "tr" | "br" | "bl") =>
    typeof cr[key] === "string" ? cr[key] : "0";

  const setCorner = (key: "tl" | "tr" | "br" | "bl", value: string) => {
    if (linked) {
      onContentChange({ cornerRadius: { tl: value, tr: value, br: value, bl: value } });
    } else {
      onContentChange({
        cornerRadius: {
          tl: cornerVal("tl"),
          tr: cornerVal("tr"),
          br: cornerVal("br"),
          bl: cornerVal("bl"),
          [key]: value,
        },
      });
    }
  };

  const toggleLinked = (next: boolean) => {
    if (next) {
      const v = cornerVal("tl");
      onContentChange({ cornerLinked: true, cornerRadius: { tl: v, tr: v, br: v, bl: v } });
    } else {
      onContentChange({ cornerLinked: false });
    }
  };

  const reset = () =>
    onContentChange({ cornerRadius: { tl: "0", tr: "0", br: "0", bl: "0" } });

  const cornerField = (key: "tl" | "tr" | "br" | "bl", labelText: string) => (
    <div className="space-y-1">
      <span className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider">{labelText}</span>
      <TextInput value={cornerVal(key)} onChange={(e) => setCorner(key, e.target.value)} placeholder="0" />
    </div>
  );

  return (
    <div className="space-y-2">
      <InspectorLabel tooltip="Rounds the corners. With Link all corners on, one value applies to all four; turn it off to set each corner separately. Use 50% on a square image for a perfect circle.">Corner Radius</InspectorLabel>
      <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
        <input
          type="checkbox"
          checked={linked}
          onChange={(e) => toggleLinked(e.target.checked)}
          className="h-3.5 w-3.5 rounded-sm border-slate-300 text-stonehill-accent focus:ring-stonehill-accent"
        />
        Link all corners
      </label>
      {linked ? (
        <TextInput
          value={cornerVal("tl")}
          onChange={(e) => setCorner("tl", e.target.value)}
          placeholder="e.g. 12px, 10%, 50%"
        />
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {cornerField("tl", "Top Left")}
          {cornerField("tr", "Top Right")}
          {cornerField("bl", "Bottom Left")}
          {cornerField("br", "Bottom Right")}
        </div>
      )}
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-500">px or %. 50% on all = circle.</p>
        <button type="button" onClick={reset} className="text-xs font-medium text-stonehill-accent hover:underline">
          Reset
        </button>
      </div>
    </div>
  );
}

function ButtonPaddingControl({
  content,
  onContentChange,
}: {
  content: Pick<ButtonContent, "padding" | "paddingLinked">;
  onContentChange: (updates: Pick<ButtonContent, "padding" | "paddingLinked">) => void;
}) {
  const pad = content.padding || {};
  const linked = content.paddingLinked !== false;

  const defaultPadding = {
    top: "8px",
    right: "16px",
    bottom: "8px",
    left: "16px",
  };

  const getPadVal = (key: "top" | "right" | "bottom" | "left") => {
    return typeof pad[key] === "string" ? pad[key] : defaultPadding[key];
  };

  const setPad = (key: "top" | "right" | "bottom" | "left", value: string) => {
    const cleanVal = value;
    
    if (linked) {
      onContentChange({
        padding: {
          top: cleanVal,
          right: cleanVal,
          bottom: cleanVal,
          left: cleanVal,
        },
      });
    } else {
      onContentChange({
        padding: {
          top: getPadVal("top"),
          right: getPadVal("right"),
          bottom: getPadVal("bottom"),
          left: getPadVal("left"),
          [key]: cleanVal,
        },
      });
    }
  };

  const toggleLinked = (next: boolean) => {
    if (next) {
      const v = getPadVal("top");
      onContentChange({
        paddingLinked: true,
        padding: { top: v, right: v, bottom: v, left: v },
      });
    } else {
      onContentChange({ paddingLinked: false });
    }
  };

  const reset = () => {
    onContentChange({
      paddingLinked: false,
      padding: { ...defaultPadding },
    });
  };

  const paddingField = (key: "top" | "right" | "bottom" | "left", labelText: string) => (
    <div className="space-y-1">
      <span className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider">{labelText}</span>
      <TextInput
        value={pad[key] ?? ""}
        placeholder={defaultPadding[key]}
        onChange={(e) => setPad(key, e.target.value)}
        onBlur={() => {
          if (!pad[key] || pad[key].trim() === "") {
            setPad(key, defaultPadding[key]);
          }
        }}
      />
    </div>
  );

  return (
    <div className="space-y-2 border-t border-slate-100 pt-4">
      <InspectorLabel tooltip="Space inside the button between the text and its edges. Link all sides keeps top/bottom and left/right balanced.">Label Padding</InspectorLabel>
      <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
        <input
          type="checkbox"
          checked={linked}
          onChange={(e) => toggleLinked(e.target.checked)}
          className="h-3.5 w-3.5 rounded-sm border-slate-300 text-stonehill-accent focus:ring-stonehill-accent"
        />
        Link padding
      </label>
      {linked ? (
        <TextInput
          value={pad.top ?? ""}
          placeholder="e.g. 8px"
          onChange={(e) => setPad("top", e.target.value)}
          onBlur={() => {
            if (!pad.top || pad.top.trim() === "") {
              onContentChange({
                padding: { top: "8px", right: "8px", bottom: "8px", left: "8px" },
              });
            }
          }}
        />
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {paddingField("top", "Top")}
          {paddingField("right", "Right")}
          {paddingField("bottom", "Bottom")}
          {paddingField("left", "Left")}
        </div>
      )}
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-500">Specify px or % values.</p>
        <button type="button" onClick={reset} className="text-xs font-medium text-stonehill-accent hover:underline">
          Reset to Default
        </button>
      </div>
    </div>
  );
}

