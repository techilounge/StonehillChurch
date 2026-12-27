"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ExternalLink, Plus, Search } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { TextInput } from "@/components/forms/TextInput";
import { ConfirmDialog } from "@/components/admin/shared/ConfirmDialog";
import { publishDocumentAction, restoreDocumentAction, unpublishDocumentAction } from "@/app/admin/cms/actions";
import { deleteCustomPageAction, trashCustomPageAction } from "@/app/admin/cms/pageActions";
import type { AdminPageRow } from "@/lib/data/sitePagesAdmin";
import { CHURCH_TIME_ZONE } from "@/lib/utils";

type Filter = "all" | "page" | "custom" | "template" | "trash";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "page", label: "Site pages" },
  { value: "custom", label: "Custom pages" },
  { value: "template", label: "Templates & site-wide" },
  { value: "trash", label: "Trash" },
];

const KIND_LABEL: Record<AdminPageRow["kind"], string> = {
  page: "Site page",
  custom: "Custom page",
  template: "Template",
  global: "Site-wide",
};

function statusBadge(row: AdminPageRow) {
  const map: Record<string, [string, string]> = {
    published: ["Published", "bg-green-100 text-green-800"],
    draft: ["Unpublished", "bg-yellow-100 text-yellow-800"],
    archived: ["Archived", "bg-gray-100 text-gray-800"],
    trashed: ["In Trash", "bg-red-50 text-red-700"],
    default: ["Default content", "bg-slate-100 text-slate-700"],
  };
  const [label, cls] = map[row.status] ?? [row.status, "bg-slate-100 text-slate-700"];
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${cls}`}>{label}</span>;
}

function formatDate(iso: string | null) {
  return iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: CHURCH_TIME_ZONE }) : "—";
}

export function PagesList({
  rows,
  canCreate,
  canPublish,
  canDelete,
  missingSystemPages,
}: {
  rows: AdminPageRow[];
  canCreate: boolean;
  canPublish: boolean;
  canDelete: boolean;
  missingSystemPages: number;
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [filter, setFilter] = React.useState<Filter>("all");
  const [error, setError] = React.useState<string | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [trashing, setTrashing] = React.useState<AdminPageRow | null>(null);
  const [deleting, setDeleting] = React.useState<AdminPageRow | null>(null);
  const [typed, setTyped] = React.useState("");

  const visible = rows.filter((row) => {
    const inTrash = row.status === "trashed" || row.status === "archived";
    if (filter === "trash") {
      if (!inTrash) return false;
    } else {
      if (inTrash) return false;
      if (filter === "template" && row.kind !== "template" && row.kind !== "global") return false;
      if ((filter === "page" || filter === "custom") && row.kind !== filter) return false;
    }
    const q = query.trim().toLowerCase();
    return !q || row.title.toLowerCase().includes(q) || row.route.toLowerCase().includes(q);
  });

  const act = async (id: string, fn: () => Promise<{ ok: boolean; error?: { message: string } }>) => {
    setBusyId(id);
    setError(null);
    const res = await fn();
    if (!res.ok) setError(res.error?.message ?? "Something went wrong.");
    router.refresh();
    setBusyId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Pages</h1>
          <p className="mt-1 text-sm text-slate-600">Every page of the public site. Lists such as events and sermons are managed in their own sections; here you edit the wording, pictures and links around them.</p>
        </div>
        {canCreate && (
          <Button asChild>
            <Link href="/admin/pages/new">
              <Plus className="mr-2 h-4 w-4" /> New page
            </Link>
          </Button>
        )}
      </div>

      {missingSystemPages > 0 && (
        <p className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-600">
          {missingSystemPages} built-in page{missingSystemPages === 1 ? " is" : "s are"} still showing default content. An administrator who can publish sets them up by opening this list.
        </p>
      )}

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <TextInput aria-label="Search pages" placeholder="Search by title or address" className="pl-9" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Filter pages">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              role="tab"
              aria-selected={filter === f.value}
              onClick={() => setFilter(f.value)}
              className={`min-h-[44px] rounded-md px-3 text-sm font-medium ${filter === f.value ? "bg-stonehill-primary text-white" : "bg-white text-slate-700 hover:bg-slate-100"}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Address</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Last updated</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visible.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  No pages match.
                </td>
              </tr>
            )}
            {visible.map((row) => {
              const viewable = row.status === "published" && (row.kind === "custom" || (row.kind === "page" && row.systemKey !== "not-found"));
              return (
                <tr key={row.id ?? row.systemKey}>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{row.title}</div>
                    <div className="text-xs text-slate-500">{KIND_LABEL[row.kind]}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">{row.route}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {statusBadge(row)}
                      {row.hasDraft && <span className="inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">Unpublished changes</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(row.updatedAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap justify-end gap-2">
                      {viewable && (
                        <Button asChild variant="ghost" size="sm">
                          <a href={row.route} target="_blank" rel="noopener noreferrer" aria-label={`View ${row.title}`}>
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </Button>
                      )}
                      {row.id && row.status !== "trashed" && row.status !== "archived" && (
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/admin/pages/${row.id}`}>Edit</Link>
                        </Button>
                      )}
                      {row.kind === "custom" && row.id && canPublish && row.status === "draft" && (
                        <Button variant="outline" size="sm" disabled={busyId === row.id} onClick={() => act(row.id!, () => publishDocumentAction("pages", row.id!))}>
                          Publish
                        </Button>
                      )}
                      {row.kind === "custom" && row.id && canPublish && row.status === "published" && (
                        <Button variant="outline" size="sm" disabled={busyId === row.id} onClick={() => act(row.id!, () => unpublishDocumentAction("pages", row.id!))}>
                          Unpublish
                        </Button>
                      )}
                      {row.kind === "custom" && row.id && canDelete && row.status !== "trashed" && row.status !== "archived" && (
                        <Button variant="ghost" size="sm" disabled={busyId === row.id} onClick={() => setTrashing(row)}>
                          Move to Trash
                        </Button>
                      )}
                      {row.kind === "custom" && row.id && canDelete && (row.status === "trashed" || row.status === "archived") && (
                        <>
                          <Button variant="outline" size="sm" disabled={busyId === row.id} onClick={() => act(row.id!, () => restoreDocumentAction("pages", row.id!))}>
                            Restore
                          </Button>
                          <Button variant="ghost" size="sm" disabled={busyId === row.id} onClick={() => setDeleting(row)}>
                            Delete forever
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500">
        Built-in pages cannot be deleted. The header menu and footer columns are under Menus; the church name, logo, address, phone, email, service times, social links and giving link are under Settings.
      </p>

      <ConfirmDialog
        open={trashing !== null}
        onClose={() => {
          setTrashing(null);
          setTyped("");
        }}
        onConfirm={() => {
          const row = trashing!;
          setTrashing(null);
          act(row.id!, () => trashCustomPageAction(row.id!, typed));
          setTyped("");
        }}
        title="Move this page to the Trash?"
        confirmLabel="Move to Trash"
        confirmDisabled={trashing?.status === "published" && typed.trim() !== trashing?.title.trim()}
        description={
          trashing?.status === "published" ? (
            <div className="space-y-3">
              <p>
                This page is live at <strong>{trashing.route}</strong>. Visitors will see &quot;page not found&quot; there. Type <strong>{trashing.title}</strong> to confirm.
              </p>
              <TextInput aria-label="Page title" value={typed} onChange={(e) => setTyped(e.target.value)} />
            </div>
          ) : (
            "The page can be restored from the Trash."
          )
        }
      />
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          const row = deleting!;
          setDeleting(null);
          act(row.id!, () => deleteCustomPageAction(row.id!));
        }}
        title="Delete this page for good?"
        confirmLabel="Delete forever"
        description="This cannot be undone."
      />
    </div>
  );
}
