import Link from "next/link";
import { Loader2 } from "lucide-react";

export function LinkChecking({ label }: { label: string }) {
  return (
    <p role="status" className="flex items-center justify-center gap-2 py-6 text-sm text-slate-600">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      {label}
    </p>
  );
}

export function LinkProblem({ message }: { message: string }) {
  return (
    <div className="space-y-4 text-center">
      <p
        role="alert"
        className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium leading-6 text-red-700"
      >
        {message}
      </p>
      <Link
        href="/admin/login"
        className="inline-flex min-h-11 items-center text-sm font-medium text-stonehill-dark hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-stonehill-accent"
      >
        Go to sign in
      </Link>
    </div>
  );
}
