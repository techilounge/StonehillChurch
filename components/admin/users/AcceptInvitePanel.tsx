"use client";

import { useEffect, useState } from "react";
import { LinkChecking, LinkProblem } from "@/components/admin/LinkStatus";
import { useLinkToken } from "@/components/admin/useLinkToken";
import { AcceptInviteForm } from "./AcceptInviteForm";

type InvitePreview = { email: string; role: string; expiresAt: string | null };
type Lookup = { token: string } & ({ preview: InvitePreview } | { error: string });

const UNAVAILABLE =
  "This invite has expired or is no longer valid. Ask an administrator to send a new one.";

async function lookUpInvite(token: string): Promise<{ preview: InvitePreview } | { error: string }> {
  try {
    const response = await fetch("/api/admin/users/invites/lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    const payload = (await response.json().catch(() => null)) as
      | { ok: true; data: InvitePreview }
      | { ok: false }
      | null;

    if (response.ok && payload?.ok) return { preview: payload.data };
    if (response.status === 429) {
      return { error: "Too many attempts. Please wait a few minutes, then open the link from your email again." };
    }
    if (response.status === 404) return { error: UNAVAILABLE };
  } catch {
    // Fall through to the connection message.
  }
  return { error: "We couldn't check your invite. Check your connection, then open the link from your email again." };
}

export function AcceptInvitePanel() {
  const token = useLinkToken();
  const [lookup, setLookup] = useState<Lookup | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    void lookUpInvite(token).then((result) => {
      if (!cancelled) setLookup({ token, ...result });
    });
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (token === null) {
    return <LinkProblem message="This page needs your invite link. Open the link from your invitation email again." />;
  }
  if (token === undefined || lookup?.token !== token) {
    return <LinkChecking label="Checking your invite…" />;
  }
  if ("error" in lookup) return <LinkProblem message={lookup.error} />;

  return (
    <AcceptInviteForm
      key={token}
      token={token}
      email={lookup.preview.email}
      role={lookup.preview.role}
      expiresAt={lookup.preview.expiresAt}
    />
  );
}
