import type { Metadata } from "next";
import { getSettings } from "@/lib/settings/server";
import { listAffiliates, listCollabs } from "@/lib/affiliates";
import { getShopifyConfig } from "@/lib/shopify/config";
import { salesForCode } from "@/lib/shopify/admin";
import { PageTitle } from "@/components/admin/ui";
import { CollabRequests, CreatorCodes, ProgramSettingsCard, type CodeView } from "@/components/admin/ProgramEditor";

export const metadata: Metadata = { title: "Creator program" };

export default async function CreatorProgramPage() {
  const [{ program }, affiliates, collabs, cfg] = await Promise.all([getSettings(), listAffiliates(), listCollabs(), getShopifyConfig()]);
  const rows: CodeView[] = await Promise.all(
    affiliates.map(async (a) => {
      let stats: CodeView["stats"] = null;
      if (cfg.adminConfigured) {
        try {
          stats = await salesForCode(a.code);
        } catch {
          stats = null;
        }
      }
      return { ...a, stats };
    }),
  );
  return (
    <>
      <PageTitle
        title="Creator program"
        intro="Creators sign in at /creators and get their own code straight away: their followers get money off, and they earn a commission on each order with it. Bigger creators send a collab request instead."
      />
      <div className="space-y-6">
        <ProgramSettingsCard initial={program} />
        <CreatorCodes initial={rows} live={cfg.adminConfigured} />
        <CollabRequests initial={collabs} />
      </div>
    </>
  );
}
