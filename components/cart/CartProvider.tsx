"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { playPupi, primeSound } from "@/lib/sound";
import {
  addPack,
  applyDiscountCode,
  loadCart,
  removeDiscountCode,
  setLineQuantity,
  type CartResult,
} from "@/app/actions/cart";
import type { PackDesign } from "@/lib/pack";
import { track } from "@/lib/analytics";
import type { Cart } from "@/lib/shopify/types";

type CartContext = {
  cart: Cart | null;
  count: number;
  open: boolean;
  pending: boolean;
  error: string | null;
  /** Short confirmation, e.g. "PUPI10 applied." */
  notice: string | null;
  openCart: () => void;
  closeCart: () => void;
  /** Add a built pack (its strips and case) to the cart as one bundle. */
  add: (design: PackDesign) => Promise<boolean>;
  setQuantity: (lineId: string, quantity: number) => Promise<boolean>;
  applyCode: (code: string) => Promise<boolean>;
  removeCode: (code: string) => Promise<boolean>;
};

const Ctx = createContext<CartContext | null>(null);

export function useCart() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>.");
  return ctx;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const run = useCallback(async (action: () => Promise<CartResult>) => {
    setPending(true);
    setError(null);
    setNotice(null);
    try {
      const result = await action();
      if (result.ok) {
        setCart(result.cart);
        setNotice(result.notice ?? null);
      }
      else setError(result.error);
      return result.ok;
    } catch {
      setError("Couldn't reach the store. Check your connection and try again.");
      return false;
    } finally {
      setPending(false);
    }
  }, []);

  useEffect(() => {
    void run(loadCart);
  }, [run]);

  const value = useMemo<CartContext>(
    () => ({
      cart,
      count: cart?.totalQuantity ?? 0,
      open,
      pending,
      error,
      notice,
      openCart: () => {
        setOpen(true);
        track("view_cart");
      },
      closeCart: () => setOpen(false),
      add: async (design) => {
        const payload = { strips: design.strips.map(({ size, shape, colour }) => ({ size, shape, colour })), case: design.case };
        primeSound(); // unlock audio while still inside the click
        const ok = await run(() => addPack(payload));
        if (ok) {
          playPupi();
          setOpen(true);
          track("add_to_cart", { items: [{ item_name: "PUPI", item_variant: `${payload.strips.length} strips`, quantity: 1 }] });
        }
        return ok;
      },
      setQuantity: async (lineId, quantity) => {
        const ok = await run(() => setLineQuantity(lineId, quantity));
        if (ok && quantity <= 0) track("remove_from_cart", { items: [{ item_id: lineId }] });
        return ok;
      },
      applyCode: (code) => run(() => applyDiscountCode(code)),
      removeCode: (code) => run(() => removeDiscountCode(code)),
    }),
    [cart, open, pending, error, notice, run],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
