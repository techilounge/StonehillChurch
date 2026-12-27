"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, ImageIcon, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { TextInput } from "@/components/forms/TextInput";
import { TextArea } from "@/components/forms/TextArea";
import { MediaSelectorDialog } from "@/components/admin/media/MediaSelectorDialog";
import { altForPickedImage } from "@/lib/mediaAlt";
import { BUTTON_STYLES, type FieldSpec } from "@/lib/sitePages/sectionTypes";
import { SITE_ICON_NAMES } from "@/lib/sitePages/icons";
import type { FieldValue, SectionItem, SiteButton, SiteImageValue, SiteLinkValue } from "@/lib/sitePages/types";

/** Form controls for the built-in page editor, one per field kind. */

export type Errors = Record<string, string>;

const selectClass =
  "flex min-h-[44px] w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-stonehill-accent";

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs font-medium text-red-700">{message}</p>;
}

export function Labelled({ label, help, htmlFor, children }: { label: string; help?: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-slate-900">
        {label}
      </label>
      {children}
      {help && <p className="text-xs text-slate-500">{help}</p>}
    </div>
  );
}

let idCounter = 0;
function useFieldId(prefix: string) {
  const [id] = React.useState(() => `${prefix}-${++idCounter}`);
  return id;
}

export function emptyFieldValue(spec: FieldSpec): FieldValue {
  switch (spec.kind) {
    case "buttons":
    case "items":
      return [];
    case "link":
      return { label: "", href: "" };
    case "image":
      return { url: "", alt: "" };
    case "select":
      return spec.options[0]?.value ?? "";
    default:
      return "";
  }
}

export function ImageField({
  value,
  onChange,
  errors,
  path,
  label,
}: {
  value: SiteImageValue;
  onChange: (v: SiteImageValue) => void;
  errors: Errors;
  path: string;
  label: string;
}) {
  const [open, setOpen] = React.useState(false);
  const urlId = useFieldId("img");
  const altId = useFieldId("alt");
  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
      <p className="text-sm font-semibold text-slate-900">{label}</p>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-white">
          {value.url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value.url} alt="" className="h-full w-full object-cover" />
          ) : (
            <ImageIcon className="h-6 w-6 text-slate-400" aria-hidden="true" />
          )}
        </div>
        <div className="flex-1 space-y-2">
          <div className="flex gap-2">
            <TextInput id={urlId} aria-label={`${label} address`} value={value.url} placeholder="https://…" onChange={(e) => onChange({ ...value, url: e.target.value })} hasError={!!errors[`${path}.url`]} />
            <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
              Choose
            </Button>
            {value.url && (
              <Button type="button" variant="ghost" size="sm" onClick={() => onChange({ url: "", alt: "" })}>
                Remove
              </Button>
            )}
          </div>
          <FieldError message={errors[`${path}.url`]} />
          <Labelled label="Alt text (describe the image)" htmlFor={altId} help="Required when an image is set. Read aloud by screen readers.">
            <TextInput id={altId} value={value.alt} onChange={(e) => onChange({ ...value, alt: e.target.value })} hasError={!!errors[`${path}.alt`]} />
          </Labelled>
          <FieldError message={errors[`${path}.alt`]} />
        </div>
      </div>
      <MediaSelectorDialog
        isOpen={open}
        onClose={() => setOpen(false)}
        onSelect={(url, media) => {
          onChange({ ...value, url, alt: altForPickedImage({ previousUrl: value.url, previousAlt: value.alt, pickedUrl: url, media }) });
          setOpen(false);
        }}
      />
    </div>
  );
}

function ButtonsField({ spec, value, onChange, errors, path }: { spec: Extract<FieldSpec, { kind: "buttons" }>; value: SiteButton[]; onChange: (v: SiteButton[]) => void; errors: Errors; path: string }) {
  const update = (i: number, patch: Partial<SiteButton>) => onChange(value.map((b, j) => (j === i ? { ...b, ...patch } : b)));
  const move = (i: number, d: -1 | 1) => {
    const next = [...value];
    const [b] = next.splice(i, 1);
    next.splice(i + d, 0, b);
    onChange(next);
  };
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-slate-900">{spec.label}</p>
      {spec.help && <p className="text-xs text-slate-500">{spec.help}</p>}
      {value.map((b, i) => (
        <div key={i} className="grid gap-2 rounded-lg border border-slate-200 bg-white p-3 sm:grid-cols-[1fr_1fr_10rem_auto]">
          <div>
            <TextInput aria-label={`Button ${i + 1} label`} placeholder="Label" value={b.label} onChange={(e) => update(i, { label: e.target.value })} hasError={!!errors[`${path}.${i}.label`]} />
            <FieldError message={errors[`${path}.${i}.label`]} />
          </div>
          <div>
            <TextInput aria-label={`Button ${i + 1} link`} placeholder="/page or https://…" value={b.href} onChange={(e) => update(i, { href: e.target.value })} hasError={!!errors[`${path}.${i}.href`]} />
            <FieldError message={errors[`${path}.${i}.href`]} />
          </div>
          <select aria-label={`Button ${i + 1} style`} className={selectClass} value={b.style} onChange={(e) => update(i, { style: e.target.value as SiteButton["style"] })}>
            {BUTTON_STYLES.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <div className="flex gap-1">
            <Button type="button" variant="ghost" size="icon" aria-label="Move button up" disabled={i === 0} onClick={() => move(i, -1)}>
              <ArrowUp className="h-4 w-4" />
            </Button>
            <Button type="button" variant="ghost" size="icon" aria-label="Move button down" disabled={i === value.length - 1} onClick={() => move(i, 1)}>
              <ArrowDown className="h-4 w-4" />
            </Button>
            <Button type="button" variant="ghost" size="icon" aria-label="Remove button" onClick={() => onChange(value.filter((_, j) => j !== i))}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ))}
      <FieldError message={errors[path]} />
      {value.length < spec.max && (
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...value, { label: "", href: "", style: "primary" }])}>
          <Plus className="mr-1 h-4 w-4" /> Add button
        </Button>
      )}
    </div>
  );
}

