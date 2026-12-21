import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { applyAllDueEndActions } from "@/lib/data/endActions";
import { revalidateCmsModule } from "@/lib/cmsRevalidate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Scheduled job (vercel.json "crons") that applies event and announcement end
 * actions: drafts, archives or trashes items whose end has passed. Vercel
 * calls it with "Authorization: Bearer $CRON_SECRET"; without CRON_SECRET set
 * the job refuses to run. Public pages hide ended items on their own, so a
 * late or missed run only delays the status change shown in the admin.
 */
function authorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: NextRequest) {
  if (!authorized(request)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const results = await applyAllDueEndActions();
    for (const changed of new Set(results.map((result) => result.module))) {
      revalidateCmsModule(changed);
    }
    console.log(`[cron/end-actions] applied ${results.length} end action(s)`);
    return NextResponse.json({
      ok: true,
      applied: results.map(({ module, id, from, to }) => ({ module, id, from, to })),
    });
  } catch (error) {
    console.error("[cron/end-actions] failed:", error);
    return NextResponse.json({ ok: false, error: "End actions failed" }, { status: 500 });
  }
}
