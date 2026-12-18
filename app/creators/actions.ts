"use server";

import { revalidatePath } from "next/cache";
import { currentCustomer } from "@/lib/customers";
import { getSettings } from "@/lib/settings/server";
import { addCollab, cleanHandle, joinProgram } from "@/lib/affiliates";
import { getShopifyConfig } from "@/lib/shopify/config";
import { syncCoupons } from "@/lib/shopify/admin";

export type FormState = { ok: boolean; message: string } | null;

/** Step 2 to 3: a signed-in shopper gives their Instagram and gets their code. */
export async function joinAction(_: FormState, form: FormData): Promise<FormState> {
  const me = await currentCustomer();
  if (!me) return { ok: false, message: "Sign in first." };
  if (!(await getSettings()).program.enabled) return { ok: false, message: "The creator program isn't open right now." };
  const handle = cleanHandle(String(form.get("handle") ?? ""));
  if (handle.length < 3) return { ok: false, message: "Enter your Instagram handle, like @yourname." };
  if (form.get("agree") !== "on") return { ok: false, message: "Tick the box to agree to how the program works." };
  try {
    const a = await joinProgram({ email: me.email, name: me.name }, handle, String(form.get("upi") ?? ""));
    // Make the code work at Shopify's checkout too, when a store is connected. Never blocks joining.
    try {
      if ((await getShopifyConfig()).adminConfigured) {
        const c = (await getSettings()).coupons.items.find((x) => x.code === a.code);
        if (c) await syncCoupons([c], []);
      }
    } catch (e) {
      console.error("[creators] Shopify code sync failed:", e);
    }
    revalidatePath("/creators");
    return { ok: true, message: `Your code is ${a.code}.` };
  } catch {
    return { ok: false, message: "Couldn't set up your code. Try again." };
  }
}

/** A bigger creator asks to collaborate; the team follows up by email or phone. */
export async function collabAction(_: FormState, form: FormData): Promise<FormState> {
  const me = await currentCustomer();
  if (!me) return { ok: false, message: "Sign in first." };
  const handle = cleanHandle(String(form.get("handle") ?? ""));
  if (handle.length < 3) return { ok: false, message: "Enter your Instagram handle, like @yourname." };
  const followers = String(form.get("followers") ?? "");
  if (!followers) return { ok: false, message: "Choose roughly how many followers you have." };
  try {
    await addCollab({
      email: me.email,
      name: me.name,
      handle,
      followers: followers.slice(0, 30),
      phone: String(form.get("phone") ?? "").trim().slice(0, 30),
      message: String(form.get("message") ?? "").trim().slice(0, 1000),
    });
    revalidatePath("/creators");
    return { ok: true, message: "Thanks! Our team will reach out soon." };
  } catch {
    return { ok: false, message: "Couldn't send that. Try again." };
  }
}

/** A creator asks to take out what they've earned (at least the program's minimum). */
export async function requestPayoutAction(): Promise<{ ok: boolean; message: string }> {
  const me = await currentCustomer();
  if (!me) return { ok: false, message: "Sign in first." };
  const { getAffiliate, earningsFor, requestPayout } = await import("@/lib/affiliates");
  const a = await getAffiliate(me.email);
  if (!a) return { ok: false, message: "You don't have a creator code yet." };
  if (a.payoutRequest) return { ok: false, message: "You've already asked for a payout. We'll be in touch." };
  const { program } = await getSettings();
  const { balance } = await earningsFor(a);
  if (balance === null) return { ok: false, message: "Earnings show once the store is live." };
  if (balance < program.minPayout) return { ok: false, message: `You can take out your earnings from ₹${program.minPayout.toLocaleString("en-IN")}.` };
  await requestPayout(me.email, balance);
  revalidatePath("/account");
  return { ok: true, message: `Payout of ₹${balance.toLocaleString("en-IN")} requested. We'll send it${a.upi ? ` to ${a.upi}` : ""} and let you know.` };
}
