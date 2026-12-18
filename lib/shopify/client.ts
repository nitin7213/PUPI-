import "server-only";
import { getShopifyConfig } from "./config";

type GraphQLResponse<T> = { data?: T; errors?: { message: string }[] };

export class ShopifyError extends Error {}

/**
 * Server-only Storefront API call. Tokens never reach the browser:
 * the client talks to server actions, and server actions talk to Shopify.
 */
export async function shopifyFetch<T>(
  query: string,
  variables: Record<string, unknown> = {},
  options: { revalidate?: number } = {},
): Promise<T> {
  const shopify = await getShopifyConfig();
  if (!shopify.configured) throw new ShopifyError("Shopify is not connected.");

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (shopify.storefrontTokenKind === "private") headers["Shopify-Storefront-Private-Token"] = shopify.storefrontToken;
  else headers["X-Shopify-Storefront-Access-Token"] = shopify.storefrontToken;

  let res: Response;
  try {
    res = await fetch(`https://${shopify.domain}/api/${shopify.apiVersion}/graphql.json`, {
      method: "POST",
      headers,
      body: JSON.stringify({ query, variables }),
      ...(options.revalidate !== undefined
        ? { next: { revalidate: options.revalidate } }
        : { cache: "no-store" as const }),
    });
  } catch {
    throw new ShopifyError("Couldn't reach Shopify.");
  }

  if (!res.ok) throw new ShopifyError(`Shopify responded with ${res.status}.`);

  const json = (await res.json()) as GraphQLResponse<T>;
  if (json.errors?.length) throw new ShopifyError(json.errors.map((e) => e.message).join(" "));
  if (!json.data) throw new ShopifyError("Shopify returned no data.");
  return json.data;
}
