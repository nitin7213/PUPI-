"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  addAdminUser,
  currentAdmin,
  endSession,
  getAdmins,
  normaliseEmail,
  requireAdmin,
  saveAdmins,
  startSession,
  validEmail,
} from "@/lib/admin/session";
import { appSecret, encrypt, hashPassword, same, verifyPassword } from "@/lib/server/secrets";
import { storeKind, storeWritable } from "@/lib/server/store";
import { getSettings, saveSection } from "@/lib/settings/server";
import { isHex } from "@/lib/settings/colour";
import { markdownToHtml } from "@/lib/markdown";
import { policies } from "@/content/policies";
import { getShopifyConfig } from "@/lib/shopify/config";
import { shopifyFetch } from "@/lib/shopify/client";
import * as admin from "@/lib/shopify/admin";
import type { Announcement, Coupon, ContentSettings, ProgramSettings, Creator, Faq, PackSettings, SiteSettings } from "@/lib/settings/types";

export type Result = { ok: boolean; message: string };
const ok = (message: string): Result => ({ ok: true, message });
const fail = (message: string): Result => ({ ok: false, message });

const str = (v: unknown, max = 200) => String(v ?? "").trim().slice(0, max);
const int = (v: unknown, min: number, max: number, fallback: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const httpsUrl = (v: unknown) => {
  const s = str(v, 500);
  return /^https:\/\/[^\s]+$/i.test(s) ? s : "";
};
const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Try again.");

function refreshSite() {
  revalidatePath("/", "layout");
}

async function guard(): Promise<Result | null> {
  if (!(await currentAdmin())) return fail("Your session ended. Sign in again.");
  if (!storeWritable) return fail("Saving is off: this site has no storage connected. See Admin → Overview.");
  return null;
}

/* ================= account ================= */

export async function setupAction(_: Result | null, form: FormData): Promise<Result> {
  if ((await getAdmins()).length) return fail("An admin account already exists. Sign in instead.");
  if (!storeWritable) return fail("This site has no storage connected yet, so the account can't be saved.");
  const email = normaliseEmail(str(form.get("email")));
  const password = String(form.get("password") ?? "");
  if (!validEmail(email)) return fail("Enter a valid email address.");
  if (password.length < 10) return fail("Use a password of at least 10 characters.");
  if (password !== form.get("confirm")) return fail("The two passwords don't match.");
  try {
    const secret = await appSecret();
    // On a hosted site, only someone who knows APP_SECRET can create the first admin.
    if (process.env.APP_SECRET && !same(str(form.get("setupKey"), 500), secret)) {
      return fail("That setup key is wrong. It's the APP_SECRET value from your hosting settings.");
    }
    await addAdminUser(email, password);
    await startSession(email);
  } catch (e) {
    return fail(errorText(e));
  }
  redirect("/admin");
}

/** Sign the admin out. The page then goes to the shop (replacing history, so Back doesn't reopen the admin). */
export async function logoutAction() {
  await endSession();
}

export async function addAdmin(email: string, password: string): Promise<Result> {
  const g = await guard();
  if (g) return g;
  const e = normaliseEmail(email);
  if (!validEmail(e)) return fail("Enter a valid email address.");
  if (String(password).length < 10) return fail("Use a password of at least 10 characters.");
  try {
    await addAdminUser(e, password);
    revalidatePath("/admin/admins");
    return ok(`${e} can now sign in.`);
  } catch (err) {
    return fail(errorText(err));
  }
}

export async function removeAdmin(email: string): Promise<Result> {
  const g = await guard();
  if (g) return g;
  const me = await currentAdmin();
  const admins = await getAdmins();
  if (normaliseEmail(email) === me) return fail("You can't remove yourself.");
  if (admins.length <= 1) return fail("There has to be at least one admin.");
  await saveAdmins(admins.filter((a) => a.email !== normaliseEmail(email)));
  revalidatePath("/admin/admins");
  return ok(`${email} was removed.`);
}

export async function changePassword(current: string, next: string): Promise<Result> {
  const g = await guard();
  if (g) return g;
  const me = await currentAdmin();
  const admins = await getAdmins();
  const user = admins.find((a) => a.email === me);
  if (!user || !(await verifyPassword(String(current), user.hash))) return fail("Your current password is wrong.");
  if (String(next).length < 10) return fail("Use a new password of at least 10 characters.");
  user.hash = await hashPassword(String(next));
  await saveAdmins(admins);
  return ok("Password changed.");
}

/* ================= Shopify ================= */

export type ShopifyForm = {
  domain: string;
  storefrontToken: string;
  storefrontTokenKind: "private" | "public";
  adminToken: string;
  productHandle: string;
  apiVersion: string;
  customerClientId: string;
  shopId: string;
  clearStorefrontToken?: boolean;
  clearAdminToken?: boolean;
};

export async function saveShopify(input: ShopifyForm): Promise<Result> {
  const g = await guard();
  if (g) return g;
  const current = (await getSettings()).shopify;
  const domain = str(input.domain, 120).toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  if (domain && !/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(domain)) {
    return fail("Use your store's .myshopify.com address, for example pupi-store.myshopify.com.");
  }
  const handle = str(input.productHandle, 100).toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]*$/.test(handle)) return fail("The product handle can only use lowercase letters, numbers and dashes.");
  const version = str(input.apiVersion, 20);
  if (!/^(\d{4}-\d{2}|unstable)$/.test(version)) return fail("The API version looks like 2026-10.");
  const shopId = str(input.shopId, 30);
  if (shopId && !/^\d+$/.test(shopId)) return fail("The shop ID is a number, found in Shopify's Customer Account API settings.");
  const sf = str(input.storefrontToken, 300);
  const ad = str(input.adminToken, 300);
  try {
    await saveSection("shopify", {
      domain,
      productHandle: handle,
      apiVersion: version,
      storefrontTokenKind: input.storefrontTokenKind === "public" ? "public" : "private",
      storefrontToken: input.clearStorefrontToken ? "" : sf ? await encrypt(sf) : current.storefrontToken,
      adminToken: input.clearAdminToken ? "" : ad ? await encrypt(ad) : current.adminToken,
      customerClientId: str(input.customerClientId, 120),
      shopId,
    });
    refreshSite();
    return ok("Shopify settings saved.");
  } catch (e) {
    return fail(errorText(e));
  }
}

