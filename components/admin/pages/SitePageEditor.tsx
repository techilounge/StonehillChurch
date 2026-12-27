"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Globe,
  History,
  Link2,
  Lock,
  Plus,
  Save,
  Trash2,
  Undo2,
} from "lucide-react";
import { Button } from "@/components/shared/Button";
import { TextInput } from "@/components/forms/TextInput";
import { TextArea } from "@/components/forms/TextArea";
import { ConfirmDialog } from "@/components/admin/shared/ConfirmDialog";
import { requireSitePageDef } from "@/lib/sitePages/registry";
import { ADDABLE_SECTION_TYPES, SECTION_TYPES, fieldsForVariant } from "@/lib/sitePages/sectionTypes";
import { validateSitePageForDef } from "@/lib/sitePages/validate";
import type { FieldValue, SitePageBody, SiteSection } from "@/lib/sitePages/types";
import type { SitePageEditorData } from "@/lib/data/sitePagesAdmin";
import { CHURCH_TIME_ZONE } from "@/lib/utils";
import {
  createPagePreviewLinkAction,
  discardSitePageDraftAction,
  publishSitePageAction,
  restoreSitePageRevisionAction,
  revokePagePreviewLinkAction,
  saveSitePageDraftAction,
  unpublishSitePageAction,
} from "@/app/admin/cms/pageActions";
import { emptyFieldValue, FieldError, ImageField, Labelled, SiteField, type Errors } from "./SiteFieldEditors";

type Props = {
  data: SitePageEditorData;
  canEdit: boolean;
  canPublish: boolean;
};

const KIND_LABEL = { page: "Site page", template: "Detail page template", global: "Site-wide" } as const;

function decodeEntities(s: string): string {
  return s
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

/** Simple paragraph HTML shown as plain text paragraphs for editing. */
function contentToText(content: string): string {
  const trimmed = content.trim();
  if (/^(<p>[^<]*<\/p>\s*)+$/i.test(trimmed)) {
    return trimmed
      .split(/<\/p>\s*/i)
      .map((p) => decodeEntities(p.replace(/^<p>/i, "").trim()))
      .filter(Boolean)
      .join("\n\n");
  }
  return content;
}

function formatDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: CHURCH_TIME_ZONE });
}

function newSectionId(sections: SiteSection[], type: string): string {
  let n = 1;
  while (sections.some((s) => s.id === `${type}-${n}`)) n++;
  return `${type}-${n}`.slice(0, 40);
}

