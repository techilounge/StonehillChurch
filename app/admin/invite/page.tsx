import { ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { AcceptInvitePanel } from "@/components/admin/users/AcceptInvitePanel";

// Per-request rendering keeps the admin CSP nonce working.
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Accept Invitation | Stonehill SDA Church",
  robots: { index: false, follow: false },
};

export default function AcceptInvitePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-[460px]">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-stonehill-dark/10 ring-8 ring-stonehill-dark/5">
            <ShieldCheck className="h-8 w-8 text-stonehill-dark" aria-hidden="true" />
          </div>
          <p className="mb-1 text-sm font-bold uppercase tracking-widest text-stonehill-dark">
            Stonehill SDA Church
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Accept Invitation
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-900/70">
            Set up your admin account to finish onboarding.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/60 bg-white px-6 py-10 shadow-xl shadow-stone-200/40 sm:px-10">
          <AcceptInvitePanel />
        </div>

        <div className="mt-8 text-center">
          <p className="text-xs text-slate-900/50">
            &copy; {new Date().getFullYear()} Stonehill Seventh-day Adventist Church. All rights reserved.
          </p>
        </div>
      </div>
    </main>
  );
}
