"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { PublicAnnouncement } from "@/lib/settings/types";
import { BANNER_CLOSED_COOKIE, bannerSig } from "@/lib/banner";

const POLL_MS = 20_000;
const ROTATE_MS = 6_000;

/** The coupon inside a message: tap to copy. A copy icon, which turns into a tick once copied. */
function Coupon({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        } catch {
          /* clipboard blocked: the code is still readable */
        }
      }}
      className="mx-1 inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full bg-cream pr-2 pl-3 align-middle font-bold tracking-wide text-ink shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-ink)_18%,transparent)] transition-colors hover:shadow-[inset_0_0_0_1.5px_var(--color-ink)]"
      aria-label={copied ? `${code} copied` : `Copy code ${code}`}
      title={copied ? "Copied" : "Copy code"}
    >
      {code}
      <svg viewBox="0 0 24 24" className="size-4 opacity-70" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {copied ? (
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        ) : (
          <>
            <rect x="8.5" y="8.5" width="11" height="11" rx="2.5" />
            <path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" />
          </>
        )}
      </svg>
    </button>
  );
}

function Message({ a }: { a: PublicAnnouncement }) {
  const code = a.code.trim();
  let body: React.ReactNode = a.text;
  if (code) {
    const at = a.text.toUpperCase().indexOf(code.toUpperCase());
    body =
      at >= 0 ? (
        <>
          {a.text.slice(0, at)}
          <Coupon code={code} />
          {a.text.slice(at + code.length)}
        </>
      ) : (
        <>
          {a.text}
          <Coupon code={code} />
        </>
      );
  }
  if (!a.link) return <>{body}</>;
  const cls = "ml-1 font-semibold underline underline-offset-4";
  return /^https?:\/\//.test(a.link) ? (
    <>
      {body}
      <a href={a.link} className={cls} target="_blank" rel="noreferrer">
        See more
      </a>
    </>
  ) : (
    <>
      {body}
      <Link href={a.link} className={cls}>
        See more
      </Link>
    </>
  );
}

/**
 * The strip across the top of the shop, edited in Admin → Banner. Pages that
 * are already open check for changes every 20 seconds. Several messages take
 * turns. Closing it hides it until a different banner is published (kept in a
 * cookie, so a closed banner doesn't flash back on the next page).
 */
export function AnnouncementBar({ initial, closed = false, preview = false }: { initial: PublicAnnouncement[]; closed?: boolean; preview?: boolean }) {
  const [items, setItems] = useState(initial);
  const [closedSig, setClosedSig] = useState(closed ? bannerSig(initial) : "");
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (preview) return;
    let stop = false;
    const load = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/banner", { cache: "no-store" });
        if (res.ok && !stop) setItems(await res.json());
      } catch {
        /* offline: keep what's shown */
      }
    };
    const t = setInterval(load, POLL_MS);
    document.addEventListener("visibilitychange", load);
    return () => {
      stop = true;
      clearInterval(t);
      document.removeEventListener("visibilitychange", load);
    };
  }, [preview]);

  const many = items.length > 1;
  useEffect(() => {
    if (!many || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setIndex((i) => i + 1), ROTATE_MS);
    return () => clearInterval(t);
  }, [many, paused]);

  const sig = bannerSig(items);
  if (!items.length || closedSig === sig) return null;
  const a = items[index % items.length];

  const close = () => {
    setClosedSig(sig);
    if (!preview) document.cookie = `${BANNER_CLOSED_COOKIE}=${sig}; path=/; max-age=2592000; samesite=lax`;
  };

  return (
    <div
      role="region"
      aria-label="Offers"
      className="relative bg-blush text-sm text-ink"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="flex min-h-11 items-center justify-center gap-1 px-12 py-1.5 text-center">
        <p key={a.id} className={`leading-7 ${many ? "fade-in" : ""}`}>
          <Message a={a} />
        </p>
        {many && (
          <button
            type="button"
            onClick={() => setIndex((i) => i + 1)}
            className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-ink/70 hover:bg-cream hover:text-ink"
            aria-label="Next offer"
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M9.5 6l6 6-6 6" />
            </svg>
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={close}
        className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-ink/70 hover:bg-cream hover:text-ink md:right-4"
        aria-label="Close banner"
        title="Close"
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>
  );
}
