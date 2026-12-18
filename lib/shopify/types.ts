export type Money = { amount: string; currencyCode: string };

export type ProductImage = {
  url: string;
  altText: string | null;
  width: number | null;
  height: number | null;
};

export type Attribute = { key: string; value: string };

export type Variant = {
  id: string;
  title: string;
  availableForSale: boolean;
  /** null only in demo mode, where no price has been set. */
  price: Money | null;
  compareAtPrice: Money | null;
  /** Shopify option values, e.g. Size: 10 mm. Empty for a single default variant. */
  options: { name: string; value: string }[];
};

export type Product = {
  id: string;
  handle: string;
  title: string;
  description: string;
  image: ProductImage | null;
  variants: Variant[];
  /** true when this is the built-in demo product, not live Shopify data. */
  demo: boolean;
};

export type CartLine = {
  id: string;
  quantity: number;
  variantId: string;
  variantTitle: string;
  productTitle: string;
  image: ProductImage | null;
  total: Money | null;
  /** Line-item properties: the strip design the customer built. */
  attributes: Attribute[];
};

export type Cart = {
  id: string;
  /** null in demo mode: there is no checkout without a Shopify store. */
  checkoutUrl: string | null;
  totalQuantity: number;
  subtotal: Money | null;
  /** After cart-level discounts. Taxes and shipping are worked out at checkout. */
  total: Money | null;
  discountCodes: { code: string; applicable: boolean }[];
  lines: CartLine[];
  demo: boolean;
};

export type LineInput = { variantId: string; quantity: number; attributes?: Attribute[] };
