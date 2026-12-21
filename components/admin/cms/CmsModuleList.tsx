"use client";

import * as React from "react";
import { useId } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Pencil,
  Archive,
  Trash2,
  Globe,
  Heart,
  CheckCircle2,
  CircleOff,
  EyeOff,
  Inbox,
  SearchX,
  RotateCcw,
} from "lucide-react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  restrictToVerticalAxis,
  restrictToParentElement,
} from "@dnd-kit/modifiers";
import toast from "react-hot-toast";
import { Button } from "@/components/shared/Button";
import { TextInput } from "@/components/forms/TextInput";
import { CMS_CONFIG } from "./CmsConfig";
import { SortableSlideRow } from "./SortableSlideRow";
import type { CmsModule, CmsDocument } from "@/lib/data/adminCms";
import {
  archiveDocumentAction,
  deleteDocumentAction,
  restoreDocumentAction,
  publishDocumentAction,
  unpublishDocumentAction,
  reorderDocumentsAction,
  updateDocumentAction,
} from "@/app/admin/cms/actions";
import { PUBLISHED } from "@/types/shared";
import { CHURCH_TIME_ZONE } from "@/lib/utils";
import { ConfirmDialog } from "@/components/admin/shared/ConfirmDialog";
import { AdminEmptyState } from "@/components/admin/shared/AdminEmptyState";
import { getAnnouncementWindow } from "@/lib/announcements";
import { END_ACTION_LABELS, endActionOf, isEndActionModule } from "@/lib/endActionRules";

const STATUS_LABELS: Record<string, string> = { trashed: "In Trash" };

/**
 * Why a published announcement is not on the website right now, or null when
 * it is showing. Editors otherwise see "published" and a public 404.
 */
function announcementHiddenReason(doc: CmsDocument, now = new Date()): string | null {
  if (doc.status !== PUBLISHED) return null;
  if (doc.publishToWebsite === false) return "Hidden: Publish to Website is off";
  const { start, end } = getAnnouncementWindow({ startDate: doc.startDate, endDate: doc.endDate });
  const day = (date: Date) => date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: CHURCH_TIME_ZONE });
  if (start && start > now) return `Scheduled: shows from ${day(start)}`;
  if (end && end < now) return `Ended ${day(end)}: no longer shown`;
  return null;
}

// Fixed locale and time zone: this list renders on the server (UTC) and then
// hydrates in the browser, and the two must produce the same text.
function formatListDate(value: unknown): string {
  return new Date(value as string).toLocaleDateString("en-US", { timeZone: CHURCH_TIME_ZONE });
}

interface CmsModuleListProps {
  module: Exclude<CmsModule, "siteSettings">;
  data: CmsDocument[];
  canCreate: boolean;
  canEdit: boolean;
  canPublish: boolean;
  canDelete: boolean;
}

