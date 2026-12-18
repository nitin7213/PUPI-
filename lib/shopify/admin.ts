import "server-only";
import { getShopifyConfig } from "./config";
import { configPercentOff } from "@/lib/pack";
import { pack } from "@/pack.config";

/**
 * Shopify Admin API, used only on the server. Needs a custom app's Admin API
 * token with: read/write products, inventory, files, publications, customers,
 * discounts and legal policies; read orders and locations.
 */
class AdminApiError extends Error {}

type Gql<T> = { data?: T; errors?: { message: string }[] | string };
type UserErrors = { userErrors: { field?: string[]; message: string }[] };

async function adminFetch<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const cfg = await getShopifyConfig();
  if (!cfg.adminConfigured) throw new AdminApiError("Add your Shopify admin key in Admin → Shopify first.");
  let res: Response;
  try {
    res = await fetch(`https://${cfg.domain}/admin/api/${cfg.apiVersion}/graphql.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": cfg.adminToken },
      body: JSON.stringify({ query, variables }),
      cache: "no-store",
    });
  } catch {
    throw new AdminApiError(`Couldn't reach ${cfg.domain}. Check the store address.`);
  }
  if (res.status === 401) throw new AdminApiError("Shopify rejected the admin key. Copy it again from your Shopify app.");
  if (res.status === 403) throw new AdminApiError("The admin key is missing a permission. Check the app's Admin API scopes.");
  if (res.status === 404) throw new AdminApiError("Shopify couldn't find that store or API version.");
  const json = (await res.json()) as Gql<T>;
  if (json.errors) {
    const msg = typeof json.errors === "string" ? json.errors : json.errors.map((e) => e.message).join(" ");
    throw new AdminApiError(msg.includes("access") ? `${msg} Add this permission to your Shopify app.` : msg);
  }
  if (!json.data) throw new AdminApiError("Shopify returned nothing.");
  return json.data;
}

function check(payload: UserErrors, what: string) {
  if (payload.userErrors?.length) throw new AdminApiError(`${what}: ${payload.userErrors.map((e) => e.message).join(" ")}`);
}

/* ---------------- shop ---------------- */

export async function shopInfo() {
  const d = await adminFetch<{ shop: { name: string; myshopifyDomain: string; currencyCode: string } }>(
    `{ shop { name myshopifyDomain currencyCode } }`,
  );
  return d.shop;
}

/** Link to a page in the store's Shopify admin. */
export function shopifyAdminUrl(myshopifyDomain: string, path = "") {
  return `https://admin.shopify.com/store/${myshopifyDomain.replace(".myshopify.com", "")}${path}`;
}

/* ---------------- the pack product ---------------- */

export type AdminVariant = {
  id: string;
  title: string;
  price: string;
  compareAtPrice: string | null;
  inventoryQuantity: number | null;
  selectedOptions: { name: string; value: string }[];
  inventoryItem: { id: string; tracked: boolean };
};
export type AdminProduct = { id: string; title: string; handle: string; status: string; variants: { nodes: AdminVariant[] } };

export async function findPackProduct(): Promise<AdminProduct | null> {
  const cfg = await getShopifyConfig();
  const d = await adminFetch<{ products: { nodes: AdminProduct[] } }>(
    `query($q: String!) { products(first: 1, query: $q) { nodes {
      id title handle status
      variants(first: 50) { nodes { id title price compareAtPrice inventoryQuantity selectedOptions { name value } inventoryItem { id tracked } } }
    } } }`,
    { q: `handle:${cfg.productHandle}` },
  );
  return d.products.nodes[0] ?? null;
}

const stripsOf = (v: AdminVariant) => parseInt(v.selectedOptions.find((o) => /strip/i.test(o.name))?.value ?? "", 10);

function priceRow(strips: number) {
  const full = strips * pack.pricing.perStrip;
  const price = Math.round(full * (1 - configPercentOff(strips) / 100));
  return { price: String(price), compareAtPrice: price < full ? String(full) : null };
}

