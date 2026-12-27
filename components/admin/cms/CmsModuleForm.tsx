"use client";

import * as React from "react";
import { errorMessage } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Globe, AlertCircle, Image as ImageIcon, Upload, Loader2, EyeOff, ExternalLink } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { InfoIcon } from "@/components/admin/shared/InfoIcon";
import { RecurrenceEditor } from "@/components/admin/cms/RecurrenceEditor";
import { TextInput } from "@/components/forms/TextInput";
import { TextArea } from "@/components/forms/TextArea";
import { SelectInput } from "@/components/forms/SelectInput";
import { CheckboxField } from "@/components/forms/CheckboxField";
import { CMS_CONFIG } from "./CmsConfig";
import type { CmsModule, CmsDocument } from "@/lib/data/adminCms";
import { createDocumentAction, updateDocumentAction, unpublishDocumentAction } from "@/app/admin/cms/actions";
import { ConfirmDialog } from "@/components/admin/shared/ConfirmDialog";
import {
  churchLocalToIso,
  isoToChurchDateInput,
  isoToChurchDatetimeLocal,
} from "@/lib/churchTime";
import { MediaSelectorDialog } from "../media/MediaSelectorDialog";
import { altForPickedImage } from "@/lib/mediaAlt";
import Image from "next/image";
import { PUBLISHED } from "@/types/shared";
import { FocalPointPicker } from "@/components/admin/shared/FocalPointPicker";
import { normalizeAnnouncement, slugifyAnnouncementTitle } from "@/lib/announcements";

interface CmsModuleFormProps {
  module: Exclude<CmsModule, "siteSettings">;
  initialData: CmsDocument | null;
  canPublish: boolean;
  /**
   * Per-field option overrides, keyed by field name. Used for select fields
   * whose options are populated from another collection at request time
   * (e.g. the leaders "category" dropdown sourced from leaderCategories).
   */
  dynamicOptions?: Record<string, { label: string; value: string }[]>;
}

// Form values are untyped: the fields come from CmsConfig. These read one
// value in the shape its input needs.
function asText(value: unknown): string {
  if (typeof value === "string") return value;
  return typeof value === "number" ? String(value) : "";
}

function asNumber(value: unknown): number | undefined {
  return typeof value === "number" ? value : undefined;
}

