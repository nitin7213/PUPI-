"use client";

import { openConsent } from "@/lib/consent";

export function CookieSettingsLink() {
  return (
    <button type="button" onClick={openConsent} className="cursor-pointer py-1 hover:text-cream">
      Cookie settings
    </button>
  );
}
