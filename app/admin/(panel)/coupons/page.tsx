import type { Metadata } from "next";
import { getSettings } from "@/lib/settings/server";
import { getShopifyConfig } from "@/lib/shopify/config";
import { PageTitle } from "@/components/admin/ui";
import { CouponsEditor } from "@/components/admin/CouponsEditor";

export const metadata: Metadata = { title: "Coupons" };

export default async function CouponsPage() {
  const [{ coupons }, cfg] = await Promise.all([getSettings(), getShopifyConfig()]);
  return (
    <>
      <PageTitle
        title="Coupons"
        intro={
          cfg.adminConfigured
            ? "Codes shoppers type in the cart for money off straight away. Publishing also creates or updates the same codes in Shopify, so checkout honours them."
            : "Codes shoppers type in the cart for money off straight away. They work in the cart now; once Shopify is connected, publishing also creates them in Shopify so checkout honours them."
        }
      />
      <CouponsEditor initial={coupons.items} shopify={cfg.adminConfigured} />
    </>
  );
}
