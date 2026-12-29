"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { resetTranslationAction, saveTranslationAction } from "@/app/admin/(console)/translations/actions";
import type { EntryStatus } from "@/lib/translation/resolve";

type Lang = "es" | "sw";

export type EditorUnit = {
  path: string;
  label: string;
  source: string;
  es: string;
  sw: string;
  status: Record<Lang, EntryStatus>;
};

const LANG_NAMES: Record<Lang, string> = { es: "Español", sw: "Kiswahili" };

const STATUS: Record<EntryStatus, { text: string; className: string }> = {
  auto: { text: "Automatic", className: "bg-slate-100 text-slate-700" },
  edited: { text: "Edited", className: "bg-emerald-50 text-emerald-800" },
  stale: { text: "Check: English changed", className: "bg-amber-100 text-amber-900" },
  missing: { text: "Not translated yet", className: "bg-slate-50 text-slate-500 ring-1 ring-slate-200" },
};

function Field({ docId, unit, lang }: { docId: string; unit: EditorUnit; lang: Lang }) {
  const router = useRouter();
  const [value, setValue] = useState(unit[lang]);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const status = STATUS[unit.status[lang]];
  const id = `${unit.path}-${lang}`;
  const rows = Math.min(12, Math.max(2, Math.ceil(Math.max(unit.source.length, value.length) / 70) + (unit.source.match(/\n/g)?.length ?? 0)));

  const run = (action: () => Promise<{ ok: boolean; message?: string }>, done: string) =>
    startTransition(async () => {
      setMessage(null);
      const res = await action();
      setMessage({ ok: res.ok, text: res.ok ? done : res.message ?? "Something went wrong." });
      if (res.ok) router.refresh();
    });

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold text-slate-900" lang={lang}>
          {LANG_NAMES[lang]}
        </label>
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${status.className}`}>{status.text}</span>
      </div>
      <textarea
        id={id}
        lang={lang}
        value={value}
        rows={rows}
        onChange={(e) => setValue(e.target.value)}
        className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-stonehill-primary focus:outline-hidden focus:ring-2 focus:ring-stonehill-primary/30"
      />
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={pending || (value === unit[lang] && unit.status[lang] !== "stale")}
          onClick={() => run(() => saveTranslationAction({ docId, path: unit.path, locale: lang, text: value }), "Saved.")}
          className="rounded-md bg-stonehill-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-stonehill-primary/90 disabled:opacity-50"
        >
          {unit.status[lang] === "stale" && value === unit[lang] ? "Keep this wording" : "Save"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            run(async () => {
              const res = await resetTranslationAction({ docId, path: unit.path, locale: lang });
              return res;
            }, "Translated again automatically.")
          }
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Translate again automatically
        </button>
        {message && (
          <span role="status" className={message.ok ? "text-xs text-emerald-700" : "text-xs text-red-700"}>
            {message.text}
          </span>
        )}
      </div>
    </div>
  );
}

export function TranslationEditor({ docId, units }: { docId: string; units: EditorUnit[] }) {
  if (units.length === 0) {
    return <p className="text-sm text-slate-500">This item has no text to translate.</p>;
  }
  return (
    <ol className="space-y-5">
      {units.map((unit) => (
        <li key={unit.path} className="rounded-lg border border-slate-200 bg-white p-5 shadow-soft">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{unit.label}</h2>
          <p lang="en" className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-md bg-slate-50 p-3 text-sm text-slate-800">
            {unit.source}
          </p>
          <div className="mt-4 grid gap-5 md:grid-cols-2">
            <Field key={`es-${unit.es}`} docId={docId} unit={unit} lang="es" />
            <Field key={`sw-${unit.sw}`} docId={docId} unit={unit} lang="sw" />
          </div>
        </li>
      ))}
    </ol>
  );
}
