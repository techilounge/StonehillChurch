"use client";

import { useState, useTransition } from "react";
import { Languages } from "lucide-react";
import { translateAllAction } from "@/app/admin/(console)/translations/actions";

export function TranslateAllButton() {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setResult(null);
            const res = await translateAllAction();
            setResult({ ok: res.ok, message: res.message ?? "Done." });
          })
        }
        className="inline-flex items-center gap-2 rounded-md bg-stonehill-primary px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-stonehill-primary/90 disabled:opacity-60"
      >
        <Languages className="h-4 w-4" aria-hidden="true" />
        {pending ? "Translating… this can take a minute" : "Translate everything now"}
      </button>
      {result && (
        <p role="status" className={result.ok ? "text-sm text-emerald-700" : "text-sm text-red-700"}>
          {result.message}
        </p>
      )}
    </div>
  );
}
