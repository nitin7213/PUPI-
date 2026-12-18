/**
 * Single integration point for analytics. Events follow GA4 e-commerce names.
 * If GA4 is loaded (NEXT_PUBLIC_GA_MEASUREMENT_ID) they go to gtag; they are
 * always pushed to window.dataLayer so a tag manager can pick them up.
 * Shopify's own analytics cover checkout and orders.
 */
type EventName = "view_item" | "add_to_cart" | "remove_from_cart" | "view_cart" | "begin_checkout";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function track(event: EventName, params: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  if (typeof window.gtag === "function") window.gtag("event", event, params);
  else (window.dataLayer ??= []).push({ event, ...params });
}
