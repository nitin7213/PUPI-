/**
 * Brand constants, plus the live store details. The store details (delivery,
 * contact, specs, launch switch, analytics) are edited from /admin; the
 * values below are only the starting point.
 */
import type { ContentSettings, SiteSettings } from "@/lib/settings/types";

export const site = {
  name: "PUPI",
  fullName: "Protective Ultra-thin Patch Indicator",
  tagline: "Wear with confidence. Wear pupi.",
  description:
    "PUPI is an ultra-thin hydrocolloid patch that covers a spot, absorbs fluid, and turns cloudy to show you when it has.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",

  /** Browser tab behaviour (Page Visibility API). */
  tab: {
    title: "PUPI — Wear with confidence. Wear pupi.",
    awayTitle: "Hey, your PUPI is waiting!",
    awayIcon: "/favicon-away.svg",
  },

  // ---- live values (set from /admin) ----
  launchReady: false,
  gaId: "",
  specs: [] as ContentSettings["specs"],
  delivery: { dispatchDays: 1, transitDays: [3, 6] as [number, number], skipSundays: true },
  business: { legalName: "", email: "", phone: "", address: "", hours: "" },
  social: { instagram: "", youtube: "", facebook: "" },
};

export function applySite(s: SiteSettings, c?: ContentSettings) {
  site.launchReady = s.launchReady;
  site.gaId = s.gaId;
  if (c) {
    site.specs = c.specs;
    site.delivery = c.delivery;
    site.business = c.business;
    site.social = c.social;
  }
}
