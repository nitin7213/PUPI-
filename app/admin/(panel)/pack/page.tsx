import type { Metadata } from "next";
import { getSettings } from "@/lib/settings/server";
import { getShopifyConfig } from "@/lib/shopify/config";
import { PageTitle } from "@/components/admin/ui";
import { PackEditor } from "@/components/admin/PackEditor";

export const metadata: Metadata = { title: "Pack & prices" };

export default async function PackPage() {
  const settings = await getSettings();
  const cfg = await getShopifyConfig();
  return (
    <>
      <PageTitle
        title="Pack & prices"
        intro="What customers can choose in the pack builder, and what a pack costs. Changes show on the shop straight away."
      />
      <PackEditor initial={settings.pack} canSyncShopify={cfg.adminConfigured} />
    </>
  );
}
