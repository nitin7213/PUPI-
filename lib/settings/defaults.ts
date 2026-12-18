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
  program: {
    enabled: true,
    buyerPercent: 10,
    commissionPercent: 10,
    minPayout: 1000,
    copy: {
      heading: "Wear it. Share it. Earn.",
      intro: "The PUPI creator program. Get your own code: your followers get {buyer}% off their pack, and you earn {commission}% of every order that uses it.",
      steps: [
        { title: "Sign in", text: "Create a PUPI account, or sign in to yours." },
        { title: "Tell us your Instagram", text: "Your handle, and a UPI ID for payouts if you have it ready." },
        { title: "Get your code", text: "Your own code and share link, straight away. Your followers get {buyer}% off." },
        { title: "Share and earn", text: "Every order with your code earns you {commission}% of it. Take it out once you have ₹{min}." },
      ],
      payoutNote: "You can request a payout once you've earned ₹{min}. Payout timing and method are confirmed with you when you join.",
      codeHeading: "Your creator code",
      codeText: "For every creator, big or small. No calls, no contracts: just your code.",
      collabHeading: "Want a bigger collab?",
      collabText: "Got a big following and want a proper partnership? Tell us about you and the PUPI team will reach out. These are planned together with you, not commission based.",
    },
  },
  coupons: { items: [{ code: "PUPI10", kind: "percent", value: 10, active: true, minTotal: 0, ends: "" }] },
  banner: { items: [{ id: "pupi10", text: "Use coupon PUPI10 for 10% off your pack", code: "PUPI10", link: "", active: true }] },
};