export type ConnectionReport = { storefront: string; admin: string; product: string; ok: boolean };

export async function testShopify(): Promise<ConnectionReport> {
  if (!(await currentAdmin())) return { storefront: "Sign in again.", admin: "", product: "", ok: false };
  const cfg = await getShopifyConfig();
  const report: ConnectionReport = { storefront: "", admin: "", product: "", ok: true };
  if (!cfg.configured) {
    report.storefront = "Not connected: add the store address and Storefront key.";
    report.ok = false;
  } else {
    try {
      const d = await shopifyFetch<{ shop: { name: string } }>(`{ shop { name } }`);
      report.storefront = `Connected to “${d.shop.name}”.`;
    } catch (e) {
      report.storefront = `Not working: ${errorText(e)}`;
      report.ok = false;
    }
  }
  if (!cfg.adminConfigured) {
    report.admin = "Not connected: add the Admin key to manage stock, prices and sales here.";
    report.ok = false;
  } else {
    try {
      const shop = await admin.shopInfo();
      report.admin = `Connected (${shop.myshopifyDomain}, prices in ${shop.currencyCode}).`;
      const product = await admin.findPackProduct();
      report.product = product
        ? `Found “${product.title}” with ${product.variants.nodes.length} pack sizes.`
        : "No PUPI product yet. Use “Create the PUPI product”.";
    } catch (e) {
      report.admin = `Not working: ${errorText(e)}`;
      report.ok = false;
    }
  }
  return report;
}

export async function createProduct(): Promise<Result> {
  const g = await guard();
  if (g) return g;
  try {
    await getSettings();
    if (await admin.findPackProduct()) return syncPrices();
    const p = await admin.createPackProduct();
    refreshSite();
    return ok(`Created “${p.title}” in Shopify with ${p.variants.nodes.length} pack sizes, priced from Pack & prices.`);
  } catch (e) {
    return fail(errorText(e));
  }
}

export async function syncPrices(): Promise<Result> {
  const g = await guard();
  if (g) return g;
  try {
    await getSettings();
    const r = await admin.syncPackPrices();
    refreshSite();
    return ok(`Shopify prices updated${r.created ? `, and ${r.created} new pack sizes added` : ""}.`);
  } catch (e) {
    return fail(errorText(e));
  }
}

