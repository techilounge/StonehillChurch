"use client";

import * as React from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { CSS as DndCSS } from "@dnd-kit/utilities";
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import {
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  Layers,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  LayoutTemplate,
} from "lucide-react";
import type { PageBlock, PageBuilderSection, PageColumn } from "@/types/pageBuilder";
import { useHydrated } from "@/lib/hooks/useHydrated";
import { usePageBuilder } from "./PageBuilderContext";
import { blockLabel, blockSummary, sectionDisplayName, sectionHint } from "./sectionLabels";

/** Scrolls the canvas to an element (section, row, column or block) by id. */
export function scrollCanvasTo(id: string) {
  if (typeof document === "undefined") return;
  const el =
    document.querySelector<HTMLElement>(`[data-section-id="${CSS.escape(id)}"]`) ??
    document.querySelector<HTMLElement>(`[data-block-id="${CSS.escape(id)}"]`) ??
    document.querySelector<HTMLElement>(`[data-pb-id="${CSS.escape(id)}"]`);
  if (!el) return;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
}

/** The id of the section that contains an element, or null. */
function sectionOf(sections: PageBuilderSection[], id: string | null): string | null {
  if (!id) return null;
  const inBlocks = (blocks: PageBlock[] | undefined): boolean =>
    (blocks ?? []).some(
      (b) =>
        b.id === id ||
        (b.type === "row" && (b.content?.columns ?? []).some((c) => c.id === id || inBlocks(c.blocks))),
    );
  const inColumns = (cols: PageColumn[] | undefined) => (cols ?? []).some((c) => c.id === id || inBlocks(c.blocks));
  for (const s of sections) {
    if (s.id === id) return s.id;
    if ((s.rows ?? []).some((r) => r.id === id || inColumns(r.columns))) return s.id;
    if (inColumns(s.columns) || inBlocks(s.blocks)) return s.id;
  }
  return null;
}

