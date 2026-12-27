import { requireAdminPage } from "@/lib/api/adminSession";
import { hasPermission } from "@/lib/permissions";
import { redirect } from "next/navigation";
import { getCmsDocument } from "@/lib/data/adminCms";
import { getCustomPageDraft, getSitePageEditorData } from "@/lib/data/sitePagesAdmin";
import { PageBuilderShell } from "@/components/admin/page-builder/PageBuilderShell";
import { SitePageEditor } from "@/components/admin/pages/SitePageEditor";
import { PageContent } from "@/types/content";
import { getSpacingTokens } from "@/lib/data/siteSettings";

export const metadata = {
  title: "Edit page | Admin",
};

export default async function PagesEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isNew = id === "new";
  const session = await requireAdminPage(isNew ? "content:create" : "content:update", `/admin/pages/${id}`);

  const canPublish = hasPermission(session, "content:publish");

  let initialData: (PageContent & { id?: string; systemKey?: string; hasDraft?: boolean }) | null = null;
  let draftInfo: { hasDraft: boolean; isLive: boolean; draftUpdatedAt: string | null } | undefined;
  if (!isNew) {
    initialData = (await getCmsDocument("pages", id, session)) as (PageContent & { id: string; systemKey?: string }) | null;
    if (!initialData) {
      redirect("/admin/pages");
    }

    // Built-in site pages have a structured editor.
    if (typeof initialData.systemKey === "string") {
      const data = await getSitePageEditorData(id, session);
      return (
        <div className="min-h-screen bg-slate-50">
          <SitePageEditor data={data} canEdit={hasPermission(session, "content:update")} canPublish={canPublish} />
        </div>
      );
    }

    // A live custom page opens with its unpublished draft, if it has one.
    const isLive = initialData.status === "published";
    if (isLive) {
      const draft = await getCustomPageDraft(id, session);
      if (draft.fields) initialData = { ...initialData, ...(draft.fields as Partial<PageContent>) };
      draftInfo = { hasDraft: !!draft.fields, isLive, draftUpdatedAt: draft.updatedAt };
    }
  }

  const spacingTokens = await getSpacingTokens();

  return (
    <div className="min-h-screen bg-slate-50">
      <PageBuilderShell
        initialData={initialData}
        canPublish={canPublish}
        spacingTokens={spacingTokens}
        module="pages"
        role={session.role}
        draftInfo={draftInfo}
      />
    </div>
  );
}
