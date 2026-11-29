"use client";

import { useState, type FormEvent } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { LogIn, Loader2, AlertCircle, CheckCircle2, Mail, X } from "lucide-react";
import { FormField } from "@/components/forms/FormField";
import { TextInput } from "@/components/forms/TextInput";
import { Button } from "@/components/shared/Button";
import { safeAdminReturnTo } from "@/lib/adminRoutes";
import { getFirebaseAuth } from "@/lib/firebaseClient";

type AuthApiError = {
  ok: false;
  error?: {
    code?: string;
    message?: string;
  };
};

function friendlyFirebaseError(error: unknown): string {
  if (
    typeof error === "object" &&
    error &&
    "code" in error &&
    typeof (error as { code?: unknown }).code === "string"
  ) {
    switch ((error as { code: string }).code) {
      case "auth/invalid-credential":
      case "auth/user-not-found":
      case "auth/wrong-password":
        return "The email or password is not correct.";
      case "auth/too-many-requests":
        return "Too many sign-in attempts. Please wait a moment and try again.";
      default:
        return "Could not sign in. Please try again.";
    }
  }

  return "Could not sign in. Please try again.";
}

export function AdminLoginForm({ returnTo }: { returnTo: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetEmail, setResetEmail] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setResetMessage(null);
    setLoading(true);

    const auth = getFirebaseAuth();

    try {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      const idToken = await credential.user.getIdToken(true);
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });

      if (!response.ok) {
        const result = (await response.json().catch(() => null)) as AuthApiError | null;
        await fetch("/api/auth", { method: "DELETE" }).catch(() => undefined);
        await signOut(auth).catch(() => undefined);
        throw new Error(result?.error?.message ?? "This account is not authorized for admin access.");
      }

      router.replace(safeAdminReturnTo(returnTo));
      router.refresh();
    } catch (loginError) {
      const message = friendlyFirebaseError(loginError);
      setError(
        message === "Could not sign in. Please try again." && loginError instanceof Error
          ? loginError.message
          : message,
      );
    } finally {
      setLoading(false);
    }
  }

  function openResetDialog() {
    setError(null);
    setResetMessage(null);
    setResetError(null);
    setResetEmail(email.trim());
    setResetOpen(true);
  }

  async function handleForgotPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResetError(null);

    const normalizedEmail = resetEmail.trim();
    if (!normalizedEmail) {
      setResetError("Enter the email address for your existing admin account.");
      return;
    }

    setResetLoading(true);
    try {
      const response = await fetch("/api/admin/password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail }),
      });

      if (!response.ok) {
        const result = (await response.json().catch(() => null)) as
          | { error?: { message?: string } }
          | null;
        throw new Error(result?.error?.message ?? "Could not send a password reset email.");
      }

      setResetOpen(false);
      setResetMessage("If an account with that email exists, a password reset link has been sent.");
    } catch (resetError) {
      console.error("[auth] password reset failed", resetError);
      setResetError(
        resetError instanceof Error
          ? resetError.message
          : "Could not send a password reset email. Please try again later.",
      );
    } finally {
      setResetLoading(false);
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="flex items-start gap-3 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700 shadow-sm transition-all animate-in fade-in slide-in-from-top-2">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <p className="font-medium leading-relaxed">{error}</p>
        </div>
      )}

      {resetMessage && (
        <div className="flex items-start gap-3 rounded-md border border-green-200 bg-green-50 p-4 text-sm text-green-700 shadow-sm transition-all animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600" aria-hidden="true" />
          <p className="font-medium leading-relaxed">{resetMessage}</p>
        </div>
      )}

      <div className="space-y-4">
        <FormField id="admin-email" label="Email Address">
          <TextInput
            id="admin-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            className="w-full transition-colors focus:ring-2 focus:ring-stonehill-dark/20"
            placeholder="admin@stonehillsda.org"
          />
        </FormField>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label htmlFor="admin-password" className="text-sm font-medium text-slate-900">
              Password
            </label>
            <button
              type="button"
              onClick={openResetDialog}
              disabled={resetLoading || loading}
              className="text-sm font-medium text-stonehill-dark hover:text-stonehill-dark/80 hover:underline transition-colors disabled:opacity-50 disabled:hover:no-underline"
            >
              {resetLoading ? "Sending..." : "Forgot password?"}
            </button>
          </div>
          <TextInput
            id="admin-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            className="w-full transition-colors focus:ring-2 focus:ring-stonehill-dark/20"
          />
        </div>
      </div>

      <Button 
        type="submit" 
        disabled={loading} 
        className="w-full justify-center h-11 text-base font-semibold shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5 active:translate-y-0"
      >
        {loading ? (
          <>
            <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden="true" />
            Signing in...
          </>
        ) : (
          <>
            <LogIn className="mr-2 h-5 w-5" aria-hidden="true" />
            Sign In to Admin Console
          </>
        )}
      </Button>

      </form>

      <Dialog
        open={resetOpen}
        onClose={() => {
          if (!resetLoading) setResetOpen(false);
        }}
        className="relative z-50"
      >
        <div className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]" aria-hidden="true" />
        <div className="fixed inset-0 flex min-h-full items-center justify-center overflow-y-auto p-4 sm:p-6">
          <DialogPanel className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-stonehill-dark/10 text-stonehill-dark">
                  <Mail className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <DialogTitle className="text-xl font-bold text-slate-950">
                    Reset your password
                  </DialogTitle>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    Enter the email for an existing Stonehill admin account.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setResetOpen(false)}
                disabled={resetLoading}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stonehill-accent disabled:opacity-50"
                aria-label="Close password reset dialog"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleForgotPassword} className="mt-6 space-y-5">
              <FormField
                id="password-reset-email"
                label="Email Address"
                required
                error={resetError ?? undefined}
              >
                <TextInput
                  id="password-reset-email"
                  type="email"
                  autoComplete="email"
                  autoFocus
                  value={resetEmail}
                  onChange={(event) => setResetEmail(event.target.value)}
                  required
                  placeholder="name@example.com"
                />
              </FormField>

              <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm leading-5 text-amber-900">
                New invitees must accept their invitation and create a password first. Password reset email is only available after the account exists.
              </p>

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setResetOpen(false)}
                  disabled={resetLoading}
                  className="w-full sm:w-auto"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={resetLoading}
                  className="w-full sm:w-auto"
                >
                  {resetLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                      Sending...
                    </>
                  ) : (
                    "Send reset link"
                  )}
                </Button>
              </div>
            </form>
          </DialogPanel>
        </div>
      </Dialog>
    </>
  );
}
