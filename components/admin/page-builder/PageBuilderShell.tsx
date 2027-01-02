"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  Globe,
  ImageIcon,
  Loader2,
  Monitor,
  MoreHorizontal,
  PanelLeft,
  PanelRight,
  Redo2,
  Save,
  Smartphone,
  Tablet,
  Undo2,
  X,
} from "lucide-react";
import { Button } from "@/components/shared/Button";
import { TextInput } from "@/components/forms/TextInput";
import { TextArea } from "@/components/forms/TextArea";
import { SelectInput } from "@/components/forms/SelectInput";
import { createDocumentAction, updateDocumentAction } from "@/app/admin/cms/actions";
import {
  createPagePreviewLinkAction,
  discardCustomPageDraftAction,
  saveCustomPageDraftAction,
  saveSitePageDraftAction,
} from "@/app/admin/cms/pageActions";
import type { PageContent, Ministry, MinistryCategory } from "@/types/content";
import type { DevicePreview, PatternTemplate } from "@/types/pageBuilder";
import { PUBLISHED, type ContentStatus } from "@/types/shared";
import { PageBuilderProvider, usePageBuilder } from "./PageBuilderContext";
import { BackgroundPanel } from "./BackgroundPanel";
import { BuilderCanvas } from "./BuilderCanvas";
import { BuilderInspector } from "./BuilderInspector";
import { StructureNavigator } from "./StructureNavigator";
import { PatternPickerModal } from "./PatternPickerModal";
import { PreviewFrame } from "./PreviewFrame";
import { PageBuilderRenderer } from "@/components/shared/page-builder/PageBuilderRenderer";
import { MediaSelectorDialog } from "@/components/admin/media/MediaSelectorDialog";
import { altForPickedImage } from "@/lib/mediaAlt";
import { formatChurch } from "@/lib/churchTime";
import { getUnsafeUrlsInDocument, sanitizeDocumentStyles } from "@/lib/pageBuilderSafety";
import {
  AUTOSAVE_IDLE_MS,
  AUTOSAVE_MAX_WAIT_MS,
  EDITOR_TABS,
  autosavePlan,
  fieldTab,
  recoveryKey,
  type EditorTab,
} from "@/lib/pageBuilderWorkspace";

import type { SpacingTokens } from "@/types/settings";

type BuilderFormData = Partial<PageContent & Ministry>;

interface PageBuilderShellProps {
  initialData: (Partial<PageContent & Ministry> & { id?: string }) | null;
  canPublish: boolean;
  /** Server-fetched spacing tokens used by Page Builder spacing controls. */
  spacingTokens?: SpacingTokens;
  module?: "pages" | "ministries";
  role?: string;
  /** A live custom page: saving a draft keeps the live page unchanged. */
  draftInfo?: { hasDraft: boolean; isLive: boolean; draftUpdatedAt: string | null };
  /** Editing a built-in page's body (About): saves into that page's draft. */
  siteContent?: { pageId: string; backHref: string; title: string };
}

export function PageBuilderShell({ initialData, canPublish, spacingTokens, module = "pages", role, draftInfo, siteContent }: PageBuilderShellProps) {
  const defaultData: Partial<PageContent & Ministry> = module === "ministries" ? {
    name: "",
    slug: "",
    category: "service",
    shortDescription: "",
    longDescription: "",
    leaderName: "",
    leaderEmail: "",
    meetingTime: "",
    imageUrl: "",
    imageAlt: "",
    ctaLabel: "Get Involved",
    ctaHref: "/contact",
    openInNewTab: false,
    featured: false,
    status: "draft",
    sortOrder: 0,
    seoTitle: "",
    seoDescription: "",
    builderData: {
      version: "1.0",
      sections: [],
    },
  } : {
    title: "",
    slug: "",
    content: "",
    seoTitle: "",
    seoDescription: "",
    status: "draft",
    builderData: {
      version: "1.0",
      sections: [],
    },
  };

  const canModifyLayout = role !== "EDITOR";

  return (
    <PageBuilderProvider initialData={initialData || defaultData} spacingTokens={spacingTokens} canModifyLayout={canModifyLayout}>
      <PageBuilderEditor isNew={!initialData} canPublish={canPublish} initialData={initialData} module={module} draftInfo={draftInfo} siteContent={siteContent} />
    </PageBuilderProvider>
  );
}

type SaveState = "idle" | "saving" | "saved" | "error";
type AutoInfo = { kind: "saving" } | { kind: "saved"; at: number; form: BuilderFormData } | { kind: "failed"; message: string } | null;

const DEVICES: { value: DevicePreview; label: string; Icon: typeof Monitor; width: number | null }[] = [
  { value: "desktop", label: "Desktop", Icon: Monitor, width: null },
  { value: "tablet", label: "Tablet", Icon: Tablet, width: 820 },
  { value: "mobile", label: "Mobile", Icon: Smartphone, width: 390 },
];

const ZOOM_LEVELS = [100, 90, 75, 50];

