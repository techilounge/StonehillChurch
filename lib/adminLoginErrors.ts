/** An error whose message was written for the person signing in. */
export class AdminSignInError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AdminSignInError";
  }
}

export type LoginErrorView = {
  message: string;
  /** Set when signing in only works from the official admin address. */
  adminUrl?: string;
};

const GENERIC_MESSAGE =
  "We couldn't sign you in right now. Please try again. If it keeps happening, contact the site administrator.";

function errorCode(error: unknown): string {
  const code = (error as { code?: unknown } | null | undefined)?.code;
  return typeof code === "string" ? code : "";
}

// The Firebase API key only accepts requests from approved web addresses.
// Vercel's per-deployment URLs are not on that list, and the SDK turns
// Google's refusal into a code built from the raw message, e.g.
// "auth/permission-denied-on-the-service." or
// "auth/requests-from-referer-https://...-are-blocked."
function isAddressRefused(code: string): boolean {
  return (
    code.startsWith("auth/permission-denied-on-the-service") ||
    code.startsWith("auth/requests-from-referer") ||
    code === "auth/unauthorized-domain"
  );
}

/**
 * Plain-language text for a failed admin sign-in. Never returns raw Firebase
 * or browser error text; callers should log the original error instead.
 */
export function describeLoginError(
  error: unknown,
  currentOrigin: string,
  adminOrigin: string | null,
): LoginErrorView {
  if (error instanceof AdminSignInError) return { message: error.message };

  const code = errorCode(error);

  if (isAddressRefused(code)) {
    return adminOrigin && adminOrigin !== currentOrigin
      ? {
          message: "Signing in isn't available from this web address. Please use the official admin page instead.",
          adminUrl: `${adminOrigin}/admin/login`,
        }
      : {
          message: "Signing in isn't available from this web address. Please contact the site administrator.",
        };
  }

  switch (code) {
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return { message: "The email or password is not correct." };
    case "auth/invalid-email":
      return { message: "Enter a valid email address." };
    case "auth/user-disabled":
      return { message: "This account has been turned off. Please contact the site administrator." };
    case "auth/too-many-requests":
      return { message: "Too many sign-in attempts. Please wait a few minutes and try again." };
    case "auth/network-request-failed":
      return { message: "We couldn't reach the sign-in service. Check your internet connection and try again." };
    default:
      return { message: GENERIC_MESSAGE };
  }
}