export async function saveStock(inventoryItemId: string, tracked: boolean, quantity: number | null, current: number | null): Promise<Result> {
  const g = await guard();
  if (g) return g;
  if (!/^gid:\/\/shopify\/InventoryItem\/\d+$/.test(String(inventoryItemId))) return fail("Unknown item.");
  const q = quantity === null ? null : int(quantity, 0, 100000, 0);
  try {
    await admin.setStock(inventoryItemId, Boolean(tracked), q, current);
    return ok(tracked ? `Stock set to ${q}.` : "Stock no longer tracked: always available.");
  } catch (e) {
    return fail(errorText(e));
  }
}

/* ================= pack & prices ================= */

const SHAPES = ["circle", "star", "heart", "flower"] as const;
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30);

export async function savePack(input: PackSettings): Promise<Result> {
  const g = await guard();
  if (g) return g;
  const maxStrips = int(input.maxStrips, 1, 24, 12);
  const minStrips = int(input.minStrips, 1, maxStrips, 3);
  const sizes = (input.sizes ?? []).slice(0, 8).map((s) => {
    const mm = int(s.mm, 3, 40, 10);
    return { id: `${mm}mm`, mm, label: str(s.label, 20) || `${mm} mm`, name: str(s.name, 20), popular: !!s.popular, enabled: s.enabled !== false, soldOut: !!s.soldOut };
  });
  if (new Set(sizes.map((s) => s.id)).size !== sizes.length) return fail("Two sizes have the same millimetres. Make each size different.");
  // Shapes keep the admin's order (the order they show on the shop); any missing one goes at the end.
  const order = [...new Set([...(input.shapes ?? []).map((x) => x.id).filter((id) => (SHAPES as readonly string[]).includes(id)), ...SHAPES])] as (typeof SHAPES)[number][];
  const shapes = order.map((id) => {
    const s = (input.shapes ?? []).find((x) => x.id === id);
    return { id, label: str(s?.label, 20) || id[0].toUpperCase() + id.slice(1), popular: !!s?.popular, enabled: s ? s.enabled !== false : true, soldOut: !!s?.soldOut };
  });
  const seen = new Set<string>();
  const colours = [];
  for (const c of (input.colours ?? []).slice(0, 12)) {
    const label = str(c.label, 20);
    if (!label) return fail("Every colour needs a name.");
    if (!isHex(c.hex)) return fail(`Pick a colour for ${label}.`);
    let id = c.id && /^[a-z0-9-]+$/.test(c.id) ? c.id : slug(label) || "colour";
    while (seen.has(id)) id += "-2";
    seen.add(id);
    colours.push({
      id,
      label,
      headline: str(c.headline, 80),
      hex: ("#" + c.hex.replace("#", "")).toUpperCase(),
      glass: !!c.glass,
      nude: !!c.nude,
      popular: !!c.popular,
      enabled: c.enabled !== false,
      soldOut: !!c.soldOut,
    });
  }
  const caseIds = new Set<string>();
  const cases = [];
  for (const c of (input.cases ?? []).slice(0, 12)) {
    const label = str(c.label, 20);
    if (!label) return fail("Every case colour needs a name.");
    if (!isHex(c.hex)) return fail(`Pick a colour for the ${label} case.`);
    let id = c.id && /^[a-z0-9-]+$/.test(c.id) ? c.id : slug(label) || "case";
    while (caseIds.has(id)) id += "-2";
    caseIds.add(id);
    cases.push({ id, label, hex: ("#" + c.hex.replace("#", "")).toUpperCase(), popular: !!c.popular, enabled: c.enabled !== false, soldOut: !!c.soldOut });
  }
  if (!cases.some((c) => c.enabled && !c.soldOut)) return fail("Keep at least one case colour shown and in stock.");
  if (!sizes.some((s) => s.enabled)) return fail("Turn on at least one size.");
  if (!shapes.some((s) => s.enabled)) return fail("Turn on at least one shape.");
  if (!colours.some((c) => c.enabled)) return fail("Turn on at least one colour.");
  if (!sizes.some((s) => s.enabled && !s.soldOut) || !shapes.some((s) => s.enabled && !s.soldOut) || !colours.some((c) => c.enabled && !c.soldOut)) {
    return fail("Keep at least one size, one shape and one colour in stock, or nobody can build a pack.");
  }
  const discounts = (input.pricing?.discounts ?? [])
    .map((d) => ({ fromStrips: int(d.fromStrips, 1, 24, 1), percentOff: int(d.percentOff, 0, 90, 0) }))
    .filter((d) => d.percentOff > 0)
    .sort((a, b) => a.fromStrips - b.fromStrips);
  try {
    await saveSection("pack", {
      confirmed: !!input.confirmed,
      minStrips,
      maxStrips,
      patchesPerStrip: int(input.patchesPerStrip, 1, 60, 12),
      patchesPerSheet: int(input.patchesPerSheet, 1, int(input.patchesPerStrip, 1, 60, 12), 4),
      popularLabel: str(input.popularLabel, 20) || "Bestseller",
      pricing: { currencyCode: "INR", perStrip: int(input.pricing?.perStrip, 1, 1000000, 1200), discounts },
      sizes,
      shapes,
      colours,
      cases,
      nudeAdded: true,
    });
    refreshSite();
    const cfg = await getShopifyConfig();
    return ok(cfg.adminConfigured ? "Saved. Use “Update prices in Shopify” so checkout charges the same." : "Saved.");
  } catch (e) {
    return fail(errorText(e));
  }
}

