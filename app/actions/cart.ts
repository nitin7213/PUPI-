"use server";

import { cookies } from "next/headers";
import { getCommerce, loadProduct } from "@/lib/commerce";
import { caseOf, isValidCase, isValidChoice, packAttributes, quote, soldOutPart, type StripChoice } from "@/lib/pack";
import { pack } from "@/pack.config";
import { secureCookies } from "@/lib/server/cookies";
import { currentCustomer } from "@/lib/customers";
import { getSettings } from "@/lib/settings/server";
import type { Cart, LineInput } from "@/lib/shopify/types";

/** Set from a creator's share link (?code=…); their code goes into the cart. */
const REF_COOKIE = "pupi_ref";
const COOKIE = "pupi_cart";
const MAX_PACKS_PER_LINE = 10;

export type CartResult = { ok: true; cart: Cart | null; notice?: string } | { ok: false; error: string };
type CheckoutResult = { ok: true; url: string } | { ok: false; error: string };

const FAILED = "That didn't go through. Check your connection and try again.";

async function readId() {
  return (await cookies()).get(COOKIE)?.value;
}

async function save(cart: Cart) {
  (await cookies()).set(COOKIE, cart.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: await secureCookies(),
    maxAge: 60 * 60 * 24 * 14,
    path: "/",
  });
}

/**
 * Turn the strips a customer built into ONE cart line: the pack variant for
 * that many strips, with every strip's design attached as properties.
 * Everything is re-checked here; the browser's word is never taken for which
 * designs exist, what the pack costs or whether it is in stock.
 */
async function packLine(design: unknown): Promise<{ line: LineInput } | { error: string }> {
  await getSettings(); // live pack options and limits
  const d = (design && typeof design === "object" ? design : {}) as { strips?: unknown; case?: unknown };
  const input = d.strips;
  if (
    !Array.isArray(input) ||
    input.length < pack.minStrips ||
    input.length > pack.maxStrips ||
    !input.every(isValidChoice)
  ) {
    return { error: `A pack needs ${pack.minStrips} to ${pack.maxStrips} strips. Check your pack and try again.` };
  }
  const result = await loadProduct();
  if (result.status !== "ok") return { error: "PUPI isn't on sale right now." };

  const strips = (input as StripChoice[]).map(({ size, shape, colour }) => ({ size, shape, colour }));
  const soldOut = strips.map((st, i) => ({ i, part: soldOutPart(st) })).find((x) => x.part);
  if (soldOut) return { error: `Strip ${soldOut.i + 1}: ${soldOut.part} is out of stock. Change it to continue.` };
  if (!isValidCase(d.case)) return { error: "Pick a colour for your case." };
  if (caseOf(d.case).soldOut) return { error: `The ${caseOf(d.case).label.toLowerCase()} case is out of stock. Pick another colour.` };
  const { variant } = quote(result.product, strips.length);
  if (!variant) return { error: `A ${strips.length}-strip pack isn't available. Add or remove a strip.` };
  if (!variant.availableForSale) return { error: "PUPI is sold out right now." };
  return { line: { variantId: variant.id, quantity: 1, attributes: packAttributes({ strips, case: d.case }) } };
}

export async function loadCart(): Promise<CartResult> {
  try {
    const commerce = await getCommerce();
    const id = await readId();
    return { ok: true, cart: id ? await commerce.getCart(id) : null };
  } catch (e) {
    console.error("[cart] load failed:", e);
    return { ok: false, error: "Couldn't load your cart. Refresh the page to try again." };
  }
}

