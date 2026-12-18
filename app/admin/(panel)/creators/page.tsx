import type { Metadata } from "next";
import { getSettings } from "@/lib/settings/server";
import { getShopifyConfig } from "@/lib/shopify/config";
import { storeKind } from "@/lib/server/store";
import { PageTitle } from "@/components/admin/ui";
import { CreatorsEditor } from "@/components/admin/CreatorsEditor";

export const metadata: Metadata = { title: "Creators" };

export default async function CreatorsPage() {
  const settings = await getSettings();
  const cfg = await getShopifyConfig();
  return (
    <>
      <PageTitle
        title="Creators"
        intro="Posts for the “Worn by creators” section. Use a photo, a short video, or a link to an Instagram post or reel. Only use posts you have permission to show."
      />
      <CreatorsEditor initial={settings.content.creators} canUpload={cfg.adminConfigured || storeKind === "file"} />
    </>
  );
}
