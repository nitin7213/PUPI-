import type { MetadataRoute } from "next";
import { site } from "@/site.config";
import { getSettings } from "@/lib/settings/server";
import { connection } from "next/server";
import { siteOrigin } from "@/lib/server/origin";
import { policyLinks } from "@/content/policies";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  await getSettings();
  const base = process.env.NEXT_PUBLIC_SITE_URL || (await siteOrigin());
  return [
    { url: base, priority: 1 },
    ...policyLinks.map((p) => ({ url: `${base}${p.href}`, priority: 0.3 })),
  ];
}