/* ================= content ================= */

export async function saveCreators(list: Creator[]): Promise<Result> {
  const g = await guard();
  if (g) return g;
  const creators: Creator[] = [];
  for (const c of (list ?? []).slice(0, 24)) {
    const name = str(c.name, 60);
    if (!name) return fail("Every creator needs a name.");
    const m = c.media;
    let media: Creator["media"];
    if (m?.type === "instagram") {
      const url = httpsUrl(m.url);
      if (!/instagram\.com\/(?:[^/]+\/)?(p|reel|reels|tv)\//.test(url)) return fail(`${name}: paste the link to an Instagram post or reel.`);
      media = { type: "instagram", url };
    } else {
      const src = str(m?.src, 600);
      if (!/^(https:\/\/|\/media\/)/.test(src)) return fail(`${name}: upload a photo or video, or paste an Instagram link.`);
      media =
        m?.type === "video"
          ? { type: "video", src, poster: m.poster && /^(https:\/\/|\/media\/)/.test(m.poster) ? m.poster : undefined, alt: str(m.alt, 150) }
          : { type: "image", src, alt: str((m as { alt?: string })?.alt, 150) };
    }
    creators.push({ name, handle: str(c.handle, 40), caption: str(c.caption, 200) || undefined, media });
  }
  try {
    const content = (await getSettings()).content;
    await saveSection("content", { ...content, creators });
    refreshSite();
    return ok(creators.length ? "Creators saved." : "Saved. With no creators, the section is hidden once the site is live.");
  } catch (e) {
    return fail(errorText(e));
  }
}

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];

type UploadTarget =
  | { ok: true; mode: "shopify"; url: string; resourceUrl: string; resource: "IMAGE" | "VIDEO"; parameters: { name: string; value: string }[] }
  | { ok: true; mode: "local" }
  | { ok: false; message: string };

export async function startUpload(file: { filename: string; mimeType: string; size: number }): Promise<UploadTarget> {
  const g = await guard();
  if (g) return { ok: false, message: g.message };
  const isVideo = VIDEO_TYPES.includes(file.mimeType);
  if (!isVideo && !IMAGE_TYPES.includes(file.mimeType)) return { ok: false, message: "Use a JPG, PNG, WebP or GIF photo, or an MP4, MOV or WebM video." };
  if (file.size > (isVideo ? 250 : 20) * 1024 * 1024) return { ok: false, message: isVideo ? "Videos can be up to 250 MB." : "Photos can be up to 20 MB." };
  const cfg = await getShopifyConfig();
  if (cfg.adminConfigured) {
    try {
      const t = await admin.stagedUpload({ filename: str(file.filename, 120) || "upload", mimeType: file.mimeType, size: file.size });
      return { ok: true, mode: "shopify", url: t.url, resourceUrl: t.resourceUrl, resource: t.resource as "IMAGE" | "VIDEO", parameters: t.parameters };
    } catch (e) {
      return { ok: false, message: errorText(e) };
    }
  }
  if (storeKind === "file") return { ok: true, mode: "local" };
  return { ok: false, message: "Uploads go to Shopify Files. Connect Shopify's admin key first, or paste an Instagram link." };
}