export function StructureNavigator({ onInsertTemplate }: { onInsertTemplate: (atIndex?: number) => void }) {
  const {
    formData,
    selectedElementId,
    setSelectedElementId,
    handleAddSection,
    handleReorderSections,
    canModifyLayout,
    announce,
  } = usePageBuilder();
  const sections = React.useMemo(() => formData.builderData?.sections ?? [], [formData.builderData?.sections]);
  // Sections the user opened or closed explicitly; otherwise a section is
  // open when it holds the selected element.
  const [explicit, setExplicit] = React.useState<Map<string, boolean>>(() => new Map());
  const hydrated = useHydrated();
  const listRef = React.useRef<HTMLDivElement>(null);

  // Keep the navigator in step with canvas selection: open the section that
  // holds the selected element and bring its row into view.
  const selectedSectionId = React.useMemo(() => sectionOf(sections, selectedElementId), [sections, selectedElementId]);
  const isExpanded = (id: string) =>
    explicit.get(id) ?? (selectedSectionId === id && selectedElementId !== id);
  React.useEffect(() => {
    if (!selectedElementId) return;
    const frame = window.requestAnimationFrame(() => {
      const item = listRef.current?.querySelector<HTMLElement>(`[data-nav-id="${CSS.escape(selectedElementId)}"]`);
      item?.scrollIntoView({ block: "nearest" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [selectedElementId, selectedSectionId]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const select = (id: string) => {
    setSelectedElementId(id);
    scrollCanvasTo(id);
  };

  const toggle = (id: string) => setExplicit((prev) => new Map(prev).set(id, !isExpanded(id)));

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = sections.findIndex((s) => s.id === active.id);
    const to = sections.findIndex((s) => s.id === over.id);
    if (from === -1 || to === -1) return;
    handleReorderSections(from, to);
    announce(`Moved ${sectionDisplayName(sections[from], from)} to position ${to + 1} of ${sections.length}.`);
  };

  const allExpanded = sections.length > 0 && sections.every((s) => isExpanded(s.id));

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-3 py-2.5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Layers className="h-4 w-4 text-slate-500" aria-hidden="true" />
          Page structure
        </h2>
        {sections.length > 0 && (
          <button
            type="button"
            onClick={() => setExplicit(new Map(sections.map((s) => [s.id, !allExpanded])))}
            className="rounded px-1.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-stonehill-accent"
          >
            {allExpanded ? "Collapse all" : "Expand all"}
          </button>
        )}
      </div>

      <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
        {sections.length === 0 ? (
          <div className="px-2 py-8 text-center">
            <Layers className="mx-auto mb-2 h-6 w-6 text-slate-300" aria-hidden="true" />
            <p className="text-sm font-medium text-slate-700">No sections yet</p>
            <p className="mt-1 text-xs text-slate-500">Sections are the horizontal bands of the page. Add one to start.</p>
          </div>
        ) : !hydrated ? (
          <ul className="space-y-1" aria-busy="true">
            {sections.map((s, i) => (
              <li key={s.id} className="truncate rounded-md px-2 py-2 text-sm text-slate-500">
                {sectionDisplayName(s, i)}
              </li>
            ))}
          </ul>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis]}
            onDragEnd={onDragEnd}
            accessibility={{
              screenReaderInstructions: {
                draggable:
                  "To move a section, press Space or Enter to pick it up, use the Up and Down arrow keys to move it, then press Space or Enter to drop it, or Escape to cancel.",
              },
            }}
          >
            <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
              <ul className="space-y-0.5" aria-label="Sections">
                {sections.map((section, index) => (
                  <NavigatorSection
                    key={section.id}
                    section={section}
                    index={index}
                    total={sections.length}
                    expanded={isExpanded(section.id)}
                    onToggle={() => toggle(section.id)}
                    onSelect={select}
                    selectedElementId={selectedElementId}
                    containsSelection={selectedSectionId === section.id}
                    onInsertTemplate={onInsertTemplate}
                  />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        )}
      </div>

      {canModifyLayout && (
        <div className="flex gap-2 border-t border-slate-200 p-2">
          <button
            type="button"
            onClick={() => {
              handleAddSection();
              announce("Section added at the end of the page.");
              window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
                const last = document.querySelector<HTMLElement>("[data-section-id]:last-of-type");
                last?.scrollIntoView({ block: "nearest" });
              }));
            }}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-stonehill-accent px-3 py-2 text-sm font-semibold text-stonehill-primary hover:bg-[#cca300] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stonehill-accent"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add section
          </button>
          <button
            type="button"
            onClick={() => onInsertTemplate()}
            title="Insert a ready-made section"
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stonehill-accent"
          >
            <LayoutTemplate className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Template</span>
          </button>
        </div>
      )}
    </div>
  );
}

function NavigatorSection({
  section,
  index,
  total,
  expanded,
  onToggle,
  onSelect,
  selectedElementId,
  containsSelection,
  onInsertTemplate,
}: {
  section: PageBuilderSection;
  index: number;
  total: number;
  expanded: boolean;
  onToggle: () => void;
  onSelect: (id: string) => void;
  selectedElementId: string | null;
  containsSelection: boolean;
  onInsertTemplate: (atIndex?: number) => void;
}) {
  const {
    canModifyLayout,
    handleReorderSections,
    handleDuplicateSection,
    handleUpdateSection,
    handleAddSection,
    requestRemoveSection,
    announce,
  } = usePageBuilder();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id,
    disabled: !canModifyLayout,
  });
  const [renaming, setRenaming] = React.useState(false);
  const label = sectionDisplayName(section, index);
  const hint = sectionHint(section);
  const isSelected = selectedElementId === section.id;
  const panelId = `nav-children-${section.id}`;

  const move = (to: number) => {
    handleReorderSections(index, to);
    announce(`Moved ${label} to position ${to + 1} of ${total}.`);
  };

  return (
    <li
      ref={setNodeRef}
      style={{ transform: DndCSS.Transform.toString(transform), transition }}
      className={`rounded-md ${isDragging ? "relative z-10 bg-white shadow-lg ring-1 ring-stonehill-accent" : ""}`}
    >
      <div
        data-nav-id={section.id}
        className={`group flex items-center gap-0.5 rounded-md pr-1 ${
          isSelected
            ? "bg-stonehill-accent/10 ring-1 ring-stonehill-accent/40"
            : containsSelection
              ? "bg-slate-100"
              : "hover:bg-slate-100"
        }`}
      >
        {canModifyLayout ? (
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={`Reorder ${label}`}
            className="flex h-8 w-6 shrink-0 cursor-grab items-center justify-center rounded text-slate-400 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-stonehill-accent active:cursor-grabbing"
          >
            <GripVertical className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <span className="w-2" />
        )}
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          aria-controls={panelId}
          aria-label={`${expanded ? "Collapse" : "Expand"} ${label}`}
          className="flex h-8 w-6 shrink-0 items-center justify-center rounded text-slate-500 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-stonehill-accent"
        >
          {expanded ? <ChevronDown className="h-4 w-4" aria-hidden="true" /> : <ChevronRight className="h-4 w-4" aria-hidden="true" />}
        </button>
        {renaming ? (
          <RenameInput
            initial={section.name ?? ""}
            placeholder={`Section ${index + 1}`}
            onDone={(value) => {
              setRenaming(false);
              if (value !== (section.name ?? "")) {
                handleUpdateSection(section.id, { name: value || undefined }, true);
                announce(value ? `Section renamed to ${value}.` : "Section name cleared.");
              }
            }}
          />
        ) : (
          <button
            type="button"
            onClick={() => onSelect(section.id)}
            onDoubleClick={() => canModifyLayout && setRenaming(true)}
            aria-current={isSelected ? "true" : undefined}
            className="flex min-w-0 flex-1 flex-col items-start rounded px-1 py-1.5 text-left focus-visible:outline-2 focus-visible:outline-stonehill-accent"
          >
            <span className={`w-full truncate text-sm ${isSelected ? "font-semibold text-slate-900" : "font-medium text-slate-800"} ${section.hidden ? "text-slate-500 line-through decoration-slate-400" : ""}`}>
              {label}
            </span>
            {hint && <span className="w-full truncate text-xs text-slate-500">{hint}</span>}
          </button>
        )}
        {section.hidden && !renaming && (
          <span className="shrink-0" title="Hidden from visitors">
            <EyeOff className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
            <span className="sr-only">Hidden from visitors</span>
          </span>
        )}
        {canModifyLayout && !renaming && (
          <Menu as="div" className="relative shrink-0">
            <MenuButton
              aria-label={`Actions for ${label}`}
              className={`flex h-8 w-7 items-center justify-center rounded text-slate-500 hover:bg-white hover:text-slate-900 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-stonehill-accent data-[open]:opacity-100 ${
                isSelected ? "opacity-100" : "opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
              }`}
            >
              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            </MenuButton>
            <MenuItems
              anchor="bottom end"
              className="z-50 w-52 rounded-lg border border-slate-200 bg-white p-1 text-sm shadow-lg focus:outline-none"
            >
              <NavMenuItem icon={Pencil} onClick={() => setRenaming(true)}>Rename</NavMenuItem>
              <NavMenuItem icon={ArrowUp} disabled={index === 0} onClick={() => move(index - 1)}>Move up</NavMenuItem>
              <NavMenuItem icon={ArrowDown} disabled={index === total - 1} onClick={() => move(index + 1)}>Move down</NavMenuItem>
              <NavMenuItem
                icon={section.hidden ? Eye : EyeOff}
                onClick={() => {
                  handleUpdateSection(section.id, { hidden: !section.hidden });
                  announce(section.hidden ? `${label} is visible to visitors again.` : `${label} is now hidden from visitors.`);
                }}
              >
                {section.hidden ? "Show to visitors" : "Hide from visitors"}
              </NavMenuItem>
              <NavMenuItem
                icon={Copy}
                onClick={() => {
                  handleDuplicateSection(section.id);
                  announce(`${label} duplicated.`);
                }}
              >
                Duplicate
              </NavMenuItem>
              <NavMenuItem
                icon={Plus}
                onClick={() => {
                  handleAddSection(index + 1);
                  announce(`New section added below ${label}.`);
                }}
              >
                Add section below
              </NavMenuItem>
              <NavMenuItem icon={LayoutTemplate} onClick={() => onInsertTemplate(index + 1)}>
                Insert template below
              </NavMenuItem>
              <div className="my-1 h-px bg-slate-100" role="separator" />
              <NavMenuItem icon={Trash2} danger onClick={() => requestRemoveSection(section.id)}>
                Delete…
              </NavMenuItem>
            </MenuItems>
          </Menu>
        )}
      </div>

      {expanded && (
        <div id={panelId} className="ml-7 border-l border-slate-200 pl-1.5">
          <SectionChildren section={section} onSelect={onSelect} selectedElementId={selectedElementId} />
        </div>
      )}
    </li>
  );
}

function NavMenuItem({
  icon: Icon,
  children,
  onClick,
  disabled,
  danger,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <MenuItem disabled={disabled}>
      <button
        type="button"
        onClick={onClick}
        className={`flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left data-[disabled]:opacity-40 data-[focus]:bg-slate-100 ${
          danger ? "text-red-700" : "text-slate-700"
        }`}
      >
        <Icon className="h-4 w-4 shrink-0" aria-hidden={true} />
        {children}
      </button>
    </MenuItem>
  );
}

function RenameInput({ initial, placeholder, onDone }: { initial: string; placeholder: string; onDone: (value: string) => void }) {
  const [value, setValue] = React.useState(initial);
  const doneRef = React.useRef(false);
  const finish = (next: string) => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone(next.trim().slice(0, 80));
  };
  return (
    <input
      autoFocus
      value={value}
      maxLength={80}
      placeholder={placeholder}
      aria-label="Section name (only shown in the editor)"
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => finish(value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          finish(value);
        } else if (e.key === "Escape") {
          e.preventDefault();
          finish(initial);
        }
      }}
      className="mx-1 min-w-0 flex-1 rounded border border-stonehill-accent px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-stonehill-accent/40"
    />
  );
}

