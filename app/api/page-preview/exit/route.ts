import { cookies, draftMode } from "next/headers";
import { PREVIEW_COOKIE } from "@/lib/sitePages/previewToken";

/** Leaves preview mode (the "Exit preview" button) and returns to the live site. */
export async function POST(request: Request) {
  (await draftMode()).disable();
  (await cookies()).delete(PREVIEW_COOKIE);
  // Go back to the same page, now showing the published version.
  const referer = request.headers.get("referer");
  let path = "/";
  if (referer) {
    try {
      const url = new URL(referer);
      if (url.origin === new URL(request.url).origin) path = url.pathname;
    } catch {
      // ignore a malformed referer
    }
  }
  return new Response(null, { status: 303, headers: { location: path, "cache-control": "no-store" } });
}
