import { redirect } from "next/navigation";
import { requireAdminPage } from "@/lib/api/adminSession";
import { hasPermission } from "@/lib/permissions";
import { getSitePageEditorData } from "@/lib/data/sitePagesAdmin";
import { PageBuilderShell } from "@/components/admin/page-builder/PageBuilderShell";
import { getSpacingTokens } from "@/lib/data/siteSettings";

export const metadata = {
  title: "Edit page content | Admin",
};

/**
 * The page-builder body of a built-in page (About). Saving stores it in the
 * page's draft; it goes live when the page is published from its editor.
 */
export default async function SitePageContentEditor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireAdminPage("content:update", `/admin/pages/${id}/content`);
  const data = await getSitePageEditorData(id, session).catch(() => null);
  if (!data || data.defKey !== "about") redirect(`/admin/pages/${id}`);

  const current = data.draft ?? data.live;
  const builderData = current.builderData ?? { version: "1.0", sections: [] };
  const spacingTokens = await getSpacingTokens();

  return (
    <div className="min-h-screen bg-slate-50">
      <PageBuilderShell
        initialData={{ id, title: current.body.title, builderData }}
        canPublish={hasPermission(session, "content:publish")}
        spacingTokens={spacingTokens}
        module="pages"
        role={session.role}
        siteContent={{ pageId: id, backHref: `/admin/pages/${id}`, title: current.body.title }}
      />
    </div>
  );
}
