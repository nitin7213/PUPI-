import "server-only";
import { randomBytes } from "crypto";
import { readKey, writeKey } from "@/lib/server/store";
import { getSettings, saveSection } from "@/lib/settings/server";
import type { Coupon } from "@/lib/settings/types";

/**
 * The creator program.
 *  - Creators with a code (anyone, after signing in): they get their own coupon.
 *    Buyers get the program's % off with it; the creator earns their
 *    commission % of each order that used it. The team pays them out.
 *  - Collab requests (bigger creators): saved for the team to follow up.
 */
export type Affiliate = {
  email: string;
  name: string;
  handle: string;
  code: string;
  /** % of each order's value the creator earns */
  commission: number;
  /** where to send payouts (UPI ID), optional */
  upi: string;
  status: "active" | "paused";
  joinedAt: string;
  /** total paid out so far, in rupees */
  paid: number;
  /** set when the creator asks for a payout; cleared when the team marks it paid */
  payoutRequest?: { amount: number; at: string };
};

export type Collab = {
  id: string;
  email: string;
  name: string;
  handle: string;
  followers: string;
  phone: string;
  message: string;
  createdAt: string;
  status: "new" | "contacted" | "closed";
};

export const cleanHandle = (h: string) => "@" + String(h ?? "").trim().replace(/^@+/, "").replace(/[^A-Za-z0-9._]/g, "").slice(0, 30);

export async function listAffiliates() {
  return (await readKey<Affiliate[]>("affiliates")) ?? [];
}
export async function saveAffiliates(list: Affiliate[]) {
  await writeKey("affiliates", list);
}
export async function getAffiliate(email: string) {
  return (await listAffiliates()).find((a) => a.email === email) ?? null;
}

/** ANANYA10 from @ananya and 10% off; a number is added if it's taken. */
function makeCode(handle: string, percent: number, taken: Set<string>) {
  const base = handle.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 10) || "PUPI";
  let code = `${base}${percent}`;
  for (let n = 2; taken.has(code); n++) code = `${base}${percent}${n}`;
  return code;
}

/** Give a signed-in shopper their creator code. Also creates it as a coupon. */
export async function joinProgram(person: { email: string; name: string }, handleIn: string, upi: string) {
  const settings = await getSettings();
  const existing = await getAffiliate(person.email);
  if (existing) return existing;
  const handle = cleanHandle(handleIn);
  const coupons = settings.coupons.items;
  const code = makeCode(handle, settings.program.buyerPercent, new Set(coupons.map((c) => c.code)));
  const affiliate: Affiliate = {
    email: person.email,
    name: person.name,
    handle,
    code,
    commission: settings.program.commissionPercent,
    upi: String(upi ?? "").trim().slice(0, 60),
    status: "active",
    joinedAt: new Date().toISOString(),
    paid: 0,
  };
  const coupon: Coupon = { code, kind: "percent", value: settings.program.buyerPercent, active: true, minTotal: 0, ends: "", creator: person.email };
  await saveSection("coupons", { items: [...coupons, coupon] });
  await saveAffiliates([...(await listAffiliates()), affiliate]);
  return affiliate;
}

export async function listCollabs() {
  return (await readKey<Collab[]>("collabs")) ?? [];
}
export async function getCollab(email: string) {
  return (await listCollabs()).find((c) => c.email === email) ?? null;
}
export async function addCollab(c: Omit<Collab, "id" | "createdAt" | "status">) {
  const list = await listCollabs();
  const entry: Collab = { ...c, id: randomBytes(6).toString("hex"), createdAt: new Date().toISOString(), status: "new" };
  await writeKey("collabs", [entry, ...list.filter((x) => x.email !== c.email)]);
  return entry;
}
export async function saveCollabs(list: Collab[]) {
  await writeKey("collabs", list);
}

/** Fill {buyer}, {commission} and {min} in the program page's wording. */
export function fillCopy(text: string, p: { buyerPercent: number; commissionPercent: number; minPayout: number }) {
  return text
    .replaceAll("{buyer}", String(p.buyerPercent))
    .replaceAll("{commission}", String(p.commissionPercent))
    .replaceAll("{min}", p.minPayout.toLocaleString("en-IN"));
}

/**
 * A creator's money: sales from Shopify orders that used their code (null
 * before Shopify is connected), what that earns them, what's been paid, and
 * what's left to take out.
 */
export async function earningsFor(a: Affiliate) {
  const { getShopifyConfig } = await import("@/lib/shopify/config");
  let stats: { orders: number; sales: number } | null = null;
  if ((await getShopifyConfig()).adminConfigured) {
    try {
      const { salesForCode } = await import("@/lib/shopify/admin");
      stats = await salesForCode(a.code);
    } catch {
      stats = null;
    }
  }
  const earned = stats ? Math.round((stats.sales * a.commission) / 100) : null;
  return { stats, earned, paid: a.paid, balance: earned === null ? null : Math.max(0, earned - a.paid) };
}

/** A creator asks to take out their balance; the team pays it and marks it done in the admin. */
export async function requestPayout(email: string, amount: number) {
  const list = await listAffiliates();
  await saveAffiliates(list.map((a) => (a.email === email ? { ...a, payoutRequest: { amount, at: new Date().toISOString() } } : a)));
}
