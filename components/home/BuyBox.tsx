"use client";

import { useEffect, useState } from "react";
import { buyPackNow } from "@/app/actions/cart";
import { useCart } from "@/components/cart/CartProvider";
import { usePack } from "@/components/pack/PackProvider";
import { formatMoney } from "@/lib/format";
import { caseOf, quote, soldOutPart } from "@/lib/pack";
import { track } from "@/lib/analytics";
import { pack } from "@/pack.config";
import type { Product } from "@/lib/shopify/types";

/** Pack totals, the price and the two ways to buy. */
export function BuyBox({ product }: { product: Product }) {
  const { strips, caseId, design } = usePack();
  const { add, pending, error: cartError } = useCart();
  const [buying, setBuying] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    track("view_item", { items: [{ item_id: product.id, item_name: product.title }] });
  }, [product.id, product.title]);

  const { variant, price, full, percentOff } = quote(product, strips.length);
  const soldOutStrip = strips.map((st, i) => ({ i, part: soldOutPart(st) })).find((x) => x.part);
  const unavailable = soldOutStrip
    ? `Strip ${soldOutStrip.i + 1}: ${soldOutStrip.part} is out of stock. Change it to continue.`
    : caseOf(caseId).soldOut ? `The ${caseOf(caseId).label.toLowerCase()} case is out of stock. Pick another colour.`
    : !variant ? `A ${strips.length}-strip pack isn't available.` : !variant.availableForSale ? "PUPI is sold out right now." : null;
  const busy = pending || buying;
  const payload = design;

  async function onBuyNow() {
    setBuying(true);
    setNotice(null);
    track("begin_checkout", { value: price?.amount, currency: price?.currencyCode });
    try {
      const result = await buyPackNow(payload);
      if (result.ok) {
        window.location.assign(result.url);
        return; // stay busy while the browser leaves for checkout
      }
      setNotice(result.error);
    } catch {
      setNotice("Couldn't reach the store. Check your connection and try again.");
    }
    setBuying(false);
  }

  return (
    <div id="buy-box" className="border-t border-ink/15 pt-6">
      <dl className="grid grid-cols-[auto_auto_1fr] gap-x-8 gap-y-1">
        <div>
          <dd className="display text-4xl tabular-nums md:text-5xl">{strips.length * pack.patchesPerStrip}</dd>
          <dt className="text-sm text-ink/70">Patches</dt>
        </div>
        <div>
          <dd className="display text-4xl tabular-nums md:text-5xl">{strips.length}</dd>
          <dt className="text-sm text-ink/70">Strips</dt>
        </div>
        <div className="text-right">
          <dd className="display text-4xl tabular-nums md:text-5xl">{formatMoney(price)}</dd>
          <dt className="text-sm text-ink/70">
            Pack total
            {percentOff > 0 && (
              <>
                {" "}
                <s className="tabular-nums">{formatMoney(full)}</s>, {percentOff}% off
              </>
            )}
          </dt>
        </div>
      </dl>

      {product.demo && (
        <p className="mt-5 inline-block rounded-2xl border border-dashed border-ink/50 px-4 py-2.5 text-sm leading-snug">
          Demo prices from pack.config.ts. Live prices load from Shopify once a store is connected.
        </p>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3">
        <button type="button" className="patch-cta patch-cta-solid w-full px-6" disabled={busy || Boolean(unavailable)} onClick={() => add(payload)}>
          {pending ? "Adding" : "Add to cart"}
        </button>
        <button type="button" className="patch-cta patch-cta-outline w-full px-6" disabled={busy || Boolean(unavailable)} onClick={onBuyNow}>
          {buying ? "Opening checkout" : "Buy now"}
        </button>
      </div>
      <p className="mt-3 text-sm text-ink/70">Have a discount code? Add it in your cart.</p>

      <p role="status" className="mt-2 min-h-6 text-sm leading-snug font-medium">
        {unavailable ?? notice ?? cartError ?? ""}
      </p>

    </div>
  );
}
