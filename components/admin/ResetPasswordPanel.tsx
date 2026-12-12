"use client";

import { LinkChecking, LinkProblem } from "./LinkStatus";
import { ResetPasswordForm } from "./ResetPasswordForm";
import { useLinkToken } from "./useLinkToken";

export function ResetPasswordPanel() {
  const token = useLinkToken();

  if (token === undefined) return <LinkChecking label="Opening your reset link…" />;
  if (token === null) {
    return (
      <LinkProblem message="This page needs your password reset link. Open the link from your email again, or request a new one from the sign-in page." />
    );
  }
  return <ResetPasswordForm key={token} token={token} />;
}
