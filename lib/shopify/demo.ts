import "server-only";
import { configPrice, packAttributes, packFromAttributes, packFromKey, packKey } from "@/lib/pack";
import { pack } from "@/pack.config";
import type { Cart, LineInput, Money, Product } from "./types";
import { getSettings } from "@/lib/settings/server";
import { couponDiscount, findCoupon } from "@/lib/coupons";

/**
 * Demo mode: used only while Shopify credentials are missing, so the site can
 * be previewed. Prices come from the admin's pack settings and coupon codes
 * from Admin → Coupons; there is no checkout. Nothing here is live store data.
 */
export const demoProduct = (): Product => ({
  id: "demo-product",
  handle: "pupi-custom-pack",
  title: "PUPI",
  description: "",
  image: null,
  demo: true,
  variants: Array.from({ length: pack.maxStrips - pack.minStrips + 1 }, (_, i) => {
    const strips = pack.minStrips + i;
    return {
      id: `demo-pack-${strips}`,
      title: `${strips} strips`,
      availableForSale: true,
      price: configPrice(strips),
      compareAtPrice: { amount: String(strips * pack.pricing.perStrip), currencyCode: pack.pricing.currencyCode },
      options: [{ name: "Strips", value: String(strips) }],
    };
  }),
});

// The demo cart has no server: its id is its contents, encoded as
// { l: { "<pack key>": quantity }, c: "<coupon code>" }.
type DemoState = { l: Record<string, number>; c?: string };
const MAX_LINES = 6; // keeps the cookie small

const encode = (state: DemoState) => "demo:" + Buffer.from(JSON.stringify(state)).toString("base64url");

function decode(id: string): DemoState {
  try {
    if (!id.startsWith("demo:")) return { l: {} };
    const parsed = JSON.parse(Buffer.from(id.slice(5), "base64url").toString());
    if (parsed && typeof parsed.l === "object") return { l: parsed.l, c: typeof parsed.c === "string" ? parsed.c : undefined };
    return { l: parsed && typeof parsed === "object" ? parsed : {} }; // carts saved before coupons
  } catch {
    return { l: {} };
  }
}

const times = (m: Money, n: number): Money => ({ amount: String(Number(m.amount) * n), currencyCode: m.currencyCode });

async function build(state: DemoState): Promise<Cart> {
  const lines = Object.entries(state.l).flatMap(([key, quantity]) => {
    const design = packFromKey(key);
    if (!design || !(quantity > 0)) return [];
    const { strips } = design;
    return [
      {
        id: key,
        quantity,
        variantId: `demo-pack-${strips.length}`,
        variantTitle: `${strips.length} strips`,
        productTitle: "PUPI",
        image: null,
        total: times(configPrice(strips.length), quantity),
        attributes: packAttributes(design),
      },
    ];
  });
  const subtotal: Money = {
    amount: String(lines.reduce((sum, l) => sum + Number(l.total.amount), 0)),
    currencyCode: pack.pricing.currencyCode,
  };
  // A coupon from Admin → Coupons, if one is in the cart and works on this order.
  const coupon = state.c ? findCoupon((await getSettings()).coupons.items, state.c) : undefined;
  const off = couponDiscount(coupon, Number(subtotal.amount));
  return {
    id: encode({ l: Object.fromEntries(lines.map((l) => [l.id, l.quantity])), ...(state.c ? { c: state.c } : {}) }),
    checkoutUrl: null,
    totalQuantity: lines.reduce((n, l) => n + l.quantity, 0),
    subtotal,
    total: { amount: String(Number(subtotal.amount) - off), currencyCode: subtotal.currencyCode },
    discountCodes: state.c ? [{ code: state.c, applicable: off > 0 }] : [],
    demo: true,
    lines,
  };
}

export const getCart = async (id: string): Promise<Cart | null> => build(decode(id));

export const createCart = async (lines: LineInput[], _email?: string): Promise<Cart> => addLines(encode({ l: {} }), lines);

export async function addLines(cartId: string, lines: LineInput[]): Promise<Cart> {
  const state = decode(cartId);
  for (const l of lines) {
    const design = packFromAttributes(l.attributes ?? []);
    if (!design) continue;
    const key = packKey(design);
    if (!(key in state.l) && Object.keys(state.l).length >= MAX_LINES) continue;
    state.l[key] = Math.min(10, (state.l[key] ?? 0) + l.quantity);
  }
  return build(state);
}

export async function updateLine(cartId: string, lineId: string, quantity: number): Promise<Cart> {
  const state = decode(cartId);
  if (quantity <= 0) delete state.l[lineId];
  else if (lineId in state.l) state.l[lineId] = Math.min(10, quantity);
  return build(state);
}

export const removeLine = (cartId: string, lineId: string) => updateLine(cartId, lineId, 0);

/** One code at a time: the last one given. */
export async function setDiscountCodes(cartId: string, codes: string[]): Promise<Cart> {
  const state = decode(cartId);
  state.c = codes.length ? codes[codes.length - 1].trim().toUpperCase().slice(0, 30) : undefined;
  return build(state);
}
