import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { googleConfig } from "@/lib/google";
import { unsign } from "@/lib/server/secrets";
import { siteOrigin } from "@/lib/server/origin";
import { createCustomer, findCustomer, startCustomerSession, updateCustomer } from "@/lib/customers";
import { getShopifyConfig } from "@/lib/shopify/config";
import { createShopifyCustomer } from "@/lib/shopify/admin";

type IdToken = { iss: string; aud: string; exp: number; nonce?: string; sub: string; email?: string; email_verified?: boolean; name?: string };

/** Step 2: Google sends the shopper back; check who they are, then sign them in or create their account. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const jar = await cookies();
  const flow = await unsign<{ state: string; nonce: string; exp: number }>(jar.get("pupi_google")?.value);
  jar.delete({ name: "pupi_google", path: "/account" });
  if (!flow || flow.exp < Date.now() || params.get("state") !== flow.state) redirect("/account?error=google");
  const code = params.get("code");
  if (!code) redirect("/account");

  const g = await googleConfig();
  const origin = await siteOrigin();
  let profile: IdToken;
  try {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: g.clientId,
        client_secret: g.clientSecret,
        redirect_uri: `${origin}/account/google/callback`,
        grant_type: "authorization_code",
      }),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`token ${res.status}`);
    const { id_token } = (await res.json()) as { id_token?: string };
    // The ID token comes straight from Google over HTTPS; check it's meant for us and this sign-in.
    profile = JSON.parse(Buffer.from(String(id_token).split(".")[1] ?? "", "base64url").toString());
    const issuerOk = profile.iss === "https://accounts.google.com" || profile.iss === "accounts.google.com";
    if (!issuerOk || profile.aud !== g.clientId || profile.exp * 1000 < Date.now() || profile.nonce !== flow.nonce) throw new Error("bad token");
    if (!profile.email || !profile.email_verified) throw new Error("no verified email");
  } catch (e) {
    console.error("[account] Google sign-in failed:", e);
    redirect("/account?error=google");
  }

  let customer = await findCustomer(profile.email!);
  let isNew = false;
  if (!customer) {
    customer = await createCustomer({ email: profile.email!, name: profile.name ?? "", google: profile.sub, marketing: false });
    isNew = true;
  } else if (customer.google !== profile.sub) {
    // Same verified email: link Google to the existing account.
    customer = { ...customer, google: profile.sub };
    await updateCustomer(customer);
  }
  await startCustomerSession(customer);

  if (isNew) {
    try {
      if ((await getShopifyConfig()).adminConfigured) {
        const id = await createShopifyCustomer(customer);
        if (id) await updateCustomer({ ...customer, shopifyId: id });
      }
    } catch (e) {
      console.error("[account] Shopify customer sync failed:", e);
    }
  }
  redirect(isNew ? "/account?welcome=1" : "/account");
}
