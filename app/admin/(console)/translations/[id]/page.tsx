import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdminPage } from "@/lib/api/adminSession";
import { getTranslation } from "@/lib/data/translationsAdmin";
import { KIND_LABELS, describePath } from "@/lib/translation/units";
import { AdminPageShell } from "@/components/admin/AdminPageShell";
import { TranslationEditor } from "@/components/admin/translations/TranslationEditor";

export const metadata = {
  title: "Edit Translation | Admin",
};

export default async function TranslationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const docId = decodeURIComponent(id);
  await requireAdminPage("content:update", `/admin/translations/${id}`);
  const detail = await getTranslation(docId);
  if (!detail) notFound();

  return (
    <AdminPageShell
      title={detail.label}
      description={`${KIND_LABELS[detail.kind] ?? detail.kind} · Correct the Spanish or Swahili wording below. Corrections are kept even if the English changes; you will see "Check" when it does.`}
    >
      <Link href="/admin/translations" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-stonehill-primary hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        All translations
      </Link>
      <TranslationEditor
        docId={detail.docId}
        units={detail.units.map((u) => ({
          path: u.path,
          label: describePath(u.path),
          source: u.source,
          es: u.es?.text ?? "",
          sw: u.sw?.text ?? "",
          status: u.status,
        }))}
      />
    </AdminPageShell>
  );
}
