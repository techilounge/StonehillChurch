import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { currentAppVersion } from "@/lib/appVersion";
import { adminLoginRedirectPath, ADMIN_DEFAULT_PATH } from "@/lib/adminRoutes";
import { getCurrentAdminSession } from "@/lib/api/adminSession";

export const dynamic = "force-dynamic";

// Every page in the (console) group needs a signed-in, approved admin. The
// signed-out pages (login, invite, reset-password) live outside this group, so
// the check here never has to decide which path it is on.
export default async function AdminConsoleLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const authResult = await getCurrentAdminSession("admin:access");

  if (!authResult.ok) {
    // The path only picks where to return after sign-in;
    // adminLoginRedirectPath keeps it on /admin.
    const requestHeaders = await headers();
    const pathname = requestHeaders.get("x-stonehill-pathname") ?? "";
    const search = requestHeaders.get("x-stonehill-search") ?? "";
    redirect(
      adminLoginRedirectPath(
        pathname ? `${pathname}${search}` : ADMIN_DEFAULT_PATH,
        authResult.reason,
      ),
    );
  }

  return (
    <AdminShell session={authResult.session} appVersion={currentAppVersion()}>
      {children}
    </AdminShell>
  );
}
