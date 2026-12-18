import "server-only";
import { createHmac, randomInt } from "crypto";
import { readKey, writeKey } from "@/lib/server/store";
import { appSecret, same } from "@/lib/server/secrets";

/**
 * One-time 6-digit codes sent by email, for creating an account and for
 * resetting a password. Only a keyed hash of the code is stored. A code works
 * for 10 minutes and for 5 tries; a new one can be sent after a minute, up to
 * 5 an hour for one email address.
 */
export type CodePurpose = "signup" | "reset";

type Pending<T> = { hash: string; expires: number; tries: number; sentAt: number; sends: number[]; data: T };

const TTL = 10 * 60 * 1000;
const RESEND_AFTER = 60 * 1000;
const MAX_TRIES = 5;
const MAX_SENDS_PER_HOUR = 5;

const key = (purpose: CodePurpose, email: string) => `code:${purpose}:${email}`;
const hashCode = async (purpose: CodePurpose, email: string, code: string) =>
  createHmac("sha256", await appSecret()).update(`${purpose}:${email}:${code}`).digest("base64url");

export type Issued = { ok: true; code: string; resend: number } | { ok: false; wait: number; reason: "soon" | "hour" };

/** Make a new code (the caller sends it). `data` is kept with it until the code is used. */
export async function issueCode<T>(purpose: CodePurpose, email: string, data: T): Promise<Issued> {
  const now = Date.now();
  const prev = await readKey<Pending<T>>(key(purpose, email));
  const sends = (prev?.sends ?? []).filter((t) => t > now - 3600_000);
  if (prev && now - prev.sentAt < RESEND_AFTER) {
    // Keep the code already sent, but remember the latest details.
    await writeKey(key(purpose, email), { ...prev, data });
    return { ok: false, reason: "soon", wait: Math.ceil((prev.sentAt + RESEND_AFTER - now) / 1000) };
  }
  if (sends.length >= MAX_SENDS_PER_HOUR) return { ok: false, reason: "hour", wait: Math.ceil((sends[0] + 3600_000 - now) / 1000) };
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await writeKey(key(purpose, email), {
    hash: await hashCode(purpose, email, code),
    expires: now + TTL,
    tries: 0,
    sentAt: now,
    sends: [...sends, now],
    data,
  } satisfies Pending<T>);
  return { ok: true, code, resend: RESEND_AFTER / 1000 };
}

/** The details saved with a pending code, without checking it (to resend). */
export async function pendingData<T>(purpose: CodePurpose, email: string): Promise<T | null> {
  const p = await readKey<Pending<T>>(key(purpose, email));
  return p && p.expires > Date.now() ? p.data : null;
}

export type Checked<T> = { ok: true; data: T } | { ok: false; message: string };

/** Check a code. A right code is used up; too many wrong tries cancel it. */
export async function checkCode<T>(purpose: CodePurpose, email: string, code: string): Promise<Checked<T>> {
  const k = key(purpose, email);
  const p = await readKey<Pending<T>>(k);
  const typed = String(code ?? "").replace(/\D/g, "");
  if (!p || p.expires < Date.now()) return { ok: false, message: "That code has expired. Send a new one." };
  if (p.tries >= MAX_TRIES) return { ok: false, message: "Too many wrong codes. Send a new one." };
  if (typed.length !== 6 || !same(await hashCode(purpose, email, typed), p.hash)) {
    const tries = p.tries + 1;
    await writeKey(k, { ...p, tries });
    return tries >= MAX_TRIES
      ? { ok: false, message: "Too many wrong codes. Send a new one." }
      : { ok: false, message: `That code isn't right. ${MAX_TRIES - tries} ${MAX_TRIES - tries === 1 ? "try" : "tries"} left.` };
  }
  // Used up, but keep the send history so the hourly limit still counts.
  await writeKey(k, { ...p, hash: "", expires: 0 });
  return { ok: true, data: p.data };
}