export async function addPack(design: unknown): Promise<CartResult> {
  try {
    const commerce = await getCommerce();
    const built = await packLine(design);
    if ("error" in built) return { ok: false, error: built.error };
    const id = await readId();
    // A stored cart can expire or complete at Shopify; start a new one if so.
    const existing = id ? await commerce.getCart(id) : null;
    let cart = existing
      ? await commerce.addLines(existing.id, [built.line])
      : await commerce.createCart([built.line], (await currentCustomer())?.email);
    // Came from a creator's share link? Put their code in the cart (if it works and none is there yet).
    const ref = (await cookies()).get(REF_COOKIE)?.value;
    let notice: string | undefined;
    if (ref && cart.discountCodes.length === 0) {
      const withCode = await commerce.setDiscountCodes(cart.id, [ref]);
      if (withCode.discountCodes.some((d) => d.applicable)) {
        cart = withCode;
        notice = `${ref} applied.`;
      } else cart = await commerce.setDiscountCodes(cart.id, []);
    }
    await save(cart);
    return { ok: true, cart, notice };
  } catch (e) {
    console.error("[cart] add failed:", e);
    return { ok: false, error: FAILED };
  }
}

export async function setLineQuantity(lineId: string, quantity: number): Promise<CartResult> {
  try {
    const commerce = await getCommerce();
    const id = await readId();
    if (!id) return { ok: true, cart: null };
    const qty = Math.floor(Number(quantity)) || 0;
    const cart =
      qty <= 0
        ? await commerce.removeLine(id, String(lineId))
        : await commerce.updateLine(id, String(lineId), Math.min(MAX_PACKS_PER_LINE, qty));
    await save(cart);
    return { ok: true, cart };
  } catch (e) {
    console.error("[cart] update failed:", e);
    return { ok: false, error: FAILED };
  }
}

/** Apply a discount code. Shopify decides whether it is valid (in the demo cart: Admin → Coupons). */
export async function applyDiscountCode(rawCode: string): Promise<CartResult> {
  const code = String(rawCode ?? "").trim().toUpperCase().slice(0, 64);
  if (!code) return { ok: false, error: "Enter a code first." };
  try {
    const commerce = await getCommerce();
    const id = await readId();
    const cart = id ? await commerce.getCart(id) : null;
    if (!cart || cart.lines.length === 0) return { ok: false, error: "Add a pack before using a code." };
    const others = cart.discountCodes.map((d) => d.code).filter((c) => c.toUpperCase() !== code);
    const updated = await commerce.setDiscountCodes(cart.id, [...others, code]);
    const applied = updated.discountCodes.find((d) => d.code.toUpperCase() === code);
    if (!applied?.applicable) {
      // Don't leave a code that does nothing sitting in the cart.
      const cleaned = await commerce.setDiscountCodes(cart.id, others);
      await save(cleaned);
      return { ok: true, cart: cleaned, notice: `${code} can't be used on this cart.` };
    }
    await save(updated); // the demo cart's id holds its code
    return { ok: true, cart: updated, notice: `${code} applied.` };
  } catch (e) {
    console.error("[cart] discount failed:", e);
    return { ok: false, error: FAILED };
  }
}

export async function removeDiscountCode(code: string): Promise<CartResult> {
  try {
    const commerce = await getCommerce();
    const id = await readId();
    const cart = id ? await commerce.getCart(id) : null;
    if (!cart) return { ok: true, cart: null };
    const updated = await commerce.setDiscountCodes(
      cart.id,
      cart.discountCodes.map((d) => d.code).filter((c) => c !== code),
    );
    await save(updated);
    return { ok: true, cart: updated };
  } catch (e) {
    console.error("[cart] discount remove failed:", e);
    return { ok: false, error: FAILED };
  }
}

/** Buy now: a fresh cart holding just this pack, straight to Shopify checkout. The saved cart is left alone. */
export async function buyPackNow(design: unknown): Promise<CheckoutResult> {
  try {
    const commerce = await getCommerce();
    const built = await packLine(design);
    if ("error" in built) return { ok: false, error: built.error };
    const cart = await commerce.createCart([built.line], (await currentCustomer())?.email);
    if (!cart.checkoutUrl) {
      return { ok: false, error: "Checkout opens once a Shopify store is connected. This is demo data." };
    }
    return { ok: true, url: cart.checkoutUrl };
  } catch (e) {
    console.error("[cart] buy now failed:", e);
    return { ok: false, error: FAILED };
  }
}
