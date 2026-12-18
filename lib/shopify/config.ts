import "server-only";
import { cache } from "react";
import { getSettings } from "@/lib/settings/server";
import { decrypt } from "@/lib/server/secrets";

export type ShopifyConfig = {
  domain: string;
  storefrontToken: string;
  storefrontTokenKind: "private" | "public";
  adminToken: string;
  apiVersion: string;
  productHandle: string;
  customerClientId: string;
  shopId: string;
  /** storefront (shop, cart, checkout) */
  configured: boolean;
  /** stock, prices, sales, uploads from /admin */
  adminConfigured: boolean;
  /** customer sign-in */
  customerConfigured: boolean;
  source: "admin" | "env";
};

const clean = (d: string) => d.trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "");

/**
 * The Shopify connection. Set from /admin → Shopify; environment variables,
 * if present, take priority (handy for developers).
 */
export const getShopifyConfig = cache(async (): Promise<ShopifyConfig> => {
  const s = (await getSettings()).shopify;
  const env = process.env;
  const fromEnv = Boolean(env.SHOPIFY_STORE_DOMAIN);
  const domain = clean(fromEnv ? env.SHOPIFY_STORE_DOMAIN! : s.domain);
  const envToken = env.SHOPIFY_STOREFRONT_PRIVATE_TOKEN || env.SHOPIFY_STOREFRONT_PUBLIC_TOKEN || "";
  const storefrontToken = fromEnv ? envToken : await decrypt(s.storefrontToken);
  const storefrontTokenKind = fromEnv
    ? env.SHOPIFY_STOREFRONT_PRIVATE_TOKEN
      ? "private"
      : "public"
    : s.storefrontTokenKind;
  const adminToken = (fromEnv && env.SHOPIFY_ADMIN_TOKEN) || (await decrypt(s.adminToken));
  const customerClientId = (fromEnv && env.SHOPIFY_CUSTOMER_CLIENT_ID) || s.customerClientId;
  const shopId = (fromEnv && env.SHOPIFY_SHOP_ID) || s.shopId;
  return {
    domain,
    storefrontToken,
    storefrontTokenKind,
    adminToken,
    apiVersion: (fromEnv && env.SHOPIFY_API_VERSION) || s.apiVersion || "2026-10",
    productHandle: (fromEnv && env.SHOPIFY_PRODUCT_HANDLE) || s.productHandle || "pupi-custom-pack",
    customerClientId,
    shopId,
    configured: Boolean(domain && storefrontToken),
    adminConfigured: Boolean(domain && adminToken),
    customerConfigured: Boolean(customerClientId && (domain || shopId)),
    source: fromEnv ? "env" : "admin",
  };
});