export function SitePageEditor({ data, canEdit, canPublish }: Props) {
  const router = useRouter();
  const def = requireSitePageDef(data.defKey);
  const start = data.draft ?? data.live;
  const [body, setBody] = React.useState<SitePageBody>(start.body);
  const [contentText, setContentText] = React.useState(() => contentToText(start.content));
  const [contentDirty, setContentDirty] = React.useState(false);
  const [dirty, setDirty] = React.useState(false);
  const [errors, setErrors] = React.useState<Errors>({});
  const [busy, setBusy] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [addType, setAddType] = React.useState<string>(ADDABLE_SECTION_TYPES[0]);
  const [confirm, setConfirm] = React.useState<null | "unpublish" | "discard" | { revisionId: string }>(null);
  const [confirmTitle, setConfirmTitle] = React.useState("");

  const readOnly = !canEdit;
  const hasDraft = !!data.draft;
  const isLive = data.status === "published";
  const pageContent = body.siteSections.find((s) => s.type === "pageContent");

  React.useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const change = (next: SitePageBody) => {
    setBody(next);
    setDirty(true);
  };
  const setSection = (index: number, section: SiteSection) =>
    change({ ...body, siteSections: body.siteSections.map((s, i) => (i === index ? section : s)) });
  const setField = (index: number, key: string, value: FieldValue) => {
    const s = body.siteSections[index];
    setSection(index, { ...s, fields: { ...s.fields, [key]: value } });
  };
  const moveSection = (index: number, d: -1 | 1) => {
    const next = [...body.siteSections];
    const [s] = next.splice(index, 1);
    next.splice(index + d, 0, s);
    change({ ...body, siteSections: next });
  };

  const draftInput = () => ({
    body,
    ...(contentDirty ? { content: contentText } : {}),
  });

  const check = (): boolean => {
    const result = validateSitePageForDef(def, body);
    if (!result.ok) {
      setErrors(result.errors);
      setNotice({ kind: "error", text: "Some fields need attention. They are marked in red below." });
      return false;
    }
    setErrors({});
    return true;
  };

  const after = (res: { ok: true } | { ok: false; error: { message: string; fieldErrors?: Record<string, string> } }, okText: string) => {
    if (res.ok) {
      setNotice({ kind: "ok", text: okText });
      setDirty(false);
      setContentDirty(false);
      router.refresh();
    } else {
      setErrors(res.error.fieldErrors ?? {});
      setNotice({ kind: "error", text: res.error.message });
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const saveDraft = async () => {
    if (!check()) return;
    setBusy("draft");
    after(await saveSitePageDraftAction(data.id, draftInput()), "Draft saved. The live page has not changed.");
    setBusy(null);
  };

  const publish = async () => {
    if (!check()) return;
    setBusy("publish");
    after(await publishSitePageAction(data.id, dirty || contentDirty || hasDraft ? draftInput() : undefined), "Published. The live page now shows these changes.");
    setBusy(null);
  };

  const makePreviewLink = async () => {
    setBusy("preview");
    if (dirty || contentDirty) {
      if (!check()) return setBusy(null);
      const saved = await saveSitePageDraftAction(data.id, draftInput());
      if (!saved.ok) {
        after(saved, "");
        return setBusy(null);
      }
      setDirty(false);
      setContentDirty(false);
    }
    const res = await createPagePreviewLinkAction(data.id);
    if (res.ok) {
      setPreviewUrl(`${window.location.origin}${res.data.path}`);
      setNotice({ kind: "ok", text: "Preview link created. Anyone with the link can see the draft until it expires or you turn it off." });
      router.refresh();
    } else setNotice({ kind: "error", text: res.error.message });
    setBusy(null);
  };

  const revokeLink = async () => {
    setBusy("revoke");
    const res = await revokePagePreviewLinkAction(data.id);
    if (res.ok) {
      setPreviewUrl(null);
      setNotice({ kind: "ok", text: "Preview link turned off." });
      router.refresh();
    } else setNotice({ kind: "error", text: res.error.message });
    setBusy(null);
  };

  const runConfirm = async () => {
    const c = confirm;
    setConfirm(null);
    if (c === "unpublish") {
      setBusy("unpublish");
      after(await unpublishSitePageAction(data.id, confirmTitle), `Unpublished. ${def.route} now shows "page not found".`);
    } else if (c === "discard") {
      setBusy("discard");
      const res = await discardSitePageDraftAction(data.id);
      if (res.ok) {
        setBody(data.live.body);
        setContentText(contentToText(data.live.content));
      }
      after(res, "Draft discarded.");
    } else if (c && typeof c === "object") {
      setBusy("restore");
      after(await restoreSitePageRevisionAction(data.id, c.revisionId), "That version is now the draft. Check it, then publish to make it live.");
      window.location.reload();
    }
    setConfirmTitle("");
    setBusy(null);
  };

  const addSection = () => {
    const spec = SECTION_TYPES[addType];
    const variant = spec.addVariants?.[0]?.value;
    const fields = Object.fromEntries(fieldsForVariant(spec, variant).map((f) => [f.key, emptyFieldValue(f)]));
    const section: SiteSection = { id: newSectionId(body.siteSections, addType), type: addType, ...(variant ? { variant } : {}), fields };
    change({ ...body, siteSections: [...body.siteSections, section] });
  };

  const builtInIds = new Set(def.sections.map((s) => s.id));

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-24">
      {/* Header */}
      <div className="sticky top-0 z-20 -mx-4 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-sm sm:-mx-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => router.push("/admin/pages")}>
              <ArrowLeft className="mr-2 h-4 w-4" /> Pages
            </Button>
            <div>
              <h1 className="text-lg font-bold text-slate-900">{body.title || def.title}</h1>
              <p className="text-xs text-slate-500">
                {KIND_LABEL[def.kind]} · {isLive ? "Published" : "Unpublished"}
                {hasDraft && " · Has unpublished changes"}
                {dirty && " · Unsaved edits"}
              </p>
            </div>
          </div>
          {!readOnly && (
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" disabled={!!busy} onClick={saveDraft}>
                <Save className="mr-2 h-4 w-4" /> {busy === "draft" ? "Saving…" : "Save draft"}
              </Button>
              <Button type="button" variant="outline" size="sm" disabled={!!busy} onClick={makePreviewLink}>
                <Eye className="mr-2 h-4 w-4" /> {busy === "preview" ? "Creating…" : "Preview link"}
              </Button>
              {canPublish && (
                <Button type="button" variant="primary" size="sm" disabled={!!busy || (!dirty && !contentDirty && !hasDraft && isLive)} onClick={publish}>
                  <Globe className="mr-2 h-4 w-4" /> {busy === "publish" ? "Publishing…" : "Publish"}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {notice && (
        <div
          role={notice.kind === "error" ? "alert" : "status"}
          className={`flex items-start gap-2 rounded-lg border p-4 text-sm ${notice.kind === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-green-200 bg-green-50 text-green-800"}`}
        >
          {notice.kind === "error" ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>{notice.text}</span>
        </div>
      )}

      {hasDraft && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <span>
            You are editing unpublished changes{data.draft?.updatedAt ? ` (saved ${formatDate(data.draft.updatedAt)})` : ""}. Visitors still see the published page.
          </span>
          {!readOnly && (
            <Button type="button" variant="outline" size="sm" disabled={!!busy} onClick={() => setConfirm("discard")}>
              <Undo2 className="mr-2 h-4 w-4" /> Discard changes
            </Button>
          )}
        </div>
      )}

      {def.kind === "template" && (
        <p className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-700">
          This template sets the wording around every item&apos;s own page. Each item&apos;s title, picture, text and search details are edited on the item itself.
        </p>
      )}

      {/* Page settings */}
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="font-semibold text-slate-900">Page</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Labelled label="Title in the Pages list" htmlFor="page-title" help={def.kind === "page" ? "Also used as the search title when that is empty." : undefined}>
            <TextInput id="page-title" value={body.title} disabled={readOnly} onChange={(e) => change({ ...body, title: e.target.value })} hasError={!!errors.title} />
            <FieldError message={errors.title} />
          </Labelled>
          <Labelled label="Address" htmlFor="page-route" help="Built-in pages keep their address so links and search results keep working.">
            <div className="flex items-center gap-2">
              <TextInput id="page-route" value={def.route} disabled readOnly />
              <Lock className="h-4 w-4 shrink-0 text-slate-400" aria-label="Locked" />
            </div>
          </Labelled>
        </div>
        {def.kind === "page" && isLive && def.key !== "not-found" && (
          <Link href={def.route} target="_blank" className="inline-flex items-center gap-1 text-sm font-medium text-stonehill-primary hover:underline">
            View live page <Link2 className="h-3.5 w-3.5" />
          </Link>
        )}
      </section>

      {/* Banner */}
      {def.hero && (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="font-semibold text-slate-900">Banner</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Labelled label="Banner title" htmlFor="hero-title">
              <TextInput id="hero-title" value={body.hero.title} disabled={readOnly} onChange={(e) => change({ ...body, hero: { ...body.hero, title: e.target.value } })} hasError={!!errors["hero.title"]} />
              <FieldError message={errors["hero.title"]} />
            </Labelled>
            <Labelled label="Banner subtitle" htmlFor="hero-subtitle">
              <TextInput id="hero-subtitle" value={body.hero.subtitle} disabled={readOnly} onChange={(e) => change({ ...body, hero: { ...body.hero, subtitle: e.target.value } })} />
              <FieldError message={errors["hero.subtitle"]} />
            </Labelled>
          </div>
          <ImageField
            label="Banner background image (optional)"
            value={{ url: body.hero.imageUrl, alt: body.hero.imageAlt }}
            onChange={(v) => change({ ...body, hero: { ...body.hero, imageUrl: v.url, imageAlt: v.alt } })}
            errors={{ ...(errors["hero.imageUrl"] ? { "hero.url": errors["hero.imageUrl"] } : {}), ...(errors["hero.imageAlt"] ? { "hero.alt": errors["hero.imageAlt"] } : {}) }}
            path="hero"
          />
        </section>
      )}

      {/* SEO */}
      {!def.itemDriven && def.kind !== "global" && (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="font-semibold text-slate-900">Search and sharing</h2>
          <Labelled label={`Search title (${body.seoTitle.length}/70)`} htmlFor="seo-title" help="Shown in search results and browser tabs. The church name is added after it.">
            <TextInput id="seo-title" value={body.seoTitle} disabled={readOnly} onChange={(e) => change({ ...body, seoTitle: e.target.value })} hasError={!!errors.seoTitle} />
            <FieldError message={errors.seoTitle} />
          </Labelled>
          <Labelled label={`Search description (${body.seoDescription.length}/160)`} htmlFor="seo-description">
            <TextArea id="seo-description" rows={2} value={body.seoDescription} disabled={readOnly} onChange={(e) => change({ ...body, seoDescription: e.target.value })} />
            <FieldError message={errors.seoDescription} />
          </Labelled>
          <Labelled label="Social sharing image address (optional)" htmlFor="seo-image" help="Shown when the page is shared. Leave empty to use the site default.">
            <TextInput id="seo-image" value={body.seoImage} disabled={readOnly} onChange={(e) => change({ ...body, seoImage: e.target.value })} hasError={!!errors.seoImage} />
            <FieldError message={errors.seoImage} />
          </Labelled>
        </section>
      )}

      {/* Sections */}
      <section className="space-y-4">
        <h2 className="font-semibold text-slate-900">Sections</h2>
        <FieldError message={errors.siteSections} />
        {body.siteSections.map((section, index) => {
          const spec = SECTION_TYPES[section.type];
          if (!spec) return null;
          const builtIn = builtInIds.has(section.id);
          const required = def.requiredSections.includes(section.id);
          const pinned = def.pinnedFirst === section.id;
          const fields = fieldsForVariant(spec, section.variant);
          return (
            <div key={section.id} className={`rounded-xl border bg-white shadow-xs ${section.hidden ? "border-dashed border-slate-300 opacity-70" : "border-slate-200"}`}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3">
                <div>
                  <p className="font-semibold text-slate-900">
                    {spec.label}
                    {section.hidden && <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-600">Hidden</span>}
                  </p>
                  <p className="text-xs text-slate-500">{spec.description}</p>
                </div>
                {!readOnly && (
                  <div className="flex items-center gap-1">
                    <Button type="button" variant="ghost" size="icon" aria-label="Move section up" disabled={pinned || index === 0 || (def.pinnedFirst !== undefined && index === 1)} onClick={() => moveSection(index, -1)}>
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" aria-label="Move section down" disabled={pinned || index === body.siteSections.length - 1} onClick={() => moveSection(index, 1)}>
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    {!required && (
                      <Button type="button" variant="ghost" size="icon" aria-label={section.hidden ? "Show section" : "Hide section"} onClick={() => setSection(index, { ...section, hidden: !section.hidden })}>
                        {section.hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                      </Button>
                    )}
                    {!builtIn && (
                      <Button type="button" variant="ghost" size="icon" aria-label="Remove section" onClick={() => change({ ...body, siteSections: body.siteSections.filter((_, i) => i !== index) })}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                )}
              </div>
              <fieldset disabled={readOnly} className="space-y-4 p-5">
                {!builtIn && spec.addVariants && spec.addVariants.length > 1 && (
                  <Labelled label="Design" htmlFor={`variant-${section.id}`}>
                    <select
                      id={`variant-${section.id}`}
                      className="flex min-h-[44px] w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                      value={section.variant}
                      onChange={(e) => setSection(index, { ...section, variant: e.target.value })}
                    >
                      {spec.addVariants.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </Labelled>
                )}
                {fields.length === 0 && !spec.note && <p className="text-sm text-slate-500">This section shows content managed elsewhere and has no wording of its own.</p>}
                {fields.map((f) => (
                  <SiteField key={f.key} spec={f} value={section.fields[f.key]} onChange={(v) => setField(index, f.key, v)} errors={errors} path={`siteSections.${index}.fields.${f.key}`} />
                ))}
                {section.type === "pageContent" && section.variant === "about" && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                    <p className="mb-3">The About page body is laid out with the page builder.</p>
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/admin/pages/${data.id}/content`}>Edit content in the page builder</Link>
                    </Button>
                    <p className="mt-2 text-xs text-slate-500">Changes made there are saved to this page&apos;s draft and go live when you publish here.</p>
                  </div>
                )}
                {section.type === "pageContent" && section.variant === "beliefs" && (
                  <Labelled label="Page text" htmlFor="beliefs-content" help="Leave a blank line between paragraphs.">
                    <TextArea
                      id="beliefs-content"
                      rows={10}
                      value={contentText}
                      onChange={(e) => {
                        setContentText(e.target.value);
                        setContentDirty(true);
                      }}
                    />
                    <FieldError message={errors.content} />
                  </Labelled>
                )}
                {spec.note && section.type !== "pageContent" && <p className="text-xs text-slate-500">{spec.note}</p>}
              </fieldset>
            </div>
          );
        })}
        {!readOnly && def.allowAddSections && (
          <div className="flex flex-wrap items-end gap-2 rounded-xl border border-dashed border-slate-300 bg-white p-4">
            <Labelled label="Add a section" htmlFor="add-section">
              <select id="add-section" className="flex min-h-[44px] rounded-md border border-slate-200 bg-white px-3 py-2 text-sm" value={addType} onChange={(e) => setAddType(e.target.value)}>
                {ADDABLE_SECTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {SECTION_TYPES[t].label}
                  </option>
                ))}
              </select>
            </Labelled>
            <Button type="button" variant="outline" onClick={addSection}>
              <Plus className="mr-1 h-4 w-4" /> Add
            </Button>
          </div>
        )}
      </section>

      {/* Preview link */}
      {!readOnly && (
        <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="flex items-center gap-2 font-semibold text-slate-900">
            <Link2 className="h-4 w-4" /> Preview link
          </h2>
          <p className="text-sm text-slate-600">A preview link shows the saved draft to anyone who has it, without signing in. It stops working after 7 days or when you turn it off.</p>
          {previewUrl && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <TextInput readOnly value={previewUrl} aria-label="Preview link" onFocus={(e) => e.currentTarget.select()} />
              <Button type="button" variant="outline" size="sm" onClick={() => navigator.clipboard?.writeText(previewUrl)}>
                <Copy className="mr-1 h-4 w-4" /> Copy
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href={previewUrl} target="_blank" rel="noopener noreferrer">
                  Open
                </a>
              </Button>
            </div>
          )}
          {(previewUrl || data.previewLink) && (
            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
              {data.previewLink?.expiresAt && <span>Current link works until {formatDate(data.previewLink.expiresAt)}.</span>}
              <Button type="button" variant="outline" size="sm" disabled={!!busy} onClick={revokeLink}>
                Turn off link
              </Button>
            </div>
          )}
          {!previewUrl && data.previewLink && <p className="text-xs text-slate-500">For security the link is shown only when it is created. Create a new one to copy it again (the old one stops working).</p>}
        </section>
      )}

      {/* Revisions */}
      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="flex items-center gap-2 font-semibold text-slate-900">
          <History className="h-4 w-4" /> Earlier versions
        </h2>
        {data.revisions.length === 0 ? (
          <p className="text-sm text-slate-500">Each time this page is published, the version it replaces is kept here.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {data.revisions.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span>
                  {r.action === "adopt" ? "Before Pages managed this page" : "Replaced by a publish"} · {formatDate(r.createdAt)}
                </span>
                {!readOnly && (
                  <Button type="button" variant="outline" size="sm" disabled={!!busy} onClick={() => setConfirm({ revisionId: r.id })}>
                    Restore to draft
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Unpublish */}
      {canPublish && def.canUnpublish && isLive && (
        <section className="space-y-3 rounded-xl border border-red-200 bg-white p-5 shadow-xs">
          <h2 className="font-semibold text-red-800">Take this page offline</h2>
          <p className="text-sm text-slate-600">Visitors to {def.route} will see &quot;page not found&quot; until it is published again.</p>
          <Button type="button" variant="outline" size="sm" disabled={!!busy} onClick={() => setConfirm("unpublish")}>
            Unpublish…
          </Button>
        </section>
      )}

      <ConfirmDialog
        open={confirm !== null}
        onClose={() => {
          setConfirm(null);
          setConfirmTitle("");
        }}
        onConfirm={runConfirm}
        title={confirm === "unpublish" ? "Unpublish this page?" : confirm === "discard" ? "Discard unpublished changes?" : "Restore this version?"}
        confirmLabel={confirm === "unpublish" ? "Unpublish" : confirm === "discard" ? "Discard" : "Restore to draft"}
        confirmDisabled={confirm === "unpublish" && confirmTitle.trim() !== data.live.body.title.trim()}
        destructive={confirm !== null && typeof confirm !== "object"}
        description={
          confirm === "unpublish" ? (
            <div className="space-y-3">
              <p>
                {def.route} will show &quot;page not found&quot; to visitors. Type <strong>{data.live.body.title}</strong> to confirm.
              </p>
              <TextInput aria-label="Page title" value={confirmTitle} onChange={(e) => setConfirmTitle(e.target.value)} />
            </div>
          ) : confirm === "discard" ? (
            "The draft is deleted and the editor goes back to the published content."
          ) : (
            "The version replaces the current draft. Nothing goes live until you publish."
          )
        }
      />
    </div>
  );
}
