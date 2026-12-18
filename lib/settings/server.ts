import "server-only";
import { cache } from "react";
import { applyPack, NUDE } from "@/pack.config";
import { applySite } from "@/site.config";
import { readKey, writeKey } from "@/lib/server/store";
import { defaultSettings } from "./defaults";
import type { Settings } from "./types";

type Stored = Partial<{ [K in keyof Settings]: Partial<Settings[K]> }>;

/** A colour list saved before pupi nude existed gets the skin tones added once; after that the admin's list is kept as it is. */
function withNude(colours: Settings["pack"]["colours"] | undefined, added: boolean | undefined) {
  if (!colours || added) return colours;
  return [...colours, ...NUDE.filter((n) => !colours.some((c) => c.id === n.id))];
}

function merge(stored: Stored | null): Settings {
  const s = stored ?? {};
  const d = defaultSettings;
  const colours = withNude(s.pack?.colours, s.pack?.nudeAdded);
  return {
    pack: { ...d.pack, ...s.pack, ...(colours ? { colours, nudeAdded: true } : {}), pricing: { ...d.pack.pricing, ...s.pack?.pricing } },
    content: {
      ...d.content,
      ...s.content,
      policies: { ...d.content.policies, ...s.content?.policies },
      delivery: { ...d.content.delivery, ...s.content?.delivery },
      business: { ...d.content.business, ...s.content?.business },
      social: { ...d.content.social, ...s.content?.social },
    },
    site: { ...d.site, ...s.site },
    shopify: { ...d.shopify, ...s.shopify },
    customers: { ...d.customers, ...s.customers },
    email: { ...d.email, ...s.email },
    banner: { ...d.banner, ...s.banner },
    coupons: { ...d.coupons, ...s.coupons },
    program: { ...d.program, ...s.program, copy: { ...d.program.copy, ...s.program?.copy } },
  };
}

/**
 * The live settings, read once per request. Reading them also updates the
 * shared `pack` and `site` values that the rest of the code uses.
 */
export const getSettings = cache(async (): Promise<Settings> => {
  let stored: Stored | null = null;
  try {
    stored = await readKey<Stored>("settings");
  } catch (e) {
    console.error("[settings] read failed, using defaults:", e);
  }
  const settings = merge(stored);
  applyPack(settings.pack);
  applySite(settings.site, settings.content);
  return settings;
});

/** Replace one section of the settings. */
export async function saveSection<K extends keyof Settings>(section: K, value: Settings[K]) {
  const stored = (await readKey<Stored>("settings")) ?? {};
  stored[section] = value as Stored[K];
  await writeKey("settings", stored);
  const settings = merge(stored);
  applyPack(settings.pack);
  applySite(settings.site, settings.content);
  return settings;
}

/** The banner messages the shop shows: the ones switched on, in order. */
export function publicBanner(settings: Settings) {
  return settings.banner.items.filter((a) => a.active && a.text.trim()).map(({ id, text, code, link }) => ({ id, text, code, link }));
}
