"use server";

import { redirect } from "next/navigation";
import { checkLogin, clearAttempts, countAttempt, loginAllowed, startSession, triesLeft, validEmail, waitText } from "@/lib/admin/session";
import { checkPassword, createCustomer, currentCustomer, deleteCustomer, endCustomerSession, findCustomer, normalise, setPassword, startCustomerSession, updateCustomer } from "@/lib/customers";
import { getShopifyConfig } from "@/lib/shopify/config";
import { createShopifyCustomer } from "@/lib/shopify/admin";
import { storeWritable } from "@/lib/server/store";
import { hashPassword } from "@/lib/server/secrets";
import { checkCode, issueCode, pendingData, type CodePurpose } from "@/lib/codes";
import { codeEmail, emailConfig, sendEmail, testMode } from "@/lib/email";
import { passwordOk } from "@/lib/password";

export type Fail = { ok: false; message: string };
/** A code is on its way. `testCode` is only set while testing on your computer without email set up. */
export type CodeSent = { ok: true; email: string; resendIn: number; message: string; testCode?: string };

const fail = (message: string): Fail => ({ ok: false, message });
/** Adds "2 more tries before a 2-minute wait." once 3 or fewer tries are left. */
const withTriesLeft = async (message: string, scope: string) => {
  const { left, wait } = await triesLeft(scope);
  if (left > 3) return message;
  return `${message} ${left === 1 ? "1 more try" : `${left} more tries`} before a ${wait.replace(" minutes", "-minute")} wait.`;
};
const tooMany = async (scope: string) =>
  scope === "code" ? `That's a lot of codes. Try again in ${await waitText(scope)}.` : `Too many wrong tries. Try again in ${await waitText(scope)}.`;
const WEAK = "Your password needs at least 8 characters, with a capital letter, a small letter, a number and a special character.";

type SignupData = { name: string; hash: string; marketing: boolean };

/** Where to go after signing in: a page on this site (like /creators), else home. */
const safeNext = (v: unknown) => {
  const n = String(v ?? "");
  return n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/admin") ? n : "/";
};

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

/** Can codes be sent at all? Email set up, or testing on your own computer. */
async function canSend() {
  return (await emailConfig()).configured || testMode();
}

/** Make a code and email it. In test mode without email, the code comes back to show on screen. */
async function sendCode<T>(purpose: CodePurpose, email: string, data: T, name?: string): Promise<CodeSent | Fail> {
  const issued = await issueCode(purpose, email, data);
  if (issued.ok) await countAttempt("code");
  if (!issued.ok) {
    return issued.reason === "soon"
      ? { ok: true, email, resendIn: issued.wait, message: `We sent a code to ${email} a moment ago. Use that one, or send a new one in ${issued.wait} seconds.` }
      : fail(`That's a lot of codes for one email. Try again in ${Math.ceil(issued.wait / 60)} minutes.`);
  }
  const sent = `We sent a 6-digit code to ${email}. It works for 10 minutes.`;
  if ((await emailConfig()).configured) {
    try {
      await sendEmail({ to: email, ...codeEmail(issued.code, purpose, name) });
      return { ok: true, email, resendIn: issued.resend, message: sent };
    } catch (e) {
      console.error("[account] Couldn't send the code email:", e);
      return fail("We couldn't send the email just now. Try again in a minute.");
    }
  }
  console.log(`\n[PUPI test mode] ${purpose === "signup" ? "Sign-up" : "Password reset"} code for ${email}: ${issued.code}\n`);
  return { ok: true, email, resendIn: issued.resend, message: sent, testCode: issued.code };
}

/* ---- create an account: details, then the emailed code ---- */

export async function startSignUp(form: FormData): Promise<CodeSent | Fail> {
  if (!storeWritable) return fail("Accounts aren't available right now. You can still check out as a guest.");
  if (!(await canSend())) return fail("Creating an account by email isn't available yet. You can still check out as a guest.");
  if (!(await loginAllowed("code"))) return fail(await tooMany("code"));
  const email = normalise(String(form.get("email") ?? ""));
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const password = String(form.get("password") ?? "");
  if (!name) return fail("Enter your name.");
  if (!validEmail(email)) return fail("Enter a valid email address.");
  if (!passwordOk(password)) return fail(WEAK);
  const existing = await findCustomer(email);
  if (existing) {
    return fail(existing.hash ? "There's already an account with that email. Sign in instead." : "That email signs in with Google. Use “Continue with Google”.");
  }
  const data: SignupData = { name, hash: await hashPassword(password), marketing: form.get("marketing") === "on" };
  return sendCode("signup", email, data, name);
}

