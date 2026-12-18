"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { OPEN_EVENT, saveConsent } from "@/lib/consent";
import { useConsent } from "./useConsent";

/**
 * Asks before any non-essential cookie is set. Shows on the first visit, and
 * again from "Cookie settings" in the footer.
 */
export function ConsentBanner() {
  const { consent, ready } = useConsent();
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    if (ready && !consent) setOpen(true);
  }, [ready, consent]);

  useEffect(() => {
    const reopen = () => {
      setAnalytics(!!consent?.analytics);
      setMarketing(!!consent?.marketing);
      setDetails(true);
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, reopen);
    return () => window.removeEventListener(OPEN_EVENT, reopen);
  }, [consent]);

  // While open, the floating cart steps aside.
  useEffect(() => {
    if (open) document.documentElement.dataset.consent = "";
    else delete document.documentElement.dataset.consent;
  }, [open]);

  if (!open) return null;

  const choose = (a: boolean, m: boolean) => {
    saveConsent({ analytics: a, marketing: m });
    setOpen(false);
    setDetails(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="consent-title"
      className="pop fixed inset-x-3 bottom-3 z-50 mx-auto max-w-lg rounded-[1.75rem] bg-cream p-5 shadow-2xl shadow-black/25 ring-1 ring-[color-mix(in_srgb,var(--color-ink)_12%,transparent)] md:right-auto md:left-6 md:mx-0"
      style={{ marginBottom: "env(safe-area-inset-bottom)" }}
    >
      <h2 id="consent-title" className="text-lg font-bold tracking-tight">
        Cookies on PUPI
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-ink/80">
        We use cookies to keep your cart, sign-in and choices working. With your OK we also use them to count visits
        and to show Instagram posts. Read our{" "}
        <Link href="/privacy" className="underline underline-offset-2">
          privacy policy
        </Link>
        .
      </p>

      {details && (
        <fieldset className="mt-4 space-y-2">
          <legend className="sr-only">Choose cookies</legend>
          <label className="flex items-start gap-3 rounded-2xl bg-blush/60 p-3 text-sm">
            <input type="checkbox" checked disabled className="mt-0.5 size-4 accent-[var(--color-ink)]" />
            <span>
              <strong className="block">Necessary</strong>Cart, sign-in and this choice. Always on.
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-blush/60 p-3 text-sm">
            <input type="checkbox" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} className="mt-0.5 size-4 accent-[var(--color-ink)]" />
            <span>
              <strong className="block">Analytics</strong>Counts visits and what people use, so we can improve the site.
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-blush/60 p-3 text-sm">
            <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="mt-0.5 size-4 accent-[var(--color-ink)]" />
            <span>
              <strong className="block">Social media</strong>Shows creators' Instagram posts. Instagram sets its own cookies.
            </span>
          </label>
        </fieldset>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {details ? (
          <button type="button" onClick={() => choose(analytics, marketing)} className="btn btn-ink min-h-11 flex-1 px-5 text-sm">
            Save choices
          </button>
        ) : (
          <>
            <button type="button" onClick={() => choose(true, true)} className="btn btn-ink min-h-11 flex-1 px-5 text-sm">
              Accept all
            </button>
            <button type="button" onClick={() => choose(false, false)} className="btn btn-line min-h-11 flex-1 px-5 text-sm">
              Only necessary
            </button>
            <button type="button" onClick={() => setDetails(true)} className="min-h-11 px-3 text-sm font-semibold underline underline-offset-4">
              Choose
            </button>
          </>
        )}
      </div>
    </div>
  );
}
