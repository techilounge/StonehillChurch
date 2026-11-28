import type { NextRequest } from "next/server";

function normalizeOrigin(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;

  try {
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(candidate);
    return url.protocol === "http:" || url.protocol === "https:" ? url.origin : null;
  } catch {
    return null;
  }
}

export function adminAppOriginFromRequest(request: NextRequest): string {
  return (
    normalizeOrigin(process.env.ADMIN_APP_URL) ??
    normalizeOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL) ??
    normalizeOrigin(process.env.NEXT_PUBLIC_SITE_URL) ??
    request.nextUrl.origin
  );
}