function ItemsField({ spec, value, onChange, errors, path }: { spec: Extract<FieldSpec, { kind: "items" }>; value: SectionItem[]; onChange: (v: SectionItem[]) => void; errors: Errors; path: string }) {
  const move = (i: number, d: -1 | 1) => {
    const next = [...value];
    const [b] = next.splice(i, 1);
    next.splice(i + d, 0, b);
    onChange(next);
  };
  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-slate-900">{spec.label}</p>
      {spec.help && <p className="text-xs text-slate-500">{spec.help}</p>}
      {value.map((item, i) => (
        <div key={i} className="space-y-3 rounded-lg border border-slate-200 bg-white p-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {spec.itemLabel} {i + 1}
            </p>
            <div className="flex gap-1">
              <Button type="button" variant="ghost" size="icon" aria-label={`Move ${spec.itemLabel} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                <ArrowUp className="h-4 w-4" />
              </Button>
              <Button type="button" variant="ghost" size="icon" aria-label={`Move ${spec.itemLabel} down`} disabled={i === value.length - 1} onClick={() => move(i, 1)}>
                <ArrowDown className="h-4 w-4" />
              </Button>
              <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${spec.itemLabel}`} disabled={!!spec.min && value.length <= spec.min} onClick={() => onChange(value.filter((_, j) => j !== i))}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {spec.fields.map((sub) => (
              <div key={sub.key} className={sub.kind === "textarea" ? "sm:col-span-2" : undefined}>
                <SiteField
                  spec={sub}
                  value={item[sub.key] ?? ""}
                  onChange={(v) => onChange(value.map((it, j) => (j === i ? { ...it, [sub.key]: typeof v === "string" ? v : "" } : it)))}
                  errors={errors}
                  path={`${path}.${i}.${sub.key}`}
                />
              </div>
            ))}
          </div>
        </div>
      ))}
      <FieldError message={errors[path]} />
      {value.length < spec.max && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onChange([...value, Object.fromEntries(spec.fields.map((f) => [f.key, (emptyFieldValue(f) as string) ?? ""]))])}
        >
          <Plus className="mr-1 h-4 w-4" /> Add {spec.itemLabel.toLowerCase()}
        </Button>
      )}
    </div>
  );
}

export function SiteField({ spec, value, onChange, errors, path }: { spec: FieldSpec; value: FieldValue | undefined; onChange: (v: FieldValue) => void; errors: Errors; path: string }) {
  const id = useFieldId("f");
  const v = value ?? emptyFieldValue(spec);
  switch (spec.kind) {
    case "text":
    case "href":
      return (
        <Labelled label={spec.label} help={spec.kind === "href" ? spec.help ?? "A site path such as /give, or a full https:// address." : spec.help} htmlFor={id}>
          <TextInput id={id} value={typeof v === "string" ? v : ""} onChange={(e) => onChange(e.target.value)} hasError={!!errors[path]} />
          <FieldError message={errors[path]} />
        </Labelled>
      );
    case "textarea":
      return (
        <Labelled label={spec.label} help={[spec.help, spec.formatting ? "Wrap words in **double asterisks** to make them bold. Leave a blank line between paragraphs." : ""].filter(Boolean).join(" ")} htmlFor={id}>
          <TextArea id={id} rows={4} value={typeof v === "string" ? v : ""} onChange={(e) => onChange(e.target.value)} />
          <FieldError message={errors[path]} />
        </Labelled>
      );
    case "select":
    case "icon": {
      const options = spec.kind === "select" ? spec.options : [{ value: "", label: "(none)" }, ...SITE_ICON_NAMES.map((n) => ({ value: n, label: n }))];
      return (
        <Labelled label={spec.label} help={spec.help} htmlFor={id}>
          <select id={id} className={selectClass} value={typeof v === "string" ? v : ""} onChange={(e) => onChange(e.target.value)}>
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <FieldError message={errors[path]} />
        </Labelled>
      );
    }
    case "link": {
      const link = v as SiteLinkValue;
      return (
        <div className="space-y-2">
          <p className="text-sm font-semibold text-slate-900">{spec.label}</p>
          {spec.help && <p className="text-xs text-slate-500">{spec.help}</p>}
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <TextInput aria-label={`${spec.label} text`} placeholder="Link text" value={link.label ?? ""} onChange={(e) => onChange({ ...link, label: e.target.value })} hasError={!!errors[`${path}.label`]} />
              <FieldError message={errors[`${path}.label`]} />
            </div>
            <div>
              <TextInput aria-label={`${spec.label} address`} placeholder="/page or https://…" value={link.href ?? ""} onChange={(e) => onChange({ ...link, href: e.target.value })} hasError={!!errors[`${path}.href`]} />
              <FieldError message={errors[`${path}.href`]} />
            </div>
          </div>
        </div>
      );
    }
    case "image":
      return <ImageField label={spec.label} value={v as SiteImageValue} onChange={onChange} errors={errors} path={path} />;
    case "buttons":
      return <ButtonsField spec={spec} value={Array.isArray(v) ? (v as SiteButton[]) : []} onChange={onChange} errors={errors} path={path} />;
    case "items":
      return <ItemsField spec={spec} value={Array.isArray(v) ? (v as SectionItem[]) : []} onChange={onChange} errors={errors} path={path} />;
  }
}
