import { requireAdminPage } from "@/lib/api/adminSession";
import { hasPermission } from "@/lib/permissions";
import { listCmsDocuments } from "@/lib/data/adminCms";
import { CmsModuleList } from "@/components/admin/cms/CmsModuleList";
import { AdminPageShell } from "@/components/admin/AdminPageShell";

export const metadata = {
  title: "Leader Categories | Admin",
};

export default async function LeaderCategoriesListPage() {
  const session = await requireAdminPage("content:read", "/admin/leader-categories");

  const canCreate = hasPermission(session, "content:create");
  const canEdit = hasPermission(session, "content:update");
  const canPublish = hasPermission(session, "content:publish");
  const canDelete = hasPermission(session, "content:delete");

  const data = await listCmsDocuments("leaderCategories", session);

  return (
    <AdminPageShell title="" description="">
      <CmsModuleList
        module="leaderCategories"
        data={data}
        canCreate={canCreate}
        canEdit={canEdit}
        canPublish={canPublish}
        canDelete={canDelete}
      />
    </AdminPageShell>
  );
}
