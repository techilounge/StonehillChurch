import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface AdminEmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: React.ReactNode;
  /** The next step, e.g. a "New …" link or a "Clear search" button. */
  action?: React.ReactNode;
  className?: string;
}

/**
 * Empty and no-results state for admin lists (UI-002). Use one wording for a
 * module with nothing in it yet (explain it, offer to create) and another for
 * a search or filter that matched nothing (say so, offer to clear it).
 */
export function AdminEmptyState({ icon: Icon, title, description, action, className }: AdminEmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-200 bg-white px-6 py-12 text-center",
        className,
      )}
    >
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-50">
        <Icon className="h-7 w-7 text-stonehill-accent" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-base font-semibold text-slate-900">{title}</h2>
      {description && <p className="mt-1 max-w-md text-sm text-slate-900/65">{description}</p>}
      {action && <div className="mt-6 flex flex-wrap items-center justify-center gap-3">{action}</div>}
    </div>
  );
}
