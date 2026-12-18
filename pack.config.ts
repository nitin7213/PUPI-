/**
 * The custom pack. These are the starting values; once the site is running,
 * everything here is edited from /admin (Pack & prices), and `pack` below
 * holds the live values the whole site reads.
 */
import { mix } from "@/lib/settings/colour";
import type { CaseOption, ColourOption, PackSettings, ShapeId } from "@/lib/settings/types";

export type { ShapeId } from "@/lib/settings/types";

/** pupi nude: skin tones, light to deep, so a patch blends in. */
export const NUDE: ColourOption[] = [
  { id: "porcelain", label: "Porcelain", headline: "Blends right in.", hex: "#F2D8C6", nude: true },
  { id: "sand", label: "Sand", headline: "Blends right in.", hex: "#E2BB9C", nude: true },
  { id: "honey", label: "Honey", headline: "Blends right in.", hex: "#C99570", nude: true },
  { id: "caramel", label: "Caramel", headline: "Blends right in.", hex: "#A8714C", nude: true },
  { id: "cocoa", label: "Cocoa", headline: "Blends right in.", hex: "#7D4E33", nude: true },
  { id: "espresso", label: "Espresso", headline: "Blends right in.", hex: "#583625", nude: true },
];

export const defaultPack: PackSettings = {
  confirmed: false,
  minStrips: 3,
  maxStrips: 12,
  patchesPerStrip: 12,
  patchesPerSheet: 4,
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
    { id: "pink", label: "Pink", headline: "Feeling pretty in pink?", hex: "#F3AFC8", popular: true },
    { id: "green", label: "Green", headline: "A little fresh energy.", hex: "#A8DDB1" },
    { id: "blue", label: "Blue", headline: "Keeping it cool.", hex: "#A9CDF2" },
    { id: "yellow", label: "Yellow", headline: "Sunshine on your skin.", hex: "#F7D57A", soldOut: true },
    ...NUDE,
  ],
  nudeAdded: true,
  cases: [
    { id: "pink", label: "Pink", hex: "#F2B3C4", popular: true },
    { id: "lilac", label: "Lilac", hex: "#CDB9E6" },
    { id: "mint", label: "Mint", hex: "#B7DFC6" },
    { id: "sky", label: "Sky", hex: "#B3D1F0" },
    { id: "yellow", label: "Yellow", hex: "#F6DC86" },
    { id: "cloud", label: "Cloud", hex: "#F3EFEC" },
  ],
};

type LiveColour = ColourOption & {
  /** colour of the 3D patches */
  patch: string;
  /** how the option is drawn in the picker */
  swatch?: string;
  theme: { blush: string; bubblegum: string; rose: string };
  /** the site palette while this colour is being designed: deep skin tones are lightened so text stays readable */
  ui: { blush: string; bubblegum: string; rose: string };
};

/** A case colour, with the shades the case is drawn in. It never follows the patch colour. */
type LiveCase = CaseOption & {
  shade: { light: string; base: string; dark: string; deep: string };
  /** colour of the logo on the case: brand plum, or white on a dark case */
  logo: string;
};

type LivePack = Omit<PackSettings, "sizes" | "shapes" | "colours" | "cases"> & {
  sizes: PackSettings["sizes"];
  shapes: PackSettings["shapes"];
  colours: LiveColour[];
  cases: LiveCase[];
  /** sheets in one strip: 12 patches in sheets of 4 is 3 */
  sheetsPerStrip: number;
  defaults: { size: string; shape: ShapeId; colour: string; case: string };
};

function liveColour(c: ColourOption): LiveColour {
  const h = c.hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // Deep colours would make the site's buttons and panels too dark for its text.
  const ui = lum < 0.55 ? mix(c.hex, "#FFFFFF", Math.min(0.6, (0.55 - lum) * 1.6 + 0.2)) : c.hex;
  return {
    ...c,
    ui: { blush: mix(ui, "#FFFFFF", 0.55), bubblegum: ui, rose: mix(ui, "#000000", 0.1) },
    patch: c.glass ? mix(c.hex, "#FFFFFF", 0.3) : mix(c.hex, "#000000", 0.04),
    swatch: c.glass ? "repeating-conic-gradient(#e6dfdb 0 25%, #ffffff 0 50%) 0 0 / 12px 12px" : undefined,
    theme: { blush: mix(c.hex, "#FFFFFF", 0.55), bubblegum: c.hex, rose: mix(c.hex, "#000000", 0.1) },
  };
}

function liveCase(c: CaseOption): LiveCase {
  const h = c.hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return {
    ...c,
    shade: {
      light: mix(c.hex, "#FFFFFF", 0.45),
      base: c.hex,
      dark: mix(c.hex, "#3A1F2A", 0.14),
      deep: mix(c.hex, "#3A1F2A", 0.3),
    },
    logo: lum < 0.45 ? "#FFFFFF" : "#8E3E58",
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
  const cases = on(p.cases?.length ? p.cases : defaultPack.cases).map(liveCase);
  const patchesPerSheet = Math.max(1, Math.min(p.patchesPerSheet || 4, p.patchesPerStrip));
  // A new strip starts in stock: the popular size, the first shape, the see-through colour.
  const inStock = <T extends { soldOut?: boolean }>(list: T[]) => list.filter((x) => !x.soldOut);
  const sizesIn = inStock(sizes).length ? inStock(sizes) : sizes;
  const size = sizesIn.find((s) => s.popular) ?? sizesIn[Math.floor((sizesIn.length - 1) / 2)];
  const shape = inStock(shapes)[0] ?? shapes[0];
  const colour = inStock(colours).find((c) => c.glass) ?? inStock(colours)[0] ?? colours[0];
  const kase = inStock(cases).find((c) => c.popular) ?? inStock(cases)[0] ?? cases[0];
  return {
    ...p,
    patchesPerSheet,
    sheetsPerStrip: Math.ceil(p.patchesPerStrip / patchesPerSheet),
    sizes,
    shapes,
    colours,
    cases,
    defaults: { size: size.id, shape: shape.id, colour: colour.id, case: kase.id },
  };
}

/** The live pack. Server code and the browser both update it from the saved settings. */
export const pack: LivePack = livePack(defaultPack);

export function applyPack(p: PackSettings) {
  Object.assign(pack, livePack(p));
}
