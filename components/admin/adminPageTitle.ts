import { adminNavigation } from "@/components/admin/AdminSidebar";

function humanize(segment: string): string {
  return segment.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * The title shown in the admin header. Item pages (`/admin/<section>/<id>`)
 * use the section name rather than the record id, which is meaningless to
 * editors (for example "Site Site Chrome" or a random Firestore id).
 */
export function adminPageTitle(pathname: string | null | undefined): string {
  const segments = (pathname ?? "").split("/").filter(Boolean);
  if (segments[0] !== "admin" || segments.length < 2) return "Dashboard";
  const section = segments[1];
  const label = adminNavigation.find((item) => item.href === `/admin/${section}`)?.label ?? humanize(section);
  if (segments.length === 2) return label;
  if (segments[2] === "new") return `${label} · New`;
  if (segments[3] === "content") return `${label} · Page content`;
  return `${label} · Edit`;
}
