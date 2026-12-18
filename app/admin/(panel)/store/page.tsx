import type { Metadata } from "next";
import { getSettings } from "@/lib/settings/server";
import { PageTitle } from "@/components/admin/ui";
import { StoreEditor } from "@/components/admin/StoreEditor";

export const metadata: Metadata = { title: "Store details" };

export default async function StorePage() {
  const s = await getSettings();
  return (
    <>
      <PageTitle title="Store details" intro="Contact details, delivery times, product facts, analytics, and the switch that takes the shop live." />
      <StoreEditor
        initial={{ delivery: s.content.delivery, business: s.content.business, social: s.content.social, specs: s.content.specs, site: s.site }}
      />
    </>
  );
}
