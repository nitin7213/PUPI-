import type { PublicAnnouncement } from "@/lib/settings/types";

/** Cookie remembering that the shopper closed the banner. */
export const BANNER_CLOSED_COOKIE = "pupi_banner_closed";

/** A short fingerprint of the live messages: closing hides these, and a newly published banner shows again. */
export function bannerSig(items: PublicAnnouncement[]) {
  const s = items.map((a) => `${a.text}|${a.code}|${a.link}`).join("\n");
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
