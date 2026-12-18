"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { PublicAnnouncement } from "@/lib/settings/types";

const POLL_MS = 20_000;
const ROTATE_MS = 6_000;

/** The coupon inside a message: tap to copy it. */
function Coupon({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          /* clipboard blocked: the code is still readable */
        }
      }}
      className="mx-1 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-cream px-2.5 py-0.5 align-middle font-bold tracking-wide text-ink shadow-[inset_0_0_0_1.5px_var(--color-ink)] hover:bg-ink hover:text-cream"
      title="Copy code"
    >
      {code}
      <span className="text-xs font-semibold opacity-70">{copied ? "Copied" : "Copy"}</span>
      <span className="sr-only" role="status">{copied ? `${code} copied` : ""}</span>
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
  const cls = "underline underline-offset-4";
  return /^https?:\/\//.test(a.link) ? (
    <>
      {body}{" "}
      <a href={a.link} className={cls} target="_blank" rel="noreferrer">
        See more
      </a>
    </>
  ) : (
    <>
      {body}{" "}
      <Link href={a.link} className={cls}>
        See more
      </Link>
    </>
  );
}

/**
 * The strip across the top of the shop, edited in Admin → Banner. Pages that
 * are already open check for changes every 20 seconds, so a published change
 * shows without a reload. Several messages take turns.
 */
export function AnnouncementBar({ initial }: { initial: PublicAnnouncement[] }) {
  const [items, setItems] = useState(initial);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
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
  }, []);

  const many = items.length > 1;
  useEffect(() => {
    if (!many || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setIndex((i) => i + 1), ROTATE_MS);
    return () => clearInterval(t);
  }, [many, paused]);

  if (!items.length) return null;
  const a = items[index % items.length];
  return (
    <div
      className="bg-bubblegum px-4 py-2 text-center text-sm font-medium text-ink"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="mx-auto flex max-w-4xl items-center justify-center gap-2">
        <p key={a.id} className={many ? "fade-in" : ""}>
          <Message a={a} />
        </p>
        {many && (
          <button
            type="button"
            onClick={() => setIndex((i) => i + 1)}
            className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-cream/60"
            aria-label="Next message"
          >
            ›
          </button>
        )}
      </div>
    </div>
  );
}