/** Create the PUPI pack product: one variant per strip count, priced from Pack & prices, published everywhere. */
export async function createPackProduct(): Promise<AdminProduct> {
  const cfg = await getShopifyConfig();
  const counts = Array.from({ length: pack.maxStrips - pack.minStrips + 1 }, (_, i) => pack.minStrips + i);
  const d = await adminFetch<{ productSet: UserErrors & { product: { id: string } | null } }>(
    `mutation($input: ProductSetInput!) { productSet(synchronous: true, input: $input) { product { id } userErrors { field message } } }`,
    {
      input: {
        title: "PUPI",
        handle: cfg.productHandle,
        status: "ACTIVE",
        descriptionHtml: "<p>A custom pack of PUPI hydrocolloid patch strips. Each strip holds 12 patches.</p>",
        productOptions: [{ name: "Strips", position: 1, values: counts.map((n) => ({ name: String(n) })) }],
        variants: counts.map((n) => ({
          optionValues: [{ optionName: "Strips", name: String(n) }],
          ...priceRow(n),
          inventoryItem: { tracked: false },
        })),
      },
    },
  );
  check(d.productSet, "Shopify couldn't create the product");
  await publishEverywhere(d.productSet.product!.id);
  const product = await findPackProduct();
  if (!product) throw new AdminApiError("The product was created but can't be found yet. Try again in a minute.");
  return product;
}

/** Make the product available in every sales channel, including Headless. */
async function publishEverywhere(productId: string) {
  const d = await adminFetch<{ publications: { nodes: { id: string }[] } }>(`{ publications(first: 20) { nodes { id } } }`);
  if (!d.publications.nodes.length) return;
  const r = await adminFetch<{ publishablePublish: UserErrors }>(
    `mutation($id: ID!, $input: [PublicationInput!]!) { publishablePublish(id: $id, input: $input) { userErrors { field message } } }`,
    { id: productId, input: d.publications.nodes.map((p) => ({ publicationId: p.id })) },
  );
  check(r.publishablePublish, "Shopify couldn't publish the product");
}

/** Bring Shopify's prices in line with Pack & prices, adding variants for any new strip counts. */
export async function syncPackPrices(): Promise<{ updated: number; created: number }> {
  const product = await findPackProduct();
  if (!product) throw new AdminApiError("Create the PUPI product in Shopify first.");
  const byCount = new Map(product.variants.nodes.map((v) => [stripsOf(v), v]));
  const updates: object[] = [];
  const creates: object[] = [];
  for (let n = pack.minStrips; n <= pack.maxStrips; n++) {
    const row = priceRow(n);
    const v = byCount.get(n);
    if (v) updates.push({ id: v.id, ...row });
    else creates.push({ optionValues: [{ optionName: "Strips", name: String(n) }], ...row, inventoryItem: { tracked: false } });
  }
  if (updates.length) {
    const r = await adminFetch<{ productVariantsBulkUpdate: UserErrors }>(
      `mutation($productId: ID!, $variants: [ProductVariantsBulkInput!]!) { productVariantsBulkUpdate(productId: $productId, variants: $variants) { userErrors { field message } } }`,
      { productId: product.id, variants: updates },
    );
    check(r.productVariantsBulkUpdate, "Shopify couldn't update prices");
  }
  if (creates.length) {
    const r = await adminFetch<{ productVariantsBulkCreate: UserErrors }>(
      `mutation($productId: ID!, $variants: [ProductVariantsBulkInput!]!) { productVariantsBulkCreate(productId: $productId, variants: $variants) { userErrors { field message } } }`,
      { productId: product.id, variants: creates },
    );
    check(r.productVariantsBulkCreate, "Shopify couldn't add pack sizes");
  }
  return { updated: updates.length, created: creates.length };
}

/* ---------------- stock ---------------- */

async function primaryLocationId() {
  const d = await adminFetch<{ locations: { nodes: { id: string }[] } }>(`{ locations(first: 1) { nodes { id } } }`);
  const id = d.locations.nodes[0]?.id;
  if (!id) throw new AdminApiError("Your Shopify store has no location to hold stock.");
  return id;
}

export async function setStock(inventoryItemId: string, tracked: boolean, quantity: number | null, current: number | null) {
  const r = await adminFetch<{ inventoryItemUpdate: UserErrors }>(
    `mutation($id: ID!, $input: InventoryItemInput!) { inventoryItemUpdate(id: $id, input: $input) { userErrors { field message } } }`,
    { id: inventoryItemId, input: { tracked } },
  );
  check(r.inventoryItemUpdate, "Shopify couldn't change stock tracking");
  if (!tracked || quantity === null) return;
  const delta = quantity - (current ?? 0);
  if (delta === 0) return;
  const a = await adminFetch<{ inventoryAdjustQuantities: UserErrors }>(
    `mutation($input: InventoryAdjustQuantitiesInput!) { inventoryAdjustQuantities(input: $input) { userErrors { field message } } }`,
    {
      input: {
        reason: "correction",
        name: "available",
        changes: [{ delta, inventoryItemId, locationId: await primaryLocationId() }],
      },
    },
  );
  check(a.inventoryAdjustQuantities, "Shopify couldn't change stock");
}

