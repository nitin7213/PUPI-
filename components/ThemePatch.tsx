"use client";

import { useEffect, useState } from "react";

const KEY = "pupi-theme";
const EVENT = "pupi-theme-change";

function isDark() {
  const set = document.documentElement.dataset.theme;
  if (set === "dark" || set === "light") return set === "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/**
 * The light/dark switch, drawn as a PUPI patch. In light mode its centre is
 * cloudy white, like a worn patch; in dark mode the patch is clear. Tapping it
 * flips the site, and the choice is remembered on this device.
 */
export function ThemePatch({ className = "" }: { className?: string }) {
  const [dark, setDark] = useState<boolean | null>(null);

  useEffect(() => {
    const sync = () => setDark(isDark());
    sync();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", sync);
    window.addEventListener(EVENT, sync);
    return () => {
      mq.removeEventListener("change", sync);
      window.removeEventListener(EVENT, sync);
    };
  }, []);

  const toggle = () => {
    const next = isDark() ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* private mode: the choice lasts for this visit */
    }
    window.dispatchEvent(new Event(EVENT));
  };

  const lit = dark === false;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
      className={`grid size-11 cursor-pointer place-items-center rounded-full transition-transform active:scale-90 ${className}`}
    >
      <svg viewBox="0 0 40 40" className="size-9" aria-hidden="true">
        <circle cx="20" cy="20" r="16.5" fill="var(--color-bubblegum)" fillOpacity="0.35" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.5" />
        <circle
          cx="20"
          cy="20"
          r="8"
          fill="#fff"
          style={{
            transformOrigin: "20px 20px",
            transform: `scale(${lit ? 1 : 0.2})`,
            opacity: lit ? 1 : 0,
            transition: "transform .35s cubic-bezier(.2,.7,.2,1), opacity .35s",
            filter: "drop-shadow(0 0 3px rgba(255,255,255,.9))",
          }}
        />
        <ellipse cx="14" cy="13" rx="3.2" ry="2" fill="#fff" fillOpacity="0.7" transform="rotate(-30 14 13)" />
      </svg>
    </button>
  );
}
