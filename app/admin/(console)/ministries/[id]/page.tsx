import { requireAdminPage } from "@/lib/api/adminSession";
import { hasPermission } from "@/lib/permissions";
import { redirect } from "next/navigation";
import { getCmsDocument } from "@/lib/data/adminCms";
import { PageBuilderShell } from "@/components/admin/page-builder/PageBuilderShell";
import { getSpacingTokens } from "@/lib/data/siteSettings";
import type { Ministry } from "@/types/content";

export const metadata = {
  title: "Edit ministries | Admin",
};

export default async function MinistriesEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isNew = id === "new";
  const session = await requireAdminPage(isNew ? "content:create" : "content:update", `/admin/ministries/${id}`);

  const canPublish = hasPermission(session, "content:publish");

  let initialData: (Ministry & { id?: string }) | null = null;
  if (!isNew) {
    initialData = (await getCmsDocument("ministries", id, session)) as (Ministry & { id: string }) | null;
    if (!initialData) {
      redirect("/admin/ministries");
    }
  }

  const spacingTokens = await getSpacingTokens();

  return (
    <div className="min-h-screen bg-slate-50">
      <PageBuilderShell
        initialData={initialData}
        canPublish={canPublish}
        spacingTokens={spacingTokens}
        module="ministries"
        role={session.role}
      />
    </div>
  );
}