/* ---------------- sales ---------------- */

export type SalesSummary = {
  days: number;
  orders: number;
  revenue: number;
  currency: string;
  packs: number;
  strips: number;
  top: { shapes: [string, number][]; colours: [string, number][]; sizes: [string, number][] };
  recent: { name: string; createdAt: string; total: string; currency: string; paid: string; fulfilled: string; strips: number }[];
};

type OrderNode = {
  name: string;
  createdAt: string;
  cancelledAt: string | null;
  displayFinancialStatus: string | null;
  displayFulfillmentStatus: string;
  currentTotalPriceSet: { shopMoney: { amount: string; currencyCode: string } };
  lineItems: { nodes: { quantity: number; customAttributes: { key: string; value: string | null }[] }[] };
};

const tidy = (s: string | null) => (s ?? "").toLowerCase().replace(/_/g, " ");

export async function salesSummary(days = 30): Promise<SalesSummary> {
  const since = new Date(Date.now() - days * 24 * 3600 * 1000).toISOString().slice(0, 10);
  const d = await adminFetch<{ orders: { nodes: OrderNode[] } }>(
    `query($q: String!) { orders(first: 100, query: $q, sortKey: CREATED_AT, reverse: true) { nodes {
      name createdAt cancelledAt displayFinancialStatus displayFulfillmentStatus
      currentTotalPriceSet { shopMoney { amount currencyCode } }
      lineItems(first: 20) { nodes { quantity customAttributes { key value } } }
    } } }`,
    { q: `created_at:>=${since}` },
  );
  const tally = { shapes: new Map<string, number>(), colours: new Map<string, number>(), sizes: new Map<string, number>() };
  const bump = (m: Map<string, number>, k: string, n: number) => m.set(k, (m.get(k) ?? 0) + n);
  let revenue = 0;
  let packs = 0;
  let strips = 0;
  let currency = "INR";
  const live = d.orders.nodes.filter((o) => !o.cancelledAt);
  const recent: SalesSummary["recent"] = [];
  for (const o of live) {
    revenue += Number(o.currentTotalPriceSet.shopMoney.amount);
    currency = o.currentTotalPriceSet.shopMoney.currencyCode;
    let orderStrips = 0;
    for (const li of o.lineItems.nodes) {
      const key = li.customAttributes.find((a) => a.key === "_pack")?.value;
      if (!key) continue;
      packs += li.quantity;
      for (const strip of key.split(";")) {
        const [size, shape, colour] = strip.split("|");
        orderStrips += li.quantity;
        bump(tally.sizes, size, li.quantity);
        bump(tally.shapes, shape, li.quantity);
        bump(tally.colours, colour, li.quantity);
      }
    }
    strips += orderStrips;
    if (recent.length < 10)
      recent.push({
        name: o.name,
        createdAt: o.createdAt,
        total: o.currentTotalPriceSet.shopMoney.amount,
        currency: o.currentTotalPriceSet.shopMoney.currencyCode,
        paid: tidy(o.displayFinancialStatus),
        fulfilled: tidy(o.displayFulfillmentStatus),
        strips: orderStrips,
      });
  }
  const top = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  return {
    days,
    orders: live.length,
    revenue,
    currency,
    packs,
    strips,
    top: { shapes: top(tally.shapes), colours: top(tally.colours), sizes: top(tally.sizes) },
    recent,
  };
}

/* ---------------- policies at checkout ---------------- */

const POLICY_TYPES: Record<string, string> = {
  privacy: "PRIVACY_POLICY",
  terms: "TERMS_OF_SERVICE",
  shipping: "SHIPPING_POLICY",
  returns: "REFUND_POLICY",
};

export async function pushPolicy(slug: string, html: string) {
  const type = POLICY_TYPES[slug];
  if (!type) return;
  const r = await adminFetch<{ shopPolicyUpdate: UserErrors }>(
    `mutation($p: ShopPolicyInput!) { shopPolicyUpdate(shopPolicy: $p) { userErrors { field message } } }`,
    { p: { type, body: html } },
  );
  check(r.shopPolicyUpdate, "Shopify couldn't update its policy page");
}

/* ---------------- file uploads (creator photos and videos) ---------------- */

