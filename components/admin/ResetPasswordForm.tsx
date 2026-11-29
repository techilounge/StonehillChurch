"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { FormField } from "@/components/forms/FormField";
import { TextInput } from "@/components/forms/TextInput";
import { Button } from "@/components/shared/Button";

type ResetResponse =
  | { ok: true; data: { passwordReset: true } }
  | { ok: false; error: { code?: string; message?: string } };

export function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  // Keep the one-time credential out of browser history and same-origin
  // referrer headers after React has captured it for this page session.
  useEffect(() => {
    window.history.replaceState({}, "", "/admin/reset-password");
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 12 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError("Use at least 12 characters with one letter and one number.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/admin/password-reset", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const payload = (await response.json().catch(() => null)) as ResetResponse | null;

      if (!response.ok || !payload?.ok) {
        setError(
          (payload && !payload.ok && payload.error.message) ||
            "Could not reset the password. Request a new link and try again.",
        );
        return;
      }

      setPassword("");
      setConfirm("");
      setDone(true);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="space-y-5 text-center" role="status">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
          <CheckCircle2 className="h-7 w-7 text-green-700" aria-hidden="true" />
        </div>
        <div>
          <p className="text-lg font-semibold text-slate-900">Password updated</p>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            Your previous sessions were signed out. Use your new password to continue.
          </p>
        </div>
        <Link
          href="/admin/login"
          className="inline-flex min-h-11 items-center justify-center rounded-md bg-stonehill-primary px-4 py-2 text-sm font-medium text-white hover:bg-stonehill-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stonehill-accent focus-visible:ring-offset-2"
        >
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div
          className="flex items-start gap-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="font-medium leading-relaxed">{error}</p>
        </div>
      )}

      <FormField
        id="reset-password"
        label="New password"
        description="At least 12 characters, with one letter and one number."
      >
        <TextInput
          id="reset-password"
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
          maxLength={200}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </FormField>

      <FormField id="reset-password-confirm" label="Confirm new password">
        <TextInput
          id="reset-password-confirm"
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
          maxLength={200}
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
        />
      </FormField>

      <Button type="submit" disabled={loading} className="min-h-11 w-full justify-center">
        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
        {loading ? "Updating password…" : "Update password"}
      </Button>
    </form>
  );
}
