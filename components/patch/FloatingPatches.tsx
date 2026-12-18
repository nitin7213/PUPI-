"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePack } from "@/components/pack/PackProvider";
import { choiceKey, colourOf, sizeOf, type StripChoice } from "@/lib/pack";
import { FACE_ON, getSprites } from "./sprites";
import { ShapeIcon } from "./ShapeIcon";

type Spot = {
  x: number; // % of width
  y: number; // px from top
  size: number; // px for a 10 mm patch
  pick: number; // which strip's design, 0..1
  angle: number; // which pre-rendered angle, 0..1
  faceOn: boolean; // phones: use the nearly face-on angles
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
  if (w < 640) return phoneLayout(w, h);
  const cell = 178;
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
        size: 40 + rand() * 72,
        pick: rand(),
        angle: rand(),
        faceOn: false,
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
 * Phones: a staggered grid, so patches are spread evenly down the screen, and
 * every patch (with its drift and its largest size) stays fully inside the
 * screen instead of being cut off at the edges.
 */
function phoneLayout(w: number, h: number): Spot[] {
  const cols = w < 420 ? 3 : 4;
  const cw = w / cols;
  const rowH = 118;
  const rows = Math.ceil(h / rowH);
  const spots: Spot[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // every other cell, shifted each row: an even checkerboard
      if ((r + c) % 2) continue;
      const rand = rng(r * 131 + c * 17 + 7);
      const size = 38 + rand() * 22;
      const dx = (rand() - 0.5) * 24;
      // the largest patch (12 mm) is 1.2x; keep it, plus its drift, 6px inside each edge
      const half = (size * 1.2) / 2 + Math.abs(dx) + 6;
      const x = Math.min(w - half, Math.max(half, (c + 0.25 + rand() * 0.5) * cw));
      spots.push({
        x: (x / w) * 100,
        y: (r + 0.2 + rand() * 0.6) * rowH,
        size,
        pick: rand(),
        angle: rand(),
        faceOn: true,
        dur: 12 + rand() * 10,
        delay: -rand() * 20,
        dx,
        dy: -8 - rand() * 16,
        turn: (rand() - 0.5) * 30,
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
 *  - artwork is pre-rendered once per design (sprites.ts). Nothing shows until
 *    it's ready, then all the patches fade in together: no flat stand-ins that
 *    pop and then change. (Flat shapes only if the browser can't render 3D.)
 *  - later, a new design in the pack swells in once its artwork is ready
 *  - movement is CSS transforms only
 *  - each patch animates only while it is on screen
 */
export function FloatingPatches() {
  const { strips } = usePack();
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const [sprites, setSprites] = useState<Record<string, string[]>>({});
  const [failed, setFailed] = useState<Record<string, true>>({});
  const [shown, setShown] = useState(false);
  const [intro, setIntro] = useState(true);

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
          .catch(() => !cancelled && setFailed((prev) => ({ ...prev, [`${d.shape}|${c.id}`]: true }))); // no WebGL: flat shapes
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

  // First appearance: wait until every design's artwork is ready, then fade everything in at once.
  const allReady = designs.length > 0 && designs.every((d) => sprites[`${d.shape}|${colourOf(d).id}`] || failed[`${d.shape}|${colourOf(d).id}`]);
  useEffect(() => {
    if (shown || !allReady || !box) return;
    const raf = requestAnimationFrame(() => setShown(true));
    const t = window.setTimeout(() => setIntro(false), 1400);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t);
    };
  }, [allReady, box, shown]);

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
    <div
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 -z-10 overflow-hidden transition-opacity duration-1000 ease-out ${shown ? "opacity-100" : "opacity-0"} ${intro ? "no-swell" : ""}`}
    >
      {spots.map((s, i) => {
        const design = strips[Math.min(strips.length - 1, Math.floor(s.pick * strips.length))];
        const colour = colourOf(design);
        const urls = sprites[`${design.shape}|${colour.id}`];
        const src = !urls ? undefined : s.faceOn && urls.length > FACE_ON.length ? urls[FACE_ON[Math.floor(s.angle * FACE_ON.length)]] : urls[Math.floor(s.angle * Math.min(urls.length, 3))];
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
              ) : failed[`${design.shape}|${colour.id}`] ? (
                <span key={`${design.shape}-${colour.id}`} className="swell block size-full">
                  <ShapeIcon shape={design.shape} fill={colour.theme.bubblegum} className="size-full scale-[0.8] opacity-70" />
                </span>
              ) : null}
            </span>
          </span>
        );
      })}
    </div>
  );
}
