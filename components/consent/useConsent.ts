"use client";

import { useEffect, useState } from "react";
import { onConsentChange, readConsent, type Consent } from "@/lib/consent";

/** The visitor's cookie choice; null until they make one (or before the page loads). */
export function useConsent() {
  const [consent, setConsent] = useState<Consent | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sync = () => setConsent(readConsent());
    sync();
    setReady(true);
    return onConsentChange(sync);
  }, []);
  return { consent, ready };
}
