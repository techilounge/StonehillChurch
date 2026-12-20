import { redirect } from "next/navigation";

// Admin pages must render per request so proxy.ts can nonce their scripts.
export const dynamic = "force-dynamic";

export default function AdminIndexPage() {
  redirect("/admin/dashboard");
}
