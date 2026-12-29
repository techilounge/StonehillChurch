"use client";

import { useState } from "react";
import { getAppCheckHeaders } from "@/lib/firebaseClient";
import { fill } from "@/lib/i18n/format";
import { useCurrentLocale } from "@/components/i18n/LocaleLink";
import { useMessages } from "@/components/i18n/useMessages";
import type { Messages } from "@/lib/i18n/messages";

type Status = "idle" | "success" | "error";

type ApiError = {
  code?: string;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

/**
 * The visitor-facing text for a failed submission, in the page's language.
 * English keeps the server's detail for the field; other languages name the
 * field only, since the server's wording is English.
 */
export function submissionErrorText(
  error: ApiError | undefined,
  t: Messages,
  isEnglish: boolean,
  fieldNames: Record<string, string> = {},
): string {
  const errors = t.forms.errors;
  switch (error?.code) {
    case "APP_CHECK_FAILED":
      return errors.verification;
    case "RATE_LIMITED":
      return errors.rateLimited;
    case "VALIDATION_ERROR": {
      const field = Object.keys(error.fieldErrors ?? {})[0];
      if (!field) return errors.validation;
      const names: Record<string, string> = { ...t.forms.fieldNames, ...fieldNames };
      const name = names[field] ?? field;
      const detail = isEnglish ? error.fieldErrors?.[field]?.[0] : undefined;
      return fill(errors.field, { field: detail ? `${name} (${detail})` : name });
    }
    default:
      return errors.generic;
  }
}

/**
 * Sends a public form to /api/forms and tracks the result. `fieldNames`
 * renames payload fields in error messages (the prayer form's "message" is
 * the prayer request, for example).
 */
export function usePublicForm(options: { successMessage: (t: Messages) => string; fieldNames?: (t: Messages) => Record<string, string> }) {
  const t = useMessages();
  const isEnglish = useCurrentLocale() === "en";
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  async function submit(payload: Record<string, unknown>) {
    setStatus("idle");
    try {
      const res = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await getAppCheckHeaders()) },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: ApiError };
        setMessage(submissionErrorText(data.error, t, isEnglish, options.fieldNames?.(t)));
        setStatus("error");
        return;
      }
      setMessage(options.successMessage(t));
      setStatus("success");
    } catch {
      setMessage(t.forms.errors.network);
      setStatus("error");
    }
  }

  return { t, status, message, submit };
}