export async function stagedUpload(file: { filename: string; mimeType: string; size: number }) {
  const resource = file.mimeType.startsWith("video/") ? "VIDEO" : "IMAGE";
  const d = await adminFetch<{
    stagedUploadsCreate: UserErrors & { stagedTargets: { url: string; resourceUrl: string; parameters: { name: string; value: string }[] }[] };
  }>(
    `mutation($input: [StagedUploadInput!]!) { stagedUploadsCreate(input: $input) { stagedTargets { url resourceUrl parameters { name value } } userErrors { field message } } }`,
    {
      input: [{ filename: file.filename, mimeType: file.mimeType, httpMethod: "POST", resource, fileSize: String(file.size) }],
    },
  );
  check(d.stagedUploadsCreate, "Shopify couldn't prepare the upload");
  return { ...d.stagedUploadsCreate.stagedTargets[0], resource };
}

type FileNode = {
  id: string;
  fileStatus: string;
  image?: { url: string } | null;
  sources?: { url: string; mimeType: string }[];
  preview?: { image: { url: string } | null } | null;
};
const FILE_FIELDS = `id fileStatus ... on MediaImage { image { url } } ... on Video { sources { url mimeType } preview { image { url } } }`;

export async function finishUpload(resourceUrl: string, resource: "IMAGE" | "VIDEO", alt: string) {
  const d = await adminFetch<{ fileCreate: UserErrors & { files: FileNode[] } }>(
    `mutation($files: [FileCreateInput!]!) { fileCreate(files: $files) { files { ${FILE_FIELDS} } userErrors { field message } } }`,
    { files: [{ originalSource: resourceUrl, contentType: resource, alt }] },
  );
  check(d.fileCreate, "Shopify couldn't save the file");
  let file = d.fileCreate.files[0];
  // Shopify processes files after upload; wait for a usable URL (about 30 s at most).
  for (let i = 0; i < 15; i++) {
    const url = file.image?.url ?? file.sources?.find((s) => s.mimeType.includes("mp4"))?.url ?? file.sources?.[0]?.url;
    if (url) return { url, poster: file.preview?.image?.url ?? undefined };
    if (file.fileStatus === "FAILED") throw new AdminApiError("Shopify couldn't process that file.");
    await new Promise((r) => setTimeout(r, 2000));
    file = (await adminFetch<{ node: FileNode }>(`query($id: ID!) { node(id: $id) { ${FILE_FIELDS} } }`, { id: file.id })).node;
  }
  throw new AdminApiError("Shopify is still processing the file. Try saving again in a minute.");
}

/* ---------------- customers ---------------- */

/** Copy a new shopper account to Shopify's customer list. Returns the Shopify customer ID. */
export async function createShopifyCustomer(c: { email: string; name: string; marketing: boolean }): Promise<string | null> {
  const [firstName, ...rest] = c.name.trim().split(/\s+/);
  const d = await adminFetch<{ customerCreate: UserErrors & { customer: { id: string } | null } }>(
    `mutation($input: CustomerInput!) { customerCreate(input: $input) { customer { id } userErrors { field message } } }`,
    {
      input: {
        email: c.email,
        firstName: firstName || undefined,
        lastName: rest.join(" ") || undefined,
        tags: ["pupi-website"],
        ...(c.marketing
          ? { emailMarketingConsent: { marketingState: "SUBSCRIBED", marketingOptInLevel: "SINGLE_OPT_IN" } }
          : {}),
      },
    },
  );
  // Already a Shopify customer (for example from an earlier checkout): that's fine.
  if (d.customerCreate.userErrors.some((e) => /taken|already/i.test(e.message))) return null;
  check(d.customerCreate, "Shopify couldn't add the customer");
  return d.customerCreate.customer?.id ?? null;
}

export type CustomerOrder = { name: string; createdAt: string; total: string; currency: string; paid: string; fulfilled: string; url: string | null };

/** A shopper's orders, matched by email. */
export async function ordersForEmail(email: string): Promise<CustomerOrder[]> {
  const d = await adminFetch<{ orders: { nodes: (OrderNode & { statusPageUrl: string | null })[] } }>(
    `query($q: String!) { orders(first: 25, query: $q, sortKey: CREATED_AT, reverse: true) { nodes {
      name createdAt cancelledAt displayFinancialStatus displayFulfillmentStatus statusPageUrl
      currentTotalPriceSet { shopMoney { amount currencyCode } }
      lineItems(first: 1) { nodes { quantity customAttributes { key value } } }
    } } }`,
    { q: `email:${JSON.stringify(email)}` },
  );
  return d.orders.nodes.map((o) => ({
    name: o.name,
    createdAt: o.createdAt,
    total: o.currentTotalPriceSet.shopMoney.amount,
    currency: o.currentTotalPriceSet.shopMoney.currencyCode,
    paid: o.cancelledAt ? "cancelled" : tidy(o.displayFinancialStatus),
    fulfilled: tidy(o.displayFulfillmentStatus),
    url: o.statusPageUrl,
  }));
}

