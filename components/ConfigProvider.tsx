"use client";

import { createContext, useContext } from "react";
import { applyPack } from "@/pack.config";
import { site } from "@/site.config";
import type { PublicConfig, Shopper } from "@/lib/settings/types";

const ShopperCtx = createContext<Shopper | null>(null);
const AdminCtx = createContext<string | null>(null);

/** The signed-in admin's email, or null. */
export const useAdmin = () => useContext(AdminCtx);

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
  return (
    <AdminCtx.Provider value={config.admin ?? null}>
      <ShopperCtx.Provider value={config.shopper ?? null}>{children}</ShopperCtx.Provider>
    </AdminCtx.Provider>
  );
}