export async function completeUpload(resourceUrl: string, resource: "IMAGE" | "VIDEO", alt: string) {
  const g = await guard();
  if (g) return { ok: false as const, message: g.message };
  if (!/^https:\/\//.test(resourceUrl)) return { ok: false as const, message: "Upload failed." };
  try {
    const f = await admin.finishUpload(resourceUrl, resource === "VIDEO" ? "VIDEO" : "IMAGE", str(alt, 150));
    return { ok: true as const, ...f };
  } catch (e) {
    return { ok: false as const, message: errorText(e) };
  }
}

export async function saveFaqs(list: Faq[]): Promise<Result> {
  const g = await guard();
  if (g) return g;
  const faqs = (list ?? [])
    .slice(0, 30)
    .map((f) => ({ q: str(f.q, 200), a: str(f.a, 3000) }))
    .filter((f) => f.q || f.a);
  if (faqs.some((f) => !f.q || !f.a)) return fail("Each question needs both a question and an answer.");
  try {
    const content = (await getSettings()).content;
    await saveSection("content", { ...content, faqs });
    refreshSite();
    return ok("Questions saved.");
  } catch (e) {
    return fail(errorText(e));
  }
}

export async function savePolicy(slugName: string, body: string, pushToShopify: boolean): Promise<Result> {
  const g = await guard();
  if (g) return g;
  if (!policies.some((p) => p.slug === slugName)) return fail("Unknown policy.");
  const text = String(body ?? "").slice(0, 60000);
  try {
    const content = (await getSettings()).content;
    await saveSection("content", { ...content, policies: { ...content.policies, [slugName]: { body: text } } });
    refreshSite();
    if (pushToShopify && text.trim()) {
      try {
        await admin.pushPolicy(slugName, markdownToHtml(text));
        return ok("Saved here and in Shopify's checkout.");
      } catch (e) {
        return fail(`Saved here, but not in Shopify: ${errorText(e)}`);
      }
    }
    return ok("Saved.");
  } catch (e) {
    return fail(errorText(e));
  }
}

export type StoreForm = {
  delivery: ContentSettings["delivery"];
  business: ContentSettings["business"];
  social: ContentSettings["social"];
  specs: ContentSettings["specs"];
  site: SiteSettings;
};

export async function saveStore(input: StoreForm): Promise<Result> {
  const g = await guard();
  if (g) return g;
  const transitFrom = int(input.delivery?.transitDays?.[0], 0, 60, 3);
  const email = str(input.business?.email, 120);
  if (email && !validEmail(email)) return fail("The contact email doesn't look right.");
  const gaId = str(input.site?.gaId, 30).toUpperCase();
  if (gaId && !/^G-[A-Z0-9]+$/.test(gaId)) return fail("A Google Analytics ID looks like G-XXXXXXXXXX.");
  try {
    const content = (await getSettings()).content;
    await saveSection("content", {
      ...content,
      delivery: {
        dispatchDays: int(input.delivery?.dispatchDays, 0, 30, 1),
        transitDays: [transitFrom, int(input.delivery?.transitDays?.[1], transitFrom, 90, transitFrom + 3)],
        skipSundays: !!input.delivery?.skipSundays,
      },
      business: {
        legalName: str(input.business?.legalName, 120),
        email,
        phone: str(input.business?.phone, 30),
        address: str(input.business?.address, 300),
        hours: str(input.business?.hours, 120),
      },
      social: {
        instagram: httpsUrl(input.social?.instagram),
        youtube: httpsUrl(input.social?.youtube),
        facebook: httpsUrl(input.social?.facebook),
      },
      specs: (input.specs ?? [])
        .slice(0, 12)
        .map((s) => ({ label: str(s.label, 40), value: str(s.value, 80) }))
        .filter((s) => s.label),
    });
    await saveSection("site", { launchReady: !!input.site?.launchReady, gaId });
    refreshSite();
    return ok(input.site?.launchReady ? "Saved. The site is live: placeholders are hidden and search engines can list it." : "Saved.");
  } catch (e) {
    return fail(errorText(e));
  }
}

/** Used by the admin layout to show who is signed in. */
/* ================= customers ================= */

export async function saveGoogle(clientId: string, clientSecret: string, remove = false): Promise<Result> {
  const g = await guard();
  if (g) return g;
  const id = str(clientId, 200);
  if (id && !/\.apps\.googleusercontent\.com$/.test(id)) return fail("A Google client ID ends in .apps.googleusercontent.com.");
  const current = (await getSettings()).customers;
  const secret = str(clientSecret, 200);
  try {
    await saveSection("customers", {
      googleClientId: remove ? "" : id,
      googleClientSecret: remove ? "" : secret ? await encrypt(secret) : current.googleClientSecret,
    });
    revalidatePath("/admin/customers");
    refreshSite();
    return ok(remove ? "Google sign-in switched off." : "Saved. Shoppers now see “Continue with Google”.");
  } catch (e) {
    return fail(errorText(e));
  }
}

export async function removeCustomer(email: string): Promise<Result> {
  const g = await guard();
  if (g) return g;
  const { deleteCustomer } = await import("@/lib/customers");
  await deleteCustomer(String(email));
  revalidatePath("/admin/customers");
  return ok(`${email} was removed from this site. Their Shopify customer record and orders are unchanged.`);
}

/* ================= emails (sign-up and password codes) ================= */

type EmailForm = { provider: "" | "brevo" | "resend"; apiKey: string; fromEmail: string; fromName: string };

export async function saveEmail(input: EmailForm, remove = false): Promise<Result> {
  const g = await guard();
  if (g) return g;
  const current = (await getSettings()).email;
  if (remove) {
    await saveSection("email", { provider: "", apiKey: "", fromEmail: "", fromName: current.fromName || "PUPI" });
    revalidatePath("/admin/customers");
    return ok("Email sending switched off. Shoppers can't create accounts by email until it's back on (Google sign-in still works).");
  }
  const provider = input.provider === "brevo" || input.provider === "resend" ? input.provider : "";
  if (!provider) return fail("Choose Brevo or Resend.");
  const fromEmail = str(input.fromEmail, 200).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail)) return fail("Enter the email address emails are sent from.");
  const key = str(input.apiKey, 400);
  if (!key && !current.apiKey) return fail("Paste the API key.");
  try {
    await saveSection("email", {
      provider,
      apiKey: key ? await encrypt(key) : current.apiKey,
      fromEmail,
      fromName: str(input.fromName, 60) || "PUPI",
    });
    revalidatePath("/admin/customers");
    return ok("Saved. Send yourself a test email to check it works.");
  } catch (e) {
    return fail(errorText(e));
  }
}

