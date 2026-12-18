import Link from "next/link";
import { getSettings } from "@/lib/settings/server";
import { getShopifyConfig } from "@/lib/shopify/config";
import { findPackProduct, salesSummary, shopInfo, shopifyAdminUrl, type SalesSummary } from "@/lib/shopify/admin";
import { Card, PageTitle } from "@/components/admin/ui";
import { formatMoney } from "@/lib/format";
import { pack } from "@/pack.config";

function Step({ done, title, children, href, cta }: { done: boolean; title: string; children: React.ReactNode; href: string; cta: string }) {
  return (
    <li className="flex gap-4 py-4">
      <span
        aria-hidden="true"
        className={`grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold ${done ? "bg-ink text-cream" : "ring-2 ring-[color-mix(in_srgb,var(--color-ink)_25%,transparent)]"}`}
      >
        {done ? "✓" : ""}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">
          {title} <span className="sr-only">{done ? "(done)" : "(to do)"}</span>
        </p>
        <p className="mt-0.5 text-sm leading-relaxed text-ink/70">{children}</p>
      </div>
      <Link href={href} className="self-center text-sm font-semibold whitespace-nowrap underline underline-offset-4">
        {cta}
      </Link>
    </li>
  );
}

const label = (kind: "shapes" | "colours" | "sizes", id: string) =>
  (kind === "shapes" ? pack.shapes : kind === "colours" ? pack.colours : pack.sizes).find((x) => x.id === id)?.label ?? id;

export default async function Overview() {
  const settings = await getSettings();
  const cfg = await getShopifyConfig();
  const policiesWritten = Object.values(settings.content.policies).filter((p) => p.body.trim()).length;

  let product = false;
  let sales: SalesSummary | null = null;
  let salesError = "";
  let adminUrl = "";
  if (cfg.adminConfigured) {
    try {
      const [shop, p, s] = await Promise.all([shopInfo(), findPackProduct(), salesSummary(30)]);
      product = Boolean(p);
      sales = s;
      adminUrl = shopifyAdminUrl(shop.myshopifyDomain);
    } catch (e) {
      salesError = e instanceof Error ? e.message : "Couldn't load from Shopify.";
    }
  }
  const money = (n: number, c: string) => formatMoney({ amount: String(n), currencyCode: c });

  return (
    <>
      <PageTitle title="Overview" intro="Everything about the shop, in one place. Work down the list to get ready to launch." />

      {cfg.adminConfigured && (
        <div className="mb-8">
          <Card
            title="Sales, last 30 days"
            description={salesError || "From Shopify. Cancelled orders aren't counted."}
            actions={
              adminUrl && (
                <a href={`${adminUrl}/orders`} target="_blank" rel="noopener" className="text-sm font-semibold underline underline-offset-4">
                  All orders in Shopify
                </a>
              )
            }
          >
            {sales && (
              <>
                <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {[
                    ["Revenue", money(sales.revenue, sales.currency)],
                    ["Orders", sales.orders],
                    ["Packs", sales.packs],
                    ["Strips", sales.strips],
                  ].map(([k, v]) => (
                    <div key={k as string}>
                      <dt className="text-sm text-ink/60">{k}</dt>
                      <dd className="display text-3xl tabular-nums">{v}</dd>
                    </div>
                  ))}
                </dl>
                {sales.strips > 0 && (
                  <div className="mt-6 grid gap-4 sm:grid-cols-3">
                    {(["shapes", "colours", "sizes"] as const).map((k) => (
                      <div key={k}>
                        <p className="text-sm font-semibold capitalize">Most picked {k}</p>
                        <ol className="mt-1 text-sm text-ink/80">
                          {sales!.top[k].map(([id, n]) => (
                            <li key={id}>
                              {label(k, id)}: {n} strips
                            </li>
                          ))}
                        </ol>
                      </div>
                    ))}
                  </div>
                )}
                {sales.recent.length > 0 ? (
                  <div className="mt-6 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="text-ink/60">
                        <tr>
                          <th className="py-2 pr-4 font-semibold">Order</th>
                          <th className="py-2 pr-4 font-semibold">Date</th>
                          <th className="py-2 pr-4 font-semibold">Strips</th>
                          <th className="py-2 pr-4 font-semibold">Payment</th>
                          <th className="py-2 pr-4 font-semibold">Delivery</th>
                          <th className="py-2 text-right font-semibold">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sales.recent.map((o) => (
                          <tr key={o.name} className="border-t border-[color-mix(in_srgb,var(--color-ink)_10%,transparent)]">
                            <td className="py-2 pr-4 font-semibold">{o.name}</td>
                            <td className="py-2 pr-4">{new Date(o.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</td>
                            <td className="py-2 pr-4 tabular-nums">{o.strips}</td>
                            <td className="py-2 pr-4 capitalize">{o.paid}</td>
                            <td className="py-2 pr-4 capitalize">{o.fulfilled}</td>
                            <td className="py-2 text-right tabular-nums">{formatMoney({ amount: o.total, currencyCode: o.currency })}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="mt-6 text-sm text-ink/70">No orders in the last 30 days yet.</p>
                )}
              </>
            )}
          </Card>
        </div>
      )}

      <Card title="Getting ready to launch">
        <ol className="divide-y divide-[color-mix(in_srgb,var(--color-ink)_10%,transparent)]">
          <Step done={cfg.configured} title="Connect your Shopify store" href="/admin/shopify" cta={cfg.configured ? "Edit" : "Connect"}>
            {cfg.configured
              ? "The shop's prices, cart and checkout run on Shopify."
              : "Until then the shop runs in demo mode: prices come from Pack & prices and checkout is switched off."}
          </Step>
          <Step done={cfg.adminConfigured} title="Add the Shopify admin key" href="/admin/shopify" cta={cfg.adminConfigured ? "Edit" : "Add"}>
            Lets you see sales, change stock and prices, and upload creator videos from here.
          </Step>
          <Step done={product} title="Create the PUPI product in Shopify" href="/admin/shopify" cta={product ? "Check" : "Create"}>
            One click makes the product with a pack size for every strip count, priced from Pack & prices.
          </Step>
          <Step done={settings.pack.confirmed} title="Confirm sizes, shapes, colours and prices" href="/admin/pack" cta="Review">
            Offer only what your manufacturer makes. Mark them confirmed when they're final.
          </Step>
          <Step done={policiesWritten === 4} title="Write your policies" href="/admin/policies" cta={`${policiesWritten} of 4 written`}>
            Privacy, terms, shipping, returns and refunds. They can also update Shopify's checkout pages.
          </Step>
          <Step done={Boolean(settings.content.business.email)} title="Add your contact details" href="/admin/store" cta="Edit">
            Email, phone and address for the contact page and policies.
          </Step>
          <Step done={settings.content.creators.length > 0} title="Add creator posts" href="/admin/creators" cta={`${settings.content.creators.length} added`}>
            Photos, videos or Instagram reels for the “Worn by creators” section.
          </Step>
          <Step done={settings.site.launchReady} title="Go live" href="/admin/store" cta={settings.site.launchReady ? "Live" : "Go live"}>
            Hides the placeholder markers and lets search engines list the shop.
          </Step>
        </ol>
      </Card>
    </>
  );
}
