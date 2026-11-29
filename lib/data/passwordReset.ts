import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAdminAuth, getAdminFirestore } from "@/lib/firebaseAdmin";
import { collections } from "@/lib/constants/collections";
import { ADMIN_RESET_PASSWORD_PATH } from "@/lib/adminRoutes";
import type { AdminRole } from "@/lib/permissions";

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;
const ADMIN_ROLES = new Set<AdminRole>(["SUPER_ADMIN", "ADMIN", "EDITOR", "VIEWER"]);

type ResetTokenStatus = "pending" | "processing" | "used" | "failed";

type ResetTokenDocument = {
  uid?: unknown;
  status?: unknown;
  expiresAt?: unknown;
};

export class PasswordResetError extends Error {
  constructor(
    public readonly code: "RESET_LINK_INVALID" | "RESET_FAILED",
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "PasswordResetError";
  }
}

function tokenHash(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function emailHash(email: string): string {
  return createHash("sha256").update(email).digest("hex");
}

function timestampMillis(value: unknown): number | null {
  if (value instanceof Timestamp) return value.toMillis();
  if (value instanceof Date) return value.getTime();
  return null;
}

function resetLink(origin: string, token: string): string {
  const url = new URL(ADMIN_RESET_PASSWORD_PATH, origin);
  url.searchParams.set("token", token);
  return url.toString();
}

async function sendResetEmail(to: string, link: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) throw new Error("RESEND_API_KEY is not configured.");

  const from =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    process.env.RESEND_FROM?.trim() ||
    "Stonehill SDA Church <onboarding@resend.dev>";

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to,
      subject: "Reset your Stonehill Admin password",
      text: [
        "A password reset was requested for your Stonehill Admin account.",
        "This link expires in 30 minutes and can be used only once.",
        "",
        link,
        "",
        "If you did not request this change, you can ignore this email.",
      ].join("\n"),
      html: `
        <p>A password reset was requested for your Stonehill Admin account.</p>
        <p>This link expires in 30 minutes and can be used only once.</p>
        <p><a href="${link}">Reset your password</a></p>
        <p>If you did not request this change, you can ignore this email.</p>
      `,
    }),
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as
      | { message?: unknown; error?: unknown }
      | null;
    const detail =
      typeof payload?.message === "string"
        ? payload.message
        : typeof payload?.error === "string"
          ? payload.error
          : `Resend returned ${response.status}.`;
    throw new Error(detail);
  }
}

/**
 * Creates and emails a server-owned reset token for an approved admin.
 * Callers must always return the same public response, including when no
 * eligible account exists, to prevent email-address enumeration.
 */
export async function requestAdminPasswordReset(email: string, origin: string): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();
  const auth = getAdminAuth();
  const db = getAdminFirestore();

  let uid: string;
  try {
    uid = (await auth.getUserByEmail(normalizedEmail)).uid;
  } catch (error) {
    if ((error as { code?: unknown })?.code === "auth/user-not-found") return;
    throw error;
  }

  const profile = await db.collection(collections.users).doc(uid).get();
  const profileData = profile.data();
  if (
    !profile.exists ||
    profileData?.approved !== true ||
    profileData?.disabled === true ||
    !ADMIN_ROLES.has(profileData?.role as AdminRole)
  ) {
    return;
  }

  const token = randomBytes(32).toString("base64url");
  const ref = db.collection(collections.passwordResetTokens).doc(tokenHash(token));
  await ref.create({
    uid,
    emailHash: emailHash(normalizedEmail),
    status: "pending" satisfies ResetTokenStatus,
    createdAt: FieldValue.serverTimestamp(),
    expiresAt: Timestamp.fromMillis(Date.now() + RESET_TOKEN_TTL_MS),
  });

  try {
    await sendResetEmail(normalizedEmail, resetLink(origin, token));
  } catch (error) {
    await ref.delete().catch(() => undefined);
    throw error;
  }
}

/** Claims a reset token once, updates Firebase Auth, and revokes old sessions. */
export async function completeAdminPasswordReset(token: string, password: string): Promise<void> {
  const db = getAdminFirestore();
  const ref = db.collection(collections.passwordResetTokens).doc(tokenHash(token));
  let uid = "";

  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    const data = snapshot.data() as ResetTokenDocument | undefined;
    const expiresAt = timestampMillis(data?.expiresAt);

    if (
      !snapshot.exists ||
      data?.status !== "pending" ||
      typeof data.uid !== "string" ||
      !expiresAt ||
      expiresAt <= Date.now()
    ) {
      throw new PasswordResetError(
        "RESET_LINK_INVALID",
        "This password reset link is invalid, expired, or has already been used.",
        410,
      );
    }

    uid = data.uid;
    transaction.set(
      ref,
      {
        status: "processing" satisfies ResetTokenStatus,
        claimedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
  });

  try {
    const auth = getAdminAuth();
    await auth.updateUser(uid, { password });
    await auth.revokeRefreshTokens(uid);
    await ref.set(
      {
        status: "used" satisfies ResetTokenStatus,
        usedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
  } catch {
    await ref
      .set(
        {
          status: "failed" satisfies ResetTokenStatus,
          failedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      )
      .catch(() => undefined);
    throw new PasswordResetError(
      "RESET_FAILED",
      "Could not reset the password. Request a new link and try again.",
      500,
    );
  }
}
