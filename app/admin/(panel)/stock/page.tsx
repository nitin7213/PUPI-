import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/settings/server";
import { getShopifyConfig } from "@/lib/shopify/config";
import { findPackProduct, type AdminProduct } from "@/lib/shopify/admin";
import { Card, PageTitle } from "@/components/admin/ui";
import { StockEditor } from "@/components/admin/StockEditor";

export const metadata: Metadata = { title: "Stock" };

export default async function StockPage() {
  await getSettings();
  const cfg = await getShopifyConfig();
  let product: AdminProduct | null = null;
  let error = "";
  if (cfg.adminConfigured) {
    try {
      product = await findPackProduct();
    } catch (e) {
      error = e instanceof Error ? e.message : "Couldn't load from Shopify.";
    }
  }
  return (
    <>
      <PageTitle
        title="Stock"
        intro="How many packs of each size you can sell. Leave tracking off to keep every pack size always available."
      />
      {!cfg.adminConfigured ? (
        <Card title="Connect Shopify first" description="Stock lives in Shopify. Add your admin key to manage it from here.">
          <Link href="/admin/shopify" className="font-semibold underline underline-offset-4">
            Go to Shopify settings
          </Link>
        </Card>
      ) : error ? (
        <Card title="Couldn't load stock" description={error} />
      ) : !product ? (
        <Card title="No PUPI product in Shopify yet" description="Create it from the Shopify page, then come back here.">
          <Link href="/admin/shopify" className="font-semibold underline underline-offset-4">
            Create the product
          </Link>
        </Card>
      ) : (
        <StockEditor variants={product.variants.nodes} />
      )}
    </>
  );
}
