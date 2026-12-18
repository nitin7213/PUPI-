import "server-only";
import { promises as fs } from "fs";
import path from "path";

/**
 * Where the admin's settings live. One small key-value store:
 *  - Redis over HTTPS (Upstash, or Vercel's Redis/KV integration) when its
 *    URL and token are set: use this when the site is hosted.
 *  - Otherwise a file in .data/ next to the project: fine on your own computer
 *    or a server with a disk, but not on Vercel, where files don't persist.
 */
const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
export const DATA_DIR = path.join(process.cwd(), ".data");
const FILE = path.join(DATA_DIR, "store.json");

export const storeKind: "redis" | "file" = url && token ? "redis" : "file";
/** On Vercel without Redis, nothing saved would survive, so saving is switched off. */
export const storeWritable = storeKind === "redis" || !process.env.VERCEL;

async function redis<T>(command: unknown[]): Promise<T> {
  const res = await fetch(url!, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  const json = (await res.json()) as { result?: T; error?: string };
  if (!res.ok || json.error) throw new Error(`Storage error: ${json.error ?? res.status}`);
  return json.result as T;
}

async function readFile(): Promise<Record<string, unknown>> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch {
    return {};
  }
}

let queue: Promise<unknown> = Promise.resolve();

export async function readKey<T>(key: string): Promise<T | null> {
  if (storeKind === "redis") {
    const raw = await redis<string | null>(["GET", `pupi:${key}`]);
    return raw ? (JSON.parse(raw) as T) : null;
  }
  const all = await readFile();
  return (all[key] as T) ?? null;
}

export async function writeKey(key: string, value: unknown): Promise<void> {
  if (!storeWritable) throw new Error("Saving needs storage. Connect Redis (see README).");
  if (storeKind === "redis") {
    await redis(["SET", `pupi:${key}`, JSON.stringify(value)]);
    return;
  }
  // Serialise file writes so two saves can't overwrite each other.
  const job = queue.then(async () => {
    const all = await readFile();
    all[key] = value;
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmp = `${FILE}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(all, null, 2));
    await fs.rename(tmp, FILE);
  });
  queue = job.catch(() => {});
  await job;
}
