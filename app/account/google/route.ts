import { randomBytes } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { googleConfig } from "@/lib/google";
import { sign } from "@/lib/server/secrets";
import { siteOrigin } from "@/lib/server/origin";
import { secureCookies } from "@/lib/server/cookies";

/** Step 1 of “Continue with Google”: send the shopper to Google. */
export async function GET() {
  const g = await googleConfig();
  if (!g.configured) redirect("/account?error=google-off");
  const origin = await siteOrigin();
  const state = randomBytes(16).toString("base64url");
  const nonce = randomBytes(16).toString("base64url");
  (await cookies()).set("pupi_google", await sign({ state, nonce, exp: Date.now() + 600000 }), {
    httpOnly: true,
    secure: await secureCookies(),
    sameSite: "lax",
    path: "/account",
    maxAge: 600,
  });
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: g.clientId,
    redirect_uri: `${origin}/account/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    state,
    nonce,
    prompt: "select_account",
  }).toString();
  redirect(url.toString());
}
