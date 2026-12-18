import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { readKey, writeKey } from "@/lib/server/store";
import { hashPassword, sign, unsign, verifyPassword } from "@/lib/server/secrets";
import { secureCookies } from "@/lib/server/cookies";

export type AdminUser = { email: string; hash: string; createdAt: string };

const COOKIE = "pupi_admin";
const DAYS = 7;

export const normaliseEmail = (e: string) => String(e ?? "").trim().toLowerCase();
export const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

export async function getAdmins(): Promise<AdminUser[]> {
  return (await readKey<AdminUser[]>("admins")) ?? [];
}

export async function saveAdmins(admins: AdminUser[]) {
  await writeKey("admins", admins);
}

export async function addAdminUser(email: string, password: string) {
  const admins = await getAdmins();
  const e = normaliseEmail(email);
  if (admins.some((a) => a.email === e)) throw new Error("That email is already an admin.");
  admins.push({ email: e, hash: await hashPassword(password), createdAt: new Date().toISOString() });
  await saveAdmins(admins);
}

export async function checkLogin(email: string, password: string): Promise<boolean> {
  const user = (await getAdmins()).find((a) => a.email === normaliseEmail(email));
  // Hash anyway when the user doesn't exist, so timing doesn't reveal which emails are admins.
  if (!user) {
    await hashPassword(password);
    return false;
  }
  return verifyPassword(password, user.hash);
}

export async function startSession(email: string) {
  const exp = Date.now() + DAYS * 24 * 3600 * 1000;
  (await cookies()).set(COOKIE, await sign({ email: normaliseEmail(email), exp }), {
    httpOnly: true,
    secure: await secureCookies(),
    sameSite: "lax",
    path: "/",
    maxAge: DAYS * 24 * 3600,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/** The signed-in admin's email, or null. Checks the admin still exists. */
export async function currentAdmin(): Promise<string | null> {
  const session = await unsign<{ email: string; exp: number }>((await cookies()).get(COOKIE)?.value);
  if (!session || session.exp < Date.now()) return null;
  const admins = await getAdmins();
  return admins.some((a) => a.email === session.email) ? session.email : null;
}

/** For admin pages: send anyone not signed in to the login page. */
export async function requireAdmin(): Promise<string> {
  const email = await currentAdmin();
  if (!email) redirect("/admin/login");
  return email;
}

/*
 * Best-effort brake on guessing: 8 wrong tries per 15 minutes per address.
 * Only failures count (and code emails sent), so signing in correctly never locks anyone out.
 */
const attempts = new Map<string, { count: number; until: number }>();
async function attemptKey(scope: string) {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "local";
  return `${scope}:${ip}`;
}
/** Is this address still allowed to try? Doesn't count anything by itself. */
export async function loginAllowed(scope = "admin"): Promise<boolean> {
  const entry = attempts.get(await attemptKey(scope));
  return !entry || entry.until < Date.now() || entry.count < 8;
}
/** Count one wrong try (or one code email sent). */
export async function countAttempt(scope = "admin") {
  const key = await attemptKey(scope);
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.until < now) attempts.set(key, { count: 1, until: now + 15 * 60 * 1000 });
  else entry.count += 1;
}
