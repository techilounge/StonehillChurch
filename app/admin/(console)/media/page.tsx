import { AdminPageShell } from "@/components/admin/AdminPageShell";
import { MediaManager } from "@/components/admin/media/MediaManager";
import { requireAdminPage } from "@/lib/api/adminSession";

export default async function MediaAdminPage() {
  await requireAdminPage("media:read", "/admin/media");

  return (
    <AdminPageShell title="Media" description="Manage Firebase Storage uploads and reusable media assets.">
      <MediaManager />
    </AdminPageShell>
  );
}
