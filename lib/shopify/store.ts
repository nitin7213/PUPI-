import "server-only";
import { getShopifyConfig } from "./config";
import { shopifyFetch, ShopifyError } from "./client";
import * as Q from "./queries";
import type { Attribute, Cart, LineInput, Money, Product, ProductImage } from "./types";

/* ---------- raw Storefront API shapes ---------- */

type RawCart = {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  cost: { subtotalAmount: Money; totalAmount: Money };
  discountCodes: { code: string; applicable: boolean }[];
  lines: {
    nodes: {
      id: string;
      quantity: number;
      cost: { totalAmount: Money };
      attributes: Attribute[];
      merchandise: {
        id: string;
        title: string;
        image: ProductImage | null;
        product: { title: string };
      };
    }[];
  };
};

type RawProduct = {
  id: string;
  handle: string;
  title: string;
  description: string;
  featuredImage: ProductImage | null;
  variants: {
    nodes: {
      id: string;
      title: string;
      availableForSale: boolean;
      price: Money;
      compareAtPrice: Money | null;
      selectedOptions: { name: string; value: string }[];
    }[];
  };
};

type CartPayload = { cart: RawCart | null; userErrors: { message: string }[] };

function reshapeCart(raw: RawCart): Cart {
  return {
    id: raw.id,
    checkoutUrl: raw.checkoutUrl,
    totalQuantity: raw.totalQuantity,
    subtotal: raw.cost.subtotalAmount,
    total: raw.cost.totalAmount,
    discountCodes: raw.discountCodes,
    demo: false,
    lines: raw.lines.nodes.map((l) => ({
      id: l.id,
      quantity: l.quantity,
      variantId: l.merchandise.id,
      variantTitle: l.merchandise.title,
      productTitle: l.merchandise.product.title,
      image: l.merchandise.image,
      total: l.cost.totalAmount,
      attributes: l.attributes,
    })),
  };
}

function unwrap(payload: CartPayload): Cart {
  if (payload.userErrors.length) throw new ShopifyError(payload.userErrors.map((e) => e.message).join(" "));
  if (!payload.cart) throw new ShopifyError("Shopify returned no cart.");
  return reshapeCart(payload.cart);
}

const toLines = (lines: LineInput[]) =>
  lines.map((l) => ({ merchandiseId: l.variantId, quantity: l.quantity, attributes: l.attributes ?? [] }));

/* ---------- public API ---------- */

export async function getProduct(): Promise<Product | null> {
  // Cached for 60s so the homepage stays fast while price and stock stay fresh.
  const data = await shopifyFetch<{ product: RawProduct | null }>(
    Q.PRODUCT_QUERY,
    { handle: (await getShopifyConfig()).productHandle },
    { revalidate: 60 },
  );
  const p = data.product;
  if (!p) return null;
  return {
    id: p.id,
    handle: p.handle,
    title: p.title,
    description: p.description,
    image: p.featuredImage,
    variants: p.variants.nodes.map(({ selectedOptions, ...v }) => ({
      ...v,
      // A product without options reports a single "Title: Default Title" pair.
      options: selectedOptions.filter((o) => o.name !== "Title"),
    })),
    demo: false,
  };
}

export async function getCart(id: string): Promise<Cart | null> {
  const data = await shopifyFetch<{ cart: RawCart | null }>(Q.CART_QUERY, { id });
  return data.cart ? reshapeCart(data.cart) : null;
}

export async function createCart(lines: LineInput[], email?: string): Promise<Cart> {
  const data = await shopifyFetch<{ cartCreate: CartPayload }>(Q.CART_CREATE, {
    lines: toLines(lines),
    buyer: email ? { email } : null,
  });
  return unwrap(data.cartCreate);
}

export async function addLines(cartId: string, lines: LineInput[]): Promise<Cart> {
  const data = await shopifyFetch<{ cartLinesAdd: CartPayload }>(Q.CART_LINES_ADD, {
    cartId,
    lines: toLines(lines),
  });
  return unwrap(data.cartLinesAdd);
}

export async function updateLine(cartId: string, lineId: string, quantity: number): Promise<Cart> {
  const data = await shopifyFetch<{ cartLinesUpdate: CartPayload }>(Q.CART_LINES_UPDATE, {
    cartId,
    lines: [{ id: lineId, quantity }],
  });
  return unwrap(data.cartLinesUpdate);
}

export async function removeLine(cartId: string, lineId: string): Promise<Cart> {
  const data = await shopifyFetch<{ cartLinesRemove: CartPayload }>(Q.CART_LINES_REMOVE, {
    cartId,
    lineIds: [lineId],
  });
  return unwrap(data.cartLinesRemove);
}

export async function setDiscountCodes(cartId: string, codes: string[]): Promise<Cart> {
  const data = await shopifyFetch<{ cartDiscountCodesUpdate: CartPayload }>(Q.CART_DISCOUNT_CODES_UPDATE, {
    cartId,
    discountCodes: codes,
  });
  return unwrap(data.cartDiscountCodesUpdate);
}
