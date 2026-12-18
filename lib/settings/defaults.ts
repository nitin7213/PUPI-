import { defaultPack } from "@/pack.config";
import { faqs } from "@/content/home";
import type { Settings } from "./types";

/** What a brand-new site starts with, before anything is saved in /admin. */
export const defaultSettings: Settings = {
  pack: defaultPack,
  content: {
    creators: [],
    faqs,
    policies: { privacy: { body: "" }, terms: { body: "" }, shipping: { body: "" }, returns: { body: "" } },
    delivery: { dispatchDays: 1, transitDays: [3, 6], skipSundays: true },
    business: { legalName: "", email: "", phone: "", address: "", hours: "" },
    social: { instagram: "", youtube: "", facebook: "" },
    specs: [
      { label: "Material", value: "Hydrocolloid" },
      { label: "Thickness", value: "" },
      { label: "Use", value: "Single use" },
    ],
  },
  site: { launchReady: false, gaId: "" },
  shopify: {
    domain: "",
    productHandle: "pupi-custom-pack",
    apiVersion: "2026-10",
    storefrontToken: "",
    storefrontTokenKind: "private",
    adminToken: "",
    customerClientId: "",
    shopId: "",
  },
  customers: { googleClientId: "", googleClientSecret: "" },
  email: { provider: "", apiKey: "", fromEmail: "", fromName: "PUPI" },
  coupons: { items: [{ code: "PUPI10", kind: "percent", value: 10, active: true, minTotal: 0, ends: "" }] },
  banner: { items: [{ id: "pupi10", text: "Use coupon PUPI10 for 10% off your pack", code: "PUPI10", link: "", active: true }] },
};