export function CmsModuleList({
  module,
  data,
  canCreate,
  canEdit,
  canPublish,
  canDelete,
}: CmsModuleListProps) {
  const config = CMS_CONFIG[module];
  const [searchQuery, setSearchQuery] = React.useState("");
  const searchInputRef = React.useRef<HTMLInputElement>(null);
  const [isMutating, setIsMutating] = React.useState(false);
  const [statusConfirm, setStatusConfirm] = React.useState<{ id: string; name: string; action: "publish" | "unpublish" } | null>(null);
  const [confirmDialog, setConfirmDialog] = React.useState<{isOpen: boolean, id: string, name: string, isFeatured: boolean} | null>(null);

  /* ─── Sortable state ──────────────────────────────────────────── */
  const isSortable = module === "homepageSlides" || module === "ministries" || module === "leaders" || module === "leaderCategories";
  const [items, setItems] = React.useState<CmsDocument[]>(data);
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const dndContextId = useId();

  /* ─── Trash view (events and announcements) ───────────────────── */
  const hasTrash = isEndActionModule(module);
  const [view, setView] = React.useState<"active" | "trash">("active");
  const trashedCount = data.filter((doc) => doc.status === "trashed").length;
  const showingTrash = hasTrash && view === "trash";

  // Reset local order when server data changes (e.g. after revalidation).
  // Adjusting state during render avoids an extra render pass with stale rows.
  const [prevData, setPrevData] = React.useState(data);
  if (data !== prevData) {
    setPrevData(data);
    setItems(data);
  }

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = React.useCallback((event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  }, []);

  const handleDragEnd = React.useCallback(
    async (event: DragEndEvent) => {
      setActiveId(null);
      const { active, over } = event;

      if (!over || active.id === over.id) return;

      // Optimistic reorder
      const oldItems = [...items];
      const oldIndex = items.findIndex((item) => item.id === String(active.id));
      const newIndex = items.findIndex((item) => item.id === String(over.id));

      if (oldIndex === -1 || newIndex === -1) return;

      const reordered = [...items];
      const [moved] = reordered.splice(oldIndex, 1);
      reordered.splice(newIndex, 0, moved);
      setItems(reordered);

      // Persist to backend
      setIsSaving(true);
      const orderedIds = reordered.map((item) => item.id);
      const result = await reorderDocumentsAction(module, orderedIds);

      const moduleName = module === "homepageSlides" ? "slide" : "ministry";
      if (!result.ok) {
        // Revert on failure
        setItems(oldItems);
        toast.error(`Unable to save ${moduleName} order. Please try again.`);
      } else {
        toast.success(`${moduleName.charAt(0).toUpperCase() + moduleName.slice(1)} order saved`);
      }
      setIsSaving(false);
    },
    [items, module]
  );

  /* ─── Filtering ───────────────────────────────────────────────── */
  const filteredData = React.useMemo(() => {
    const all = isSortable ? items : data;
    const source = hasTrash
      ? all.filter((doc) => (doc.status === "trashed") === showingTrash)
      : all;
    if (!searchQuery.trim()) return source;
    const query = searchQuery.toLowerCase();
    return source.filter((doc) => {
      return config.fields
        .filter((f) => f.type === "text" || f.type === "textarea" || f.type === "slug")
        .some((f) => {
          const val = doc[f.name];
          return typeof val === "string" && val.toLowerCase().includes(query);
        });
    });
  }, [data, items, searchQuery, config.fields, isSortable, hasTrash, showingTrash]);

  const handleAction = async (
    action: "publish" | "unpublish" | "archive" | "restore" | "delete",
    id: string,
    confirmMessage?: string
  ) => {
    if (confirmMessage && !window.confirm(confirmMessage)) {
      return;
    }

    setIsMutating(true);
    try {
      let result;
      if (action === "publish") {
        result = await publishDocumentAction(module, id);
      } else if (action === "unpublish") {
        result = await unpublishDocumentAction(module, id);
      } else if (action === "archive") {
        result = await archiveDocumentAction(module, id);
      } else if (action === "restore") {
        result = await restoreDocumentAction(module, id);
      } else if (action === "delete") {
        result = await deleteDocumentAction(module, id, true);
      }

      if (result && !result.ok) {
        alert(result.error.message);
      }
    } catch (e) {
      alert("An unexpected error occurred.");
    } finally {
      setIsMutating(false);
    }
  };

  const handleToggleFeatured = async (id: string, currentlyFeatured: boolean) => {
    setIsMutating(true);
    try {
      const result = await updateDocumentAction(module, id, { featured: !currentlyFeatured });
      if (!result.ok) {
        let errorMessage = result.error.message;
        if (result.error.fieldErrors) {
          const missingFields = Object.keys(result.error.fieldErrors).join(", ");
          errorMessage += ` Missing or invalid fields: ${missingFields}. Please edit the document to fix them.`;
        }
        toast.error(errorMessage, { duration: 6000 });
      } else {
        toast.success(`Successfully ${currentlyFeatured ? "removed from" : "added to"} featured items.`);
      }
    } catch (error) {
      toast.error("An unexpected error occurred.");
    } finally {
      setIsMutating(false);
      setConfirmDialog(null);
    }
  };

  // Determine primary display column
  const primaryField = config.fields.find((f) => f.name === "title" || f.name === "name") || config.fields[0];
  const hasFeaturedField = config.fields.some((f) => f.name === "featured");
  const isAnnouncementModule = module === "announcements";
  const routePath = module.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());

  const placementBadge = (label: string, enabled: boolean) => (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${
        enabled ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600"
      }`}
      aria-label={`${label}: ${enabled ? "enabled" : "disabled"}`}
    >
      {enabled ? (
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <CircleOff className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span>{enabled ? "On" : "Off"}</span>
    </span>
  );

  // Published or draft items with an end action say what will happen to them.
  const endActionNote = (doc: CmsDocument) => {
    const action = hasTrash ? endActionOf({ endAction: doc.endAction }) : null;
    if (!action || (doc.status !== PUBLISHED && doc.status !== "draft")) return null;
    return (
      <p className="mt-1 text-xs text-slate-500">
        {doc.endActionAppliedAt
          ? `End action already ran (${END_ACTION_LABELS[action]}); change the dates to run it again`
          : `When it ends: ${END_ACTION_LABELS[action]}`}
      </p>
    );
  };

  const renderActionButtons = (
    doc: CmsDocument,
    status: string,
    primaryValue: string,
    isFeatured: boolean,
  ) => (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {hasFeaturedField && canEdit && (
        <Button
          variant="outline"
          size="sm"
          className={`h-8 px-2 transition-colors ${isFeatured ? "text-stonehill-accent border-stonehill-accent bg-stonehill-accent/10" : "text-slate-400 hover:text-stonehill-accent"}`}
          disabled={isMutating}
          onClick={() => setConfirmDialog({ isOpen: true, id: doc.id, name: primaryValue, isFeatured })}
          title={isFeatured ? "Remove from Featured" : "Mark as Featured"}
        >
          <Heart className={`h-4 w-4 ${isFeatured ? "fill-stonehill-accent" : ""}`} />
          <span className="sr-only">{isFeatured ? "Remove from Featured" : "Mark as Featured"}</span>
        </Button>
      )}
      {canEdit && (
        <Link href={`/admin/${routePath}/${doc.id}`}>
          <Button variant="outline" size="sm" className="h-8 px-2" disabled={isMutating}>
            <Pencil className="h-4 w-4" />
            <span className="sr-only">Edit {primaryValue}</span>
          </Button>
        </Link>
      )}
      {canPublish && status === "draft" && (
        <Button
          variant="outline"
          size="sm"
          className="h-8 px-2 text-stonehill-primary hover:text-stonehill-primary hover:border-stonehill-primary"
          disabled={isMutating}
          onClick={() => setStatusConfirm({ id: doc.id, name: primaryValue, action: "publish" })}
          title="Publish"
        >
          <Globe className="h-4 w-4" />
          <span className="sr-only">Publish {primaryValue}</span>
        </Button>
      )}
      {canPublish && status === PUBLISHED && (
        <Button
          variant="outline"
          size="sm"
          className="h-8 px-2"
          disabled={isMutating}
          onClick={() => setStatusConfirm({ id: doc.id, name: primaryValue, action: "unpublish" })}
          title="Unpublish"
        >
          <EyeOff className="h-4 w-4" />
          <span className="sr-only">Unpublish {primaryValue}</span>
        </Button>
      )}
      {canDelete && (status === "archived" || status === "trashed") && (
        <Button
          variant="outline"
          size="sm"
          className="h-8 px-2"
          disabled={isMutating}
          onClick={() => handleAction("restore", doc.id)}
          title="Restore as draft"
        >
          <RotateCcw className="h-4 w-4" />
          <span className="sr-only">Restore {primaryValue} as draft</span>
        </Button>
      )}
      {canDelete && status !== "archived" && status !== "trashed" && status !== "inactive" && (
        <Button
          variant="outline"
          size="sm"
          className="h-8 px-2"
          disabled={isMutating}
          onClick={() => handleAction("archive", doc.id, `Are you sure you want to archive this ${config.singular.toLowerCase()}?`)}
          title="Archive"
        >
          <Archive className="h-4 w-4" />
          <span className="sr-only">Archive {primaryValue}</span>
        </Button>
      )}
      {canDelete && (status === "archived" || status === "trashed" || status === "inactive") && (
        <Button
          variant="outline"
          size="sm"
          className="h-8 px-2 text-red-600 hover:text-red-700 hover:border-red-200 hover:bg-red-50"
          disabled={isMutating}
          onClick={() => handleAction("delete", doc.id, `Are you sure you want to permanently delete this ${config.singular.toLowerCase()}? This cannot be undone.`)}
          title="Delete Permanently"
        >
          <Trash2 className="h-4 w-4" />
          <span className="sr-only">Delete {primaryValue} permanently</span>
        </Button>
      )}
    </div>
  );

  /* ─── Table row renderer ──────────────────────────────────────── */
  const renderRowCells = (doc: CmsDocument) => {
    const status = (doc.status as string) || (doc.active ? "active" : "inactive");
    const primaryValue = String(doc[primaryField.name] || "(Untitled)");
    const dateVal = doc.updatedAt || doc.createdAt;
    const dateStr = dateVal ? formatListDate(dateVal) : "Unknown";
    const isFeatured = !!doc.featured;

    return (
      <>
        <td className={`px-6 py-4 text-sm font-medium text-slate-900 ${isAnnouncementModule ? "min-w-56" : "whitespace-nowrap"}`}>
          <div className="flex min-w-0 items-center gap-2">
            {primaryValue}
            {hasFeaturedField && isFeatured && (
              <Heart className="h-3 w-3 fill-stonehill-accent text-stonehill-accent" />
            )}
          </div>
        </td>
        <td className="whitespace-nowrap px-6 py-4 text-sm">
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
            status === PUBLISHED || status === "active" ? "bg-green-100 text-green-800" :
            status === "draft" ? "bg-yellow-100 text-yellow-800" :
            status === "archived" || status === "inactive" ? "bg-gray-100 text-gray-800" :
            status === "trashed" ? "bg-red-50 text-red-700" :
            "bg-blue-100 text-blue-800"
          }`}>
            {STATUS_LABELS[status] ?? status}
          </span>
          {endActionNote(doc)}
          {isAnnouncementModule && announcementHiddenReason(doc) && (
            <p className="mt-1 text-xs text-amber-700">{announcementHiddenReason(doc)}</p>
          )}
        </td>
        {isAnnouncementModule && (
          <>
            <td className="whitespace-nowrap px-4 py-4 text-sm capitalize text-slate-700">
              {String(doc.category || "general")}
            </td>
            <td className="whitespace-nowrap px-4 py-4 text-sm">
              {placementBadge("Website", doc.publishToWebsite !== false)}
            </td>
            <td className="whitespace-nowrap px-4 py-4 text-sm">
              {placementBadge("Top banner", doc.showInAnnouncementBar !== false)}
            </td>
            <td className="whitespace-nowrap px-4 py-4 text-sm">
              {placementBadge("Homepage", doc.showOnHomepage === true)}
            </td>
          </>
        )}
        <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-900/70">
          {dateStr}
        </td>
        <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
          {renderActionButtons(doc, status, primaryValue, isFeatured)}
        </td>
      </>
    );
  };

  /* ─── Render ──────────────────────────────────────────────────── */
  const isSearching = !!searchQuery.trim();
  // With a Trash, each view is empty on its own terms.
  const viewCount = hasTrash
    ? showingTrash ? trashedCount : data.length - trashedCount
    : data.length;
  const isEmptyModule = viewCount === 0;
  const plural = config.title.toLowerCase();
  const newItemLink = (
    <Button asChild>
      <Link href={`/admin/${routePath}/new`}>
        <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
        New {config.singular}
      </Link>
    </Button>
  );
  const clearSearch = () => {
    setSearchQuery("");
    searchInputRef.current?.focus();
  };
  // UI-002: a module with nothing in it and a search that matched nothing
  // need different words and a different next step.
  const emptyState = isEmptyModule && showingTrash ? (
    <AdminEmptyState
      icon={Trash2}
      title="Trash is empty"
      description={`${config.title} moved to the Trash appear here. Restore one to edit it again, or delete it permanently.`}
    />
  ) : isEmptyModule ? (
    <AdminEmptyState
      icon={Inbox}
      title={`No ${plural} yet`}
      description={config.emptyHint}
      action={canCreate ? newItemLink : undefined}
    />
  ) : filteredData.length === 0 ? (
    <AdminEmptyState
      icon={SearchX}
      title={`No ${plural} match \u201c${searchQuery.trim()}\u201d`}
      description="Check the spelling, or search for part of a word."
      action={
        <Button variant="outline" onClick={clearSearch}>
          Clear search
        </Button>
      }
    />
  ) : null;

  return (
    <>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-slate-900">{config.title}</h1>
          {canCreate && newItemLink}
        </div>

        <div className="flex flex-col gap-4">
          {hasTrash && (
            <div role="group" aria-label={`Show ${plural}`} className="flex flex-wrap gap-2">
              <Button
                variant={showingTrash ? "outline" : "default"}
                size="sm"
                aria-pressed={!showingTrash}
                onClick={() => setView("active")}
              >
                All {plural}
              </Button>
              <Button
                variant={showingTrash ? "default" : "outline"}
                size="sm"
                aria-pressed={showingTrash}
                onClick={() => setView("trash")}
              >
                <Trash2 className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Trash ({trashedCount})
              </Button>
            </div>
          )}
          {!isEmptyModule && (
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-900/50" aria-hidden="true" />
              <TextInput
                ref={searchInputRef}
                type="search"
                aria-label={`Search ${plural}`}
                placeholder={`Search ${plural}...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape" && searchQuery) clearSearch();
                }}
                className="pl-9"
              />
            </div>
          )}
          {/* Screen readers hear how many items a search leaves. */}
          <p role="status" className="sr-only">
            {isSearching
              ? `${filteredData.length} ${filteredData.length === 1 ? config.singular.toLowerCase() : plural} found`
              : ""}
          </p>

          {/* Reorder hint */}
          {isSortable && !isSearching && !isEmptyModule && (
            <div className="flex items-center gap-2 text-xs text-slate-900/50">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-stonehill-accent" />
              Drag the handle to reorder {module === "homepageSlides" ? "slides" : module === "leaders" ? "leaders" : module === "leaderCategories" ? "categories" : "ministries"}. Changes save automatically.
              {isSaving && (
                <span className="ml-2 inline-flex items-center gap-1 text-stonehill-accent animate-pulse">
                  <svg className="w-3 h-3 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Saving…
                </span>
              )}
            </div>
          )}

          {/* DndContext must be OUTSIDE the table to avoid its hidden
             accessibility <div> being placed inside <tbody> (invalid HTML).
             SortableContext is a pure context provider with no DOM output,
             so it's safe inside <tbody>. */}
          {emptyState ?? (isSortable && !isSearching ? (
            <DndContext
              id={dndContextId}
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              modifiers={[restrictToVerticalAxis, restrictToParentElement]}
            >
              <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-xs">
                <table className="min-w-full divide-y divide-slate-200">
                  <thead className="bg-slate-50/40">
                    <tr>
                      <th scope="col" className="w-10 pl-3 pr-0 py-3">
                        <span className="sr-only">Reorder</span>
                      </th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-900/70">
                        {primaryField.label}
                      </th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-900/70">
                        Status
                      </th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-900/70">
                        Last Updated
                      </th>
                      <th scope="col" className="relative px-6 py-3">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {
                      <SortableContext
                        items={filteredData.map((d) => d.id)}
                        strategy={verticalListSortingStrategy}
                      >
                        {filteredData.map((doc) => (
                          <SortableSlideRow
                            key={doc.id}
                            id={doc.id}
                            disabled={isSaving || isMutating}
                          >
                            {renderRowCells(doc)}
                          </SortableSlideRow>
                        ))}
                      </SortableContext>
                    }
                  </tbody>
                </table>
              </div>
            </DndContext>
          ) : (
            <>
              {isAnnouncementModule && (
                <div className="grid gap-3 xl:hidden">
                  {
                    filteredData.map((doc) => {
                      const status = (doc.status as string) || "draft";
                      const title = String(doc[primaryField.name] || "(Untitled)");
                      const dateVal = doc.updatedAt || doc.createdAt;
                      const dateStr = dateVal
                        ? formatListDate(dateVal)
                        : "Unknown";

                      return (
                        <article
                          key={doc.id}
                          className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
                        >
                          <div className="flex min-w-0 flex-col gap-3">
                            <div className="min-w-0">
                              <h2 className="wrap-break-word text-base font-semibold text-slate-900">
                                {title}
                              </h2>
                              <p className="mt-1 text-xs text-slate-500">
                                Updated {dateStr}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ${
                                status === PUBLISHED ? "bg-green-100 text-green-800" :
                                status === "draft" ? "bg-yellow-100 text-yellow-800" :
                                status === "trashed" ? "bg-red-50 text-red-700" :
                                "bg-gray-100 text-gray-800"
                              }`}>
                                Status: {STATUS_LABELS[status] ?? status}
                              </span>
                              {announcementHiddenReason(doc) && (
                                <span className="text-xs text-amber-700">{announcementHiddenReason(doc)}</span>
                              )}
                              <span className="inline-flex rounded-full bg-stonehill-primary/10 px-2.5 py-1 text-xs font-medium capitalize text-stonehill-primary">
                                Category: {String(doc.category || "general")}
                              </span>
                            </div>
                            <dl className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-3">
                              {[
                                ["Website", doc.publishToWebsite !== false],
                                ["Top banner", doc.showInAnnouncementBar !== false],
                                ["Homepage", doc.showOnHomepage === true],
                              ].map(([label, enabled]) => (
                                <div key={String(label)} className="min-w-0 rounded-lg bg-slate-50 p-2">
                                  <dt className="truncate text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                    {String(label)}
                                  </dt>
                                  <dd className="mt-1">
                                    {placementBadge(String(label), Boolean(enabled))}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                            <div className="border-t border-slate-100 pt-3">
                              {renderActionButtons(doc, status, title, false)}
                            </div>
                          </div>
                        </article>
                      );
                    })
                  }
                </div>
              )}
            <div className={`${isAnnouncementModule ? "hidden xl:block" : ""} overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-xs`}>
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50/40">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-900/70">
                      {primaryField.label}
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-900/70">
                      Status
                    </th>
                    {isAnnouncementModule && (
                      <>
                        <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-900/70">
                          Category
                        </th>
                        <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-900/70">
                          Website
                        </th>
                        <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-900/70">
                          Top Banner
                        </th>
                        <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-900/70">
                          Homepage
                        </th>
                      </>
                    )}
                    <th scope="col" className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-900/70">
                      Last Updated
                    </th>
                    <th scope="col" className="relative px-6 py-3">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {
                    filteredData.map((doc) => (
                      <tr key={doc.id} className="hover:bg-slate-50/10 transition-colors">
                        {renderRowCells(doc)}
                      </tr>
                    ))
                  }
                </tbody>
              </table>
            </div>
            </>
          ))}
        </div>
      </div>

      <ConfirmDialog
        open={statusConfirm !== null}
        onClose={() => setStatusConfirm(null)}
        onConfirm={() => statusConfirm && handleAction(statusConfirm.action, statusConfirm.id)}
        title={statusConfirm?.action === "unpublish" ? `Unpublish "${statusConfirm?.name}"?` : `Publish "${statusConfirm?.name}"?`}
        description={
          statusConfirm?.action === "unpublish"
            ? "It will be removed from the website and kept as a draft."
            : "It will be visible on the public website."
        }
        confirmLabel={statusConfirm?.action === "unpublish" ? "Unpublish" : "Publish"}
        destructive={statusConfirm?.action === "unpublish"}
      />

      {/* Premium Confirmation Dialog for Featuring Items */}
      {confirmDialog && confirmDialog.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={() => !isMutating && setConfirmDialog(null)}
          />
          
          {/* Dialog Modal */}
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 sm:p-8 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-center w-12 h-12 rounded-full mb-6 mx-auto bg-stonehill-accent/10">
              <Heart className={`h-6 w-6 ${confirmDialog.isFeatured ? "text-slate-400" : "text-stonehill-accent fill-stonehill-accent"}`} />
            </div>
            
            <h3 className="text-2xl text-center font-display font-bold text-stonehill-dark mb-3">
              {confirmDialog.isFeatured ? "Remove from Featured?" : "Add to Featured?"}
            </h3>
            
            <p className="text-slate-600 text-center mb-8 leading-relaxed">
              {confirmDialog.isFeatured
                ? `Are you sure you want to remove "${confirmDialog.name}" from the featured list? It will no longer appear on the homepage.`
                : `Are you sure you want to feature "${confirmDialog.name}"? It will be highlighted on the homepage.`}
            </p>
            
            <div className="flex flex-col sm:flex-row justify-center gap-3 w-full">
              <Button 
                variant="outline" 
                onClick={() => setConfirmDialog(null)} 
                disabled={isMutating}
                className="w-full sm:w-1/2"
              >
                Cancel
              </Button>
              <Button 
                onClick={() => handleToggleFeatured(confirmDialog.id, confirmDialog.isFeatured)} 
                disabled={isMutating}
                className={`w-full sm:w-1/2 ${confirmDialog.isFeatured ? "bg-red-600 hover:bg-red-700" : "bg-stonehill-primary hover:bg-stonehill-dark"}`}
              >
                {isMutating ? "Processing..." : confirmDialog.isFeatured ? "Remove" : "Feature"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
