import dynamic from "next/dynamic";
import { site } from "@/site.config";
import { pack } from "@/pack.config";
import { Draft } from "@/components/ui/Draft";
import type { ProductResult } from "@/lib/commerce";
import { PackPreview } from "./PackPreview";
import { PackSummary } from "./PackSummary";
import { BuyBox } from "./BuyBox";
import { KitBar } from "./KitBar";
import { DeliveryCheck } from "./DeliveryCheck";

// The builder sits below the fold, so its code loads as its own chunk.
const PackBuilder = dynamic(() => import("./PackBuilder").then((m) => m.PackBuilder));

/**
 * Wide screens: the box, the specs and the delivery check on the left; the three steps, "Your
 * pack", price and buttons on the right. The section opens tight so all three
 * steps fit one screen after "Build your pack".
 * Phones: box, steps, "Your pack", buy, specs and delivery, with a pack bar at the bottom.
 */
export function Kit({ result }: { result: ProductResult }) {
  const product = result.status === "ok" ? result.product : null;
  const specs = [
    ...site.specs.slice(0, 1),
    { label: "Each strip", value: `${pack.patchesPerStrip} patches, as ${pack.sheetsPerStrip} sheets of ${pack.patchesPerSheet}` },
    { label: "Case", value: `Holds one sheet of ${pack.patchesPerSheet}, in ${pack.cases.length} colours` },
    { label: "Sizes", value: pack.sizes.map((s) => s.label).join(", ") },
    ...site.specs.slice(1),
  ];

  return (
    <section id="kit" className="overflow-x-clip pt-8 pb-16 md:pt-10 md:pb-24">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-2">
          <h2 className="display text-[clamp(2.25rem,4.2vw,3.5rem)]">Build your own patch pack.</h2>
          <p className="max-w-sm leading-snug text-ink/75 md:text-lg">
            Design each strip your way. Mix sizes, shapes and colours across the pack.
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-8 md:mt-8 md:grid md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:items-start md:gap-x-16">
          <div className="contents md:flex md:flex-col md:gap-8">
            <div className="order-1 md:pt-4">
              <div className="mx-auto max-w-[17rem] sm:max-w-sm md:max-w-md">
                <PackPreview />
              </div>
            </div>
            <div className="order-5">
              <dl className="border-t border-ink/15">
                {specs.map((spec) => (
                  <div key={spec.label} className="flex items-center justify-between gap-6 border-b border-ink/15 py-3">
                    <dt className="text-ink/70">{spec.label}</dt>
                    <dd className="text-right font-semibold">{spec.value || <Draft />}</dd>
                  </div>
                ))}
              </dl>
              {!pack.confirmed && (
                <p className="mt-4 flex flex-wrap gap-2">
                  <Draft>sizes, shapes, colours and prices: confirm before launch</Draft>
                  <Draft>packaging illustration: replace with the final pack</Draft>
                </p>
              )}
              {product && <DeliveryCheck />}
            </div>
          </div>

          <div className="contents md:flex md:flex-col md:gap-8">
            <div className="order-2">
              {product ? (
                <PackBuilder product={product} />
              ) : (
                <div role="alert" className="rounded-3xl bg-blush p-6 text-lg leading-snug">
                  {result.status === "missing" ? (
                    <>
                      PUPI isn't on sale yet.
                      {!site.launchReady && (
                        <span className="mt-2 block text-base">
                          Setup: no Shopify product has the handle “{result.handle}”, or it isn't published to the
                          Headless channel.
                        </span>
                      )}
                    </>
                  ) : (
                    "We couldn't load the pack builder just now. Refresh the page to try again."
                  )}
                </div>
              )}
            </div>
            <div className="order-3">
              <PackSummary />
            </div>
            {product && (
              <div className="order-4">
                <BuyBox product={product} />
              </div>
            )}
          </div>
        </div>
      </div>
      {product && <KitBar product={product} />}
    </section>
  );
}
