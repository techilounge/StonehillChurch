import { NextResponse } from "next/server";
import { currentAppVersion } from "@/lib/appVersion";

export const dynamic = "force-dynamic";

/**
 * The version the current production deployment runs. Open admin tabs compare
 * it with the version they were loaded from and offer a reload when it differs.
 * Public on purpose: it only returns the commit of this public repository.
 */
export async function GET() {
  return NextResponse.json({ version: currentAppVersion() }, { headers: { "Cache-Control": "no-store" } });
}
