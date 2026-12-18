import { promises as fs } from "fs";
import path from "path";
import { DATA_DIR } from "@/lib/server/store";

const TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
};

/** Serves files uploaded from /admin on sites without Shopify. Supports byte ranges for video. */
export async function GET(request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const match = /^[a-f0-9]{24}\.([a-z0-9]+)$/.exec(name);
  if (!match || !TYPES[match[1]]) return new Response("Not found", { status: 404 });
  let data: Buffer;
  try {
    data = await fs.readFile(path.join(DATA_DIR, "uploads", name));
  } catch {
    return new Response("Not found", { status: 404 });
  }
  const headers = {
    "Content-Type": TYPES[match[1]],
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=31536000, immutable",
  };
  const range = /bytes=(\d*)-(\d*)/.exec(request.headers.get("range") ?? "");
  if (range) {
    const start = range[1] ? Number(range[1]) : 0;
    const end = range[2] ? Math.min(Number(range[2]), data.length - 1) : data.length - 1;
    if (start > end || start >= data.length) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${data.length}` } });
    }
    return new Response(new Uint8Array(data.subarray(start, end + 1)), {
      status: 206,
      headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${data.length}`, "Content-Length": String(end - start + 1) },
    });
  }
  return new Response(new Uint8Array(data), { headers: { ...headers, "Content-Length": String(data.length) } });
}
