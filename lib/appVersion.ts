/**
 * The code version this server is running: the Git commit Vercel built from.
 * Empty locally, which turns the admin's "new version" check off.
 */
export function currentAppVersion(): string {
  return process.env.VERCEL_GIT_COMMIT_SHA?.trim() ?? "";
}
