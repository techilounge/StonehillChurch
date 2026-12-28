"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Globe, AlertCircle, Settings, Eye, ImageIcon } from "lucide-react";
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
import { PUBLISHED, type ContentStatus } from "@/types/shared";

type BuilderFormData = Partial<PageContent & Ministry>;
import { PageBuilderProvider, usePageBuilder } from "./PageBuilderContext";
import { BackgroundPanel } from "./BackgroundPanel";
import { BuilderCanvas } from "./BuilderCanvas";
import { BuilderInspector } from "./BuilderInspector";
import { PageBuilderRenderer } from "@/components/shared/page-builder/PageBuilderRenderer";
import { MediaSelectorDialog } from "@/components/admin/media/MediaSelectorDialog";
import { altForPickedImage } from "@/lib/mediaAlt";
import { getUnsafeUrlsInDocument, sanitizeDocumentStyles } from "@/lib/pageBuilderSafety";

import type { SpacingTokens } from "@/types/settings";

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
  const { formData, setFormData } = usePageBuilder();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]>>({});
  const [isPreviewMode, setIsPreviewMode] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [imagePickerOpen, setImagePickerOpen] = React.useState(false);
  // Live custom pages keep their published version until "Save & Publish".
  const usesDraft = module === "pages" && !isNew && !siteContent && !!draftInfo?.isLive;
  const backHref = siteContent?.backHref ?? `/admin/${module === "ministries" ? "ministries" : "pages"}`;

  const handleFieldChange = <K extends keyof BuilderFormData>(name: K, value: BuilderFormData[K]) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent, forceStatus?: ContentStatus) => {
    e.preventDefault();
    setIsSubmitting(true);
    setServerError(null);
    setFieldErrors({});

    const sections = formData.builderData?.sections || [];
    
    // Scan document for unsafe URLs
    const unsafeUrls = getUnsafeUrlsInDocument(sections);
    if (unsafeUrls.length > 0) {
      setServerError(
        `Submission blocked. The following unsafe URLs were detected. Please correct them in the inspector:\n\n` + 
        unsafeUrls.map(err => `• ${err}`).join("\n")
      );
      setIsSubmitting(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    // Sanitize document styles before save
    const sanitizedSections = sanitizeDocumentStyles(sections);

    const payload = { 
      ...formData,
      builderData: {
        ...formData.builderData,
        sections: sanitizedSections
      }
    };
    
    if (forceStatus) {
      payload.status = forceStatus;
    }

    const routePath = module === "ministries" ? "ministries" : "pages";

    if (siteContent || (usesDraft && forceStatus === "draft")) {
      try {
        const response = siteContent
          ? await saveSitePageDraftAction(siteContent.pageId, { builderData: payload.builderData })
          : await saveCustomPageDraftAction(initialData!.id!, payload);
        if (!response.ok) {
          setServerError(response.error.message);
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else if (siteContent) {
          router.push(siteContent.backHref);
          router.refresh();
        } else {
          setNotice("Draft saved. The live page has not changed.");
          router.refresh();
        }
      } catch (err) {
        setServerError((err instanceof Error && err.message) || "An unexpected error occurred.");
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    try {
      const response = isNew
        ? await createDocumentAction(module, payload)
        : await updateDocumentAction(module, initialData!.id!, payload);

      if (response.ok) {
        router.push(`/admin/${routePath}`);
        router.refresh();
      } else {
        setServerError(response.error.message || `Failed to save ${module === "ministries" ? "ministry" : "page"}.`);
        if (response.error.fieldErrors) {
          setFieldErrors(response.error.fieldErrors);
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (err) {
      setServerError((err instanceof Error && err.message) || "An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] bg-slate-50 -m-6 sm:-m-8">
      {/* Top Action Bar */}
      <header className="flex-none h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm" onClick={() => router.push(backHref)} className="shrink-0">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div className="h-4 w-px bg-slate-200 hidden sm:block" />
          <h1 className="text-lg font-bold text-slate-900 hidden sm:block">
            {siteContent
              ? `${siteContent.title}: page content`
              : isNew
              ? (module === "ministries" ? "New Ministry" : "New Page") 
              : (module === "ministries" ? formData.name : formData.title) || "Untitled"}
          </h1>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <Button type="button" variant="outline" size="sm" onClick={() => setIsPreviewMode(true)}>
            <Eye className="h-4 w-4 mr-2" />
            <span className="hidden sm:inline">Preview</span>
          </Button>
          {usesDraft && draftInfo?.hasDraft && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isSubmitting}
              onClick={async () => {
                if (!window.confirm("Discard the unpublished changes? The editor goes back to the live page.")) return;
                setIsSubmitting(true);
                const res = await discardCustomPageDraftAction(initialData!.id!);
                setIsSubmitting(false);
                if (res.ok) window.location.reload();
                else setServerError(res.error.message);
              }}
            >
              <span className="hidden sm:inline">Discard changes</span>
            </Button>
          )}
          {usesDraft && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSubmitting}
              onClick={async (e) => {
                await handleSubmit(e, "draft");
                const res = await createPagePreviewLinkAction(initialData!.id!);
                if (res.ok) setPreviewUrl(`${window.location.origin}${res.data.path}`);
                else setServerError(res.error.message);
              }}
            >
              <span className="hidden sm:inline">Preview link</span>
            </Button>
          )}
          <Button 
            type="button" 
            variant="outline" 
            size="sm"
            disabled={isSubmitting}
            onClick={(e) => handleSubmit(e, "draft")}
          >
            <Save className="h-4 w-4 mr-2" />
            <span className="hidden sm:inline">{siteContent ? "Save to draft" : "Save Draft"}</span>
          </Button>
          {canPublish && !siteContent && (
            <Button 
              type="button" 
              variant="primary" 
              size="sm"
              disabled={isSubmitting}
              onClick={(e) => handleSubmit(e, PUBLISHED)}
            >
              <Globe className="h-4 w-4 mr-2" />
              {isNew ? "Publish" : "Save & Publish"}
            </Button>
          )}
        </div>
      </header>

      {(notice || previewUrl || (usesDraft && draftInfo?.hasDraft)) && (
        <div role="status" className="m-4 space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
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
        </div>
      )}
      {serverError && (
        <div className="m-4 flex items-start gap-2 p-4 bg-red-50 text-red-700 rounded-lg text-sm border border-red-200">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <div className="whitespace-pre-line">{serverError}</div>
            {Object.keys(fieldErrors).length > 0 && (
              <ul className="mt-1 list-disc list-inside space-y-0.5 text-red-700/90">
                {Object.entries(fieldErrors).map(([field, messages]) => (
                  <li key={field}>
                    <span className="font-semibold">{field}</span>: {messages.join("; ")}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">
        {/* Center Canvas Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-4xl mx-auto space-y-8 pb-32">
            
            {/* Metadata Panel */}
            {!siteContent && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
                <Settings className="h-4 w-4 text-slate-500" />
                <h2 className="font-semibold text-slate-900 text-sm">
                  {module === "ministries" ? "Ministry Settings" : "Page Settings"}
                </h2>
              </div>
              <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                {module === "ministries" ? (
                  <>
                    <div className="space-y-1.5">
                      <label className="block text-sm font-semibold text-slate-900">Ministry Name *</label>
                      <TextInput 
                        value={formData.name || ""} 
                        onChange={(e) => handleFieldChange("name", e.target.value)} 
                        placeholder="e.g. Youth Ministry"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-sm font-semibold text-slate-900">URL Slug *</label>
                      <TextInput 
                        value={formData.slug || ""} 
                        onChange={(e) => handleFieldChange("slug", e.target.value)} 
                        placeholder="e.g. youth-ministry"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-sm font-semibold text-slate-900">Category *</label>
                      <SelectInput 
                        value={formData.category || ""} 
                        onChange={(e) => handleFieldChange("category", e.target.value as MinistryCategory)}
                      >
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
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-sm font-semibold text-slate-900">Status</label>
                      <SelectInput 
                        value={formData.status || "draft"} 
                        onChange={(e) => handleFieldChange("status", e.target.value as ContentStatus)}
                      >
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                        <option value="archived">Archived</option>
                      </SelectInput>
                    </div>
                    <div className="space-y-1.5 md:col-span-2">
                      <label className="block text-sm font-semibold text-slate-900">Short Description *</label>
                      <TextArea
                        value={formData.shortDescription || ""}
                        onChange={(e) => handleFieldChange("shortDescription", e.target.value)}
                        rows={2}
                        placeholder="1-2 sentences shown on the card."
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-sm font-semibold text-slate-900">Leader Name <span className="font-normal text-slate-500">(optional)</span></label>
                      <TextInput 
                        value={formData.leaderName || ""} 
                        onChange={(e) => handleFieldChange("leaderName", e.target.value)} 
                        placeholder="John Doe"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-sm font-semibold text-slate-900">Leader Email *</label>
                      <TextInput 
                        value={formData.leaderEmail || ""} 
                        type="email"
                        onChange={(e) => handleFieldChange("leaderEmail", e.target.value)} 
                        placeholder="leader@example.com"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-sm font-semibold text-slate-900">Meeting Time</label>
                      <TextInput 
                        value={formData.meetingTime || ""} 
                        onChange={(e) => handleFieldChange("meetingTime", e.target.value)} 
                        placeholder="e.g. Saturdays at 10 AM"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-sm font-semibold text-slate-900">Sort Order *</label>
                      <TextInput 
                        value={formData.sortOrder ?? ""} 
                        type="number"
                        onChange={(e) => handleFieldChange("sortOrder", e.target.value === "" ? 0 : Number(e.target.value))} 
                        placeholder="0"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-sm font-semibold text-slate-900">Button Label *</label>
                      <TextInput 
                        value={formData.ctaLabel || ""} 
                        onChange={(e) => handleFieldChange("ctaLabel", e.target.value)} 
                        placeholder="e.g. Get Involved"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-sm font-semibold text-slate-900">Button URL *</label>
                      <TextInput 
                        value={formData.ctaHref || ""} 
                        onChange={(e) => handleFieldChange("ctaHref", e.target.value)} 
                        placeholder="e.g. /contact"
                      />
                    </div>
                    <div className="space-y-1.5 md:col-span-2">
                      <label htmlFor="ministry-image-url" className="block text-sm font-semibold text-slate-900">Image *</label>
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
                            onChange={(e) => handleFieldChange("imageUrl", e.target.value)}
                            placeholder="or paste an image address (https://…)"
                          />
                        </div>
                      </div>
                      <MediaSelectorDialog
                        isOpen={imagePickerOpen}
                        onClose={() => setImagePickerOpen(false)}
                        onSelect={(url, media) => {
                          handleFieldChange("imageAlt", altForPickedImage({ previousUrl: formData.imageUrl, previousAlt: formData.imageAlt, pickedUrl: url, media }));
                          handleFieldChange("imageUrl", url);
                        }}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-sm font-semibold text-slate-900">Image Alt Text *</label>
                      <TextInput 
                        value={formData.imageAlt || ""} 
                        onChange={(e) => handleFieldChange("imageAlt", e.target.value)} 
                        placeholder="Describe the image"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-sm font-semibold text-slate-900">SEO Title</label>
                      <TextInput 
                        value={formData.seoTitle || ""} 
                        onChange={(e) => handleFieldChange("seoTitle", e.target.value)} 
                      />
                      <CharCounter value={formData.seoTitle || ""} limit={70} />
                    </div>
                    <div className="space-y-1.5 md:col-span-2">
                      <label className="block text-sm font-semibold text-slate-900">SEO Description</label>
                      <TextArea 
                        value={formData.seoDescription || ""} 
                        onChange={(e) => handleFieldChange("seoDescription", e.target.value)} 
                        rows={2}
                      />
                      <CharCounter value={formData.seoDescription || ""} limit={160} />
                    </div>
                    <div className="md:col-span-2 pt-2 border-t border-slate-100 flex gap-6">
                      <label className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <input
                          type="checkbox"
                          checked={!!formData.openInNewTab}
                          onChange={(e) => handleFieldChange("openInNewTab", e.target.checked)}
                          className="h-4 w-4 rounded-sm border-slate-300 text-stonehill-accent focus:ring-stonehill-accent"
                        />
                        Open CTA in New Tab
                      </label>
                      <label className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <input
                          type="checkbox"
                          checked={!!formData.featured}
                          onChange={(e) => handleFieldChange("featured", e.target.checked)}
                          className="h-4 w-4 rounded-sm border-slate-300 text-stonehill-accent focus:ring-stonehill-accent"
                        />
                        Mark as Featured
                      </label>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="space-y-1.5">
                      <label className="block text-sm font-semibold text-slate-900">Page Title *</label>
                      <TextInput 
                        value={formData.title || ""} 
                        onChange={(e) => handleFieldChange("title", e.target.value)} 
                        placeholder="e.g. Our Beliefs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-sm font-semibold text-slate-900">URL Slug *</label>
                      <TextInput 
                        value={formData.slug || ""} 
                        onChange={(e) => handleFieldChange("slug", e.target.value)} 
                        placeholder="e.g. our-beliefs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-sm font-semibold text-slate-900">SEO Title</label>
                      <TextInput
                        value={formData.seoTitle || ""}
                        onChange={(e) => handleFieldChange("seoTitle", e.target.value)}
                      />
                      <CharCounter value={formData.seoTitle || ""} limit={70} />
                    </div>
                    {!usesDraft && (
                    <div className="space-y-1.5">
                      <label className="block text-sm font-semibold text-slate-900">Status</label>
                      <SelectInput 
                        value={formData.status || "draft"} 
                        onChange={(e) => handleFieldChange("status", e.target.value as ContentStatus)}
                      >
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                        <option value="archived">Archived</option>
                      </SelectInput>
                    </div>
                    )}
                    <div className="space-y-1.5 md:col-span-2">
                      <label className="block text-sm font-semibold text-slate-900">SEO Description</label>
                      <TextArea
                        value={formData.seoDescription || ""}
                        onChange={(e) => handleFieldChange("seoDescription", e.target.value)}
                        rows={2}
                      />
                      <CharCounter value={formData.seoDescription || ""} limit={160} />
                    </div>
                    <div className="md:col-span-2 pt-2 border-t border-slate-100">
                      <label className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <input
                          type="checkbox"
                          checked={!!formData.heroEnabled}
                          onChange={(e) => handleFieldChange("heroEnabled", e.target.checked)}
                          className="h-4 w-4 rounded-sm border-slate-300 text-stonehill-accent focus:ring-stonehill-accent"
                        />
                        Show page hero banner
                      </label>
                      <p className="text-xs text-slate-500 mt-1 ml-6">
                        Adds the dark-navy banner with the Page Title in white, matching pages like <code>/our-beliefs</code> and <code>/about</code>.
                      </p>
                      {formData.heroEnabled && (
                        <div className="mt-3 ml-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-1.5 md:col-span-2">
                            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Subtitle (handwritten gold)</label>
                            <TextInput
                              value={formData.heroSubtitle || ""}
                              onChange={(e) => handleFieldChange("heroSubtitle", e.target.value)}
                              placeholder="e.g. What we believe about God, humanity, and salvation."
                            />
                          </div>
                          <div className="space-y-1.5 md:col-span-2">
                            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Background image URL (optional)</label>
                            <TextInput
                              value={formData.heroImageUrl || ""}
                              onChange={(e) => handleFieldChange("heroImageUrl", e.target.value)}
                              placeholder="https://… (a dark overlay is added automatically)"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="md:col-span-2 pt-2 border-t border-slate-100">
                      <label className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <input
                          type="checkbox"
                          checked={!!formData.backLinkEnabled}
                          onChange={(e) => handleFieldChange("backLinkEnabled", e.target.checked)}
                          className="h-4 w-4 rounded-sm border-slate-300 text-stonehill-accent focus:ring-stonehill-accent"
                        />
                        Show a Back link at the top of the page
                      </label>
                      <p className="text-xs text-slate-500 mt-1 ml-6">
                        Adds a small &ldquo;← {formData.backLinkLabel || "Back to Home"}&rdquo; link above the page content, matching pages like <code>/resources</code>.
                      </p>
                      {formData.backLinkEnabled && (
                        <div className="mt-3 ml-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Label</label>
                            <TextInput
                              value={formData.backLinkLabel || ""}
                              onChange={(e) => handleFieldChange("backLinkLabel", e.target.value)}
                              placeholder="Back to Home"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">Link URL</label>
                            <TextInput
                              value={formData.backLinkHref || ""}
                              onChange={(e) => handleFieldChange("backLinkHref", e.target.value)}
                              placeholder="/"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="md:col-span-2 pt-2 border-t border-slate-100">
                      <label className="block text-sm font-semibold text-slate-900 mb-1">Page background</label>
                      <p className="text-xs text-slate-500 mb-3">
                        Fills the entire page behind the hero and builder sections. Section-level backgrounds layer on top.
                      </p>
                      <BackgroundPanel
                        value={formData.pageBackground}
                        onChange={(nextStyle) =>
                          handleFieldChange("pageBackground", Object.keys(nextStyle ?? {}).length > 0 ? nextStyle : undefined)
                        }
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
            )}

            {/* Builder Canvas Component */}
            <BuilderCanvas />

          </div>
        </div>

        {/* Right Inspector Panel */}
        <BuilderInspector />
      </div>

      {/* Full-screen Preview Overlay */}
      {isPreviewMode && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col overflow-hidden">
          <div className="flex-none h-16 bg-slate-900 text-white px-6 flex items-center justify-between shadow-md">
            <div className="flex items-center gap-2">
              <Eye className="h-5 w-5 text-slate-300" />
              <h2 className="font-semibold">Preview Mode</h2>
            </div>
            <Button variant="outline" size="sm" onClick={() => setIsPreviewMode(false)} className="border-slate-600 text-slate-200 hover:bg-slate-800 hover:text-white">
              Close Preview
            </Button>
          </div>
          <div className="flex-1 overflow-y-auto">
            {formData.builderData ? (
              <PageBuilderRenderer document={formData.builderData} />
            ) : (
              <div className="p-8 text-center text-slate-500">No builder data to preview.</div>
            )}
          </div>
        </div>
      )}
    </div>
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
    ? "text-red-600 font-semibold"
    : isWarning
      ? "text-amber-600 font-semibold"
      : "text-slate-500";
  return (
    <div className={`text-xs mt-1 transition-colors ${colorClass}`}>
      {length} / {limit} characters used
      {" "}
      ({remaining >= 0 ? `${remaining} remaining` : `${Math.abs(remaining)} over limit`})
    </div>
  );
}
