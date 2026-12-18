"use client";

import { createContext, useContext } from "react";
import { applyPack } from "@/pack.config";
import { site } from "@/site.config";
import type { PublicConfig, Shopper } from "@/lib/settings/types";

const ShopperCtx = createContext<Shopper | null>(null);

/** The signed-in shopper (first name and email), or null. */
export const useShopper = () => useContext(ShopperCtx);

/**
 * Hands the live settings from the server to the browser code. It updates the
 * shared `pack` and `site` values while rendering, before anything below it
 * reads them.
 */
export function ConfigProvider({ config, children }: { config: PublicConfig; children: React.ReactNode }) {
  applyPack(config.pack);
  site.launchReady = config.launchReady;
  return <ShopperCtx.Provider value={config.shopper ?? null}>{children}</ShopperCtx.Provider>;
}