function NavLeaf({
  id,
  label,
  hint,
  depth = 0,
  onSelect,
  selected,
}: {
  id: string;
  label: string;
  hint?: string;
  depth?: number;
  onSelect: (id: string) => void;
  selected: boolean;
}) {
  return (
    <button
      type="button"
      data-nav-id={id}
      onClick={() => onSelect(id)}
      aria-current={selected ? "true" : undefined}
      style={{ paddingLeft: `${0.5 + depth * 0.75}rem` }}
      className={`flex w-full min-w-0 items-baseline gap-1.5 rounded-md py-1.5 pr-2 text-left text-xs focus-visible:outline-2 focus-visible:outline-stonehill-accent ${
        selected ? "bg-stonehill-accent/10 font-semibold text-slate-900 ring-1 ring-stonehill-accent/40" : "text-slate-700 hover:bg-slate-100"
      }`}
    >
      <span className="shrink-0">{label}</span>
      {hint && <span className="min-w-0 truncate text-slate-500">{hint}</span>}
    </button>
  );
}

function BlockList({
  blocks,
  depth,
  onSelect,
  selectedElementId,
}: {
  blocks: PageBlock[] | undefined;
  depth: number;
  onSelect: (id: string) => void;
  selectedElementId: string | null;
}) {
  if (!blocks || blocks.length === 0) {
    return (
      <p className="py-1 text-xs italic text-slate-400" style={{ paddingLeft: `${0.5 + depth * 0.75}rem` }}>
        Empty
      </p>
    );
  }
  return (
    <ul>
      {blocks.map((b) => (
        <li key={b.id}>
          <NavLeaf
            id={b.id}
            label={blockLabel(b.type)}
            hint={blockSummary(b)}
            depth={depth}
            onSelect={onSelect}
            selected={selectedElementId === b.id}
          />
          {b.type === "row" && b.content?.columns && (
            <ul>
              {b.content.columns.map((col, ci) => (
                <li key={col.id}>
                  <NavLeaf id={col.id} label={`Column ${ci + 1}`} depth={depth + 1} onSelect={onSelect} selected={selectedElementId === col.id} />
                  <BlockList blocks={col.blocks} depth={depth + 2} onSelect={onSelect} selectedElementId={selectedElementId} />
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}

function SectionChildren({
  section,
  onSelect,
  selectedElementId,
}: {
  section: PageBuilderSection;
  onSelect: (id: string) => void;
  selectedElementId: string | null;
}) {
  const rows = section.rows ?? [];
  if (rows.length === 0) {
    // Legacy shapes (columns or blocks straight on the section).
    if (section.columns?.length) {
      return (
        <ul>
          {section.columns.map((col, ci) => (
            <li key={col.id}>
              <NavLeaf id={col.id} label={`Column ${ci + 1}`} onSelect={onSelect} selected={selectedElementId === col.id} />
              <BlockList blocks={col.blocks} depth={1} onSelect={onSelect} selectedElementId={selectedElementId} />
            </li>
          ))}
        </ul>
      );
    }
    return <BlockList blocks={section.blocks} depth={0} onSelect={onSelect} selectedElementId={selectedElementId} />;
  }
  // The common case (one row, one column) skips the row/column levels.
  if (rows.length === 1 && rows[0].columns.length === 1) {
    return <BlockList blocks={rows[0].columns[0].blocks} depth={0} onSelect={onSelect} selectedElementId={selectedElementId} />;
  }
  return (
    <ul>
      {rows.map((row, ri) => (
        <li key={row.id}>
          <NavLeaf id={row.id} label={`Row ${ri + 1}`} hint={row.columns.length > 1 ? `${row.columns.length} columns` : ""} onSelect={onSelect} selected={selectedElementId === row.id} />
          {row.columns.length === 1 ? (
            <BlockList blocks={row.columns[0].blocks} depth={1} onSelect={onSelect} selectedElementId={selectedElementId} />
          ) : (
            <ul>
              {row.columns.map((col, ci) => (
                <li key={col.id}>
                  <NavLeaf id={col.id} label={`Column ${ci + 1}`} depth={1} onSelect={onSelect} selected={selectedElementId === col.id} />
                  <BlockList blocks={col.blocks} depth={2} onSelect={onSelect} selectedElementId={selectedElementId} />
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}
