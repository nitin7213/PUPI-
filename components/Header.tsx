"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useCart } from "@/components/cart/CartProvider";
import { ThemePatch } from "@/components/ThemePatch";
import { Logo } from "@/components/ui/Logo";
import { useAdmin, useShopper } from "@/components/ConfigProvider";

/**
 * No navigation bar: the page runs hero, pack builder, creators, questions.
 * The name with the theme patch beside it, and the cart. On phones the cart
 * floats at the bottom; on wider screens it sits in the top row and floats
 * once that row scrolls away.
 */
export function Header({ offer }: { offer?: React.ReactNode }) {
  const { count, openCart } = useCart();
  const shopper = useShopper();
  const admin = useAdmin();
  const row = useRef<HTMLElement>(null);
  const [scrolledPast, setScrolledPast] = useState(false);
  const label = `Open cart, ${count} ${count === 1 ? "item" : "items"}`;

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setScrolledPast(!entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <>
      <header ref={row} className="wrap flex h-16 items-center justify-between gap-2 sm:gap-4">
        <div className="-ml-1 flex shrink-0 items-center gap-1.5">
          <Link href="/" className="px-1 text-plum" aria-label="PUPI home">
            <Logo className="h-8 w-auto" tm />
          </Link>
          <ThemePatch className="hover:bg-blush" />
        </div>
        {/* the offer from Admin → Banner, in the middle of the row */}
        <div className="flex min-w-0 flex-1 justify-center">{offer}</div>
        <div className="-mr-2 flex shrink-0 items-center gap-1">
          {admin && (
            <Link href="/admin" className="flex h-9 items-center rounded-full bg-ink px-3.5 text-sm font-semibold text-cream hover:opacity-90" title={`Signed in as ${admin}`}>
              Admin
            </Link>
          )}
          <Link
            href="/account"
            className={`flex h-11 items-center gap-2 rounded-full hover:bg-blush ${shopper ? "w-11 justify-center sm:w-auto sm:px-3" : "w-11 justify-center"}`}
            aria-label={shopper ? `Your account, signed in as ${shopper.name}` : "Your account"}
            title={shopper ? shopper.email : "Your account"}
          >
            <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" aria-hidden="true">
              <circle cx="12" cy="8.5" r="3.7" stroke="currentColor" strokeWidth="1.7" />
              <path d="M4.5 20c1.2-3.6 4-5.4 7.5-5.4s6.3 1.8 7.5 5.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
            {shopper && <span className="hidden max-w-[9rem] truncate font-medium sm:inline">Hi, {shopper.name}</span>}
          </Link>
          <button
            type="button"
            onClick={openCart}
            className="hidden h-11 cursor-pointer items-center gap-2 rounded-full px-3 font-medium hover:bg-blush md:flex"
            aria-label={label}
          >
            Cart
            <span className="grid h-7 min-w-7 place-items-center rounded-full bg-ink px-2 text-sm text-cream tabular-nums">
              {count}
            </span>
          </button>
        </div>
      </header>

      <div
        className={`floating-actions pop fixed right-4 z-40 flex items-center gap-2 md:right-[clamp(1.25rem,4vw,3rem)] ${scrolledPast ? "" : "md:hidden"}`}
        style={{ bottom: "calc(1.25rem + env(safe-area-inset-bottom))" }}
      >
        <button
          type="button"
          onClick={openCart}
          className="flex min-h-14 cursor-pointer items-center gap-2 rounded-full bg-ink pr-2 pl-4 text-cream shadow-xl shadow-black/20 transition-transform active:scale-95"
          aria-label={label}
        >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none">
          <path d="M5 8h14l1 12H4L5 8Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M9 9V6a3 3 0 0 1 6 0v3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
        <span className="font-semibold">Cart</span>
        <span className="grid size-8 place-items-center rounded-full bg-cream px-1 text-sm font-bold text-ink tabular-nums">
          {count}
        </span>
        </button>
      </div>
    </>
  );
}
