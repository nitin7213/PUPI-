import { connection } from "next/server";
import { getSettings, publicBanner } from "@/lib/settings/server";

/** The live banner messages, so pages already open pick up changes published in /admin. */
export async function GET() {
  await connection();
  return Response.json(publicBanner(await getSettings()), { headers: { "Cache-Control": "no-store" } });
}
