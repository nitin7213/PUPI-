import type { Metadata } from "next";
import { getSettings } from "@/lib/settings/server";
import { getShopifyConfig } from "@/lib/shopify/config";
import { policies } from "@/content/policies";
import { PageTitle } from "@/components/admin/ui";
import { PoliciesEditor } from "@/components/admin/PoliciesEditor";

export const metadata: Metadata = { title: "Policies" };

export default async function PoliciesPage() {
  const { content } = await getSettings();
  const cfg = await getShopifyConfig();
  return (
    <>
      <PageTitle
        title="Policies"
        intro="Your privacy policy, terms, shipping and returns. Until one is written, its page shows an outline of what it needs to cover. This isn't legal advice: have a lawyer review them."
      />
      <PoliciesEditor
        policies={policies.map((p) => ({ slug: p.slug, title: p.title, outline: p.sections.map((s) => `## ${s.heading}\n\n${s.todo}`).join("\n\n") }))}
        bodies={Object.fromEntries(policies.map((p) => [p.slug, content.policies[p.slug]?.body ?? ""]))}
        canPush={cfg.adminConfigured}
      />
    </>
  );
}
