import type { MetadataRoute } from "next";
import { site } from "@/site.config";
import { getSettings } from "@/lib/settings/server";
import { connection } from "next/server";
import { siteOrigin } from "@/lib/server/origin";

export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  await getSettings();
  const base = process.env.NEXT_PUBLIC_SITE_URL || (await siteOrigin());
  // Preview builds stay out of search engines until launch.
  if (!site.launchReady) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/account"] }, sitemap: `${base}/sitemap.xml` };
}