const WIDE_QUERY = "(min-width: 1024px)";
function subscribeWide(onChange: () => void) {
  const mq = window.matchMedia(WIDE_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
function getWide() {
  return window.matchMedia(WIDE_QUERY).matches;
}

function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
}

function PageBuilderEditor({
  isNew,
  canPublish,
  initialData,
  module,
  draftInfo,
  siteContent,
}: {
  isNew: boolean;
  canPublish: boolean;
  initialData: (Partial<PageContent & Ministry> & { id?: string }) | null;
  module: "pages" | "ministries";
  draftInfo?: PageBuilderShellProps["draftInfo"];
  siteContent?: PageBuilderShellProps["siteContent"];
}) {
  const router = useRouter();
  const {
    formData,
    setFormData,
    undo,
    redo,
    canUndo,
    canRedo,
    isDirty,
    markSaved,
    restoreFormData,
    devicePreview,
    setDevicePreview,
    handleInsertTemplate,
    selectedElementId,
    announce,
  } = usePageBuilder();
  const [saveState, setSaveState] = React.useState<SaveState>("idle");
  const submittingRef = React.useRef(false);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]>>({});
  const [isPreviewMode, setIsPreviewMode] = React.useState(false);
  const [notice, setNotice] = React.useState<React.ReactNode>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [imagePickerOpen, setImagePickerOpen] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<EditorTab>("builder");
  // Wide screens: both side panels are columns that can be hidden. Narrow
  // screens: at most one panel at a time, as a drawer over the canvas.
  const isWide = React.useSyncExternalStore(subscribeWide, getWide, () => true);
  const [widePanels, setWidePanels] = React.useState({ nav: true, inspector: true });
  const [drawer, setDrawer] = React.useState<"nav" | "inspector" | null>(null);
  const navOpen = isWide ? widePanels.nav : drawer === "nav";
  const inspectorOpen = isWide ? widePanels.inspector : drawer === "inspector";
  const setNavOpen = (open: boolean) =>
    isWide ? setWidePanels((p) => ({ ...p, nav: open })) : setDrawer(open ? "nav" : null);
  const setInspectorOpen = (open: boolean) =>
    isWide ? setWidePanels((p) => ({ ...p, inspector: open })) : setDrawer(open ? "inspector" : null);
  // On small screens, selecting something opens the settings drawer.
  const [seenSelection, setSeenSelection] = React.useState(selectedElementId);
  if (seenSelection !== selectedElementId) {
    setSeenSelection(selectedElementId);
    if (!isWide && selectedElementId) setDrawer("inspector");
  }
  const [zoom, setZoom] = React.useState(100);
  const [templateInsertAt, setTemplateInsertAt] = React.useState<number | undefined | null>(null);
  const [recovery, setRecovery] = React.useState<{ savedAt: number; data: BuilderFormData } | null>(null);
  // Set once a save succeeds and we navigate away, so the unsaved-changes guard stays quiet.
  const leavingRef = React.useRef(false);

  // Live custom pages keep their published version until "Save & Publish".
  const usesDraft = module === "pages" && !isNew && !siteContent && !!draftInfo?.isLive;
  const backHref = siteContent?.backHref ?? `/admin/${module === "ministries" ? "ministries" : "pages"}`;
  const storageKey = recoveryKey(module, initialData?.id, siteContent?.pageId);
  const tabs = siteContent ? EDITOR_TABS.filter((t) => t.id === "builder") : EDITOR_TABS;

  const handleFieldChange = <K extends keyof BuilderFormData>(name: K, value: BuilderFormData[K]) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // ── Local recovery copy: unsaved work is kept in this browser (never sent
  // anywhere, never published) so a crash or closed tab does not lose it.
  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { savedAt: number; data: BuilderFormData };
      if (parsed?.data && JSON.stringify(parsed.data) !== JSON.stringify(formData)) {
        // Browser storage only exists after hydration, so this is read once here.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setRecovery(parsed);
      } else {
        window.localStorage.removeItem(storageKey);
      }
    } catch {
      // Storage unavailable or the copy is unreadable: nothing to recover.
    }
    // Only on first load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    if (recovery) return; // Don't overwrite a copy the user hasn't decided about yet.
    const timer = window.setTimeout(() => {
      try {
        if (isDirty) {
          window.localStorage.setItem(storageKey, JSON.stringify({ savedAt: Date.now(), data: formData }));
        } else {
          window.localStorage.removeItem(storageKey);
        }
      } catch {
        // Quota exceeded or storage disabled; manual saving still works.
      }
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [formData, isDirty, storageKey, recovery]);

  // Browser Back/Forward: while there are unsaved changes, an extra history
  // entry for this same address sits on top, so Back lands on this page
  // first and the editor can ask before really leaving.
  const guardEntryRef = React.useRef(false);
  const isDirtyRef = React.useRef(isDirty);
  React.useLayoutEffect(() => {
    isDirtyRef.current = isDirty;
  });

  // Leaving the editor in the app. While the guard entry is on top, the next
  // screen replaces it, so history keeps one entry for the editor and one
  // Back from the next screen returns here.
  const leaveTo = React.useCallback(
    (href: string) => {
      leavingRef.current = true;
      if (guardEntryRef.current) {
        guardEntryRef.current = false;
        router.replace(href);
      } else {
        router.push(href);
      }
    },
    [router],
  );

  // ── Unsaved-changes guard: closing/reloading the tab.
  React.useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (leavingRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  // Clicking a link to another admin screen: asks first when there are
  // unsaved changes, and leaves through leaveTo while the guard entry exists
  // (also after saving, when the entry is still there).
  React.useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (leavingRef.current || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      const dirty = isDirtyRef.current;
      if (!dirty && !guardEntryRef.current) return;
      e.preventDefault();
      e.stopPropagation();
      if (dirty && !window.confirm("You have unsaved changes. Leave this page and lose them?")) return;
      leaveTo(url.pathname + url.search + url.hash);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [leaveTo]);
  React.useEffect(() => {
    if (!isDirty || guardEntryRef.current) return;
    window.history.pushState(window.history.state, "", window.location.href);
    guardEntryRef.current = true;
  }, [isDirty]);
  React.useEffect(() => {
    const onPopState = () => {
      if (!guardEntryRef.current || leavingRef.current) return;
      // The guard entry was just left; we are on the real entry for this page.
      guardEntryRef.current = false;
      if (!isDirtyRef.current || window.confirm("You have unsaved changes. Leave this page and lose them?")) {
        leavingRef.current = isDirtyRef.current;
        window.history.back();
      } else {
        window.history.pushState(window.history.state, "", window.location.href);
        guardEntryRef.current = true;
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const goBack = () => {
    if (isDirty && !window.confirm("You have unsaved changes. Leave the editor and lose them?")) return;
    leaveTo(backHref);
  };

  // ── Autosave (only where it can't change what visitors see; see autosavePlan).
  const savedStatus: string | undefined = initialData?.status;
  const autosaveMode = autosavePlan({ isNew, isSiteContent: !!siteContent, usesDraft, savedStatus });
  const [autoInfo, setAutoInfo] = React.useState<AutoInfo>(null);
  const firstDirtyAtRef = React.useRef(0);

  const autosave = async () => {
    if (!autosaveMode || submittingRef.current || !isDirty) return;
    const snapshot = formData;
    const sections = snapshot.builderData?.sections || [];
    if (getUnsafeUrlsInDocument(sections).length > 0) {
      setAutoInfo({ kind: "failed", message: "some links are not allowed" });
      return;
    }
    submittingRef.current = true;
    setAutoInfo({ kind: "saving" });
    try {
      const builderData = { ...snapshot.builderData!, sections: sanitizeDocumentStyles(sections) };
      const response =
        autosaveMode === "draft"
          ? siteContent
            ? await saveSitePageDraftAction(siteContent.pageId, { builderData })
            : await saveCustomPageDraftAction(initialData!.id!, { ...snapshot, builderData, status: "draft" })
          : await updateDocumentAction(module, initialData!.id!, { ...snapshot, builderData, status: savedStatus });
      if (!response.ok) {
        const fields = Object.keys(response.error.fieldErrors || {});
        setAutoInfo({
          kind: "failed",
          message: fields.length ? `${response.error.message} (${fields.join(", ")})` : response.error.message,
        });
        return;
      }
      // An unsaved status choice is not applied by autosave, so it stays "unsaved".
      markSaved(autosaveMode === "unpublished" ? { ...snapshot, status: savedStatus as ContentStatus } : snapshot);
      firstDirtyAtRef.current = 0;
      setSaveState("idle");
      setAutoInfo({ kind: "saved", at: Date.now(), form: snapshot });
      if (usesDraft && !draftInfo?.hasDraft) router.refresh();
    } catch {
      setAutoInfo({ kind: "failed", message: "could not reach the server" });
    } finally {
      submittingRef.current = false;
    }
  };

  const handleSubmit = async (forceStatus?: ContentStatus): Promise<boolean> => {
    // One save at a time: a second click while saving does nothing.
    if (submittingRef.current) return false;
    submittingRef.current = true;
    setAutoInfo(null);
    setSaveState("saving");
    setServerError(null);
    setFieldErrors({});
    setNotice(null);

    const snapshot = formData;
    const fail = (message: string, errors?: Record<string, string[]>) => {
      setServerError(message);
      if (errors) setFieldErrors(errors);
      setSaveState("error");
      announce(`Save failed. ${message}`);
    };

    try {
      const sections = snapshot.builderData?.sections || [];

      // Scan document for unsafe URLs
      const unsafeUrls = getUnsafeUrlsInDocument(sections);
      if (unsafeUrls.length > 0) {
        fail(
          `Not saved: some links are not allowed. Fix them in the settings panel, then save again:\n\n` +
            unsafeUrls.map((err) => `• ${err}`).join("\n"),
        );
        return false;
      }

      // Sanitize document styles before save
      const payload: BuilderFormData = {
        ...snapshot,
        builderData: {
          ...snapshot.builderData!,
          sections: sanitizeDocumentStyles(sections),
        },
      };
      if (forceStatus) payload.status = forceStatus;
      // What the form looks like once this save lands (the status may change).
      const savedForm: BuilderFormData = forceStatus ? { ...snapshot, status: forceStatus } : snapshot;

      if (siteContent || (usesDraft && forceStatus === "draft")) {
        const response = siteContent
          ? await saveSitePageDraftAction(siteContent.pageId, { builderData: payload.builderData })
          : await saveCustomPageDraftAction(initialData!.id!, payload);
        if (!response.ok) {
          fail(response.error.message);
          return false;
        }
        markSaved(snapshot);
        setSaveState("saved");
        setNotice(
          siteContent
            ? "Saved to this page's draft. Visitors see it after you publish the page."
            : "Draft saved. The live page has not changed.",
        );
        announce("Draft saved.");
        router.refresh();
        return true;
      }

      const response = isNew
        ? await createDocumentAction(module, payload)
        : await updateDocumentAction(module, initialData!.id!, payload);

      if (!response.ok) {
        fail(
          response.error.message || `Failed to save ${module === "ministries" ? "ministry" : "page"}.`,
          response.error.fieldErrors,
        );
        return false;
      }

      if (forceStatus && snapshot.status !== forceStatus) {
        setFormData((prev) => ({ ...prev, status: forceStatus }));
      }
      markSaved(savedForm);
      setSaveState("saved");

      if (isNew) {
        // A new document has no edit address yet; go to the list like before.
        try {
          window.localStorage.removeItem(storageKey);
        } catch {
          // ignore
        }
        leaveTo(`/admin/${module === "ministries" ? "ministries" : "pages"}`);
        router.refresh();
        return true;
      }

      const published = payload.status === PUBLISHED;
      const publicPath = module === "ministries" ? `/ministries/${payload.slug}` : `/${payload.slug}`;
      setNotice(
        published ? (
          <>
            Published. Visitors now see this version.{" "}
            {payload.slug && (
              <a href={publicPath} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                View the live page
              </a>
            )}
          </>
        ) : (
          "Saved."
        ),
      );
      announce(published ? "Published." : "Saved.");
      router.refresh();
      return true;
    } catch (err) {
      // Network or server failure: the edits stay in the editor.
      fail(
        err instanceof Error && err.message && !/fetch|network/i.test(err.message)
          ? err.message
          : "Could not reach the server. Check your connection; your changes are still here, so try saving again.",
      );
      return false;
    } finally {
      submittingRef.current = false;
    }
  };

  const isSaving = saveState === "saving";

  // ── Keyboard shortcuts: undo/redo (outside text fields, which keep their
  // own undo) and Ctrl/Cmd+S to save a draft.
  const saveDraftRef = React.useRef<() => void>(() => {});
  const autosaveRef = React.useRef<() => void>(() => {});
  React.useLayoutEffect(() => {
    saveDraftRef.current = () => {
      void handleSubmit("draft");
    };
    autosaveRef.current = () => {
      void autosave();
    };
  });
  // Autosave a minute after the last edit, or at most five minutes after the
  // first unsaved edit while editing continues.
  React.useEffect(() => {
    if (!autosaveMode) return;
    if (!isDirty) {
      firstDirtyAtRef.current = 0;
      return;
    }
    const now = Date.now();
    if (!firstDirtyAtRef.current) firstDirtyAtRef.current = now;
    const wait = Math.min(AUTOSAVE_IDLE_MS, Math.max(0, firstDirtyAtRef.current + AUTOSAVE_MAX_WAIT_MS - now));
    const timer = window.setTimeout(() => autosaveRef.current(), wait);
    return () => window.clearTimeout(timer);
  }, [formData, isDirty, autosaveMode]);
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === "s") {
        e.preventDefault();
        saveDraftRef.current();
        return;
      }
      if (isTypingTarget(e.target)) return;
      if (key === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((key === "z" && e.shiftKey) || key === "y") {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  const title = siteContent
    ? `${siteContent.title}: page content`
    : (module === "ministries" ? formData.name : formData.title) ||
      (isNew ? (module === "ministries" ? "New ministry" : "New page") : "Untitled");

  const statusPill = siteContent
    ? null
    : isNew
      ? { label: "New", cls: "bg-slate-100 text-slate-700" }
      : usesDraft
        ? draftInfo?.hasDraft
          ? { label: "Live · unpublished changes", cls: "bg-amber-100 text-amber-900" }
          : { label: "Live", cls: "bg-emerald-100 text-emerald-800" }
        : savedStatus === PUBLISHED
          ? { label: "Published", cls: "bg-emerald-100 text-emerald-800" }
          : savedStatus === "archived"
            ? { label: "Archived", cls: "bg-slate-200 text-slate-700" }
            : { label: "Draft", cls: "bg-slate-100 text-slate-700" };

  const errorTabs = new Set(Object.keys(fieldErrors).map((k) => fieldTab(module, k)));

  const tabRefs = React.useRef<Record<string, HTMLButtonElement | null>>({});
  const onTabKeyDown = (e: React.KeyboardEvent) => {
    const index = tabs.findIndex((t) => t.id === activeTab);
    let next = -1;
    if (e.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    if (next >= 0) {
      e.preventDefault();
      setActiveTab(tabs[next].id);
      tabRefs.current[tabs[next].id]?.focus();
    }
  };

  const onBuilder = activeTab === "builder";

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] bg-slate-50 -m-6 sm:-m-8">
      {/* ── Sticky toolbar ─────────────────────────────────────────────── */}
      <header className="flex-none border-b border-slate-200 bg-white z-30">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2 sm:px-4">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <Button variant="outline" size="sm" onClick={goBack} className="shrink-0" title="Back to the list">
              <ArrowLeft className="h-4 w-4 sm:mr-2" aria-hidden="true" />
              <span className="hidden sm:inline">Back</span>
              <span className="sr-only sm:hidden">Back</span>
            </Button>
            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-2">
                <h1 className="truncate text-base font-bold text-slate-900 sm:text-lg">{title}</h1>
                {statusPill && (
                  <span className={`hidden shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold md:inline ${statusPill.cls}`}>
                    {statusPill.label}
                  </span>
                )}
              </div>
              <SaveStatus state={saveState} isDirty={isDirty} isNew={isNew} auto={autoInfo} untouchedSinceAuto={autoInfo?.kind === "saved" && autoInfo.form === formData} autosaveOn={!!autosaveMode} />
            </div>
          </div>

          <div className="flex items-center gap-1" role="group" aria-label="History">
            <ToolbarIconButton label="Undo (Ctrl+Z)" onClick={undo} disabled={!canUndo}>
              <Undo2 className="h-4 w-4" aria-hidden="true" />
            </ToolbarIconButton>
            <ToolbarIconButton label="Redo (Ctrl+Shift+Z)" onClick={redo} disabled={!canRedo}>
              <Redo2 className="h-4 w-4" aria-hidden="true" />
            </ToolbarIconButton>
          </div>

          {onBuilder && (
            <div className="flex items-center gap-2">
              <div role="radiogroup" aria-label="Canvas device" className="inline-flex items-center rounded-md border border-slate-200 bg-white p-0.5">
                {DEVICES.map(({ value, label, Icon }) => {
                  const active = devicePreview === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setDevicePreview(value)}
                      title={`${label} view (switching never changes content)`}
                      className={`inline-flex min-h-9 items-center gap-1.5 rounded px-2.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-stonehill-accent ${
                        active ? "bg-stonehill-primary text-white" : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      <span className="hidden xl:inline">{label}</span>
                      <span className="sr-only xl:hidden">{label}</span>
                    </button>
                  );
                })}
              </div>
              <label className="hidden items-center gap-1 text-xs text-slate-600 md:flex">
                <span className="sr-only">Canvas zoom</span>
                <SelectInput
                  value={String(zoom)}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="h-9 w-[5.5rem] py-0 text-xs"
                  aria-label="Canvas zoom"
                >
                  {ZOOM_LEVELS.map((z) => (
                    <option key={z} value={z}>
                      {`${z}%`}
                    </option>
                  ))}
                </SelectInput>
              </label>
            </div>
          )}

          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsPreviewMode(true)} title="Preview the page as visitors will see it">
              <Eye className="h-4 w-4 sm:mr-2" aria-hidden="true" />
              <span className="hidden sm:inline">Preview</span>
              <span className="sr-only sm:hidden">Preview</span>
            </Button>
            {usesDraft && (
              <Menu as="div" className="relative">
                <MenuButton
                  aria-label="More actions"
                  className="inline-flex min-h-[44px] items-center rounded-md border border-slate-200 px-3 text-stonehill-primary hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-stonehill-accent"
                >
                  <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                </MenuButton>
                <MenuItems anchor="bottom end" className="z-50 w-64 rounded-lg border border-slate-200 bg-white p-1 text-sm shadow-lg focus:outline-none">
                  <MenuItem disabled={isSaving}>
                    <button
                      type="button"
                      className="w-full rounded-md px-3 py-2 text-left data-[disabled]:opacity-40 data-[focus]:bg-slate-100"
                      onClick={async () => {
                        const ok = await handleSubmit("draft");
                        if (!ok) return;
                        const res = await createPagePreviewLinkAction(initialData!.id!);
                        if (res.ok) setPreviewUrl(`${window.location.origin}${res.data.path}`);
                        else setServerError(res.error.message);
                      }}
                    >
                      Save draft and get a preview link
                    </button>
                  </MenuItem>
                  {draftInfo?.hasDraft && (
                    <MenuItem disabled={isSaving}>
                      <button
                        type="button"
                        className="w-full rounded-md px-3 py-2 text-left text-red-700 data-[disabled]:opacity-40 data-[focus]:bg-red-50"
                        onClick={async () => {
                          if (!window.confirm("Discard the unpublished changes? The editor goes back to the live page.")) return;
                          submittingRef.current = true;
                          const res = await discardCustomPageDraftAction(initialData!.id!);
                          submittingRef.current = false;
                          if (res.ok) {
                            leavingRef.current = true;
                            try {
                              window.localStorage.removeItem(storageKey);
                            } catch {
                              // ignore
                            }
                            window.location.reload();
                          } else setServerError(res.error.message);
                        }}
                      >
                        Discard unpublished changes…
                      </button>
                    </MenuItem>
                  )}
                </MenuItems>
              </Menu>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSaving}
              aria-busy={isSaving}
              onClick={() => void handleSubmit("draft")}
              title={usesDraft ? "Save without changing the live page (Ctrl+S)" : "Save as a draft (Ctrl+S)"}
            >
              {isSaving ? <Loader2 className="h-4 w-4 sm:mr-2 motion-safe:animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4 sm:mr-2" aria-hidden="true" />}
              <span className="hidden sm:inline">{siteContent ? "Save to draft" : "Save Draft"}</span>
              <span className="sr-only sm:hidden">Save draft</span>
            </Button>
            {canPublish && !siteContent && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={isSaving}
                aria-busy={isSaving}
                onClick={() => void handleSubmit(PUBLISHED)}
                title="Save and make this version visible to visitors"
              >
                <Globe className="h-4 w-4 mr-2" aria-hidden="true" />
                {isNew ? "Publish" : "Save & Publish"}
              </Button>
            )}
          </div>
        </div>

        {tabs.length > 1 && (
          <div role="tablist" aria-label="Editor sections" className="flex gap-1 overflow-x-auto px-3 sm:px-4" onKeyDown={onTabKeyDown}>
            {tabs.map((t) => {
              const active = activeTab === t.id;
              const hasError = errorTabs.has(t.id);
              return (
                <button
                  key={t.id}
                  ref={(el) => {
                    tabRefs.current[t.id] = el;
                  }}
                  id={`tab-${t.id}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={`panel-${t.id}`}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setActiveTab(t.id)}
                  className={`relative whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-stonehill-accent ${
                    active ? "border-stonehill-accent text-slate-900" : "border-transparent text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {t.label}
                  {hasError && (
                    <>
                      <span className="ml-1.5 inline-block h-2 w-2 rounded-full bg-red-600 align-middle" aria-hidden="true" />
                      <span className="sr-only"> (has errors)</span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* ── Messages ───────────────────────────────────────────────────── */}
      <div className="flex-none space-y-2 empty:hidden px-3 pt-3 sm:px-4 empty:p-0">
        {recovery && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-sky-950">
            <p>
              Unsaved changes from {formatChurch(new Date(recovery.savedAt), { dateStyle: "medium", timeStyle: "short" })} were
              found in this browser. They may be older than the saved version.
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="primary"
                onClick={() => {
                  restoreFormData(recovery.data);
                  setRecovery(null);
                  announce("Unsaved changes restored. Use Undo to go back.");
                }}
              >
                Restore them
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  try {
                    window.localStorage.removeItem(storageKey);
                  } catch {
                    // ignore
                  }
                  setRecovery(null);
                }}
              >
                Discard
              </Button>
            </div>
          </div>
        )}
        {(notice || previewUrl || (usesDraft && draftInfo?.hasDraft)) && (
          <div role="status" className="relative space-y-1.5 rounded-lg border border-amber-200 bg-amber-50 p-3 pr-10 text-sm text-amber-950">
            {usesDraft && draftInfo?.hasDraft && <p>You are editing unpublished changes. Visitors still see the published page until you choose Save &amp; Publish.</p>}
            {notice && <p className="font-medium">{notice}</p>}
            {previewUrl && (
              <p className="break-all">
                Preview link (works without signing in for 7 days, or until a new link is made):{" "}
                <a href={previewUrl} target="_blank" rel="noopener noreferrer" className="font-medium underline">
                  {previewUrl}
                </a>
              </p>
            )}
            {(notice || previewUrl) && (
              <button
                type="button"
                onClick={() => {
                  setNotice(null);
                  setPreviewUrl(null);
                }}
                className="absolute right-2 top-2 rounded p-1 text-amber-900 hover:bg-amber-100"
                aria-label="Dismiss message"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
        {serverError && (
          <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="whitespace-pre-line font-medium">{serverError}</div>
              <p>Your changes are still in the editor.</p>
              {Object.keys(fieldErrors).length > 0 && (
                <ul className="mt-1 list-disc list-inside space-y-0.5">
                  {Object.entries(fieldErrors).map(([field, messages]) => {
                    const tab = tabs.find((t) => t.id === fieldTab(module, field));
                    return (
                      <li key={field}>
                        <span className="font-semibold">{field}</span>: {messages.join("; ")}
                        {tab && tab.id !== activeTab && (
                          <>
                            {" "}
                            <button type="button" className="underline" onClick={() => setActiveTab(tab.id)}>
                              Go to {tab.label}
                            </button>
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <button type="button" onClick={() => setServerError(null)} className="rounded p-1 hover:bg-red-100" aria-label="Dismiss error">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* ── Page Builder: structure | canvas | settings ───────────────── */}
      <div
        id="panel-builder"
        role={tabs.length > 1 ? "tabpanel" : undefined}
        aria-labelledby={tabs.length > 1 ? "tab-builder" : undefined}
        hidden={!onBuilder}
        className="relative min-h-0 flex-1"
      >
        <div className="flex h-full">
          {navOpen ? (
            <aside
              aria-label="Page structure"
              className={`z-20 w-72 shrink-0 border-r border-slate-200 bg-white ${isWide ? "" : "absolute inset-y-0 left-0 shadow-xl"}`}
            >
              <div className="flex h-full flex-col">
                <div className="min-h-0 flex-1">
                  <StructureNavigator onInsertTemplate={(at) => setTemplateInsertAt(at ?? undefined)} />
                </div>
                <button
                  type="button"
                  onClick={() => setNavOpen(false)}
                  className="flex items-center justify-center gap-1.5 border-t border-slate-200 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                >
                  <PanelLeft className="h-4 w-4" aria-hidden="true" />
                  Hide structure
                </button>
              </div>
            </aside>
          ) : (
            <PanelRail side="left" label="Show page structure" onClick={() => setNavOpen(true)} />
          )}

          <div className="min-w-0 flex-1 overflow-auto bg-slate-100">
            <div className="p-3 sm:p-6 lg:p-8" style={zoom !== 100 ? { zoom: zoom / 100 } : undefined}>
              <BuilderCanvas onInsertTemplate={(at) => setTemplateInsertAt(at ?? undefined)} />
            </div>
          </div>

          {inspectorOpen ? (
            <aside
              aria-label="Settings"
              className={`z-20 w-80 shrink-0 border-l border-slate-200 bg-white ${isWide ? "" : "absolute inset-y-0 right-0 shadow-xl"}`}
            >
              <div className="flex h-full flex-col">
                <div className="min-h-0 flex-1">
                  <BuilderInspector />
                </div>
                <button
                  type="button"
                  onClick={() => setInspectorOpen(false)}
                  className="flex items-center justify-center gap-1.5 border-t border-slate-200 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                >
                  <PanelRight className="h-4 w-4" aria-hidden="true" />
                  Hide settings
                </button>
              </div>
            </aside>
          ) : (
            <PanelRail side="right" label="Show settings" onClick={() => setInspectorOpen(true)} />
          )}

          {!isWide && (navOpen || inspectorOpen) && (
            <button
              type="button"
              aria-label="Close panel"
              className="absolute inset-0 z-10 bg-slate-900/30"
              onClick={() => setDrawer(null)}
            />
          )}
        </div>
      </div>

      {/* ── Form tabs ──────────────────────────────────────────────────── */}
      {!siteContent &&
        (["content", "seo", "settings"] as const).map((tab) => (
          <div
            key={tab}
            id={`panel-${tab}`}
            role="tabpanel"
            aria-labelledby={`tab-${tab}`}
            hidden={activeTab !== tab}
            className="min-h-0 flex-1 overflow-y-auto"
          >
            <div className="mx-auto max-w-3xl p-4 pb-24 sm:p-6 lg:p-8">
              <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="grid grid-cols-1 gap-6 p-5 sm:p-6 md:grid-cols-2">
                  {tab === "content" && (
                    <ContentFields
                      module={module}
                      formData={formData}
                      onChange={handleFieldChange}
                      imagePickerOpen={imagePickerOpen}
                      setImagePickerOpen={setImagePickerOpen}
                      fieldErrors={fieldErrors}
                    />
                  )}
                  {tab === "seo" && <SeoFields formData={formData} onChange={handleFieldChange} fieldErrors={fieldErrors} module={module} />}
                  {tab === "settings" && (
                    <SettingsFields module={module} formData={formData} onChange={handleFieldChange} usesDraft={usesDraft} fieldErrors={fieldErrors} />
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}

      <PatternPickerModal
        isOpen={templateInsertAt !== null}
        onClose={() => setTemplateInsertAt(null)}
        onSelect={(template: PatternTemplate) => {
          handleInsertTemplate(template, templateInsertAt ?? undefined);
          setTemplateInsertAt(null);
          announce(`Template "${template.name}" inserted.`);
        }}
      />

      {isPreviewMode && (
        <PreviewOverlay
          isDirty={isDirty}
          onClose={() => setIsPreviewMode(false)}
          document={formData.builderData}
        />
      )}
    </div>
  );
}

function SaveStatus({
  state,
  isDirty,
  isNew,
  auto,
  untouchedSinceAuto,
  autosaveOn,
}: {
  state: SaveState;
  isDirty: boolean;
  isNew: boolean;
  auto: AutoInfo;
  untouchedSinceAuto: boolean;
  autosaveOn: boolean;
}) {
  let content: React.ReactNode;
  if (auto?.kind === "saving") {
    content = (
      <span className="inline-flex items-center gap-1 text-slate-600">
        <Loader2 className="h-3 w-3 motion-safe:animate-spin" aria-hidden="true" />
        Autosaving draft…
      </span>
    );
  } else if (isDirty && auto?.kind === "failed") {
    content = (
      <span className="inline-flex items-center gap-1 font-medium text-amber-800">
        <AlertCircle className="h-3 w-3" aria-hidden="true" />
        Unsaved changes · autosave paused ({auto.message}); use Save Draft
      </span>
    );
  } else if (state === "saving") {
    content = (
      <span className="inline-flex items-center gap-1 text-slate-600">
        <Loader2 className="h-3 w-3 motion-safe:animate-spin" aria-hidden="true" />
        Saving…
      </span>
    );
  } else if (state === "error") {
    content = (
      <span className="inline-flex items-center gap-1 font-medium text-red-700">
        <AlertCircle className="h-3 w-3" aria-hidden="true" />
        Save failed{isDirty ? " · unsaved changes" : ""}
      </span>
    );
  } else if (isDirty) {
    content = (
      <span className="inline-flex items-center gap-1 font-medium text-amber-800">
        <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden="true" />
        Unsaved changes
        {auto?.kind === "saved" && untouchedSinceAuto && (
          <span className="font-normal text-slate-600">
            {" "}
            (status not saved; everything else autosaved at {formatChurch(new Date(auto.at), { timeStyle: "short" })})
          </span>
        )}
      </span>
    );
  } else if (isNew) {
    content = <span className="text-slate-600">Not saved yet</span>;
  } else {
    content = (
      <span className="inline-flex items-center gap-1 text-emerald-800">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        {auto?.kind === "saved"
          ? `Draft autosaved at ${formatChurch(new Date(auto.at), { timeStyle: "short" })}`
          : "All changes saved"}
      </span>
    );
  }
  if (autosaveOn && !isNew && !(auto?.kind === "saved" && !isDirty)) {
    content = (
      <>
        {content}
        <span className="text-slate-500" title="Changes are saved as a draft automatically a minute after you stop editing. Visitors don't see them until you publish.">
          {" "}· Autosave on
        </span>
      </>
    );
  }
  return (
    <p className="text-xs" aria-live="polite" data-testid="save-status">
      {content}
    </p>
  );
}

function ToolbarIconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-stonehill-accent"
    >
      {children}
    </button>
  );
}

function PanelRail({ side, label, onClick }: { side: "left" | "right"; label: string; onClick: () => void }) {
  const Icon = side === "left" ? PanelLeft : PanelRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`z-20 flex w-10 shrink-0 flex-col items-center gap-2 bg-white py-3 text-slate-600 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-stonehill-accent ${
        side === "left" ? "border-r" : "border-l"
      } border-slate-200`}
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
      <span className="text-[11px] font-medium [writing-mode:vertical-rl]">{side === "left" ? "Structure" : "Settings"}</span>
    </button>
  );
}

function PreviewOverlay({
  isDirty,
  onClose,
  document: doc,
}: {
  isDirty: boolean;
  onClose: () => void;
  document: PageContent["builderData"] | undefined;
}) {
  const [device, setDevice] = React.useState<DevicePreview>("desktop");
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const onCloseRef = React.useRef(onClose);
  React.useLayoutEffect(() => {
    onCloseRef.current = onClose;
  });
  React.useEffect(() => {
    // Focus moves into the dialog and returns to where it was on close.
    const previous = window.document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCloseRef.current();
        return;
      }
      // Keep Tab inside the dialog.
      if (e.key !== "Tab" || !dialogRef.current) return;
      const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>("button, iframe")];
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = window.document.activeElement;
      if (!dialogRef.current.contains(active)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, []);
  const width = DEVICES.find((d) => d.value === device)?.width ?? null;
  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="pb-preview-title" className="fixed inset-0 z-50 flex flex-col bg-slate-800">
      <div className="flex flex-none flex-wrap items-center justify-between gap-3 bg-slate-900 px-4 py-2.5 text-white shadow-md">
        <div className="flex items-center gap-3">
          <Eye className="h-5 w-5 text-slate-300" aria-hidden="true" />
          <div>
            <h2 id="pb-preview-title" className="font-semibold">Preview</h2>
            <p className="text-xs text-slate-300">
              {isDirty
                ? "Showing your unsaved changes. Visitors don't see them until you save and publish."
                : "Showing the last saved version. Hidden sections are left out, as on the site."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div role="radiogroup" aria-label="Preview device" className="inline-flex rounded-md bg-slate-800 p-0.5">
            {DEVICES.map(({ value, label, Icon, width: w }) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={device === value}
                onClick={() => setDevice(value)}
                title={w ? `${label} (${w}px wide)` : label}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded px-3 text-xs font-medium ${
                  device === value ? "bg-white text-slate-900" : "text-slate-200 hover:bg-slate-700"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">{label}</span>
                <span className="sr-only sm:hidden">{label}</span>
              </button>
            ))}
          </div>
          <Button
            ref={closeRef}
            variant="outline"
            size="sm"
            onClick={onClose}
            className="border-slate-600 text-slate-100 hover:bg-slate-800 hover:text-white"
          >
            Back to editing
          </Button>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 justify-center overflow-hidden p-0 sm:p-4">
        {doc ? (
          <PreviewFrame width={width} title="Page preview">
            <PageBuilderRenderer document={doc} />
          </PreviewFrame>
        ) : (
          <div className="p-8 text-center text-slate-200">Nothing to preview yet.</div>
        )}
      </div>
    </div>
  );
}

type FieldChange = <K extends keyof BuilderFormData>(name: K, value: BuilderFormData[K]) => void;

function FieldError({ errors, name }: { errors: Record<string, string[]>; name: string }) {
  const messages = errors[name];
  if (!messages?.length) return null;
  return (
    <p id={`err-${name}`} className="text-xs font-medium text-red-700">
      {messages.join("; ")}
    </p>
  );
}

function Field({
  id,
  label,
  required,
  optional,
  hint,
  wide,
  errors,
  name,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  optional?: boolean;
  hint?: string;
  wide?: boolean;
  errors: Record<string, string[]>;
  name: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`space-y-1.5 ${wide ? "md:col-span-2" : ""}`}>
      <label htmlFor={id} className="block text-sm font-semibold text-slate-900">
        {label}
        {required && <span aria-hidden="true"> *</span>}
        {optional && <span className="font-normal text-slate-500"> (optional)</span>}
      </label>
      {children}
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
      <FieldError errors={errors} name={name} />
    </div>
  );
}

function ContentFields({
  module,
  formData,
  onChange,
  imagePickerOpen,
  setImagePickerOpen,
  fieldErrors,
}: {
  module: "pages" | "ministries";
  formData: BuilderFormData;
  onChange: FieldChange;
  imagePickerOpen: boolean;
  setImagePickerOpen: (open: boolean) => void;
  fieldErrors: Record<string, string[]>;
}) {
  const e = fieldErrors;
  if (module === "ministries") {
    return (
      <>
        <Field id="f-name" name="name" label="Ministry name" required errors={e}>
          <TextInput id="f-name" value={formData.name || ""} onChange={(ev) => onChange("name", ev.target.value)} placeholder="e.g. Youth Ministry" />
        </Field>
        <Field id="f-slug" name="slug" label="URL slug" required errors={e} hint="The last part of the web address, e.g. youth-ministry.">
          <TextInput id="f-slug" value={formData.slug || ""} onChange={(ev) => onChange("slug", ev.target.value)} placeholder="e.g. youth-ministry" />
        </Field>
        <Field id="f-category" name="category" label="Category" required errors={e}>
          <SelectInput id="f-category" value={formData.category || ""} onChange={(ev) => onChange("category", ev.target.value as MinistryCategory)}>
            <option value="">Select a category...</option>
            <option value="children">Children</option>
            <option value="youth">Youth</option>
            <option value="adults">Adults</option>
            <option value="family">Family</option>
            <option value="outreach">Outreach</option>
            <option value="worship">Worship</option>
            <option value="service">Service</option>
            <option value="education">Education</option>
            <option value="health">Health</option>
          </SelectInput>
        </Field>
        <Field id="f-meeting" name="meetingTime" label="Meeting time" errors={e}>
          <TextInput id="f-meeting" value={formData.meetingTime || ""} onChange={(ev) => onChange("meetingTime", ev.target.value)} placeholder="e.g. Saturdays at 10 AM" />
        </Field>
        <Field id="f-short" name="shortDescription" label="Short description" required wide errors={e} hint="1–2 sentences shown on the ministry card.">
          <TextArea id="f-short" value={formData.shortDescription || ""} onChange={(ev) => onChange("shortDescription", ev.target.value)} rows={2} />
        </Field>
        <Field id="f-leader" name="leaderName" label="Leader name" optional errors={e}>
          <TextInput id="f-leader" value={formData.leaderName || ""} onChange={(ev) => onChange("leaderName", ev.target.value)} placeholder="John Doe" />
        </Field>
        <Field id="f-leader-email" name="leaderEmail" label="Leader email" required errors={e}>
          <TextInput id="f-leader-email" type="email" value={formData.leaderEmail || ""} onChange={(ev) => onChange("leaderEmail", ev.target.value)} placeholder="leader@example.com" />
        </Field>
        <Field id="f-cta-label" name="ctaLabel" label="Button label" required errors={e}>
          <TextInput id="f-cta-label" value={formData.ctaLabel || ""} onChange={(ev) => onChange("ctaLabel", ev.target.value)} placeholder="e.g. Get Involved" />
        </Field>
        <Field id="f-cta-href" name="ctaHref" label="Button link" required errors={e}>
          <TextInput id="f-cta-href" value={formData.ctaHref || ""} onChange={(ev) => onChange("ctaHref", ev.target.value)} placeholder="e.g. /contact" />
        </Field>
        <label className="flex items-center gap-2 text-sm font-semibold text-slate-900 md:col-span-2">
          <input
            type="checkbox"
            checked={!!formData.openInNewTab}
            onChange={(ev) => onChange("openInNewTab", ev.target.checked)}
            className="h-4 w-4 rounded-sm border-slate-300 text-stonehill-accent focus:ring-stonehill-accent"
          />
          Open the button link in a new tab
        </label>
        <div className="space-y-1.5 md:col-span-2">
          <label htmlFor="ministry-image-url" className="block text-sm font-semibold text-slate-900">Image <span aria-hidden="true">*</span></label>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <div className="flex h-24 w-36 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
              {formData.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- admin preview of any allowed image address
                <img src={formData.imageUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <ImageIcon className="h-8 w-8 text-slate-400" aria-hidden="true" />
              )}
            </div>
            <div className="flex-1 space-y-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setImagePickerOpen(true)}>
                Choose or upload image
              </Button>
              <p className="text-xs text-slate-500">Pick from Media or upload a new photo; large photos are compressed automatically and the alt text fills in.</p>
              <TextInput
                id="ministry-image-url"
                value={formData.imageUrl || ""}
                onChange={(ev) => onChange("imageUrl", ev.target.value)}
                placeholder="or paste an image address (https://…)"
              />
              <FieldError errors={e} name="imageUrl" />
            </div>
          </div>
          <MediaSelectorDialog
            isOpen={imagePickerOpen}
            onClose={() => setImagePickerOpen(false)}
            onSelect={(url, media) => {
              onChange("imageAlt", altForPickedImage({ previousUrl: formData.imageUrl, previousAlt: formData.imageAlt, pickedUrl: url, media }));
              onChange("imageUrl", url);
            }}
          />
        </div>
        <Field id="f-image-alt" name="imageAlt" label="Image alt text" required wide errors={e} hint="Describe the image for people who can't see it.">
          <TextInput id="f-image-alt" value={formData.imageAlt || ""} onChange={(ev) => onChange("imageAlt", ev.target.value)} placeholder="Describe the image" />
        </Field>
      </>
    );
  }

  return (
    <>
      <Field id="f-title" name="title" label="Page title" required errors={e}>
        <TextInput id="f-title" value={formData.title || ""} onChange={(ev) => onChange("title", ev.target.value)} placeholder="e.g. Our Beliefs" />
      </Field>
      <Field id="f-slug" name="slug" label="URL slug" required errors={e} hint="The web address of the page, e.g. our-beliefs.">
        <TextInput id="f-slug" value={formData.slug || ""} onChange={(ev) => onChange("slug", ev.target.value)} placeholder="e.g. our-beliefs" />
      </Field>
      <div className="md:col-span-2 pt-2 border-t border-slate-100">
        <label className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <input
            type="checkbox"
            checked={!!formData.heroEnabled}
            onChange={(ev) => onChange("heroEnabled", ev.target.checked)}
            className="h-4 w-4 rounded-sm border-slate-300 text-stonehill-accent focus:ring-stonehill-accent"
          />
          Show page hero banner
        </label>
        <p className="text-xs text-slate-500 mt-1 ml-6">
          Adds the dark-navy banner with the Page Title in white, matching pages like <code>/our-beliefs</code> and <code>/about</code>.
        </p>
        {formData.heroEnabled && (
          <div className="mt-3 ml-6 grid grid-cols-1 gap-4">
            <Field id="f-hero-sub" name="heroSubtitle" label="Subtitle (handwritten gold)" errors={e}>
              <TextInput
                id="f-hero-sub"
                value={formData.heroSubtitle || ""}
                onChange={(ev) => onChange("heroSubtitle", ev.target.value)}
                placeholder="e.g. What we believe about God, humanity, and salvation."
              />
            </Field>
            <Field id="f-hero-img" name="heroImageUrl" label="Background image URL" optional errors={e}>
              <TextInput
                id="f-hero-img"
                value={formData.heroImageUrl || ""}
                onChange={(ev) => onChange("heroImageUrl", ev.target.value)}
                placeholder="https://… (a dark overlay is added automatically)"
              />
            </Field>
          </div>
        )}
      </div>

      <div className="md:col-span-2 pt-2 border-t border-slate-100">
        <label className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <input
            type="checkbox"
            checked={!!formData.backLinkEnabled}
            onChange={(ev) => onChange("backLinkEnabled", ev.target.checked)}
            className="h-4 w-4 rounded-sm border-slate-300 text-stonehill-accent focus:ring-stonehill-accent"
          />
          Show a Back link at the top of the page
        </label>
        <p className="text-xs text-slate-500 mt-1 ml-6">
          Adds a small &ldquo;← {formData.backLinkLabel || "Back to Home"}&rdquo; link above the page content, matching pages like <code>/resources</code>.
        </p>
        {formData.backLinkEnabled && (
          <div className="mt-3 ml-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field id="f-back-label" name="backLinkLabel" label="Label" errors={e}>
              <TextInput id="f-back-label" value={formData.backLinkLabel || ""} onChange={(ev) => onChange("backLinkLabel", ev.target.value)} placeholder="Back to Home" />
            </Field>
            <Field id="f-back-href" name="backLinkHref" label="Link URL" errors={e}>
              <TextInput id="f-back-href" value={formData.backLinkHref || ""} onChange={(ev) => onChange("backLinkHref", ev.target.value)} placeholder="/" />
            </Field>
          </div>
        )}
      </div>
    </>
  );
}

function SeoFields({
  formData,
  onChange,
  fieldErrors,
  module,
}: {
  formData: BuilderFormData;
  onChange: FieldChange;
  fieldErrors: Record<string, string[]>;
  module: "pages" | "ministries";
}) {
  const fallbackTitle = (module === "ministries" ? formData.name : formData.title) || "Page title";
  const shownTitle = formData.seoTitle || fallbackTitle;
  const shownDescription = formData.seoDescription || (module === "ministries" ? formData.shortDescription : "") || "";
  const path = module === "ministries" ? `/ministries/${formData.slug || "…"}` : `/${formData.slug || "…"}`;
  return (
    <>
      <Field id="f-seo-title" name="seoTitle" label="SEO title" wide errors={fieldErrors} hint="Shown as the headline in search results and browser tabs. Leave empty to use the title.">
        <TextInput id="f-seo-title" value={formData.seoTitle || ""} onChange={(ev) => onChange("seoTitle", ev.target.value)} placeholder={fallbackTitle} />
        <CharCounter value={formData.seoTitle || ""} limit={70} />
      </Field>
      <Field id="f-seo-desc" name="seoDescription" label="SEO description" wide errors={fieldErrors} hint="One or two sentences shown under the headline in search results.">
        <TextArea id="f-seo-desc" value={formData.seoDescription || ""} onChange={(ev) => onChange("seoDescription", ev.target.value)} rows={3} />
        <CharCounter value={formData.seoDescription || ""} limit={160} />
      </Field>
      <div className="md:col-span-2 space-y-1.5">
        <p className="text-sm font-semibold text-slate-900">Search result preview</p>
        <div className="rounded-lg border border-slate-200 p-4">
          <p className="truncate text-xs text-emerald-800">stonehill church › {path.replace(/^\//, "").replace(/\//g, " › ")}</p>
          <p className="truncate text-lg text-blue-800">{shownTitle}</p>
          <p className="line-clamp-2 text-sm text-slate-700">{shownDescription || "Add a description so search engines don't pick random text from the page."}</p>
        </div>
      </div>
    </>
  );
}

function SettingsFields({
  module,
  formData,
  onChange,
  usesDraft,
  fieldErrors,
}: {
  module: "pages" | "ministries";
  formData: BuilderFormData;
  onChange: FieldChange;
  usesDraft: boolean;
  fieldErrors: Record<string, string[]>;
}) {
  return (
    <>
      {usesDraft ? (
        <div className="md:col-span-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
          This page is live. Use <strong>Save Draft</strong> to keep working without changing it, and <strong>Save &amp; Publish</strong> when it&apos;s ready.
        </div>
      ) : (
        <Field id="f-status" name="status" label="Status" errors={fieldErrors} hint="Published pages are visible to everyone. Save & Publish also sets this.">
          <SelectInput id="f-status" value={formData.status || "draft"} onChange={(ev) => onChange("status", ev.target.value as ContentStatus)}>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </SelectInput>
        </Field>
      )}
      {module === "ministries" ? (
        <>
          <Field id="f-sort" name="sortOrder" label="Sort order" required errors={fieldErrors} hint="Lower numbers are listed first.">
            <TextInput
              id="f-sort"
              type="number"
              value={formData.sortOrder ?? ""}
              onChange={(ev) => onChange("sortOrder", ev.target.value === "" ? 0 : Number(ev.target.value))}
              placeholder="0"
            />
          </Field>
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-900 md:col-span-2">
            <input
              type="checkbox"
              checked={!!formData.featured}
              onChange={(ev) => onChange("featured", ev.target.checked)}
              className="h-4 w-4 rounded-sm border-slate-300 text-stonehill-accent focus:ring-stonehill-accent"
            />
            Mark as featured
          </label>
        </>
      ) : (
        <div className="md:col-span-2 pt-2 border-t border-slate-100">
          <p className="block text-sm font-semibold text-slate-900 mb-1">Page background</p>
          <p className="text-xs text-slate-500 mb-3">
            Fills the entire page behind the hero and builder sections. Section-level backgrounds layer on top.
          </p>
          <BackgroundPanel
            value={formData.pageBackground}
            onChange={(nextStyle) =>
              onChange("pageBackground", Object.keys(nextStyle ?? {}).length > 0 ? nextStyle : undefined)
            }
          />
        </div>
      )}
    </>
  );
}

/**
 * Tiny inline counter that mirrors the SEO-description counter in the generic
 * CmsModuleForm. Goes amber within 10 % of the limit, red when over — so the
 * length cap is visible *before* the server rejects the save with a generic
 * "CMS update data is invalid." message.
 */
function CharCounter({ value, limit }: { value: string; limit: number }) {
  const length = value.length;
  const remaining = limit - length;
  const isOver = length > limit;
  const isWarning = !isOver && length >= limit * 0.9;
  const colorClass = isOver
    ? "text-red-700 font-semibold"
    : isWarning
      ? "text-amber-800 font-semibold"
      : "text-slate-500";
  return (
    <div className={`text-xs mt-1 transition-colors ${colorClass}`}>
      {length} / {limit} characters used
      {" "}
      ({remaining >= 0 ? `${remaining} remaining` : `${Math.abs(remaining)} over limit`})
    </div>
  );
}