export async function sendTestEmail(): Promise<Result> {
  const g = await guard();
  if (g) return g;
  const to = await currentAdmin();
  const { sendEmail, emailConfig } = await import("@/lib/email");
  if (!(await emailConfig()).configured) return fail("Save the email settings first.");
  try {
    await sendEmail({
      to: to!,
      subject: "PUPI test email",
      text: "This is a test from your PUPI admin. Sign-up and password codes will be sent like this.",
      html: "<p>This is a test from your PUPI admin. Sign-up and password codes will be sent like this.</p>",
    });
    return ok(`Sent to ${to}. If it isn't in your inbox in a minute, check spam.`);
  } catch (e) {
    return fail(errorText(e));
  }
}

/* ================= top banner ================= */

export async function saveBanner(list: Announcement[]): Promise<Result> {
  const g = await guard();
  if (g) return g;
  const items: Announcement[] = [];
  for (const [i, a] of (list ?? []).slice(0, 10).entries()) {
    const text = str(a.text, 160);
    const code = str(a.code, 30).toUpperCase();
    const link = str(a.link, 300);
    if (!text) return fail(`Message ${i + 1} is empty. Write it or remove it.`);
    if (code && !/^[A-Z0-9_-]+$/.test(code)) return fail(`Message ${i + 1}: a coupon code can only have letters, numbers, - and _.`);
    if (link && !/^(https:\/\/|\/)/.test(link)) return fail(`Message ${i + 1}: the link must start with https:// or / (a page on this site).`);
    items.push({ id: str(a.id, 40) || Math.random().toString(36).slice(2, 10), text, code, link, active: Boolean(a.active) });
  }
  try {
    await saveSection("banner", { items });
    refreshSite();
    const live = items.filter((a) => a.active).length;
    return ok(live ? `Published. ${live === 1 ? "The banner is" : `${live} messages are`} live on the shop now.` : "Published. The banner is hidden on the shop.");
  } catch (e) {
    return fail(errorText(e));
  }
}

/* ================= coupons ================= */

