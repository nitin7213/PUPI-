import { pack, type ShapeId } from "@/pack.config";
import type { Attribute, Money, Product, Variant } from "@/lib/shopify/types";

/** One strip's design. Every strip holds `pack.patchesPerStrip` identical patches. */
export type StripChoice = { size: string; shape: ShapeId; colour: string };
export type Strip = StripChoice & { id: string };

export const sizeOf = (c: StripChoice) => pack.sizes.find((s) => s.id === c.size) ?? pack.sizes[0];
const shapeOf = (c: StripChoice) => pack.shapes.find((s) => s.id === c.shape) ?? pack.shapes[0];
export const colourOf = (c: StripChoice) => pack.colours.find((s) => s.id === c.colour) ?? pack.colours[0];

/* ---------------- the case ---------------- */

/** The case colour a pack comes with. Unknown ids fall back to the default case. */
export const caseOf = (id: string | undefined) => pack.cases.find((c) => c.id === id) ?? pack.cases.find((c) => c.id === pack.defaults.case) ?? pack.cases[0];
export const isValidCase = (id: unknown): id is string => typeof id === "string" && pack.cases.some((c) => c.id === id);

/** A whole pack: its strips and the colour of its case. */
export type PackDesign = { strips: StripChoice[]; case: string };

export function isValidChoice(c: unknown): c is StripChoice {
  if (!c || typeof c !== "object") return false;
  const { size, shape, colour } = c as Record<string, unknown>;
  return (
    pack.sizes.some((s) => s.id === size) &&
    pack.shapes.some((s) => s.id === shape) &&
    pack.colours.some((s) => s.id === colour)
  );
}

/** The first part of a design that's out of stock, if any: "Yellow". */
export function soldOutPart(c: StripChoice): string | null {
  for (const part of [sizeOf(c), shapeOf(c), colourOf(c)]) if (part.soldOut) return part.label;
  return null;
}

export const choiceKey = (c: StripChoice) => `${c.size}|${c.shape}|${c.colour}`;

function choiceFromKey(key: string): StripChoice | null {
  const [size, shape, colour] = key.split("|");
  const c = { size, shape, colour };
  return isValidChoice(c) ? c : null;
}

/** "Star, 10 mm, green" */
export function describeChoice(c: StripChoice) {
  return `${shapeOf(c).label}, ${sizeOf(c).label}, ${colourOf(c).label.toLowerCase()}`;
}

/* ---------------- the pack as one bundle ---------------- */

/** "pink~10mm|heart|pink;8mm|star|clear;…": the case colour, then every strip. */
export const packKey = (d: PackDesign) => `${d.case}~${d.strips.map(choiceKey).join(";")}`;

export function packFromKey(key: string): PackDesign | null {
  // Packs saved before cases existed have no "~": they get the default case.
  const [caseId, rest] = key.includes("~") ? key.split("~", 2) : [pack.defaults.case, key];
  const strips = rest.split(";").map(choiceFromKey);
  return strips.length >= pack.minStrips && strips.length <= pack.maxStrips && strips.every(Boolean)
    ? { strips: strips as StripChoice[], case: caseOf(caseId).id }
    : null;
}

/**
 * The whole pack as Shopify line-item properties. They travel with the cart
 * line through checkout and show on the order, so whoever packs it sees every
 * strip. `_pack` is machine-readable; Shopify checkout hides keys starting
 * with an underscore from the customer.
 */
export function packAttributes(d: PackDesign): Attribute[] {
  const { strips } = d;
  return [
    { key: "Case", value: caseOf(d.case).label },
    { key: "Strips", value: String(strips.length) },
    { key: "Patches", value: String(strips.length * pack.patchesPerStrip) },
    { key: "Sheets", value: `${strips.length * pack.sheetsPerStrip} sheets of ${pack.patchesPerSheet}` },
    ...strips.map((s, i) => ({ key: `Strip ${i + 1}`, value: describeChoice(s) })),
    { key: "_pack", value: packKey(d) },
  ];
}

export function packFromAttributes(attributes: Attribute[]): PackDesign | null {
  const key = attributes.find((a) => a.key === "_pack")?.value;
  return key ? packFromKey(key) : null;
}

/* ---------------- pricing ---------------- */

/** Discount from the config table, used for demo prices and hints before Shopify is connected. */
export function configPercentOff(strips: number) {
  let off = 0;
  for (const tier of pack.pricing.discounts) if (strips >= tier.fromStrips) off = tier.percentOff;
  return off;
}

export function configPrice(strips: number): Money {
  const full = strips * pack.pricing.perStrip;
  return { amount: String(Math.round(full * (1 - configPercentOff(strips) / 100))), currencyCode: pack.pricing.currencyCode };
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** The Shopify variant for a pack of this many strips (option "Strips" = 3..12). */
function packVariant(product: Product, strips: number): Variant | null {
  return (
    product.variants.find((v) =>
      v.options.some((o) => norm(o.name).startsWith("strip") && parseInt(o.value, 10) === strips),
    ) ?? null
  );
}

type PackQuote = {
  variant: Variant | null;
  price: Money | null;
  /** Price before the pack discount: strips x the single-strip price. */
  full: Money;
  percentOff: number;
};

export function quote(product: Product, strips: number): PackQuote {
  const variant = packVariant(product, strips);
  const full = variant?.compareAtPrice ?? {
    amount: String(strips * pack.pricing.perStrip),
    currencyCode: pack.pricing.currencyCode,
  };
  const price = variant?.price ?? null;
  const percentOff =
    price && Number(full.amount) > Number(price.amount)
      ? Math.round((1 - Number(price.amount) / Number(full.amount)) * 100)
      : 0;
  return { variant, price, full, percentOff };
}

/** What adding one more strip would do, for the hint on "Add a strip". */
export function nextSaving(product: Product, strips: number) {
  const now = quote(product, strips).percentOff;
  for (let n = strips + 1; n <= pack.maxStrips; n++) {
    const q = quote(product, n);
    if (q.percentOff > now) return { strips: n, percentOff: q.percentOff };
  }
  return null;
}
