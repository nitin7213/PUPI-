"use client";

import { applyPack } from "@/pack.config";
import { site } from "@/site.config";
import type { PublicConfig } from "@/lib/settings/types";

/**
 * Hands the live settings from the server to the browser code. It updates the
 * shared `pack` and `site` values while rendering, before anything below it
 * reads them.
 */
export function ConfigProvider({ config, children }: { config: PublicConfig; children: React.ReactNode }) {
  applyPack(config.pack);
  site.launchReady = config.launchReady;
  return <>{children}</>;
}
