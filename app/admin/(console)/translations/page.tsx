import Link from "next/link";
import { requireAdminPage } from "@/lib/api/adminSession";
import { hasPermission } from "@/lib/permissions";
import { listTranslations, type StatusCounts } from "@/lib/data/translationsAdmin";
import { KIND_LABELS } from "@/lib/translation/units";
import { AdminPageShell } from "@/components/admin/AdminPageShell";
import { TranslateAllButton } from "@/components/admin/translations/TranslateAllButton";

export const metadata = {
  title: "Translations | Admin",
};

// "Translate everything now" can take a while on the first run.
export const maxDuration = 300;

function Counts({ counts }: { counts: StatusCounts }) {
  return (
    <span className="flex flex-wrap gap-1.5 text-xs">
      {counts.stale > 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">{counts.stale} to check</span>}
      {counts.edited > 0 && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-800">{counts.edited} edited</span>}
      {counts.auto > 0 && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">{counts.auto} automatic</span>}
      {counts.missing > 0 && <span className="rounded-full bg-slate-50 px-2 py-0.5 text-slate-500 ring-1 ring-slate-200">{counts.missing} not yet</span>}
    </span>
  );
}

export default async function TranslationsPage() {
  const session = await requireAdminPage("content:update", "/admin/translations");
  const canTranslateAll = hasPermission(session, "content:publish");
  const rows = await listTranslations();
  const toCheck = rows.filter((r) => r.counts.es.stale + r.counts.sw.stale > 0).length;

  return (
    <AdminPageShell
      title="Translations"
      description="Spanish and Swahili versions of published content. Text is translated automatically by Google the first time it is shown; correct anything here and your wording is kept, even when the English changes later."
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-5 shadow-soft sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-slate-600">
            <p>
              <span className="font-semibold text-slate-900">{rows.length}</span> translated items
              {toCheck > 0 && (
                <>
                  {" · "}
                  <span className="font-semibold text-amber-800">{toCheck} need checking</span> (the English changed after someone corrected the translation)
                </>
              )}
            </p>
            <p className="mt-1">Drafts are never sent for translation. Only new or changed text is sent again.</p>
          </div>
          {canTranslateAll && <TranslateAllButton />}
        </div>

        {rows.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
            Nothing has been translated yet. Use “Translate everything now”, or open the site in Spanish or Swahili.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-soft">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3">Content</th>
                  <th scope="col" className="px-4 py-3">Type</th>
                  <th scope="col" className="px-4 py-3">Español</th>
                  <th scope="col" className="px-4 py-3">Kiswahili</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr key={row.docId} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Link href={`/admin/translations/${encodeURIComponent(row.docId)}`} className="font-medium text-stonehill-primary hover:underline">
                        {row.label}
                      </Link>
                      <span className="block text-xs text-slate-500">{row.units} text fields</span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{KIND_LABELS[row.kind] ?? row.kind}</td>
                    <td className="px-4 py-3"><Counts counts={row.counts.es} /></td>
                    <td className="px-4 py-3"><Counts counts={row.counts.sw} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminPageShell>
  );
}