export function CmsModuleForm({ module, initialData, canPublish, dynamicOptions }: CmsModuleFormProps) {
  const router = useRouter();
  const config = CMS_CONFIG[module];
  const isNew = !initialData;
  const slugManuallyEdited = React.useRef(!isNew);

  const [formData, setFormData] = React.useState<Record<string, unknown>>(() => {
    if (initialData) {
      if (module === "announcements") {
        const normalized = normalizeAnnouncement(initialData);
        return {
          ...normalized,
          endAction: normalized.endAction ?? "none",
          seoTitle: typeof normalized.seoTitle === "string" ? normalized.seoTitle : "",
          seoDescription:
            typeof normalized.seoDescription === "string" ? normalized.seoDescription : "",
        };
      }
      if (module === "events") {
        // Events saved before time modes existed are timed.
        return {
          ...initialData,
          timeMode: initialData.timeMode ?? "timed",
          endAction: initialData.endAction ?? "none",
        };
      }
      return initialData;
    }
    // Seed the new-doc form with the per-field defaults declared in
    // CmsConfig. This is how a new popup lands pre-configured with sane
    // animation/backdrop/size values that the user can still override.
    const seeded: Record<string, unknown> = {};
    for (const field of config.fields) {
      if (field.defaultValue !== undefined) {
        seeded[field.name] = field.defaultValue;
      }
    }
    return seeded;
  });
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]>>({});
  const [pendingAction, setPendingAction] = React.useState<"publish" | "unpublish" | null>(null);

  // Status lifecycle (draft / published / archived). Modules without one
  // (leaders, categories) just "Save Changes".
  const hasStatus = formData.status !== undefined || isNew;
  const currentStatus: string = isNew ? "draft" : String(initialData?.status ?? "draft");
  const isPublished = currentStatus === PUBLISHED;
  const publicPath =
    module === "events" || module === "announcements"
      ? `/${module}/${String(initialData?.slug ?? "")}`
      : null;

  // Events: all-day and time-to-be-announced events only have a date.
  const isUntimedEvent =
    module === "events" && (formData.timeMode === "allDay" || formData.timeMode === "tba");
  
  // Media Selector State
  const [mediaSelectorOpen, setMediaSelectorOpen] = React.useState(false);
  const [activeMediaField, setActiveMediaField] = React.useState<string | null>(null);

  // Per-field video upload state. Keyed by field name so multiple
  // videoUpload fields on a form don't share a single spinner.
  const [videoUploadingField, setVideoUploadingField] = React.useState<string | null>(null);
  const [videoUploadError, setVideoUploadError] = React.useState<Record<string, string | null>>({});

  const routePath = module.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());

  const handleFieldChange = (name: string, value: unknown) => {
    if (module === "announcements" && isNew && name === "slug") {
      slugManuallyEdited.current = true;
    }

    setFormData((prev) => {
      const next = { ...prev, [name]: value };
      // Switching an event to all-day / TBA keeps only the dates.
      if (module === "events" && name === "timeMode" && (value === "allDay" || value === "tba")) {
        for (const key of ["startDateTime", "endDateTime"]) {
          if (typeof next[key] === "string") next[key] = churchLocalToIso(isoToChurchDateInput(next[key]));
        }
        if (value === "tba") next.endDateTime = null;
      }
      if (
        module === "announcements" &&
        isNew &&
        name === "title" &&
        !slugManuallyEdited.current
      ) {
        next.slug = slugifyAnnouncementTitle(value);
      }
      return next;
    });
    // Clear error for this field
    if (fieldErrors[name]) {
      const newErrors = { ...fieldErrors };
      delete newErrors[name];
      setFieldErrors(newErrors);
    }
  };

  const renderFieldError = (fieldName: string) => {
    const errorMessages = fieldErrors[fieldName];
    if (!errorMessages || errorMessages.length === 0) return null;
    return (
      <div id={`field-error-${fieldName}`} className="flex items-center gap-1.5 mt-1.5 text-xs text-red-600 font-medium">
        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
        <span>{errorMessages.join(", ")}</span>
      </div>
    );
  };

  const handleSubmit = async (e: React.FormEvent, forceStatus?: string) => {
    e.preventDefault();
    setIsSubmitting(true);
    setServerError(null);
    setFieldErrors({});

    const payload = { ...formData };
    if (forceStatus) {
      payload.status = forceStatus;
    }

    for (const field of config.fields) {
      if (payload[field.name] === undefined || payload[field.name] === null) {
        if (field.type === "boolean") {
          payload[field.name] = false;
        } else {
          payload[field.name] = null;
        }
      }
    }

    try {
      const response = isNew
        ? await createDocumentAction(module, payload)
        : await updateDocumentAction(module, initialData.id, payload);

      if (response.ok) {
        router.push(`/admin/${routePath}`);
        router.refresh();
      } else {
        console.log("CMS SAVE RESPONSE ERROR:", JSON.stringify(response.error, null, 2));
        const labelled = Object.keys(response.error.fieldErrors ?? {}).map(
          (name) => config.fields.find((field) => field.name === name)?.label ?? name,
        );
        setServerError(
          labelled.length > 0
            ? `Please fix: ${labelled.join(", ")}.`
            : response.error.message || "Failed to save document.",
        );
        if (response.error.fieldErrors) {
          setFieldErrors(response.error.fieldErrors);
          
          // Smooth scroll to the first invalid field
          const firstErrField = config.fields.find((f) => response.error.fieldErrors?.[f.name]);
          if (firstErrField) {
            setTimeout(() => {
              const container = document.getElementById(`field-container-${firstErrField.name}`);
              if (container) {
                container.scrollIntoView({ behavior: "smooth", block: "center" });
              }
            }, 50);
          }
        }
      }
    } catch (err) {
      setServerError(errorMessage(err, "An unexpected error occurred."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUnpublish = async () => {
    if (!initialData) return;
    setIsSubmitting(true);
    setServerError(null);
    try {
      const response = await unpublishDocumentAction(module, initialData.id);
      if (response.ok) {
        router.push(`/admin/${routePath}`);
        router.refresh();
      } else {
        setServerError(response.error.message || "Could not unpublish.");
      }
    } catch (err) {
      setServerError(errorMessage(err, "An unexpected error occurred."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const openMediaSelector = (fieldName: string) => {
    setActiveMediaField(fieldName);
    setMediaSelectorOpen(true);
  };

  const handleVideoUpload = async (fieldName: string, file: File) => {
    setVideoUploadingField(fieldName);
    setVideoUploadError((prev) => ({ ...prev, [fieldName]: null }));

    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/media/video", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        const message = json?.error?.message || "Video upload failed.";
        setVideoUploadError((prev) => ({ ...prev, [fieldName]: message }));
        return;
      }
      handleFieldChange(fieldName, json.data.url);
    } catch (err) {
      setVideoUploadError((prev) => ({
        ...prev,
        [fieldName]: err instanceof Error ? err.message : "Video upload failed.",
      }));
    } finally {
      setVideoUploadingField(null);
    }
  };

  const isImageUrl = (url: string) => {
    return /\.(jpeg|jpg|gif|png|webp|avif|svg)(\?.*)?$/i.test(url);
  };

  return (
    <div className="flex min-w-0 max-w-4xl flex-col gap-6 pb-12">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
        <Button variant="outline" size="sm" onClick={() => router.push(`/admin/${routePath}`)} className="shrink-0">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isNew ? `New ${config.singular}` : `Edit ${config.singular}`}
          </h1>
          <p className="text-sm text-slate-500">
            {config.description}
          </p>
        </div>
      </div>

      {serverError && (
        <div className="flex items-center gap-2 p-4 bg-red-50 text-red-700 rounded-lg text-sm border border-red-200">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <p>{serverError}</p>
        </div>
      )}

      {hasStatus && (
        <div
          className={`flex flex-col gap-2 rounded-lg border p-4 text-sm sm:flex-row sm:items-center sm:justify-between ${
            isPublished ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-200 bg-amber-50 text-amber-900"
          }`}
          role="status"
        >
          <p>
            <span className="font-semibold">Status: {isPublished ? "Published" : currentStatus === "archived" ? "Archived" : currentStatus === "trashed" ? "In Trash" : "Draft"}</span>
            {" — "}
            {isPublished
              ? "visible on the website. Saving keeps it published."
              : "not visible on the website until you publish it."}
            {!canPublish && !isPublished && " An admin needs to publish it."}
          </p>
          {isPublished && publicPath && (
            <a
              href={publicPath}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold underline"
            >
              View on website <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      )}

      <form className="bg-white border border-slate-200 shadow-xs rounded-xl" onSubmit={(e) => handleSubmit(e)}>
        <div className="flex flex-col gap-6 p-4 sm:p-8">
          {config.fields.map((field, fieldIndex) => {
            if (field.showWhen && !field.showWhen(formData)) return null;
            const errorMessages = fieldErrors[field.name];
            const hasError = !!errorMessages && errorMessages.length > 0;
            const value = formData[field.name];
            const fieldInputId = `cms-${module}-${field.name}`;
            const fieldDescriptionId = field.description
              ? `field-description-${field.name}`
              : undefined;
            const fieldErrorId = hasError ? `field-error-${field.name}` : undefined;
            const describedBy = [fieldDescriptionId, fieldErrorId].filter(Boolean).join(" ") || undefined;

            const showSectionHeading =
              field.section && config.fields[fieldIndex - 1]?.section !== field.section;

            return (
              <React.Fragment key={field.name}>
                {showSectionHeading && (
                  <div
                    className={`border-b border-slate-200 pb-2 ${fieldIndex === 0 ? "" : "pt-3"}`}
                  >
                    <h2 className="font-display text-xl text-stonehill-primary">
                      {field.section}
                    </h2>
                  </div>
                )}
              <div id={`field-container-${field.name}`} className="flex min-w-0 flex-col gap-1.5">
                <label htmlFor={fieldInputId} className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1">
                    {field.name === "startDateTime" && isUntimedEvent
                      ? "Date"
                      : field.name === "endDateTime" && isUntimedEvent
                        ? "Last Day (optional, for multi-day events)"
                        : field.label}
                    {field.required && <span className="text-red-500" aria-hidden="true">*</span>}
                    {field.required && <span className="sr-only">(required)</span>}
                  </span>
                  {(field.popover || field.tooltip) && (
                    <InfoIcon
                      {...(field.popover
                        ? { popover: field.popover, width: 320 }
                        : { tooltip: field.tooltip })}
                      ariaLabel={`Help for ${field.label}`}
                    />
                  )}
                </label>
                {field.description && (
                  <p id={fieldDescriptionId} className="text-xs text-slate-900/60 mb-1">{field.description}</p>
                )}

                {field.type === "text" || field.type === "slug" || field.type === "url" || field.type === "email" ? (
                  <>
                    <TextInput
                      id={fieldInputId}
                      type={field.type === "email" ? "email" : field.type === "url" ? "url" : "text"}
                      value={asText(value)}
                      onChange={(e) => handleFieldChange(field.name, e.target.value)}
                      placeholder={field.placeholder}
                      required={field.required}
                      hasError={hasError}
                      aria-describedby={describedBy}
                      aria-invalid={hasError}
                      maxLength={field.type === "slug" ? 120 : field.name === "seoTitle" ? 70 : undefined}
                    />
                    {renderFieldError(field.name)}
                  </>
                ) : field.type === "textarea" || field.type === "richText" ? (
                  <>
                    <TextArea
                      id={fieldInputId}
                      value={asText(value)}
                      onChange={(e) => handleFieldChange(field.name, e.target.value)}
                      placeholder={field.placeholder}
                      required={field.required}
                      hasError={hasError}
                      rows={field.type === "richText" ? 10 : 4}
                      aria-describedby={describedBy}
                      aria-invalid={hasError}
                      maxLength={field.name === "summary" ? 300 : field.name === "seoDescription" ? 160 : undefined}
                    />
                    {field.name === "seoDescription" && (() => {
                      const text = asText(value);
                      const length = text.length;
                      const limit = 160;
                      const remaining = limit - length;
                      const isOver = length > limit;
                      const isWarning = length >= limit * 0.9 && length <= limit;
                      
                      let colorClass = "text-slate-500";
                      if (isOver) {
                        colorClass = "text-red-600 font-semibold";
                      } else if (isWarning) {
                        colorClass = "text-amber-600 font-semibold";
                      }
                      
                      return (
                        <div className={`text-xs mt-1 transition-colors ${colorClass}`}>
                          {length} / {limit} characters used ({remaining >= 0 ? `${remaining} remaining` : `${Math.abs(remaining)} over limit`})
                        </div>
                      );
                    })()}
                    {renderFieldError(field.name)}
                  </>
                ) : field.type === "number" ? (
                  <>
                    <TextInput
                      id={fieldInputId}
                      type="number"
                      value={typeof value === "number" ? value : asText(value)}
                      onChange={(e) => handleFieldChange(field.name, e.target.value === "" ? null : Number(e.target.value))}
                      required={field.required}
                      hasError={hasError}
                      aria-describedby={describedBy}
                      aria-invalid={hasError}
                    />
                    {renderFieldError(field.name)}
                  </>
                ) : field.type === "boolean" ? (
                  <>
                    <CheckboxField
                      id={fieldInputId}
                      checked={!!value}
                      onChange={(e) => handleFieldChange(field.name, e.target.checked)}
                      label={field.label}
                      hasError={hasError}
                      aria-describedby={describedBy}
                    />
                    {renderFieldError(field.name)}
                  </>
                ) : field.type === "select" ? (
                  <>
                    <SelectInput
                      id={fieldInputId}
                      value={asText(value)}
                      onChange={(e) => handleFieldChange(field.name, e.target.value)}
                      required={field.required}
                      hasError={hasError}
                      aria-describedby={describedBy}
                      aria-invalid={hasError}
                    >
                      <option value="">Select an option...</option>
                      {(dynamicOptions?.[field.name] && dynamicOptions[field.name].length > 0
                        ? dynamicOptions[field.name]
                        : field.options ?? []
                      ).map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </SelectInput>
                    {renderFieldError(field.name)}
                  </>
                ) : field.type === "date" || field.type === "datetime" ? (
                  <>
                    <TextInput
                      id={fieldInputId}
                      type={field.type === "date" || isUntimedEvent ? "date" : "datetime-local"}
                      value={
                        value
                          ? field.type === "date" || isUntimedEvent
                            ? isoToChurchDateInput(asText(value))
                            : isoToChurchDatetimeLocal(asText(value))
                          : ""
                      }
                      onChange={(e) => {
                        // Dates and times are entered in church time (Central),
                        // whatever time zone the editor's computer is in; a date
                        // alone means midnight at the start of that day.
                        const raw = e.target.value;
                        handleFieldChange(field.name, raw ? churchLocalToIso(raw) : null);
                      }}
                      required={field.required}
                      hasError={hasError}
                      aria-describedby={describedBy}
                      aria-invalid={hasError}
                    />
                    {renderFieldError(field.name)}
                  </>
                ) : field.type === "recurrence" ? (
                  <>
                    <RecurrenceEditor
                      value={typeof value === "string" ? value : null}
                      onChange={(rule) => handleFieldChange(field.name, rule)}
                      startDateTime={
                        typeof formData.startDateTime === "string"
                          ? formData.startDateTime
                          : null
                      }
                      endDateTime={
                        typeof formData.endDateTime === "string"
                          ? formData.endDateTime
                          : null
                      }
                      startTime={
                        typeof formData.recurrenceStartTime === "string"
                          ? formData.recurrenceStartTime
                          : null
                      }
                      endTime={
                        typeof formData.recurrenceEndTime === "string"
                          ? formData.recurrenceEndTime
                          : null
                      }
                      onStartTimeChange={(t) =>
                        handleFieldChange("recurrenceStartTime", t)
                      }
                      onEndTimeChange={(t) => handleFieldChange("recurrenceEndTime", t)}
                    />
                    {renderFieldError(field.name)}
                  </>
                ) : field.type === "videoUpload" ? (
                  <div className="flex flex-col gap-2">
                    <TextInput
                      id={fieldInputId}
                      type="url"
                      value={asText(value)}
                      onChange={(e) => handleFieldChange(field.name, e.target.value)}
                      placeholder="https://youtu.be/... or https://vimeo.com/..."
                      required={field.required}
                      hasError={hasError}
                      aria-describedby={describedBy}
                      aria-invalid={hasError}
                    />
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-2 cursor-pointer rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition">
                        {videoUploadingField === field.name ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            Uploading…
                          </>
                        ) : (
                          <>
                            <Upload className="h-4 w-4" aria-hidden="true" />
                            Upload MP4
                          </>
                        )}
                        <input
                          type="file"
                          accept="video/mp4"
                          className="hidden"
                          disabled={videoUploadingField === field.name}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            if (file) handleVideoUpload(field.name, file);
                          }}
                        />
                      </label>
                      <span className="text-xs text-slate-500">
                        MP4 only, 25 MB max. Server stores under <code>media/videos/</code>.
                      </span>
                    </div>
                    {videoUploadError[field.name] && (
                      <span className="text-xs text-red-600 font-medium">
                        {videoUploadError[field.name]}
                      </span>
                    )}
                    {hasError && renderFieldError(field.name)}
                  </div>
                ) : field.type === "media" ? (
                  <div className="flex flex-col gap-3">
                    {value ? (
                      <>
                        <div className="relative w-full max-w-sm aspect-video rounded-lg overflow-hidden border border-slate-200 bg-slate-50 flex flex-col">
                          {isImageUrl(asText(value)) ? (
                            <Image src={asText(value)} alt="Selected media" fill className="object-contain" />
                          ) : (
                            <div className="flex-1 flex flex-col items-center justify-center p-4 bg-slate-50/50 text-center break-all text-xs font-medium text-slate-900">
                              <span className="mb-2 p-2 bg-white rounded-full shadow-xs">
                                📄 Document
                              </span>
                              {asText(value).split('/').pop()}
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                            <Button type="button" variant="primary" size="sm" onClick={() => openMediaSelector(field.name)}>
                              Change
                            </Button>
                            {!field.required && (
                              <Button type="button" variant="outline" size="sm" onClick={() => handleFieldChange(field.name, null)}>
                                Remove
                              </Button>
                            )}
                          </div>
                        </div>
                        
                        {isImageUrl(asText(value)) && (
                          <div className="mt-2">
                            <FocalPointPicker
                              imageUrl={asText(value)}
                              focalPointX={asNumber(formData.focalPointX)}
                              focalPointY={asNumber(formData.focalPointY)}
                              focalPointAuto={typeof formData.focalPointAuto === "boolean" ? formData.focalPointAuto : undefined}
                              aspectRatio={asText(formData.aspectRatio) || undefined}
                              defaultAspectRatio={
                                module === "homepageSlides" ? "16:9" :
                                module === "leaders" ? "1:1" :
                                "auto"
                              }
                              onChange={(updates) => {
                                Object.entries(updates).forEach(([k, v]) => {
                                  handleFieldChange(k, v);
                                });
                              }}
                            />
                          </div>
                        )}
                      </>
                    ) : (
                      <div 
                        className={`flex flex-col items-center justify-center w-full max-w-sm aspect-video rounded-lg border-2 border-dashed ${hasError ? "border-red-400 bg-red-50" : "border-slate-200 bg-slate-50/30 hover:bg-slate-50/50 cursor-pointer transition-colors"}`}
                        onClick={() => openMediaSelector(field.name)}
                      >
                        <ImageIcon className={`h-8 w-8 mb-2 ${hasError ? "text-red-400" : "text-slate-900/40"}`} />
                        <span className={`text-sm font-medium ${hasError ? "text-red-600" : "text-slate-900/60"}`}>
                          Click to select media
                        </span>
                      </div>
                    )}
                    {hasError && renderFieldError(field.name)}
                  </div>
                ) : null}
              </div>
              </React.Fragment>
            );
          })}
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-slate-200 bg-slate-50/30 p-4 sm:flex-row sm:items-center sm:justify-end sm:p-8">
          {!hasStatus ? (
            <Button type="submit" variant="primary" disabled={isSubmitting} className="w-full sm:w-auto">
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </Button>
          ) : isPublished ? (
            <>
              {canPublish && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSubmitting}
                  onClick={() => setPendingAction("unpublish")}
                  className="w-full sm:w-auto"
                >
                  <EyeOff className="h-4 w-4 mr-2" />
                  Unpublish
                </Button>
              )}
              <Button
                type="button"
                variant="primary"
                disabled={isSubmitting || !canPublish}
                onClick={(e) => handleSubmit(e, PUBLISHED)}
                className="w-full sm:w-auto"
              >
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={(e) => handleSubmit(e, "draft")}
                className="w-full sm:w-auto"
              >
                <Save className="h-4 w-4 mr-2" />
                Save Draft
              </Button>
              {canPublish && (
                <Button
                  type="button"
                  variant="primary"
                  disabled={isSubmitting}
                  onClick={() => setPendingAction("publish")}
                  className="w-full sm:w-auto"
                >
                  <Globe className="h-4 w-4 mr-2" />
                  Publish
                </Button>
              )}
            </>
          )}
        </div>
      </form>

      <ConfirmDialog
        open={pendingAction === "publish"}
        onClose={() => setPendingAction(null)}
        onConfirm={() => handleSubmit({ preventDefault() {} } as React.FormEvent, PUBLISHED)}
        title={`Publish this ${config.singular.toLowerCase()}?`}
        description={
          module === "announcements"
            ? "It will appear on the website during its display dates, in the places chosen under Website Placement."
            : module === "events"
              ? "It will appear on its own page and on the Events page until it is over. Featured events are shown on the homepage."
              : "It will be visible on the public website."
        }
        confirmLabel="Publish"
        destructive={false}
      />
      <ConfirmDialog
        open={pendingAction === "unpublish"}
        onClose={() => setPendingAction(null)}
        onConfirm={handleUnpublish}
        title={`Unpublish this ${config.singular.toLowerCase()}?`}
        description="It will be removed from the website and kept as a draft. Unsaved changes on this form are discarded."
        confirmLabel="Unpublish"
      />

      <MediaSelectorDialog
        isOpen={mediaSelectorOpen}
        onClose={() => setMediaSelectorOpen(false)}
        onSelect={(url, media) => {
          if (activeMediaField) {
            const altField = config.fields.find((f) => f.name === activeMediaField)?.altField;
            if (altField) {
              const prev = formData[activeMediaField];
              const prevAlt = formData[altField];
              handleFieldChange(altField, altForPickedImage({ previousUrl: typeof prev === "string" ? prev : "", previousAlt: typeof prevAlt === "string" ? prevAlt : "", pickedUrl: url, media }));
            }
            handleFieldChange(activeMediaField, url);
          }
        }}
      />
    </div>
  );
}
