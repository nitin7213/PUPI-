import type { Metadata } from "next";
import { getSettings } from "@/lib/settings/server";
import { getShopifyConfig } from "@/lib/shopify/config";
import { PageTitle } from "@/components/admin/ui";
import { ShopifyEditor } from "@/components/admin/ShopifyEditor";

export const metadata: Metadata = { title: "Shopify" };

const last4 = (s: string) => (s ? s.slice(-4) : "");

export default async function ShopifyPage() {
  const s = (await getSettings()).shopify;
  const cfg = await getShopifyConfig();
  return (
    <>
      <PageTitle
        title="Shopify"
        intro="Shopify runs the shop behind the scenes: products, prices, stock, cart, checkout, payments and orders. Connect your store here."
      />
      <ShopifyEditor
        initial={{
          domain: s.domain,
          storefrontTokenKind: s.storefrontTokenKind,
          productHandle: s.productHandle,
          apiVersion: s.apiVersion,
          customerClientId: s.customerClientId,
          shopId: s.shopId,
        }}
        saved={{ storefront: last4(cfg.storefrontToken), admin: last4(cfg.adminToken) }}
        fromEnv={cfg.source === "env"}
        adminConfigured={cfg.adminConfigured}
      />
    </>
  );
}
