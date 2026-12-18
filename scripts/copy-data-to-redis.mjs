// Copies what's saved on your computer (.data/store.json: admins, customer
// accounts, everything set in /admin) into the Redis database your hosted site
// uses. Run it from the project folder once Redis is connected on Vercel:
//
//   1. Put the database's KV_REST_API_URL and KV_REST_API_TOKEN in .env.local
//      (Vercel → your project → Storage → the database → ".env.local" tab, or
//      run `npx vercel env pull`).
//   2. node scripts/copy-data-to-redis.mjs
//
// Keys that already exist in Redis are left alone; add --force to overwrite.
// Saved API keys (Shopify, Google, email) are encrypted with your local
// .data/app-secret, so set APP_SECRET on Vercel to that same value for them to
// keep working; otherwise re-enter them in the live /admin.
import { readFileSync } from "node:fs";

const env = { ...process.env };
try {
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"]*)"?\s*$/);
    if (m && !env[m[1]]) env[m[1]] = m[2];
  }
} catch {}
const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
if (!url || !token) {
  console.error("Missing KV_REST_API_URL and KV_REST_API_TOKEN. Add them to .env.local (see the top of this file).");
  process.exit(1);
}
const force = process.argv.includes("--force");
const redis = async (cmd) => {
  const res = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(cmd) });
  const json = await res.json();
  if (!res.ok || json.error) throw new Error(json.error || res.status);
  return json.result;
};

const data = JSON.parse(readFileSync(".data/store.json", "utf8"));
let copied = 0;
for (const [key, value] of Object.entries(data)) {
  if (value === null) continue;
  if (!force && (await redis(["EXISTS", `pupi:${key}`]))) {
    console.log(`skipped ${key} (already in Redis)`);
    continue;
  }
  await redis(["SET", `pupi:${key}`, JSON.stringify(value)]);
  console.log(`copied ${key}`);
  copied++;
}
console.log(`Done: ${copied} copied.`);
