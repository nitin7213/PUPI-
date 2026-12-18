/**
 * The custom pack. These are the starting values; once the site is running,
 * everything here is edited from /admin (Pack & prices), and `pack` below
 * holds the live values the whole site reads.
 */
import { mix } from "@/lib/settings/colour";
import type { ColourOption, PackSettings, ShapeId } from "@/lib/settings/types";

export type { ShapeId } from "@/lib/settings/types";

export const defaultPack: PackSettings = {
  confirmed: false,
  minStrips: 3,
  maxStrips: 12,
  patchesPerStrip: 12,
  popularLabel: "Bestseller",
  pricing: {
    currencyCode: "INR",
    perStrip: 1200,
    discounts: [
      { fromStrips: 4, percentOff: 5 },
      { fromStrips: 6, percentOff: 10 },
      { fromStrips: 9, percentOff: 15 },
      { fromStrips: 12, percentOff: 20 },
    ],
  },
  sizes: [
    { id: "8mm", label: "8 mm", name: "Small", mm: 8 },
    { id: "10mm", label: "10 mm", name: "Medium", mm: 10, popular: true },
    { id: "12mm", label: "12 mm", name: "Large", mm: 12 },
  ],
  shapes: [
    { id: "circle", label: "Circle" },
    { id: "star", label: "Star" },
    { id: "heart", label: "Heart", popular: true },
    { id: "flower", label: "Flower" },
  ],
  colours: [
    { id: "clear", label: "Clear", headline: "Barely there.", hex: "#DCD3CE", glass: true },
    { id: "pink", label: "Pink", headline: "Feeling pretty in pink?", tagline: "Be bold. Wear it pink.", hex: "#F3AFC8", popular: true },
    { id: "green", label: "Green", headline: "A little fresh energy.", tagline: "Be bold. Go green.", hex: "#A8DDB1" },
    { id: "blue", label: "Blue", headline: "Keeping it cool.", tagline: "Be bold. Make it blue.", hex: "#A9CDF2" },
    { id: "yellow", label: "Yellow", headline: "Sunshine on your skin.", tagline: "Be bold. Bring the sunshine.", hex: "#F7D57A", soldOut: true },
  ],
};

type LiveColour = ColourOption & {
  /** colour of the 3D patches */
  patch: string;
  /** how the option is drawn in the picker */
  swatch?: string;
  theme: { blush: string; bubblegum: string; rose: string };
};

type LivePack = Omit<PackSettings, "sizes" | "shapes" | "colours"> & {
  sizes: PackSettings["sizes"];
  shapes: PackSettings["shapes"];
  colours: LiveColour[];
  defaults: { size: string; shape: ShapeId; colour: string };
};

function liveColour(c: ColourOption): LiveColour {
  return {
    ...c,
    patch: c.glass ? mix(c.hex, "#FFFFFF", 0.3) : mix(c.hex, "#000000", 0.04),
    swatch: c.glass ? "repeating-conic-gradient(#e6dfdb 0 25%, #ffffff 0 50%) 0 0 / 12px 12px" : undefined,
    theme: { blush: mix(c.hex, "#FFFFFF", 0.55), bubblegum: c.hex, rose: mix(c.hex, "#000000", 0.1) },
  };
}

/** Turn stored settings into the values the site uses: only enabled options, palettes worked out. */
function livePack(p: PackSettings): LivePack {
  const on = <T extends { enabled?: boolean }>(list: T[]) => {
    const enabled = list.filter((x) => x.enabled !== false);
    return enabled.length ? enabled : list.slice(0, 1);
  };
  const sizes = on(p.sizes).slice().sort((a, b) => a.mm - b.mm);
  const shapes = on(p.shapes);
  const colours = on(p.colours).map(liveColour);
  // A new strip starts in stock: the popular size, the first shape, the see-through colour.
  const inStock = <T extends { soldOut?: boolean }>(list: T[]) => list.filter((x) => !x.soldOut);
  const sizesIn = inStock(sizes).length ? inStock(sizes) : sizes;
  const size = sizesIn.find((s) => s.popular) ?? sizesIn[Math.floor((sizesIn.length - 1) / 2)];
  const shape = inStock(shapes)[0] ?? shapes[0];
  const colour = inStock(colours).find((c) => c.glass) ?? inStock(colours)[0] ?? colours[0];
  return {
    ...p,
    sizes,
    shapes,
    colours,
    defaults: { size: size.id, shape: shape.id, colour: colour.id },
  };
}

/** The live pack. Server code and the browser both update it from the saved settings. */
export const pack: LivePack = livePack(defaultPack);

export function applyPack(p: PackSettings) {
  Object.assign(pack, livePack(p));
}
