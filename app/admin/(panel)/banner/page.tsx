import type { Metadata } from "next";
import { getSettings } from "@/lib/settings/server";
import { PageTitle } from "@/components/admin/ui";
import { BannerEditor } from "@/components/admin/BannerEditor";

export const metadata: Metadata = { title: "Banner" };

export default async function BannerPage() {
  const { banner, coupons } = await getSettings();
  return (
    <>
      <PageTitle
        title="Offer banner"
        intro="The offer shown in the middle of the shop's header on every page. It takes no extra room, so nothing moves when a shopper closes it. After you publish, new visitors see it straight away and pages already open update within about 20 seconds. More than one message? They take turns."
      />
      <BannerEditor initial={banner.items} coupons={coupons.items} />
    </>
  );
}
