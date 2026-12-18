import { randomBytes } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { currentAdmin } from "@/lib/admin/session";
import { DATA_DIR, storeKind } from "@/lib/server/store";

/**
 * Uploads when no Shopify store is connected and the site runs with a disk
 * (your own computer or server). Files go to .data/uploads and are served
 * from /media/<name>.
 */
const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
};

export async function POST(request: Request) {
  if (!(await currentAdmin())) return Response.json({ error: "Sign in again." }, { status: 401 });
  if (storeKind !== "file") return Response.json({ error: "Connect Shopify to upload files." }, { status: 400 });
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "No file." }, { status: 400 });
  const ext = TYPES[file.type];
  if (!ext) return Response.json({ error: "Use a JPG, PNG, WebP or GIF photo, or an MP4, MOV or WebM video." }, { status: 400 });
  if (file.size > 100 * 1024 * 1024) return Response.json({ error: "Files can be up to 100 MB here." }, { status: 400 });
  const name = `${randomBytes(12).toString("hex")}.${ext}`;
  const dir = path.join(DATA_DIR, "uploads");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return Response.json({ url: `/media/${name}` });
}
