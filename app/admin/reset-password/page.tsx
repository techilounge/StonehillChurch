import Link from "next/link";
import type { Metadata } from "next";
import { KeyRound, ArrowLeft } from "lucide-react";
import { ResetPasswordForm } from "@/components/admin/ResetPasswordForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Reset Admin Password | Stonehill SDA Church",
  robots: { index: false, follow: false },
};

type ResetPasswordPageProps = {
  searchParams: Promise<{ token?: string | string[] }>;
};

export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token.trim() : "";

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-slate-50 px-4 py-20 sm:px-6 lg:px-8">
      <div className="absolute left-4 top-4 sm:left-8 sm:top-8">
        <Link
          href="/admin/login"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-200/50 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stonehill-accent"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to sign in</span>
        </Link>
      </div>

      <div className="w-full max-w-[460px]">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-stonehill-dark/10 ring-8 ring-stonehill-dark/5">
            <KeyRound className="h-8 w-8 text-stonehill-dark" aria-hidden="true" />
          </div>
          <p className="mb-1 text-sm font-bold uppercase tracking-widest text-stonehill-dark">
            Stonehill SDA Church
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Reset Password
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-700">
            Choose a new password for your Admin Console account.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/60 bg-white px-5 py-8 shadow-xl shadow-stone-200/40 sm:px-10 sm:py-10">
          {token ? (
            <ResetPasswordForm token={token} />
          ) : (
            <div className="space-y-4 text-center">
              <p className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium leading-6 text-red-700">
                This password reset link is incomplete. Request a new link from the sign-in page.
              </p>
              <Link
                href="/admin/login"
                className="inline-flex min-h-11 items-center text-sm font-medium text-stonehill-dark hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stonehill-accent"
              >
                Return to sign in
              </Link>
            </div>
          )}
        </div>

        <p className="mt-8 text-center text-xs text-slate-500">
          &copy; {new Date().getFullYear()} Stonehill Seventh-day Adventist Church. All rights reserved.
        </p>
      </div>
    </main>
  );
}