export async function finishSignUp(emailIn: string, code: string, next = "/"): Promise<Fail> {
  if (!(await loginAllowed("customer"))) return fail(await tooMany("customer"));
  const email = normalise(emailIn);
  const checked = await checkCode<SignupData>("signup", email, code);
  if (!checked.ok) {
    await countAttempt("customer");
    if (!(await loginAllowed("customer"))) return fail(await tooMany("customer"));
    return fail(checked.message);
  }
  if (await findCustomer(email)) return fail("There's already an account with that email. Sign in instead.");
  try {
    await clearAttempts("customer");
    const c = await createCustomer({ email, name: checked.data.name, hash: checked.data.hash, marketing: checked.data.marketing });
    await startCustomerSession(c);
  } catch {
    return fail("Couldn't create your account. Try again.");
  }
  await syncToShopify(email);
  redirect(safeNext(next)); // new shoppers land on the shop (or the page they came from)
}

/** Send another code for a sign-up or reset already started. */
export async function resendCode(purpose: CodePurpose, emailIn: string): Promise<CodeSent | Fail> {
  if (!(await loginAllowed("code"))) return fail(await tooMany("code"));
  const email = normalise(emailIn);
  if (purpose === "signup") {
    const data = await pendingData<SignupData>("signup", email);
    if (!data) return fail("Your sign-up timed out. Fill in your details again.");
    return sendCode("signup", email, data, data.name);
  }
  return startResetFor(email);
}

/* ---- sign in and out ---- */

export async function signIn(form: FormData): Promise<Fail> {
  if (!(await loginAllowed("customer"))) return fail(await tooMany("customer"));
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  const c = await checkPassword(email, password);
  if (!c) {
    // An admin who signs in here goes to the admin portal (only with the right password, so nothing is revealed).
    if (await checkLogin(email, password)) {
      await clearAttempts("customer");
      await startSession(email);
      redirect("/admin");
    }
    await countAttempt("customer");
    if (!(await loginAllowed("customer"))) return fail(await tooMany("customer"));
    const existing = await findCustomer(email);
    if (existing && !existing.hash) return fail("That email signs in with Google. Use “Continue with Google”.");
    return fail(await withTriesLeft("That email and password don't match.", "customer"));
  }
  await clearAttempts("customer");
  await startCustomerSession(c);
  redirect(safeNext(form.get("next")));
}

export async function signOutAction() {
  await endCustomerSession();
  redirect("/account");
}

/* ---- forgot password: email, then code and a new password ---- */

/** Same answer whether or not there's an account, so the form can't be used to look people up. */
async function startResetFor(email: string): Promise<CodeSent | Fail> {
  const c = await findCustomer(email);
  if (!c) return { ok: true, email, resendIn: 60, message: `If there's an account for ${email}, we've sent it a 6-digit code. It works for 10 minutes.` };
  const r = await sendCode("reset", email, null, c.name);
  return r.ok && !r.testCode ? { ...r, message: `If there's an account for ${email}, we've sent it a 6-digit code. It works for 10 minutes.` } : r;
}

export async function startReset(form: FormData): Promise<CodeSent | Fail> {
  if (!(await canSend())) return fail("Password reset isn't available yet. Contact us and we'll help.");
  if (!(await loginAllowed("code"))) return fail(await tooMany("code"));
  const email = normalise(String(form.get("email") ?? ""));
  if (!validEmail(email)) return fail("Enter a valid email address.");
  return startResetFor(email);
}

export async function finishReset(emailIn: string, form: FormData): Promise<Fail> {
  if (!(await loginAllowed("customer"))) return fail(await tooMany("customer"));
  const email = normalise(emailIn);
  const password = String(form.get("password") ?? "");
  if (!passwordOk(password)) return fail(WEAK);
  const checked = await checkCode<null>("reset", email, String(form.get("code") ?? ""));
  if (!checked.ok) {
    await countAttempt("customer");
    if (!(await loginAllowed("customer"))) return fail(await tooMany("customer"));
    return fail(checked.message);
  }
  const c = await findCustomer(email);
  if (!c) return fail("That code has expired. Send a new one.");
  await clearAttempts("customer");
  await setPassword(c, password);
  await startCustomerSession((await findCustomer(email))!);
  redirect("/");
}

/* ---- account settings ---- */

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
