/**
 * Cookie consent, kept in a first-party cookie for a year.
 *  - necessary: always on (cart, sign-in, admin, this choice itself)
 *  - analytics: Google Analytics, if a measurement ID is set in /admin
 *  - marketing: embedded social posts (Instagram sets its own cookies)
 */
export type Consent = { analytics: boolean; marketing: boolean; at: string };

const COOKIE = "pupi_consent";
const EVENT = "pupi-consent";
export const OPEN_EVENT = "pupi-consent-open";

export function readConsent(): Consent | null {
  if (typeof document === "undefined") return null;
  const raw = document.cookie.split("; ").find((c) => c.startsWith(`${COOKIE}=`));
  if (!raw) return null;
  try {
    const v = JSON.parse(decodeURIComponent(raw.slice(COOKIE.length + 1)));
    return typeof v === "object" && v ? { analytics: !!v.analytics, marketing: !!v.marketing, at: String(v.at ?? "") } : null;
  } catch {
    return null;
  }
}

export function saveConsent(choice: { analytics: boolean; marketing: boolean }) {
  const value: Consent = { ...choice, at: new Date().toISOString() };
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${COOKIE}=${encodeURIComponent(JSON.stringify(value))}; Max-Age=${60 * 60 * 24 * 365}; Path=/; SameSite=Lax${secure}`;
  window.dispatchEvent(new Event(EVENT));
}

export function onConsentChange(fn: () => void) {
  window.addEventListener(EVENT, fn);
  return () => window.removeEventListener(EVENT, fn);
}

/** Reopen the cookie choices (footer link, or an embed asking for permission). */
export function openConsent() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}
