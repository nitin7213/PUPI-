"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { creatorsCopy } from "@/content/creators";
import type { Creator } from "@/lib/settings/types";
import { openConsent } from "@/lib/consent";
import { useConsent } from "@/components/consent/useConsent";
import { site } from "@/site.config";
import { usePack } from "@/components/pack/PackProvider";
import { useSprite } from "@/components/patch/useSprite";

/** Muted, looping video that plays only while it is on screen and loads nothing before. */
function AutoVideo({ src, poster, alt }: { src: string; poster?: string; alt: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.4 });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return <video ref={ref} src={src} poster={poster} aria-label={alt} muted loop playsInline preload="none" className="absolute inset-0 size-full object-cover" />;
}

/**
 * Instagram's own embed, cropped to the post so it fills the card. A cover on
 * top takes every click, so nobody is sent off to Instagram from the shop.
 * Shown only after social media cookies are allowed.
 */
function InstagramEmbed({ url }: { url: string }) {
  const { consent } = useConsent();
  const match = url.match(/instagram\.com\/(?:[^/]+\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/);
  if (!match) return null;
  const kind = match[1] === "reels" ? "reel" : match[1];
  if (!consent?.marketing) {
    return (
      <div className="absolute inset-0 z-10 flex flex-col items-start justify-end gap-3 p-5 pb-20">
        <p className="text-sm leading-snug">This post needs social media cookies to show.</p>
        <button type="button" onClick={openConsent} className="btn btn-ink min-h-10 px-4 text-sm">
          Allow and show
        </button>
      </div>
    );
  }
  // Instagram's embed is a header (about 54px), the picture, then a "View more on Instagram"
  // footer. Make it a little wider than the card and pull it up, so only the picture shows,
  // filling the card like a cover photo. Reels are taller than photo posts, so they need less zoom.
  const reel = kind === "reel" || kind === "tv";
  const frame = reel
    ? { width: "110cqw", left: "-5cqw", top: "calc(-64px - 10cqw)", height: "calc(64px + 160cqw + 300px)" }
    : { width: "140cqw", left: "-20cqw", top: "calc(-64px - 7cqw)", height: "calc(64px + 180cqw + 300px)" };
  return (
    <div className="@container absolute inset-0 overflow-hidden bg-blush">
      <iframe
        src={`https://www.instagram.com/${kind}/${match[2]}/embed`}
        title="Instagram post"
        loading="lazy"
        scrolling="no"
        tabIndex={-1}
        className="pointer-events-none absolute max-w-none border-0"
        style={frame}
      />
    </div>
  );
}

/** The glossy patch "sticker" in a card's corner, in the shopper's current design. */
function Sticker({ index }: { index: number }) {
  const { strips } = usePack();
  const url = useSprite(strips[index % strips.length], index);
  return (
    <span aria-hidden="true" className="absolute -top-3 -right-3 z-10 size-14 rotate-12">
      {/* eslint-disable-next-line @next/next/no-img-element -- generated in the browser */}
      {url && <img src={url} alt="" className="fade-in size-full drop-shadow-md" draggable={false} />}
    </span>
  );
}

/**
 * The card frame: like the site's patch buttons, with a soft gloss and a slight
 * sticker tilt. Nothing inside is clickable. On hover the post dims and the
 * creator's name shows (phones, without hover, always show it at the bottom).
 */
function Frame({ index, children, name }: { index: number; children: React.ReactNode; name: React.ReactNode }) {
  return (
    <figure className={`group relative ${index % 2 ? "rotate-[1.5deg]" : "-rotate-[1.5deg]"}`}>
      <Sticker index={index} />
      <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border-[1.5px] border-bubblegum bg-blush shadow-[0_10px_24px_rgb(36_32_36/0.1),inset_0_1px_rgb(255_255_255/0.5)]">
        <div className="creator-media absolute inset-0">{children}</div>
        {/* dims the post on hover (the post itself takes no clicks: see InstagramEmbed) */}
        <div className="pointer-events-none absolute inset-0 bg-black/0 transition-colors duration-300 group-hover:bg-black/35" aria-hidden="true" />
        <figcaption className="pointer-events-none absolute inset-x-3 bottom-3 translate-y-2 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100">
          <div className="inline-block max-w-full rounded-[1.25rem] border-[1.5px] border-bubblegum bg-cream/95 px-4 py-2.5 text-ink shadow-[0_6px_16px_rgb(0_0_0/0.18),inset_0_1px_rgb(255_255_255/0.45)] backdrop-blur-sm">
            {name}
          </div>
        </figcaption>
      </div>
    </figure>
  );
}

function CreatorCard({ creator, index, near }: { creator: Creator; index: number; near: boolean }) {
  const { media } = creator;
  return (
    <Frame
      index={index}
      name={
        <>
          <p className="truncate font-bold leading-tight">{creator.name}</p>
          {creator.handle && <p className="truncate text-sm text-ink/60">{creator.handle}</p>}
          {creator.caption && <p className="mt-1 text-sm leading-snug text-ink/80">{creator.caption}</p>}
        </>
      }
    >
      {/* Nothing loads until the belt is near the screen. */}
      {near &&
        (media.type === "instagram" ? (
          <InstagramEmbed url={media.url} />
        ) : media.type === "video" ? (
          <AutoVideo src={media.src} poster={media.poster} alt={media.alt} />
        ) : media.src.startsWith("https://cdn.shopify.com/") ? (
          <Image src={media.src} alt={media.alt} fill sizes="320px" className="object-cover" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- uploaded file served by this site
          <img src={media.src} alt={media.alt} loading="lazy" className="absolute inset-0 size-full object-cover" />
        ))}
    </Frame>
  );
}

/** Stand-in for preview builds: glossy patches in the pack's designs, where a creator post will go. */
function PlaceholderCard({ index }: { index: number }) {
  const { strips } = usePack();
  const a = useSprite(strips[index % strips.length], 0);
  const b = useSprite(strips[(index + 1) % strips.length], 1);
  const c = useSprite(strips[(index + 2) % strips.length], 2);
  const spots = [
    { url: a, cls: "left-[12%] top-[14%] w-[44%] -rotate-12" },
    { url: b, cls: "right-[10%] top-[30%] w-[36%] rotate-12" },
    { url: c, cls: "left-[26%] top-[46%] w-[30%] rotate-3" },
  ];
  return (
    <Frame
      index={index}
      name={
        <>
          <p className="font-bold leading-tight">Creator name</p>
          <p className="text-sm text-ink/60">A creator wearing PUPI goes here.</p>
        </>
      }
    >
      {spots.map((s, k) =>
        // eslint-disable-next-line @next/next/no-img-element -- generated in the browser
        s.url ? <img key={k} src={s.url} alt="" aria-hidden="true" draggable={false} className={`fade-in absolute ${s.cls}`} /> : null,
      )}
    </Frame>
  );
}

export function Creators({ creators }: { creators: Creator[] }) {
  const section = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);

  // Lazy: cards and their photos, videos and posts load only once the section is close.
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "600px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const placeholders = creators.length === 0 && !site.launchReady;
  if (creators.length === 0 && !placeholders) return null;

  const items: (Creator | number)[] = placeholders ? [0, 1, 2, 3, 4, 5] : creators;
  // Enough cards to run past the widest screen, then the whole set twice so the belt loops seamlessly.
  const set: (Creator | number)[] = [];
  while (set.length < 8) set.push(...items);
  const seconds = set.length * 6;

  return (
    <section ref={section} id="creators" className="py-16 md:py-24">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <h2 className="display text-[clamp(2.25rem,5vw,4.5rem)]">{creatorsCopy.heading}</h2>
          <p className="max-w-sm text-lg leading-snug">
            {creatorsCopy.collab}{" "}
            <Link href="/creators" className="font-semibold underline underline-offset-4">
              {creatorsCopy.collabLink}
            </Link>
          </p>
        </div>
      </div>

      {/* A belt that keeps moving; it pauses only while the pointer is over a card (to read the name). */}
      <div className="belt mt-10 overflow-hidden py-6" style={{ "--belt-duration": `${seconds}s` } as React.CSSProperties}>
        <ul className="belt-track flex w-max">
          {[0, 1].map((copy) =>
            set.map((item, i) => (
              <li key={`${copy}-${i}`} aria-hidden={copy === 1 || undefined} className="mr-6 w-[clamp(220px,24vw,320px)] shrink-0 md:mr-8">
                {typeof item === "number" ? <PlaceholderCard index={i} /> : <CreatorCard creator={item} index={i} near={near} />}
              </li>
            )),
          )}
        </ul>
      </div>
    </section>
  );
}
