"use client";

import { useEffect, useState } from "react";
import { checkDelivery, type DeliveryResult } from "@/app/actions/delivery";
import { Draft } from "@/components/ui/Draft";

const KEY = "pupi_pincode";

const day = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

/** Pincode check: when a pack would arrive. Remembers the last pincode on this device. */
export function DeliveryCheck() {
  const [pincode, setPincode] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<DeliveryResult | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) setPincode(saved);
    } catch {}
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await checkDelivery(pincode);
      setResult(r);
      if (r.ok) localStorage.setItem(KEY, pincode);
    } catch {
      setResult({ ok: false, error: "Couldn't check right now. Try again in a moment." });
    }
    setBusy(false);
  }

  return (
    <div className="mt-8 border-t border-ink/15 pt-6">
      <form onSubmit={onSubmit} className="flex flex-wrap items-center gap-2">
        <label htmlFor="pincode" className="w-full font-semibold">
          Check delivery
        </label>
        <input
          id="pincode"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={6}
          placeholder="6-digit pincode"
          value={pincode}
          onChange={(e) => {
            setPincode(e.target.value.replace(/\D/g, "").slice(0, 6));
            setResult(null);
          }}
          className="h-12 w-44 rounded-full bg-cream px-5 tabular-nums shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--color-ink)_25%,transparent)] outline-none placeholder:text-ink/50 focus-visible:shadow-[inset_0_0_0_2px_var(--color-ink)]"
        />
        <button type="submit" className="btn btn-line min-h-12 px-5" disabled={busy || pincode.length !== 6}>
          {busy ? "Checking" : "Check"}
        </button>
      </form>
      <div role="status" className="mt-3 min-h-6 leading-snug">
        {result?.ok === false && <p className="font-medium">{result.error}</p>}
        {result?.ok && (
          <p>
            {result.from === result.to ? (
              <>
                Delivers by <strong>{day(result.from)}</strong>.
              </>
            ) : (
              <>
                Estimated delivery <strong>{day(result.from)}</strong> to <strong>{day(result.to)}</strong>.
              </>
            )}{" "}
            {result.source === "estimate" && <Draft>estimate: set real times</Draft>}
          </p>
        )}
      </div>
    </div>
  );
}