/* ---------- coupons (Admin → Coupons) as Shopify discount codes ---------- */

type CouponLike = { code: string; kind: "percent" | "amount"; value: number; active: boolean; minTotal: number; ends: string };

const FIND_CODE = `query($code: String!) { codeDiscountNodeByCode(code: $code) { id } }`;
const CREATE_CODE = `mutation($input: DiscountCodeBasicInput!) {
  discountCodeBasicCreate(basicCodeDiscount: $input) { codeDiscountNode { id } userErrors { field message } } }`;
const UPDATE_CODE = `mutation($id: ID!, $input: DiscountCodeBasicInput!) {
  discountCodeBasicUpdate(id: $id, basicCodeDiscount: $input) { codeDiscountNode { id } userErrors { field message } } }`;
const DEACTIVATE_CODE = `mutation($id: ID!) { discountCodeDeactivate(id: $id) { userErrors { field message } } }`;

function discountInput(c: CouponLike) {
  // An inactive coupon ends now; an end date runs to the end of that day (India time).
  const endsAt = !c.active ? new Date().toISOString() : c.ends ? new Date(`${c.ends}T23:59:59+05:30`).toISOString() : null;
  return {
    title: `${c.code} (PUPI website)`,
    code: c.code,
    startsAt: new Date(Date.now() - 60_000).toISOString(),
    endsAt,
    customerSelection: { all: true },
    customerGets: {
      items: { all: true },
      value: c.kind === "percent" ? { percentage: Math.min(100, c.value) / 100 } : { discountAmount: { amount: String(c.value), appliesOnEachItem: false } },
    },
    minimumRequirement: c.minTotal > 0 ? { subtotal: { greaterThanOrEqualToSubtotal: String(c.minTotal) } } : null,
    appliesOncePerCustomer: false,
  };
}

/**
 * Makes Shopify's discount codes match Admin → Coupons: creates or updates each
 * one, and switches off codes that were removed. Needs the read/write discounts
 * permission on the admin key.
 */
export async function syncCoupons(coupons: CouponLike[], removed: string[]) {
  const problems: string[] = [];
  for (const c of coupons) {
    const found = await adminFetch<{ codeDiscountNodeByCode: { id: string } | null }>(FIND_CODE, { code: c.code });
    const id = found.codeDiscountNodeByCode?.id;
    const input = discountInput(c);
    if (!id) {
      if (!c.active) continue;
      const r = await adminFetch<{ discountCodeBasicCreate: UserErrors }>(CREATE_CODE, { input });
      problems.push(...r.discountCodeBasicCreate.userErrors.map((e) => `${c.code}: ${e.message}`));
    } else {
      const r = await adminFetch<{ discountCodeBasicUpdate: UserErrors }>(UPDATE_CODE, { id, input });
      problems.push(...r.discountCodeBasicUpdate.userErrors.map((e) => `${c.code}: ${e.message}`));
    }
  }
  for (const code of removed) {
    const found = await adminFetch<{ codeDiscountNodeByCode: { id: string } | null }>(FIND_CODE, { code });
    if (found.codeDiscountNodeByCode) await adminFetch(DEACTIVATE_CODE, { id: found.codeDiscountNodeByCode.id });
  }
  return problems;
}

/** Orders that used a discount code, and their value (for creator commissions). */
export async function salesForCode(code: string): Promise<{ orders: number; sales: number }> {
  const data = await adminFetch<{ orders: { nodes: { currentSubtotalPriceSet: { shopMoney: { amount: string } } }[] } }>(
    `query($q: String!) { orders(first: 250, query: $q) { nodes { currentSubtotalPriceSet { shopMoney { amount } } } } }`,
    { q: `discount_code:${code}` },
  );
  const nodes = data.orders.nodes;
  return { orders: nodes.length, sales: Math.round(nodes.reduce((s, o) => s + Number(o.currentSubtotalPriceSet.shopMoney.amount), 0)) };
}
