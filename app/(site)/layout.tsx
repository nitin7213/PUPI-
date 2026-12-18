import type { Metadata } from "next";
import { connection } from "next/server";
import { getSettings } from "@/lib/settings/server";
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

  return (
    <ConfigProvider config={{ pack: settings.pack, launchReady }}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-cream"
      >
        Skip to content
      </a>
      {!launchReady && (
        <p className="bg-ink px-4 py-2 text-center text-sm text-cream">
          Preview build. Anything marked with a dashed outline is a placeholder to replace before launch.
        </p>
      )}
      <PackProvider>
        <CartProvider>
          {/* Patches drift behind everything above the footer. */}
          <div className="relative isolate">
            <FloatingPatches />
            <Header />
            <main id="main">{children}</main>
          </div>
          <Footer />
          <CartDrawer />
        </CartProvider>
      </PackProvider>
      <TabPresence />
      <ConsentBanner />
      <Analytics gaId={settings.site.gaId} />
    </ConfigProvider>
  );
}
