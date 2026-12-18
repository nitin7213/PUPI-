import "server-only";
import { siteOrigin } from "./origin";

/**
 * Cookies are marked Secure on https sites. On http://localhost they can't be
 * (some browsers drop Secure cookies there), so sign-ins work while testing.
 */
export async function secureCookies() {
  return (await siteOrigin()).startsWith("https://");
}
