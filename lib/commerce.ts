import "server-only";
import { getShopifyConfig } from "./shopify/config";
import * as store from "./shopify/store";
import * as demo from "./shopify/demo";
import type { Product } from "./shopify/types";

/** Live Shopify when connected (from /admin), labelled demo data otherwise. */
export async function getCommerce() {
  return (await getShopifyConfig()).configured ? store : demo;
}

export async function isDemo() {
  return !(await getShopifyConfig()).configured;
}

export type ProductResult =
  | { status: "ok"; product: Product }
  | { status: "missing"; handle: string }
  | { status: "error" };

export async function loadProduct(): Promise<ProductResult> {
  const cfg = await getShopifyConfig();
  if (!cfg.configured) return { status: "ok", product: demo.demoProduct() };
  try {
    const product = await store.getProduct();
    return product ? { status: "ok", product } : { status: "missing", handle: cfg.productHandle };
  } catch (e) {
    console.error("[shopify] product fetch failed:", e);
    return { status: "error" };
  }
}
