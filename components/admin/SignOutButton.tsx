"use client";

import { useTransition } from "react";
import { logoutAction } from "@/app/admin/actions";

/**
 * Signs the admin out and goes to the shop. It replaces the page in the
 * browser's history, so pressing Back doesn't bring the admin pages up again.
 */
export function SignOutButton({ className = "" }: { className?: string }) {
  const [busy, start] = useTransition();
  return (
    <button
      type="button"
      disabled={busy}
      className={className}
      onClick={() =>
        start(async () => {
          await logoutAction();
          window.location.replace("/");
        })
      }
    >
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}
