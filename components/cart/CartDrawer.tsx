"use client";

import { useEffect, useRef, useState } from "react";
import { useShopper } from "@/components/ConfigProvider";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCart } from "./CartProvider";
import { SadPimple } from "./SadPimple";
import { Stepper } from "@/components/ui/Stepper";
import { formatMoney } from "@/lib/format";
import { track } from "@/lib/analytics";
import { ShapeIcon } from "@/components/patch/ShapeIcon";
import { caseOf, colourOf, packFromAttributes, sizeOf } from "@/lib/pack";
import { CaseSwatch } from "@/components/ui/CaseSwatch";
import { pack } from "@/pack.config";

export function CartDrawer() {
  const shopper = useShopper();
  const { cart, open, closeCart, pending, error, notice, setQuantity, applyCode, removeCode } = useCart();
  const [code, setCode] = useState("");
  const reduce = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  // Modal behaviour: lock scroll, move focus in, trap Tab, close on Escape, restore focus.
  useEffect(() => {
    if (!open) return;
    lastFocus.current = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    panel.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return closeCart();
      if (e.key !== "Tab" || !panel.current) return;
      const items = panel.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), [tabindex="0"]',
      );
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === panel.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      lastFocus.current?.focus();
    };
  }, [open, closeCart]);

  const lines = cart?.lines ?? [];
  const packCount = cart?.totalQuantity ?? 0;
  const subtotal = cart?.subtotal ?? null;
  const total = cart?.total ?? null;
  const saved = subtotal && total ? Number(subtotal.amount) - Number(total.amount) : 0;
  const slide = reduce ? { opacity: 0 } : { x: "100%" };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50">
          <motion.div
            className="absolute inset-0 bg-black/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label="Your cart"
            tabIndex={-1}
            className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-cream outline-none"
            initial={slide}
            animate={{ x: 0, opacity: 1 }}
            exit={slide}
            transition={{ type: "tween", duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
          >
            <header className="flex items-center justify-between px-6 pt-6 pb-4">
              <div>
                <h2 className="display text-3xl">{shopper ? `Hi, ${shopper.name}` : "Your cart"}</h2>
                {shopper && <p className="mt-1 text-sm text-ink/70">Your cart. Checkout will use {shopper.email}.</p>}
              </div>
              <button
                type="button"
                onClick={closeCart}
                className="-mr-2 grid size-11 cursor-pointer place-items-center rounded-full hover:bg-blush"
                aria-label="Close cart"
              >
                <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                  <path d="M2 2l14 14M16 2L2 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </header>

            {cart?.demo && (
              <p className="mx-6 mb-2 rounded-2xl border border-dashed border-ink/40 px-4 py-3 text-sm leading-snug">
                Demo cart: prices and coupons come from the admin. Checkout works once a Shopify store is connected.
              </p>
            )}

            <div className="flex-1 overflow-y-auto px-6" aria-busy={pending}>
              {lines.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center pb-16 text-center">
                  <SadPimple className="w-40" />
                  <p className="display mt-6 text-3xl">Nothing to cover yet.</p>
                  <p className="mt-2 max-w-xs text-lg leading-snug text-ink/75">
                    Your cart is empty, and this little one is feeling exposed.
                  </p>
                  <a href="/#kit" onClick={closeCart} className="patch-cta patch-cta-solid mt-7 w-full">
                    Build your pack
                  </a>
                </div>
              ) : (
                <ul className="divide-y divide-ink/10">
                  {lines.map((line) => {
                    // The pack the customer built, read back from the line-item properties.
                    const design = packFromAttributes(line.attributes);
                    const strips = design?.strips ?? null;
                    const kase = design ? caseOf(design.case) : null;
                    const title = strips ? "PUPI" : line.productTitle;
                    return (
                      <li key={line.id} className="py-5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="leading-tight font-semibold">{title}</p>
                            {strips && (
                              <p className="mt-0.5 text-sm text-ink/70">
                                {strips.length} strips, {strips.length * pack.patchesPerStrip} patches
                              </p>
                            )}
                            {kase && (
                              <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink/70">
                                <CaseSwatch hex={kase.hex} logo={kase.logo} className="size-5" />
                                {kase.label} case (free)
                              </p>
                            )}
                          </div>
                          <p className="font-semibold tabular-nums">{formatMoney(line.total)}</p>
                        </div>
                        {strips ? (
                          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Strips in this pack">
                            {strips.map((s, i) => (
                              <li
                                key={i}
                                className="grid size-10 place-items-center rounded-xl bg-white shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-ink)_12%,transparent)]"
                                title={`Strip ${i + 1}: ${line.attributes.find((a) => a.key === `Strip ${i + 1}`)?.value ?? ""}`}
                              >
                                <ShapeIcon
                                  shape={s.shape}
                                  fill={colourOf(s).theme.bubblegum}
                                  className="size-7"
                                  style={{ transform: `scale(${sizeOf(s).mm / 12})` }}
                                />
                                <span className="sr-only">
                                  Strip {i + 1}: {line.attributes.find((a) => a.key === `Strip ${i + 1}`)?.value}
                                </span>
                              </li>
                            ))}
                          </ul>
                        ) : line.image ? (
                          <div className="relative mt-3 size-16 overflow-hidden rounded-2xl">
                            <Image src={line.image.url} alt={line.image.altText ?? ""} fill sizes="64px" className="object-cover" />
                          </div>
                        ) : null}
                        <div className="mt-3 flex items-center justify-between">
                          <Stepper
                            size="sm"
                            label={`Number of ${title} packs`}
                            value={line.quantity}
                            max={10}
                            disabled={pending}
                            onChange={(q) => setQuantity(line.id, q)}
                          />
                          <button
                            type="button"
                            className="cursor-pointer py-2 text-sm underline underline-offset-4 disabled:opacity-40"
                            disabled={pending}
                            onClick={() => setQuantity(line.id, 0)}
                            aria-label={`Remove ${title} pack`}
                          >
                            Remove
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {error && (
              <p role="alert" className="mx-6 mb-3 rounded-2xl bg-ink px-4 py-3 text-sm text-cream">
                {error}
              </p>
            )}

            {lines.length > 0 && (
              <footer className="border-t border-ink/10 px-6 pt-5 pb-6">
                {/* Discount codes: checked by Shopify, carried through to checkout. */}
                <form
                  className="flex gap-2"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (await applyCode(code)) setCode("");
                  }}
                >
                  <label htmlFor="discount-code" className="sr-only">
                    Discount code
                  </label>
                  <input
                    id="discount-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Discount code"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    className="h-12 min-w-0 flex-1 rounded-full bg-transparent px-5 uppercase shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--color-ink)_25%,transparent)] outline-none placeholder:normal-case placeholder:text-ink/50 focus-visible:shadow-[inset_0_0_0_2px_var(--color-ink)]"
                  />
                  <button type="submit" className="btn btn-line min-h-12 px-5" disabled={pending || !code.trim()}>
                    Apply
                  </button>
                </form>
                {cart && cart.discountCodes.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {cart.discountCodes.map((d) => (
                      <li key={d.code} className="flex items-center gap-1 rounded-full bg-blush py-1 pr-1 pl-3 text-sm font-semibold">
                        {d.code}
                        <button
                          type="button"
                          onClick={() => removeCode(d.code)}
                          disabled={pending}
                          className="grid size-7 cursor-pointer place-items-center rounded-full hover:bg-cream"
                          aria-label={`Remove code ${d.code}`}
                        >
                          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                            <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                          </svg>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {notice && (
                  <p role="status" className="mt-2 text-sm font-medium">
                    {notice}
                  </p>
                )}

                <dl className="mt-5 space-y-1">
                  <div className="flex items-baseline justify-between text-ink/70">
                    <dt>
                      {packCount} {packCount === 1 ? "pack" : "packs"}
                    </dt>
                    <dd className="tabular-nums">{formatMoney(subtotal)}</dd>
                  </div>
                  {saved > 0 && (
                    <div className="flex items-baseline justify-between text-ink/70">
                      <dt>Discount</dt>
                      <dd className="tabular-nums">
                        − {formatMoney({ amount: String(saved), currencyCode: subtotal!.currencyCode })}
                      </dd>
                    </div>
                  )}
                  <div className="flex items-baseline justify-between text-lg">
                    <dt>Total</dt>
                    <dd className="font-semibold tabular-nums">{formatMoney(total)}</dd>
                  </div>
                </dl>
                <p className="mt-1 text-sm text-ink/70">Shipping is calculated at checkout.</p>
                {cart?.checkoutUrl ? (
                  <a
                    href={cart.checkoutUrl}
                    className="patch-cta patch-cta-solid mt-5 w-full"
                    onClick={() => track("begin_checkout", { value: total?.amount, currency: total?.currencyCode })}
                  >
                    Check out
                  </a>
                ) : (
                  <button type="button" className="patch-cta patch-cta-solid mt-5 w-full" disabled>
                    Check out
                  </button>
                )}
              </footer>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
