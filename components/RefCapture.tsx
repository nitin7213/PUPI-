"use client";

import { useEffect } from "react";

/**
 * A creator's share link looks like pupi.in/?code=ANANYA10. Remember the code
 * for 30 days, so it's put in the cart when this visitor adds a pack.
 */
export function RefCapture() {
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("code")?.trim().toUpperCase();
    if (code && /^[A-Z0-9_-]{2,30}$/.test(code)) {
      document.cookie = `pupi_ref=${code}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
    }
  }, []);
  return null;
}
