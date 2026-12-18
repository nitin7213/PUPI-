"use client";

import { useEffect, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { usePack } from "@/components/pack/PackProvider";
import { formatMoney } from "@/lib/format";
import { quote, soldOutPart } from "@/lib/pack";
import { pack } from "@/pack.config";
import type { Product } from "@/lib/shopify/types";

/**
 * Phones only: while someone is designing, a bar at the bottom keeps the pack
 * price and Add to cart in reach, so they never scroll down and back up.
 * It hides once the full buy box is on screen.
 */
export function KitBar({ product }: { product: Product }) {
  const { strips } = usePack();
  const { add, pending } = useCart();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const kit = document.getElementById("kit");
    const buy = document.getElementById("buy-box");
    if (!kit || !buy) return;
    const phone = window.matchMedia("(max-width: 767px)");
    let inKit = false;
    let buyVisible = false;
    const update = () => {
      const on = phone.matches && inKit && !buyVisible;
      setShow(on);
      if (on) document.documentElement.dataset.kitbar = "";
      else delete document.documentElement.dataset.kitbar;
    };
    const kitIo = new IntersectionObserver(
      ([e]) => {
        inKit = e.isIntersecting;
        update();
      },
      { rootMargin: "-35% 0px -20% 0px" },
    );
    const buyIo = new IntersectionObserver(([e]) => {
      buyVisible = e.isIntersecting;
      update();
    });
    kitIo.observe(kit);
    buyIo.observe(buy);
    phone.addEventListener("change", update);
    return () => {
      kitIo.disconnect();
      buyIo.disconnect();
      phone.removeEventListener("change", update);
      delete document.documentElement.dataset.kitbar;
    };
  }, []);

  const { variant, price } = quote(product, strips.length);
  const available = Boolean(variant?.availableForSale) && !strips.some((st) => soldOutPart(st));

  return (
    <div
      aria-hidden={!show}
      className={`fixed inset-x-3 z-40 transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.2,0.7,0.2,1)] md:hidden ${
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-[150%] opacity-0"
      }`}
      style={{ bottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
    >
      <div className="flex items-center gap-3 rounded-[1.5rem] bg-ink py-2 pr-2 pl-5 text-cream shadow-xl shadow-black/25">
        <p className="min-w-0 flex-1 leading-tight">
          <span className="block text-lg font-bold tabular-nums">{formatMoney(price)}</span>
          <span className="block text-xs text-cream/70">
            {strips.length} strips, {strips.length * pack.patchesPerStrip} patches
          </span>
        </p>
        <button
          type="button"
          tabIndex={show ? 0 : -1}
          disabled={pending || !available}
          onClick={() => add(strips.map(({ size, shape, colour }) => ({ size, shape, colour })))}
          className="h-12 cursor-pointer rounded-[1.1rem] bg-cream px-5 font-semibold text-ink disabled:opacity-50"
        >
          {pending ? "Adding" : "Add to cart"}
        </button>
      </div>
    </div>
  );
}
