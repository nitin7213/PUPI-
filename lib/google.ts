import "server-only";
import { getSettings } from "@/lib/settings/server";
import { decrypt } from "@/lib/server/secrets";

/** Google sign-in for shoppers, set up in Admin → Customers. */
export async function googleConfig() {
  const c = (await getSettings()).customers;
  const clientId = c.googleClientId.trim();
  const clientSecret = await decrypt(c.googleClientSecret);
  return { clientId, clientSecret, configured: Boolean(clientId && clientSecret) };
}
