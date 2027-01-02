import * as React from "react";
import { 
  DndContext, 
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragStartEvent
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { Layout, Plus } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { spacingTokenVars } from "@/lib/pageBuilderStyle";
import { useHydrated } from "@/lib/hooks/useHydrated";
import { usePageBuilder, getColumnBlocks } from "./PageBuilderContext";
import { SortableSection } from "./SortableSection";

// Approximate breakpoints for the canvas device preview. Match the public
// renderer's media-query breakpoints so what you see in the editor at each
// device width matches the live site.
export const DEVICE_MAX_WIDTH: Record<"desktop" | "tablet" | "mobile", string | undefined> = {
  desktop: undefined,
  tablet: "1024px",
  mobile: "640px",
};

export function BuilderCanvas({ onInsertTemplate }: { onInsertTemplate: (atIndex?: number) => void }) {
  const {
    formData,
    handleAddSection,
    handleReorderSections,
    handleReorderBlocks,
    handleMoveBlock,
    devicePreview,
    spacingTokens,
    canModifyLayout,
  } = usePageBuilder();
  const builderData = formData.builderData || { version: "1.0", sections: [] };
  const [activeDragType, setActiveDragType] = React.useState<"section" | "block" | null>(null);
  // dnd-kit renders differently on the server; show the placeholder until
  // hydration is done.
  const isMounted = useHydrated();

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  function handleDragStart(event: DragStartEvent) {
    setActiveDragType(event.active.data.current?.type || null);
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveDragType(null);
    const { active, over } = event;

    if (!over || active.id === over.id) return;

    if (active.data.current?.type === "block") {
      const fromSectionId = active.data.current.sectionId;
      const fromColumnId = active.data.current.columnId;

      if (over.data.current?.type === "block") {
        const toSectionId = over.data.current.sectionId;
        const toColumnId = over.data.current.columnId;

        if (fromSectionId === toSectionId && fromColumnId === toColumnId) {
          const section = builderData.sections.find((s) => s.id === fromSectionId);
          if (section) {
            const blocks = getColumnBlocks(section, fromColumnId);
            const oldIndex = blocks.findIndex((b) => b.id === active.id);
            const newIndex = blocks.findIndex((b) => b.id === over.id);
            if (oldIndex !== -1 && newIndex !== -1) {
              handleReorderBlocks(fromSectionId, oldIndex, newIndex, fromColumnId);
            }
          }
        } else {
          // Cross-section or cross-column drag and drop
          const section = builderData.sections.find((s) => s.id === toSectionId);
          if (section) {
            const blocks = getColumnBlocks(section, toColumnId);
            const newIndex = blocks.findIndex((b) => b.id === over.id);
            handleMoveBlock(
              fromSectionId,
              toSectionId,
              active.id as string,
              fromColumnId,
              toColumnId,
              newIndex !== -1 ? newIndex : undefined
            );
          }
        }
      } else if (over.data.current?.type === "column") {
        const toSectionId = over.data.current.sectionId;
        const toColumnId = over.data.current.columnId;

        handleMoveBlock(
          fromSectionId,
          toSectionId,
          active.id as string,
          fromColumnId,
          toColumnId
        );
      }
    } else if (active.data.current?.type === "section" && over.data.current?.type === "section") {
      const oldIndex = builderData.sections.findIndex((s) => s.id === active.id);
      const newIndex = builderData.sections.findIndex((s) => s.id === over.id);
      handleReorderSections(oldIndex, newIndex);
    }
  }

  const canvasMaxWidth = DEVICE_MAX_WIDTH[devicePreview];
  const sections = builderData.sections;

  return (
    <div
      className={
        canvasMaxWidth
          ? "mx-auto motion-safe:transition-[max-width] duration-200 rounded-xl ring-1 ring-slate-300 bg-white/60 p-2 shadow-sm"
          : "motion-safe:transition-[max-width] duration-200"
      }
      style={{
        ...(canvasMaxWidth ? { maxWidth: canvasMaxWidth } : {}),
        // Expose the same CSS custom properties as the public renderer so
        // token-mode spacing (`var(--pb-space-md)`) resolves on the canvas
        // too. Changing tokens in Settings updates the canvas preview live
        // because spacingTokens flows in from the server-side prop.
        ...spacingTokenVars(spacingTokens),
      }}
    >
      {sections.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-slate-300 rounded-xl p-12 flex flex-col items-center text-center">
          <div className="h-12 w-12 rounded-full bg-slate-50 flex items-center justify-center mb-4">
            <Layout className="h-6 w-6 text-slate-400" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900 mb-2">Start building this page</h2>
          <p className="text-sm text-slate-600 max-w-sm mx-auto mb-6">
            Pages are made of sections stacked from top to bottom. Add an empty section, or start from a ready-made template.
          </p>
          {canModifyLayout ? (
            <div className="flex gap-3">
              <Button variant="primary" onClick={() => handleAddSection()}>
                <Plus className="h-4 w-4 mr-2" aria-hidden="true" />
                Add section
              </Button>
              <Button variant="outline" onClick={() => onInsertTemplate()}>
                Insert template
              </Button>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Layout edits are disabled for Editor accounts.</p>
          )}
        </div>
      ) : !isMounted ? (
        <div className="space-y-4" aria-busy="true" aria-label="Loading the page builder">
          {sections.map((section) => (
            <div key={section.id} className="bg-white border border-slate-200 rounded-xl p-6 motion-safe:animate-pulse">
              <div className="h-4 bg-slate-100 rounded-sm w-24 mb-4" />
              <div className="h-24 bg-slate-50 rounded-sm" />
            </div>
          ))}
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          modifiers={activeDragType === "section" ? [restrictToVerticalAxis] : undefined}
        >
          <SortableContext
            items={sections.map(s => s.id)}
            strategy={verticalListSortingStrategy}
          >
            <div>
              {sections.map((section, index) => (
                <React.Fragment key={section.id}>
                  {index > 0 && canModifyLayout && (
                    <InsertPoint onAdd={() => handleAddSection(index)} position={index} />
                  )}
                  {index > 0 && !canModifyLayout && <div className="h-4" />}
                  <SortableSection section={section} index={index} totalSections={sections.length} />
                </React.Fragment>
              ))}

              {canModifyLayout && (
                <div className="flex justify-center gap-3 pt-6 pb-12">
                  <Button variant="outline" onClick={() => handleAddSection()}>
                    <Plus className="h-4 w-4 mr-2" aria-hidden="true" />
                    Add section
                  </Button>
                  <Button variant="outline" onClick={() => onInsertTemplate()}>
                    Insert template
                  </Button>
                </div>
              )}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}

/** A slim "add a section here" control between two sections. */
function InsertPoint({ onAdd, position }: { onAdd: () => void; position: number }) {
  return (
    <div className="group/insert relative flex h-4 items-center justify-center">
      <div className="absolute inset-x-6 top-1/2 h-px bg-stonehill-accent opacity-0 group-hover/insert:opacity-60 group-focus-within/insert:opacity-60 transition-opacity" aria-hidden="true" />
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onAdd();
        }}
        aria-label={`Add a section at position ${position + 1}`}
        className="relative z-[2] inline-flex items-center gap-1 rounded-full border border-stonehill-accent bg-white px-2.5 py-0.5 text-xs font-medium text-stonehill-primary opacity-0 shadow-sm transition-opacity group-hover/insert:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stonehill-accent"
      >
        <Plus className="h-3 w-3" aria-hidden="true" />
        Add section here
      </button>
    </div>
  );
}
