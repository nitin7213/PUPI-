"use client";

import { useEffect, useRef, useState } from "react";
import { usePack } from "@/components/pack/PackProvider";
import { ShapeIcon } from "@/components/patch/ShapeIcon";
import { Wordmark } from "@/components/ui/Wordmark";
import { colourOf, sizeOf } from "@/lib/pack";
import { pack } from "@/pack.config";

/**
 * Every strip in the pack, standing in the box. Up to five sit in one row;
 * more go into a second row behind, so a full 12-strip pack still fits in the
 * same box. The strip being edited rises highest. Tapping a strip selects it.
 */
export function PackFan() {
  const { strips, active, select } = usePack();
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [settled, setSettled] = useState(false);

  // The strips rise out of the box the first time the pack comes into view.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setOpen(true);
        setTimeout(() => setSettled(true), 900);
        io.disconnect();
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const n = strips.length;
  const rows = n > 5 ? 2 : 1;
  const back = rows === 2 ? Math.ceil(n / 2) : 0; // strips in the back row
  const largest = Math.max(...pack.sizes.map((s) => s.mm));

  return (
    <div ref={ref} className="relative mx-auto aspect-[5/6] w-full max-w-md" aria-hidden="true">
      {/* Box back */}
      <div className="absolute inset-x-[6%] top-[44%] bottom-0 rounded-[2rem] bg-rose" />

      {strips.map((strip, i) => {
        const inBack = i < back;
        const row = inBack ? strips.slice(0, back) : strips.slice(back);
        const k = inBack ? i : i - back;
        const count = row.length;
        // Strips share the box width; fewer strips are wider.
        const width = Math.min(30, (84 / count) * 1.18);
        const span = 84 - width;
        const left = 8 + (count === 1 ? span / 2 : (span * k) / (count - 1));
        const tilt = count === 1 ? 0 : (k / (count - 1) - 0.5) * (rows === 2 ? 10 : 16);
        const isActive = strip.id === active.id;
        // Positions are in % of the box height, so short strips rise as far as tall ones.
        const height = width * (5 / 3) * (5 / 6); // strip aspect 3:5, box aspect 5:6
        const frontTop = 64 - height * (rows === 2 ? 0.92 : 0.85);
        const restTop = inBack ? frontTop - height * 0.6 : frontTop;
        const top = !open ? 62 : isActive ? restTop - 7 : restTop;
        const colour = colourOf(strip);
        const scale = sizeOf(strip).mm / largest;
        return (
          <div
            key={strip.id}
            onClick={() => select(strip.id)}
            className="absolute origin-bottom cursor-pointer transition-[top,left,width,transform] duration-500 ease-[cubic-bezier(0.2,0.7,0.2,1)] motion-reduce:transition-none"
            style={{
              left: `${left}%`,
              width: `${width}%`,
              top: `${top}%`,
              transform: `rotate(${tilt}deg)`,
              zIndex: isActive ? 40 : inBack ? i : 20 + k,
              transitionDelay: settled ? "0ms" : `${i * 45}ms`,
            }}
          >
            <div
              className={`swell grid aspect-[3/5] grid-cols-3 place-items-center content-evenly rounded-[14%/8%] bg-white p-[8%] transition-shadow ${
                isActive ? "shadow-[0_0_0_2.5px_#242024]" : "shadow-[0_0_0_1px_color-mix(in_srgb,var(--color-ink)_15%,transparent)]"
              }`}
            >
              {Array.from({ length: pack.patchesPerStrip }, (_, p) => (
                // Keyed by design, so a change re-grows each patch, one after another.
                <span key={`${strip.shape}-${strip.colour}-${p}`} className="swell grid w-[84%] place-items-center" style={{ animationDelay: `${p * 35}ms` }}>
                  <ShapeIcon
                    shape={strip.shape}
                    fill={colour.theme.bubblegum}
                    className="w-full transition-transform duration-500"
                    style={{ transform: `scale(${scale})` }}
                  />
                </span>
              ))}
            </div>
          </div>
        );
      })}

      {/* Box front */}
      <div className="pointer-events-none absolute inset-x-[6%] top-[60%] bottom-0 z-50 flex flex-col justify-between rounded-t-lg rounded-b-[2rem] bg-bubblegum p-[8%]">
        <Wordmark className="w-[52%]" />
        <p className="text-lg leading-tight font-semibold md:text-xl">
          Protective Ultra-thin
          <br />
          Patch Indicator
        </p>
      </div>
    </div>
  );
}
