import "server-only";
import { configPrice, packAttributes, packFromAttributes, packFromKey, packKey } from "@/lib/pack";
import { pack } from "@/pack.config";
import type { Cart, LineInput, Money, Product } from "./types";

/**
 * Demo mode: used only while Shopify credentials are missing, so the site can
 * be previewed. Prices come from pack.config.ts; there is no checkout and no
 * discount codes. Nothing here is live store data.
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

// The demo cart has no server: its id is its contents, encoded as { "<pack key>": quantity }.
type DemoState = Record<string, number>;
const MAX_LINES = 6; // keeps the cookie small

const encode = (state: DemoState) => "demo:" + Buffer.from(JSON.stringify(state)).toString("base64url");

function decode(id: string): DemoState {
  try {
    if (!id.startsWith("demo:")) return {};
    const parsed = JSON.parse(Buffer.from(id.slice(5), "base64url").toString());
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

const times = (m: Money, n: number): Money => ({ amount: String(Number(m.amount) * n), currencyCode: m.currencyCode });

function build(state: DemoState): Cart {
  const lines = Object.entries(state).flatMap(([key, quantity]) => {
    const strips = packFromKey(key);
    if (!strips || !(quantity > 0)) return [];
    return [
      {
        id: key,
        quantity,
        variantId: `demo-pack-${strips.length}`,
        variantTitle: `${strips.length} strips`,
        productTitle: "PUPI",
        image: null,
        total: times(configPrice(strips.length), quantity),
        attributes: packAttributes(strips),
      },
    ];
  });
  const subtotal: Money = {
    amount: String(lines.reduce((sum, l) => sum + Number(l.total.amount), 0)),
    currencyCode: pack.pricing.currencyCode,
  };
  return {
    id: encode(Object.fromEntries(lines.map((l) => [l.id, l.quantity]))),
    checkoutUrl: null,
    totalQuantity: lines.reduce((n, l) => n + l.quantity, 0),
    subtotal,
    total: subtotal,
    discountCodes: [],
    demo: true,
    lines,
  };
}

export const getCart = async (id: string): Promise<Cart | null> => build(decode(id));

export const createCart = async (lines: LineInput[], _email?: string): Promise<Cart> => addLines(encode({}), lines);

export async function addLines(cartId: string, lines: LineInput[]): Promise<Cart> {
  const state = decode(cartId);
  for (const l of lines) {
    const strips = packFromAttributes(l.attributes ?? []);
    if (!strips) continue;
    const key = packKey(strips);
    if (!(key in state) && Object.keys(state).length >= MAX_LINES) continue;
    state[key] = Math.min(10, (state[key] ?? 0) + l.quantity);
  }
  return build(state);
}

export async function updateLine(cartId: string, lineId: string, quantity: number): Promise<Cart> {
  const state = decode(cartId);
  if (quantity <= 0) delete state[lineId];
  else if (lineId in state) state[lineId] = Math.min(10, quantity);
  return build(state);
}

export const removeLine = (cartId: string, lineId: string) => updateLine(cartId, lineId, 0);

export async function setDiscountCodes(): Promise<Cart> {
  throw new Error("demo");
}
