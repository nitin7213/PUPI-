"use client";

import { useState, useTransition } from "react";
import { requestPayoutAction } from "@/app/creators/actions";

/** "Take out my earnings": enabled once the balance reaches the program's minimum. */
export function RequestPayout({ ready, label }: { ready: boolean; label: string }) {
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  return (
    <div className="space-y-2">
      <button
        type="button"
        className="patch-cta patch-cta-solid w-full sm:w-auto"
        disabled={!ready || busy || Boolean(msg?.ok)}
        onClick={() => start(async () => setMsg(await requestPayoutAction()))}
      >
        {busy ? "Sending…" : label}
      </button>
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className="text-sm font-semibold">
          {msg.message}
        </p>
      )}
    </div>
  );
}
