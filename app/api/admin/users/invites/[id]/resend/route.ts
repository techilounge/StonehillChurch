import { NextRequest, NextResponse } from "next/server";
import { adminAppOriginFromRequest } from "@/lib/adminAppUrl";
import { requireAdminSessionForRequest } from "@/lib/api/adminSession";
import { InviteFlowError, resendUserInvite } from "@/lib/data/userInvites";

type RouteContext = { params: Promise<{ id: string }> };

function jsonError(code: string, message: string, status: number) {
  return NextResponse.json({ ok: false, error: { code, message } }, { status });
}

export async function POST(request: NextRequest, context: RouteContext) {
  const auth = await requireAdminSessionForRequest(request, "users:manage");

  if (!auth.ok) {
    return jsonError(auth.reason, auth.message, auth.status);
  }

  const { id } = await context.params;
  if (!id) {
    return jsonError("BAD_REQUEST", "Missing invite id.", 400);
  }

  try {
    const result = await resendUserInvite({
      inviteId: id,
      actor: auth.session,
      origin: adminAppOriginFromRequest(request),
    });
    return NextResponse.json({ ok: true, data: result });
  } catch (error) {
    if (error instanceof InviteFlowError) {
      return jsonError(error.code, error.message, error.status);
    }
    console.error("[invites resend POST] unexpected error:", error);
    return jsonError("INVITE_RESEND_FAILED", "Could not resend invite.", 500);
  }
}