export async function saveCoupons(list: Coupon[]): Promise<Result> {
  const g = await guard();
  if (g) return g;
  const items: Coupon[] = [];
  for (const [i, c] of (list ?? []).slice(0, 50).entries()) {
    const code = str(c.code, 30).toUpperCase().replace(/\s/g, "");
    const n = `Coupon ${i + 1}${code ? ` (${code})` : ""}`;
    if (!code) return fail(`${n} needs a code.`);
    if (!/^[A-Z0-9_-]+$/.test(code)) return fail(`${n}: a code can only have letters, numbers, - and _.`);
    if (items.some((x) => x.code === code)) return fail(`${code} is listed twice.`);
    const kind = c.kind === "amount" ? "amount" : "percent";
    const value = Number(c.value);
    if (!(value > 0) || (kind === "percent" && value > 90) || value > 100000) {
      return fail(kind === "percent" ? `${n}: the % off must be between 1 and 90.` : `${n}: enter the amount off.`);
    }
    const ends = str(c.ends, 10);
    if (ends && !/^\d{4}-\d{2}-\d{2}$/.test(ends)) return fail(`${n}: pick a valid end date.`);
    items.push({ code, kind, value: Math.round(value), active: Boolean(c.active), minTotal: Math.max(0, Math.round(Number(c.minTotal) || 0)), ends });
  }
  try {
    const before = (await getSettings()).coupons.items.map((c) => c.code);
    await saveSection("coupons", { items });
    refreshSite();
    const live = items.filter((c) => c.active).length;
    const saved = `Published. ${live} ${live === 1 ? "coupon works" : "coupons work"} in the cart now.`;
    if (!(await getShopifyConfig()).adminConfigured) return ok(saved);
    try {
      const problems = await admin.syncCoupons(items, before.filter((c) => !items.some((x) => x.code === c)));
      return problems.length ? fail(`Saved here, but Shopify said: ${problems.join(" ")}`) : ok(`${saved} Shopify's discount codes match.`);
    } catch (e) {
      return fail(`Saved here, but couldn't update Shopify: ${errorText(e)}`);
    }
  } catch (e) {
    return fail(errorText(e));
  }
}

/* ================= creator program ================= */

export async function saveProgram(input: ProgramSettings): Promise<Result> {
  const g = await guard();
  if (g) return g;
  const buyerPercent = Math.round(Number(input.buyerPercent));
  const commissionPercent = Math.round(Number(input.commissionPercent));
  if (!(buyerPercent >= 1 && buyerPercent <= 50)) return fail("The buyer's discount must be between 1% and 50%.");
  if (!(commissionPercent >= 1 && commissionPercent <= 50)) return fail("The commission must be between 1% and 50%.");
  const minPayout = Math.round(Number(input.minPayout));
  if (!(minPayout >= 0 && minPayout <= 100000)) return fail("Enter the minimum payout in rupees.");
  const c = input.copy;
  const copy = {
    heading: str(c?.heading, 80),
    intro: str(c?.intro, 400),
    steps: [0, 1, 2, 3].map((i) => ({ title: str(c?.steps?.[i]?.title, 60), text: str(c?.steps?.[i]?.text, 240) })),
    payoutNote: str(c?.payoutNote, 300),
    codeHeading: str(c?.codeHeading, 60),
    codeText: str(c?.codeText, 240),
    collabHeading: str(c?.collabHeading, 60),
    collabText: str(c?.collabText, 400),
  };
  if (!copy.heading || copy.steps.some((x) => !x.title)) return fail("The page needs a heading and a title for each of the 4 steps.");
  try {
    const s = await getSettings();
    await saveSection("program", { enabled: Boolean(input.enabled), buyerPercent, commissionPercent, minPayout, copy });
    // Creators' codes give buyers the program's discount, so keep them in step.
    const coupons = s.coupons.items.map((c) => (c.creator ? { ...c, kind: "percent" as const, value: buyerPercent } : c));
    await saveSection("coupons", { items: coupons });
    refreshSite();
    if ((await getShopifyConfig()).adminConfigured) {
      try {
        await admin.syncCoupons(coupons.filter((c) => c.creator), []);
      } catch (e) {
        return fail(`Saved here, but couldn't update the codes in Shopify: ${errorText(e)}`);
      }
    }
    revalidatePath("/creators");
    return ok(`Saved. Buyers get ${buyerPercent}% off with a creator's code; new creators earn ${commissionPercent}%; payouts from ₹${minPayout}.`);
  } catch (e) {
    return fail(errorText(e));
  }
}

export type CreatorCodeRow = { email: string; commission: number; status: "active" | "paused"; paid: number; remove?: boolean };

