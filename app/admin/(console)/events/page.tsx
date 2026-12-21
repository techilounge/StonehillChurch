import { requireAdminPage } from "@/lib/api/adminSession";
import { hasPermission } from "@/lib/permissions";
import { listCmsDocuments } from "@/lib/data/adminCms";
import { catchUpEndActions } from "@/lib/data/endActions";
import { CmsModuleList } from "@/components/admin/cms/CmsModuleList";
import { AdminPageShell } from "@/components/admin/AdminPageShell";

export const metadata = {
  title: "events | Admin",
};

export default async function EventsListPage() {
  const session = await requireAdminPage("content:read", "/admin/events");

  const canCreate = hasPermission(session, "content:create");
  const canEdit = hasPermission(session, "content:update");
  const canPublish = hasPermission(session, "content:publish");
  const canDelete = hasPermission(session, "content:delete");

  await catchUpEndActions("events");
  const data = await listCmsDocuments("events", session);

  return (
    <AdminPageShell title="" description="">
      <CmsModuleList 
        module="events" 
        data={data} 
        canCreate={canCreate}
        canEdit={canEdit}
        canPublish={canPublish}
        canDelete={canDelete}
      />
    </AdminPageShell>
  );
}
