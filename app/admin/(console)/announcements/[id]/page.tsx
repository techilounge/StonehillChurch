import { requireAdminPage } from "@/lib/api/adminSession";
import { hasPermission } from "@/lib/permissions";
import { redirect } from "next/navigation";
import { getCmsDocument } from "@/lib/data/adminCms";
import { CmsModuleForm } from "@/components/admin/cms/CmsModuleForm";
import { AdminPageShell } from "@/components/admin/AdminPageShell";

export const metadata = {
  title: "Edit announcements | Admin",
};

export default async function AnnouncementsEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isNew = id === "new";
  const session = await requireAdminPage(isNew ? "content:create" : "content:update", `/admin/announcements/${id}`);

  const canPublish = hasPermission(session, "content:publish");

  let initialData = null;
  if (!isNew) {
    initialData = await getCmsDocument("announcements", id, session);
    if (!initialData) {
      redirect("/admin/announcements");
    }
  }

  return (
    <AdminPageShell title="" description="">
      <CmsModuleForm 
        module="announcements" 
        initialData={initialData} 
        canPublish={canPublish}
      />
    </AdminPageShell>
  );
}
