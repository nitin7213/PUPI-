import type { Money } from "./shopify/types";

/** "₹ —" when there is no price yet (demo mode). Never invents a number. */
export function formatMoney(money: Money | null): string {
  if (!money) return "₹ —";
  const amount = Number(money.amount);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: money.currencyCode,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}
