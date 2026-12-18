"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePack } from "@/components/pack/PackProvider";
import { choiceKey, colourOf, sizeOf, type StripChoice } from "@/lib/pack";
import { getSprites } from "./sprites";
import { ShapeIcon } from "./ShapeIcon";

type Spot = {
  x: number; // % of width
  y: number; // px from top
  size: number; // px for a 10 mm patch
  pick: number; // which strip's design, 0..1
  angle: number; // which pre-rendered angle, 0..1
  dur: number;
  delay: number;
  dx: number;
  dy: number;
  turn: number;
};

/** Small seeded random generator: the same page size always gives the same layout. */
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Scatter patches evenly over the whole page: one chance per grid cell, jittered. */
function layout(w: number, h: number): Spot[] {
  const small = w < 640;
  const cell = small ? 128 : 178;
  const cols = Math.max(1, Math.round(w / cell));
  const cw = w / cols;
  const rows = Math.ceil(h / cell);
  const spots: Spot[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const rand = rng(r * 131 + c * 17 + 7);
      if (rand() > 0.64) continue;
      spots.push({
        x: (((c + 0.12 + rand() * 0.76) * cw) / w) * 100,
        y: (r + 0.12 + rand() * 0.76) * cell,
        size: small ? 30 + rand() * 38 : 40 + rand() * 72,
        pick: rand(),
        angle: rand(),
        dur: 12 + rand() * 10,
        delay: -rand() * 20,
        dx: (rand() - 0.5) * 40,
        dy: -10 - rand() * 24,
        turn: (rand() - 0.5) * 40,
      });
    }
  }
  return spots;
}

/**
 * Patches drifting behind the whole site, mixing every strip in the pack:
 * their shapes, colours and sizes follow what the customer is building.
 *
 * Kept cheap on purpose:
 *  - artwork is pre-rendered once per design (sprites.ts); flat SVG until then
 *  - movement is CSS transforms only
 *  - each patch animates only while it is on screen
 */
export function FloatingPatches() {
  const { strips } = usePack();
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const [sprites, setSprites] = useState<Record<string, string[]>>({});

  // Measure the area to fill. Small height changes keep the current layout.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      setBox((prev) => (prev && prev.w === w && Math.abs(prev.h - h) < 300 ? prev : { w, h }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const spots = useMemo(() => (box ? layout(box.w, box.h) : []), [box]);

  // One entry per distinct design in the pack.
  const designs = useMemo(() => {
    const seen = new Map<string, StripChoice>();
    for (const s of strips) seen.set(`${s.shape}|${s.colour}`, s);
    return [...seen.values()];
  }, [strips]);
  const designsKey = designs.map(choiceKey).join(",");

  // Render sprites when the browser is idle, so the hero gets the first frames.
  useEffect(() => {
    let cancelled = false;
    const start = () => {
      for (const d of designs) {
        const c = colourOf(d);
        getSprites(d.shape, c.patch, c.theme.bubblegum, c.glass)
          .then((urls) => !cancelled && setSprites((prev) => ({ ...prev, [`${d.shape}|${c.id}`]: urls })))
          .catch(() => {}); // no WebGL: flat shapes stay
      }
    };
    const idle = "requestIdleCallback" in window;
    const id = idle ? window.requestIdleCallback(start, { timeout: 1500 }) : window.setTimeout(start, 400);
    return () => {
      cancelled = true;
      if (idle) window.cancelIdleCallback(id);
      else window.clearTimeout(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [designsKey]);

  // Pause every patch that is off screen.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) e.target.classList.toggle("is-paused", !e.isIntersecting);
      },
      { rootMargin: "120px" },
    );
    el.querySelectorAll(".floater").forEach((node) => {
      node.classList.add("is-paused");
      io.observe(node);
    });
    return () => io.disconnect();
  }, [spots]);

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {spots.map((s, i) => {
        const design = strips[Math.min(strips.length - 1, Math.floor(s.pick * strips.length))];
        const colour = colourOf(design);
        const urls = sprites[`${design.shape}|${colour.id}`];
        const src = urls?.[Math.floor(s.angle * urls.length)];
        return (
          <span
            key={i}
            className="floater absolute"
            style={
              {
                left: `${s.x}%`,
                top: s.y,
                width: s.size,
                height: s.size,
                marginLeft: -s.size / 2,
                marginTop: -s.size / 2,
                "--dur": `${s.dur}s`,
                "--delay": `${s.delay}s`,
                "--dx": `${s.dx}px`,
                "--dy": `${s.dy}px`,
                "--turn": `${s.turn}deg`,
              } as React.CSSProperties
            }
          >
            <span
              className="block size-full transition-transform duration-500 ease-out"
              style={{ transform: `scale(${sizeOf(design).mm / 10})` }}
            >
              {src ? (
                // eslint-disable-next-line @next/next/no-img-element -- generated in the browser, nothing to optimise
                <img key={src} src={src} alt="" className="swell size-full" draggable={false} style={{ animationDelay: `${(i % 7) * 60}ms` }} />
              ) : (
                <span key={`${design.shape}-${colour.id}`} className="swell block size-full">
                  <ShapeIcon shape={design.shape} fill={colour.theme.bubblegum} className="size-full scale-[0.8] opacity-70" />
                </span>
              )}
            </span>
          </span>
        );
      })}
    </div>
  );
}
