import type { Coupon } from "@/lib/settings/types";

const normaliseCode = (code: string) => String(code ?? "").trim().toUpperCase();

/** Today in India (YYYY-MM-DD), for coupon end dates. */
const today = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);

/** Is this coupon switched on and not past its last day? */
export const couponLive = (c: Coupon) => c.active && (!c.ends || c.ends >= today());

export const findCoupon = (coupons: Coupon[], code: string) => coupons.find((c) => c.code === normaliseCode(code));

/** Money off an order of `subtotal`, or 0 if the coupon doesn't apply to it. */
export function couponDiscount(c: Coupon | undefined, subtotal: number) {
  if (!c || !couponLive(c) || subtotal <= 0 || subtotal < (c.minTotal || 0)) return 0;
  const off = c.kind === "percent" ? (subtotal * Math.min(100, c.value)) / 100 : c.value;
  return Math.min(subtotal, Math.round(off));
}

/** "10% off" or "₹200 off", for the admin and messages. */
export const couponLabel = (c: Coupon, currency = "INR") =>
  c.kind === "percent" ? `${c.value}% off` : `${new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(c.value)} off`;
