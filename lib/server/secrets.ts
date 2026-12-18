import "server-only";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { promisify } from "util";
import { DATA_DIR, storeKind } from "./store";

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

/**
 * The one secret the site needs from its host: APP_SECRET. It signs admin and
 * customer sessions and encrypts the Shopify keys saved from /admin. On your
 * own computer one is created automatically in .data/.
 */
let cached: string | null = null;
export async function appSecret(): Promise<string> {
  if (cached) return cached;
  if (process.env.APP_SECRET && process.env.APP_SECRET.length >= 32) return (cached = process.env.APP_SECRET);
  if (storeKind === "redis" || process.env.VERCEL) {
    throw new Error("Set APP_SECRET (32+ random characters) in your hosting settings.");
  }
  const file = path.join(DATA_DIR, "app-secret");
  try {
    cached = (await fs.readFile(file, "utf8")).trim();
  } catch {
    cached = randomBytes(32).toString("hex");
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(file, cached, { mode: 0o600 });
  }
  return cached;
}

const key = async (purpose: string) => createHash("sha256").update(`${await appSecret()}:${purpose}`).digest();

/* ---- encryption for stored keys ---- */

export async function encrypt(text: string): Promise<string> {
  if (!text) return "";
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", await key("encrypt"), iv);
  const data = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return `v1.${Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64url")}`;
}

export async function decrypt(value: string): Promise<string> {
  if (!value) return "";
  if (!value.startsWith("v1.")) return "";
  try {
    const raw = Buffer.from(value.slice(3), "base64url");
    const decipher = createDecipheriv("aes-256-gcm", await key("encrypt"), raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
  } catch {
    return "";
  }
}

/* ---- signed values for cookies ---- */

export async function sign(payload: object): Promise<string> {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const mac = createHmac("sha256", await key("sign")).update(body).digest("base64url");
  return `${body}.${mac}`;
}

export async function unsign<T>(value: string | undefined): Promise<T | null> {
  if (!value) return null;
  const [body, mac] = value.split(".");
  if (!body || !mac) return null;
  const expected = createHmac("sha256", await key("sign")).update(body).digest();
  const given = Buffer.from(mac, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

/* ---- passwords ---- */

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, 64);
  return `s1.${salt.toString("base64url")}.${hash.toString("base64url")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [v, salt, hash] = stored.split(".");
  if (v !== "s1" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64url");
  const actual = await scryptAsync(password, Buffer.from(salt, "base64url"), expected.length);
  return timingSafeEqual(actual, expected);
}

/** Constant-time string compare, e.g. for the setup key. */
export function same(a: string, b: string) {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
}
