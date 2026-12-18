"use client";

import { useEffect } from "react";
import { site } from "@/site.config";

/**
 * While the visitor is on another tab, the title says "Hey, your PUPI is
 * waiting!"; it goes back when they return. The tab icon stays the patch
 * they're designing. Uses the Page Visibility API only: no notifications,
 * no sounds, no title flashing.
 */
export function TabPresence() {
  useEffect(() => {
    let savedTitle: string | null = null;

    const onChange = () => {
      if (document.hidden && savedTitle === null) {
        savedTitle = document.title;
        document.title = site.tab.awayTitle;
      } else if (!document.hidden && savedTitle !== null) {
        document.title = savedTitle;
        savedTitle = null;
      }
    };
    document.addEventListener("visibilitychange", onChange);
    return () => {
      document.removeEventListener("visibilitychange", onChange);
      if (savedTitle !== null) document.title = savedTitle;
    };
  }, []);

  return null;
}
