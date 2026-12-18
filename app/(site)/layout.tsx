import type { Metadata } from "next";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { colourOf } from "@/lib/pack";
import { decodePack, PACK_COOKIE } from "@/lib/pack-cookie";
import { currentCustomer } from "@/lib/customers";
import { currentAdmin } from "@/lib/admin/session";
import { getSettings, publicBanner } from "@/lib/settings/server";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import { RefCapture } from "@/components/RefCapture";
import { BANNER_CLOSED_COOKIE, bannerSig } from "@/lib/banner";
import { ConfigProvider } from "@/components/ConfigProvider";
import { PackProvider } from "@/components/pack/PackProvider";
import { CartProvider } from "@/components/cart/CartProvider";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { Header } from "@/components/Header";
import { FloatingPatches } from "@/components/patch/FloatingPatches";
import { Footer } from "@/components/Footer";
import { TabPresence } from "@/components/TabPresence";
import { ConsentBanner } from "@/components/consent/ConsentBanner";
import { Analytics } from "@/components/consent/Analytics";

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getSettings();
  // Keep the site out of search results until it is switched to launched in /admin.
  return { robots: site.launchReady ? { index: true, follow: true } : { index: false, follow: false } };
}

/** The storefront: everything a shopper sees. Rendered fresh so /admin changes show at once. */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const settings = await getSettings();
  const launchReady = settings.site.launchReady;
  const jar = await cookies();
  const banner = publicBanner(settings);
  let saved = null;
  try {
    saved = decodePack(decodeURIComponent(jar.get(PACK_COOKIE)?.value ?? ""));
  } catch {}
  // Colour the page for the shopper's own pack before any script runs.
  const active = saved?.strips.find((s) => s.id === saved.activeId);
  const theme = active ? colourOf(active).theme : null;
  const customer = await currentCustomer().catch(() => null);
  const admin = await currentAdmin().catch(() => null);
  const shopper = customer ? { name: customer.name.split(/\s+/)[0] || customer.email.split("@")[0], email: customer.email } : null;

  return (
    <ConfigProvider config={{ pack: settings.pack, launchReady, shopper, admin }}>
      {theme && (
        <style>{`:root{--pack-blush:${theme.blush};--pack-bubblegum:${theme.bubblegum};--pack-rose:${theme.rose}}`}</style>
      )}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-cream"
      >
        Skip to content
      </a>
      {!launchReady && (
        <p className="flex h-8 items-center justify-center bg-ink px-4 text-center text-xs whitespace-nowrap text-cream sm:text-sm">
          <span className="sm:hidden">Preview: dashed outlines are placeholders.</span>
          <span className="hidden sm:inline">Preview build: dashed outlines mark placeholders to replace before launch.</span>
        </p>
      )}
      <PackProvider initial={saved}>
        <CartProvider>
          {/* Patches drift behind everything above the footer. */}
          {/* At least a screen tall, so short pages (account, policies) keep the footer below the fold instead of jumping up.
              --chrome is the height above the page (header, plus the preview strip before launch), so the hero fits the first screen. */}
          <div className="relative isolate min-h-svh" style={{ "--chrome": launchReady ? "4rem" : "6rem" } as React.CSSProperties}>
            <FloatingPatches />
            <Header offer={<AnnouncementBar initial={banner} closed={jar.get(BANNER_CLOSED_COOKIE)?.value === bannerSig(banner)} />} />
            <main id="main">{children}</main>
          </div>
          <Footer />
          <CartDrawer />
        </CartProvider>
      </PackProvider>
      <TabPresence />
      <RefCapture />
      <ConsentBanner />
      <Analytics gaId={settings.site.gaId} />
    </ConfigProvider>
  );
}
