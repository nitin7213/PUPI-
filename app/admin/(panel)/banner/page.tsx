import type { Metadata } from "next";
import { getSettings } from "@/lib/settings/server";
import { PageTitle } from "@/components/admin/ui";
import { BannerEditor } from "@/components/admin/BannerEditor";

export const metadata: Metadata = { title: "Banner" };

export default async function BannerPage() {
  const { banner } = await getSettings();
  return (
    <>
      <PageTitle
        title="Top banner"
        intro="The strip across the top of every shop page, for offers and news. After you publish, new visitors see it straight away and pages already open update within about 20 seconds. More than one message? They take turns."
      />
      <BannerEditor initial={banner.items} />
    </>
  );
}
