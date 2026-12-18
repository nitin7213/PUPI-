/** Everything an admin can change from /admin. Stored as one document. */

export type ShapeId = "circle" | "star" | "heart" | "flower";

/** `enabled: false` hides an option; `soldOut: true` shows it greyed out as "Out of stock". */
export type SizeOption = { id: string; label: string; name: string; mm: number; popular?: boolean; enabled?: boolean; soldOut?: boolean };
export type ShapeOption = { id: ShapeId; label: string; popular?: boolean; enabled?: boolean; soldOut?: boolean };
/** One colour; the site palette for it is worked out from `hex`. */
export type ColourOption = {
  id: string;
  label: string;
  headline: string;
  hex: string;
  /** see-through patch (Clear): shown under "Barely there" */
  glass?: boolean;
  /** a skin tone: shown under "pupi nude" (the rest are "Be pupi bold") */
  nude?: boolean;
  popular?: boolean;
  enabled?: boolean;
  soldOut?: boolean;
};

/** A colour for the PUPI case, the compact the sheets go in. Picked once per pack. */
export type CaseOption = { id: string; label: string; hex: string; popular?: boolean; enabled?: boolean; soldOut?: boolean };

export type PackSettings = {
  confirmed: boolean;
  minStrips: number;
  maxStrips: number;
  patchesPerStrip: number;
  /** A strip comes as small sheets of this many patches, the number the case holds (4). */
  patchesPerSheet: number;
  popularLabel: string;
  pricing: {
    currencyCode: string;
    perStrip: number;
    discounts: { fromStrips: number; percentOff: number }[];
  };
  sizes: SizeOption[];
  shapes: ShapeOption[];
  colours: ColourOption[];
  cases: CaseOption[];
  /** set once the pupi nude skin tones have been added to a saved colour list */
  nudeAdded?: boolean;
};

export type CreatorMedia =
  | { type: "image"; src: string; alt: string }
  | { type: "video"; src: string; poster?: string; alt: string }
  | { type: "instagram"; url: string };

/** A creator in "Worn by creators". Shown by name only: the shop never links out to their profiles. */
export type Creator = { name: string; handle: string; caption?: string; media: CreatorMedia };

export type Faq = { q: string; a: string; draft?: boolean };

export type ContentSettings = {
  creators: Creator[];
  faqs: Faq[];
  /** Policy text by page slug (privacy, terms, shipping, returns). Simple formatting: see lib/markdown.ts. */
  policies: Record<string, { body: string }>;
  delivery: { dispatchDays: number; transitDays: [number, number]; skipSundays: boolean };
  business: { legalName: string; email: string; phone: string; address: string; hours: string };
  social: { instagram: string; youtube: string; facebook: string };
  specs: { label: string; value: string }[];
};

export type SiteSettings = { launchReady: boolean; gaId: string };

/** Tokens are stored encrypted and never sent to the browser. */
export type ShopifySettings = {
  domain: string;
  productHandle: string;
  apiVersion: string;
  storefrontToken: string;
  storefrontTokenKind: "private" | "public";
  adminToken: string;
  customerClientId: string;
  shopId: string;
};

/** Customer sign-in options. The Google secret is stored encrypted. */
export type CustomerSettings = { googleClientId: string; googleClientSecret: string };

/** How the site sends emails (sign-up and password codes). The API key is stored encrypted. */
export type EmailSettings = { provider: "" | "brevo" | "resend"; apiKey: string; fromEmail: string; fromName: string };

/** One message in the strip across the top of the shop. `code` shows as a tap-to-copy coupon. */
export type Announcement = { id: string; text: string; code: string; link: string; active: boolean };
export type BannerSettings = { items: Announcement[] };

/**
 * A discount code shoppers type in the cart. `kind` percent: `value` is % off;
 * amount: `value` is money off the order. `minTotal` is the smallest order it
 * works on (0 = any); `ends` is the last day (YYYY-MM-DD), or "" for no end.
 */
export type Coupon = { code: string; kind: "percent" | "amount"; value: number; active: boolean; minTotal: number; ends: string; /** set for a creator's own code: their email */ creator?: string };
export type CouponSettings = { items: Coupon[] };

/**
 * Wording of the creator program page (/creators). {buyer}, {commission} and
 * {min} are filled in with the program's numbers.
 */
export type ProgramCopy = {
  heading: string;
  intro: string;
  steps: { title: string; text: string }[];
  payoutNote: string;
  codeHeading: string;
  codeText: string;
  collabHeading: string;
  collabText: string;
};

/**
 * The creator program: buyers get `buyerPercent` off with a creator's code; the
 * creator earns `commissionPercent` of the order, paid out once they have at
 * least `minPayout` rupees.
 */
export type ProgramSettings = { enabled: boolean; buyerPercent: number; commissionPercent: number; minPayout: number; copy: ProgramCopy };

export type Settings = {
  pack: PackSettings;
  content: ContentSettings;
  site: SiteSettings;
  shopify: ShopifySettings;
  customers: CustomerSettings;
  email: EmailSettings;
  banner: BannerSettings;
  coupons: CouponSettings;
  program: ProgramSettings;
};

/** The part of the settings the browser needs. No secrets. */
/** `shopper` is the signed-in customer (first name and email), or null. */
export type Shopper = { name: string; email: string };
/** `admin` is the signed-in admin's email, or null. */
export type PublicConfig = { pack: PackSettings; launchReady: boolean; shopper?: Shopper | null; admin?: string | null };
/** What the shop shows of the banner: only the messages switched on. */
export type PublicAnnouncement = Pick<Announcement, "id" | "text" | "code" | "link">;
