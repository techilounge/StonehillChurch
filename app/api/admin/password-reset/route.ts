import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { adminAppOriginFromRequest } from "@/lib/adminAppUrl";
import {
  completeAdminPasswordReset,
  PasswordResetError,
  requestAdminPasswordReset,
} from "@/lib/data/passwordReset";
import {
  clientIpFromHeaders,
  consumeRateLimit,
  rateLimitHeaders,
  type RateLimitRule,
} from "@/lib/rateLimit";

const requestSchema = z.object({ email: z.email().trim().max(254) });
const completeSchema = z.object({
  token: z.string().trim().min(40).max(200),
  password: z
    .string()
    .min(12, "Password must be at least 12 characters.")
    .max(200)
    .regex(/[A-Za-z]/, "Password must contain at least one letter.")
    .regex(/\d/, "Password must contain at least one number."),
});

const REQUEST_RATE_LIMIT: RateLimitRule = {
  scope: "password-reset-request",
  limit: 5,
  windowMs: 15 * 60 * 1000,
};
const EMAIL_RATE_LIMIT: RateLimitRule = {
  scope: "password-reset-email",
  limit: 3,
  windowMs: 15 * 60 * 1000,
};
const COMPLETE_RATE_LIMIT: RateLimitRule = {
  scope: "password-reset-complete",
  limit: 10,
  windowMs: 15 * 60 * 1000,
};

function emailIdentifier(email: string): string {
  return createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
}

function errorResponse(code: string, message: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({ ok: false, error: { code, message } }, { status, headers });
}

export async function POST(request: NextRequest) {
  const byIp = await consumeRateLimit(
    REQUEST_RATE_LIMIT,
    clientIpFromHeaders(request.headers),
  );
  if (!byIp.allowed) {
    return errorResponse(
      "RATE_LIMITED",
      "Too many reset requests. Please wait a few minutes and try again.",
      429,
      rateLimitHeaders(byIp),
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse("VALIDATION_ERROR", "Enter a valid email address.", 400);
  }

  const byEmail = await consumeRateLimit(EMAIL_RATE_LIMIT, emailIdentifier(parsed.data.email));
  if (!byEmail.allowed) {
    return NextResponse.json({ ok: true, data: { accepted: true } }, { status: 202 });
  }

  try {
    await requestAdminPasswordReset(parsed.data.email, adminAppOriginFromRequest(request));
  } catch (error) {
    // Do not expose whether an account exists or delivery failed.
    console.error("[password reset] request failed:", error);
  }

  return NextResponse.json({ ok: true, data: { accepted: true } }, { status: 202 });
}

export async function PATCH(request: NextRequest) {
  const rateLimit = await consumeRateLimit(
    COMPLETE_RATE_LIMIT,
    clientIpFromHeaders(request.headers),
  );
  if (!rateLimit.allowed) {
    return errorResponse(
      "RATE_LIMITED",
      "Too many attempts. Please wait a few minutes and try again.",
      429,
      rateLimitHeaders(rateLimit),
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = completeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Check the password fields and try again.",
          fieldErrors: z.flattenError(parsed.error).fieldErrors,
        },
      },
      { status: 400 },
    );
  }

  try {
    await completeAdminPasswordReset(parsed.data.token, parsed.data.password);
    return NextResponse.json({ ok: true, data: { passwordReset: true } });
  } catch (error) {
    if (error instanceof PasswordResetError) {
      return errorResponse(error.code, error.message, error.status);
    }
    console.error("[password reset] completion failed:", error);
    return errorResponse(
      "RESET_FAILED",
      "Could not reset the password. Request a new link and try again.",
      500,
    );
  }
}
