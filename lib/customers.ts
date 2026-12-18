import "server-only";
import { randomBytes } from "crypto";
import { cookies } from "next/headers";
import { readKey, writeKey } from "@/lib/server/store";
import { hashPassword, sign, unsign, verifyPassword } from "@/lib/server/secrets";
import { secureCookies } from "@/lib/server/cookies";

/**
 * Shopper accounts. Stored with the site's other data (Redis when hosted, the
 * .data folder on your computer). Passwords are hashed, never stored as typed.
 * When Shopify's admin key is connected, each new account is also created as
 * a customer in Shopify.
 */
export type Customer = {
  id: string;
  email: string;
  name: string;
  /** password hash; absent for Google-only accounts */
  hash?: string;
  /** Google account ID, once they've used Google sign-in */
  google?: string;
  /** agreed to receive marketing email */
  marketing: boolean;
  createdAt: string;
  lastSignIn?: string;
  shopifyId?: string;
};

export type CustomerSummary = Pick<Customer, "id" | "email" | "name" | "marketing" | "createdAt" | "lastSignIn" | "shopifyId"> & {
  methods: ("password" | "google")[];
};

const COOKIE = "pupi_user";
const DAYS = 30;
const key = (email: string) => `customer:${email}`;

export const normalise = (e: string) => String(e ?? "").trim().toLowerCase();

const summary = (c: Customer): CustomerSummary => ({
  id: c.id,
  email: c.email,
  name: c.name,
  marketing: c.marketing,
  createdAt: c.createdAt,
  lastSignIn: c.lastSignIn,
  shopifyId: c.shopifyId,
  methods: [...(c.hash ? (["password"] as const) : []), ...(c.google ? (["google"] as const) : [])],
});

export async function findCustomer(email: string) {
  return readKey<Customer>(key(normalise(email)));
}

export async function listCustomers(): Promise<CustomerSummary[]> {
  return (await readKey<CustomerSummary[]>("customers")) ?? [];
}

async function saveCustomer(c: Customer) {
  await writeKey(key(c.email), c);
  const list = (await listCustomers()).filter((x) => x.email !== c.email);
  list.unshift(summary(c));
  await writeKey("customers", list);
}

export async function createCustomer(input: { email: string; name: string; password?: string; hash?: string; google?: string; marketing: boolean }) {
  const email = normalise(input.email);
  if (await findCustomer(email)) throw new Error("exists");
  const c: Customer = {
    id: randomBytes(8).toString("hex"),
    email,
    name: input.name.trim().slice(0, 80),
    hash: input.hash ?? (input.password ? await hashPassword(input.password) : undefined),
    google: input.google,
    marketing: input.marketing,
    createdAt: new Date().toISOString(),
  };
  await saveCustomer(c);
  return c;
}

/** Set a new password (after a reset code). */
export async function setPassword(c: Customer, password: string) {
  await saveCustomer({ ...c, hash: await hashPassword(password) });
}

export async function updateCustomer(c: Customer) {
  await saveCustomer(c);
}

export async function deleteCustomer(email: string) {
  const e = normalise(email);
  await writeKey(key(e), null);
  await writeKey("customers", (await listCustomers()).filter((x) => x.email !== e));
}

/** Check an email and password. Hashes even for unknown emails, so timing doesn't reveal who has an account. */
export async function checkPassword(email: string, password: string): Promise<Customer | null> {
  const c = await findCustomer(email);
  if (!c?.hash) {
    await hashPassword(password);
    return null;
  }
  return (await verifyPassword(password, c.hash)) ? c : null;
}

export async function startCustomerSession(c: Customer) {
  c.lastSignIn = new Date().toISOString();
  await saveCustomer(c);
  (await cookies()).set(COOKIE, await sign({ email: c.email, exp: Date.now() + DAYS * 86400000 }), {
    httpOnly: true,
    secure: await secureCookies(),
    sameSite: "lax",
    path: "/",
    maxAge: DAYS * 86400,
  });
}

export async function endCustomerSession() {
  (await cookies()).delete(COOKIE);
}

/** The signed-in shopper, or null. */
export async function currentCustomer(): Promise<Customer | null> {
  const s = await unsign<{ email: string; exp: number }>((await cookies()).get(COOKIE)?.value);
  if (!s || s.exp < Date.now()) return null;
  return findCustomer(s.email);
}
