"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { creatorsCopy } from "@/content/creators";
import type { Creator } from "@/lib/settings/types";
import { openConsent } from "@/lib/consent";
import { useConsent } from "@/components/consent/useConsent";
import { site } from "@/site.config";
import { usePack } from "@/components/pack/PackProvider";
import { ShapeIcon } from "@/components/patch/ShapeIcon";
import { Draft } from "@/components/ui/Draft";
import { colourOf } from "@/lib/pack";

/** Muted, looping video that plays only while it is on screen and loads nothing before. */
function AutoVideo({ src, poster, alt }: { src: string; poster?: string; alt: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), {
      threshold: 0.4,
    });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      aria-label={alt}
      muted
      loop
      playsInline
      preload="none"
      className="absolute inset-0 size-full object-cover"
    />
  );
}

/** Instagram's own embed of a post or reel, shown only after social media cookies are allowed. */
function InstagramEmbed({ url }: { url: string }) {
  const { consent } = useConsent();
  const match = url.match(/instagram\.com\/(?:[^/]+\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/);
  if (!match) return <p className="p-5 text-sm">This Instagram link can't be shown.</p>;
  const kind = match[1] === "reels" ? "reel" : match[1];
  const embed = `https://www.instagram.com/${kind}/${match[2]}/embed`;
  if (!consent?.marketing) {
    return (
      <div className="absolute inset-0 flex flex-col items-start justify-end gap-3 p-5">
        <p className="text-sm leading-snug">This Instagram post needs social media cookies to show.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={openConsent} className="btn btn-ink min-h-10 px-4 text-sm">
            Allow and show
          </button>
          <a href={url} target="_blank" rel="noopener" className="btn btn-line min-h-10 px-4 text-sm">
            Open on Instagram
          </a>
        </div>
      </div>
    );
  }
  return (
    <iframe
      src={embed}
      title="Instagram post"
      loading="lazy"
      allow="encrypted-media; picture-in-picture"
      className="absolute inset-0 size-full border-0 bg-white"
    />
  );
}

function CreatorCard({ creator }: { creator: Creator }) {
  const { media } = creator;
  const credit = (
    <>
      <span className="font-semibold">{creator.name}</span> {creator.handle}
    </>
  );
  return (
    <figure>
      <div className="relative aspect-[4/5] overflow-hidden rounded-[1.75rem] bg-blush">
        {media.type === "instagram" ? (
          <InstagramEmbed url={media.url} />
        ) : media.type === "video" ? (
          <AutoVideo src={media.src} poster={media.poster} alt={media.alt} />
        ) : media.src.startsWith("https://cdn.shopify.com/") ? (
          <Image src={media.src} alt={media.alt} fill sizes="(min-width: 768px) 25vw, 72vw" className="object-cover" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- uploaded file served by this site
          <img src={media.src} alt={media.alt} loading="lazy" className="absolute inset-0 size-full object-cover" />
        )}
      </div>
      <figcaption className="mt-3 leading-snug">
        {creator.caption && <p>{creator.caption}</p>}
        <p className="mt-1 text-sm text-ink/70">
          {creator.url ? (
            <a href={creator.url} target="_blank" rel="noopener" className="underline-offset-4 hover:underline">
              {credit}
            </a>
          ) : (
            credit
          )}
        </p>
      </figcaption>
    </figure>
  );
}

/** Stand-in card for preview builds: shows where a creator post will go. */
function PlaceholderCard({ index }: { index: number }) {
  const { strips } = usePack();
  const spots = [
    { x: -38, y: -30, r: -12 },
    { x: 32, y: -4, r: 10 },
    { x: -6, y: 36, r: 4 },
  ];
  return (
    <div className="relative flex aspect-[4/5] flex-col justify-between overflow-hidden rounded-[1.75rem] bg-blush p-5">
      <div className="absolute inset-0 grid place-items-center" aria-hidden="true">
        {spots.map((spot, k) => {
          const strip = strips[(index * 3 + k) % strips.length];
          return (
            <ShapeIcon
              key={k}
              shape={strip.shape}
              fill={colourOf(strip).theme.bubblegum}
              className="absolute w-[32%] transition-transform duration-500"
              style={{ transform: `translate(${spot.x}%, ${spot.y}%) rotate(${spot.r}deg)` }}
            />
          );
        })}
      </div>
      <span className="relative">
        <Draft>creator post</Draft>
      </span>
      <p className="relative text-sm leading-snug">A photo or video of a creator wearing PUPI goes here.</p>
    </div>
  );
}

export function Creators({ creators }: { creators: Creator[] }) {
  const placeholders = creators.length === 0 && !site.launchReady;
  if (creators.length === 0 && !placeholders) return null;

  const contact = site.business.email ? `mailto:${site.business.email}` : "/contact";
  const items = placeholders ? [0, 1, 2, 3] : creators;

  return (
    <section id="creators" className="py-16 md:py-24">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <h2 className="display text-[clamp(2.25rem,5vw,4.5rem)]">{creatorsCopy.heading}</h2>
          <p className="max-w-sm text-lg leading-snug">
            {creatorsCopy.collab}{" "}
            <a href={contact} className="font-semibold underline underline-offset-4">
              {creatorsCopy.collabLink}
            </a>
          </p>
        </div>

        {/* A swipeable row on phones, a grid on wider screens */}
        <ul className="-mx-[clamp(1.25rem,4vw,3rem)] mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-[clamp(1.25rem,4vw,3rem)] pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0">
          {items.map((item, i) => (
            <li key={i} className="w-[72%] shrink-0 snap-start sm:w-[44%] md:w-auto">
              {typeof item === "number" ? <PlaceholderCard index={item} /> : <CreatorCard creator={item} />}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
