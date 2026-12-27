import { requireAdminPage } from "@/lib/api/adminSession";
import { hasPermission } from "@/lib/permissions";
import { ensureSitePages, listAdminPages } from "@/lib/data/sitePagesAdmin";
import { PagesList } from "@/components/admin/pages/PagesList";
import { AdminPageShell } from "@/components/admin/AdminPageShell";

export const metadata = {
  title: "Pages | Admin",
};

export default async function PagesListPage() {
  const session = await requireAdminPage("content:read", "/admin/pages");

  const canCreate = hasPermission(session, "content:create");
  const canPublish = hasPermission(session, "content:publish");
  const canDelete = hasPermission(session, "content:delete");

  // Every built-in page gets its Pages record the first time someone who can
  // publish opens this list. Until then the site shows the same content from
  // the page definitions, so nothing changes for visitors either way.
  if (canPublish) {
    try {
      await ensureSitePages(session);
    } catch (error) {
      console.error("[admin/pages] Could not set up built-in pages:", error);
    }
  }

  const rows = await listAdminPages(session);

  return (
    <AdminPageShell title="" description="">
      <PagesList
        rows={rows}
        canCreate={canCreate}
        canPublish={canPublish}
        canDelete={canDelete}
        missingSystemPages={rows.filter((r) => r.status === "default").length}
      />
    </AdminPageShell>
  );
}
