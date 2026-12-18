"use server";

import { redirect } from "next/navigation";
import { loginAllowed, validEmail } from "@/lib/admin/session";
import { checkPassword, createCustomer, currentCustomer, deleteCustomer, endCustomerSession, findCustomer, normalise, startCustomerSession, updateCustomer } from "@/lib/customers";
import { getShopifyConfig } from "@/lib/shopify/config";
import { createShopifyCustomer } from "@/lib/shopify/admin";
import { storeWritable } from "@/lib/server/store";

export type FormResult = { message: string } | null;

/** Copy the account to Shopify's customers when the admin key is connected. Never blocks sign-up. */
async function syncToShopify(email: string) {
  try {
    if (!(await getShopifyConfig()).adminConfigured) return;
    const c = await findCustomer(email);
    if (!c || c.shopifyId) return;
    const id = await createShopifyCustomer(c);
    if (id) await updateCustomer({ ...c, shopifyId: id });
  } catch (e) {
    console.error("[account] Shopify customer sync failed:", e);
  }
}

export async function signUpAction(_: FormResult, form: FormData): Promise<FormResult> {
  if (!storeWritable) return { message: "Accounts aren't available right now. You can still check out as a guest." };
  if (!(await loginAllowed("customer"))) return { message: "Too many tries. Wait 15 minutes and try again." };
  const email = normalise(String(form.get("email") ?? ""));
  const name = String(form.get("name") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!name) return { message: "Enter your name." };
  if (!validEmail(email)) return { message: "Enter a valid email address." };
  if (password.length < 8) return { message: "Use a password of at least 8 characters." };
  const existing = await findCustomer(email);
  if (existing) {
    return { message: existing.hash ? "There's already an account with that email. Sign in instead." : "That email signs in with Google. Use “Continue with Google”." };
  }
  try {
    const c = await createCustomer({ email, name, password, marketing: form.get("marketing") === "on" });
    await startCustomerSession(c);
  } catch {
    return { message: "Couldn't create your account. Try again." };
  }
  await syncToShopify(email);
  redirect("/account?welcome=1");
}

export async function signInAction(_: FormResult, form: FormData): Promise<FormResult> {
  if (!(await loginAllowed("customer"))) return { message: "Too many tries. Wait 15 minutes and try again." };
  const email = String(form.get("email") ?? "");
  const c = await checkPassword(email, String(form.get("password") ?? ""));
  if (!c) {
    const existing = await findCustomer(email);
    if (existing && !existing.hash) return { message: "That email signs in with Google. Use “Continue with Google”." };
    return { message: "That email and password don't match." };
  }
  await startCustomerSession(c);
  redirect("/account");
}

export async function signOutAction() {
  await endCustomerSession();
  redirect("/account");
}

export async function setMarketingAction(subscribed: boolean) {
  const c = await currentCustomer();
  if (!c) return;
  await updateCustomer({ ...c, marketing: Boolean(subscribed) });
}

/** Delete the shopper's account from this site. Orders stay in Shopify for the shop's records. */
export async function deleteAccountAction() {
  const c = await currentCustomer();
  if (c) await deleteCustomer(c.email);
  await endCustomerSession();
  redirect("/account?deleted=1");
}