/** Per creator: their commission %, paused or active (their code stops working while paused), payouts made, or remove. */
export async function saveCreatorCodes(rows: CreatorCodeRow[]): Promise<Result> {
  const g = await guard();
  if (g) return g;
  const { listAffiliates, saveAffiliates } = await import("@/lib/affiliates");
  try {
    const list = await listAffiliates();
    const byEmail = new Map((rows ?? []).map((r) => [r.email, r]));
    const removed = list.filter((a) => byEmail.get(a.email)?.remove);
    const kept = list
      .filter((a) => !byEmail.get(a.email)?.remove)
      .map((a) => {
        const r = byEmail.get(a.email);
        if (!r) return a;
        return {
          ...a,
          commission: Math.min(50, Math.max(1, Math.round(Number(r.commission) || a.commission))),
          status: r.status === "paused" ? ("paused" as const) : ("active" as const),
          paid: Math.max(0, Math.round(Number(r.paid) || 0)),
        };
      });
    await saveAffiliates(kept);
    const s = await getSettings();
    const coupons = s.coupons.items
      .filter((c) => !removed.some((a) => a.code === c.code))
      .map((c) => {
        const a = kept.find((x) => x.code === c.code);
        return a ? { ...c, active: a.status === "active" } : c;
      });
    await saveSection("coupons", { items: coupons });
    refreshSite();
    revalidatePath("/admin/creator-program");
    if ((await getShopifyConfig()).adminConfigured) {
      try {
        await admin.syncCoupons(coupons.filter((c) => c.creator), removed.map((a) => a.code));
      } catch (e) {
        return fail(`Saved here, but couldn't update the codes in Shopify: ${errorText(e)}`);
      }
    }
    return ok("Saved.");
  } catch (e) {
    return fail(errorText(e));
  }
}

export async function setCollabStatus(id: string, status: "new" | "contacted" | "closed"): Promise<Result> {
  const g = await guard();
  if (g) return g;
  const { listCollabs, saveCollabs } = await import("@/lib/affiliates");
  const list = await listCollabs();
  await saveCollabs(list.map((c) => (c.id === id ? { ...c, status: ["new", "contacted", "closed"].includes(status) ? status : c.status } : c)));
  revalidatePath("/admin/creator-program");
  return ok("Updated.");
}

/** "Show in banner" on a coupon: publish the coupons (with this one on), then put a ready-made message for it first in the banner. */
export async function couponToBanner(list: Coupon[], code: string): Promise<Result> {
  const saved = await saveCoupons((list ?? []).map((c) => (c.code.trim().toUpperCase() === code.trim().toUpperCase() ? { ...c, active: true } : c)));
  if (!saved.ok && !saved.message.startsWith("Saved here")) return saved;
  const s = await getSettings();
  const c = s.coupons.items.find((x) => x.code === code.trim().toUpperCase());
  if (!c) return fail("Publish the coupon first.");
  const { couponLabel } = await import("@/lib/coupons");
  const min = c.minTotal > 0 ? ` on orders over ₹${c.minTotal.toLocaleString("en-IN")}` : "";
  const text = `Use coupon ${c.code} for ${couponLabel(c)} your pack${min}`;
  const others = s.banner.items.filter((a) => a.code !== c.code);
  const existing = s.banner.items.find((a) => a.code === c.code);
  const message = { id: existing?.id ?? Math.random().toString(36).slice(2, 10), text: existing?.text || text, code: c.code, link: existing?.link ?? "", active: true };
  try {
    await saveSection("banner", { items: [message, ...others] });
    refreshSite();
    return ok(`${c.code} is on and showing first in the banner: “${message.text}”. Edit the wording in Admin → Banner.`);
  } catch (e) {
    return fail(errorText(e));
  }
}

/** The team has paid a creator's payout request: add it to what they've been paid, and clear the request. */
export async function markPayoutPaid(email: string): Promise<Result> {
  const g = await guard();
  if (g) return g;
  const { listAffiliates, saveAffiliates } = await import("@/lib/affiliates");
  const list = await listAffiliates();
  const a = list.find((x) => x.email === email);
  if (!a?.payoutRequest) return fail("There's no payout request for this creator.");
  const amount = a.payoutRequest.amount;
  await saveAffiliates(list.map((x) => (x.email === email ? { ...x, paid: x.paid + amount, payoutRequest: undefined } : x)));
  revalidatePath("/admin/creator-program");
  return ok(`Marked ₹${amount.toLocaleString("en-IN")} as paid to ${a.handle}.`);
}
