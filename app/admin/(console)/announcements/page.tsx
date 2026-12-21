import { requireAdminPage } from "@/lib/api/adminSession";
import { hasPermission } from "@/lib/permissions";
import { listCmsDocuments } from "@/lib/data/adminCms";
import { catchUpEndActions } from "@/lib/data/endActions";
import { CmsModuleList } from "@/components/admin/cms/CmsModuleList";
import { AdminPageShell } from "@/components/admin/AdminPageShell";

export const metadata = {
  title: "announcements | Admin",
};

export default async function AnnouncementsListPage() {
  const session = await requireAdminPage("content:read", "/admin/announcements");

  const canCreate = hasPermission(session, "content:create");
  const canEdit = hasPermission(session, "content:update");
  const canPublish = hasPermission(session, "content:publish");
  const canDelete = hasPermission(session, "content:delete");

  await catchUpEndActions("announcements");
  const data = await listCmsDocuments("announcements", session);

  return (
    <AdminPageShell title="" description="">
      <CmsModuleList 
        module="announcements" 
        data={data} 
        canCreate={canCreate}
        canEdit={canEdit}
        canPublish={canPublish}
        canDelete={canDelete}
      />
    </AdminPageShell>
  );
}
