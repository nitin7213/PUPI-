import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { readKey, writeKey } from "@/lib/server/store";
import { hashPassword, sign, unsign, verifyPassword } from "@/lib/server/secrets";
import { secureCookies } from "@/lib/server/cookies";

type AdminUser = { email: string; hash: string; createdAt: string };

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

/** For admin pages: send anyone not signed in to the normal sign-in (or to first-time setup). */
export async function requireAdmin(): Promise<string> {
  const email = await currentAdmin();
  if (!email) redirect((await getAdmins()).length ? "/account" : "/admin/setup");
  return email;
}

/*
 * Brake on password guessing, stepping up: every 5 wrong tries locks that
 * address for a while: 2 minutes, then 5, then 10, then 15 at most. A correct
 * sign-in clears it, and an hour without wrong tries starts over. Code emails
 * sent count the same way.
 */
const PER_LOCK = 5;
const LOCKS_MIN = [2, 5, 10, 15];
type Tries = { fails: number; locks: number; lockedUntil: number; last: number };
const attempts = new Map<string, Tries>();
async function attemptKey(scope: string) {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "local";
  return `${scope}:${ip}`;
}
/** Is this address allowed to try now? Doesn't count anything by itself. */
export async function loginAllowed(scope = "admin"): Promise<boolean> {
  const t = attempts.get(await attemptKey(scope));
  return !t || t.lockedUntil <= Date.now();
}
/** Count one wrong try (or one code email sent); every 5th starts the next, longer wait. */
export async function countAttempt(scope = "admin") {
  const key = await attemptKey(scope);
  const now = Date.now();
  let t = attempts.get(key);
  if (!t || now - t.last > 3600_000) t = { fails: 0, locks: 0, lockedUntil: 0, last: now };
  t.fails += 1;
  t.last = now;
  if (t.fails % PER_LOCK === 0) {
    t.lockedUntil = now + LOCKS_MIN[Math.min(t.locks, LOCKS_MIN.length - 1)] * 60_000;
    t.locks += 1;
  }
  attempts.set(key, t);
}
/** Before a wait starts: how many tries are left, and how long the next wait would be. */
export async function triesLeft(scope = "admin") {
  const t = attempts.get(await attemptKey(scope));
  const fails = t && Date.now() - t.last <= 3600_000 ? t.fails : 0;
  const next = LOCKS_MIN[Math.min(t?.locks ?? 0, LOCKS_MIN.length - 1)];
  return { left: PER_LOCK - (fails % PER_LOCK), wait: `${next} minutes` };
}

/** A correct sign-in wipes the slate. */
export async function clearAttempts(scope = "admin") {
  attempts.delete(await attemptKey(scope));
}
/** How long until this address can try again, in words ("2 minutes", "40 seconds"). */
export async function waitText(scope = "admin") {
  const t = attempts.get(await attemptKey(scope));
  const secs = t ? Math.max(1, Math.ceil((t.lockedUntil - Date.now()) / 1000)) : 60;
  if (secs < 60) return `${secs} seconds`;
  const m = Math.ceil(secs / 60);
  return `${m} ${m === 1 ? "minute" : "minutes"}`;
}
