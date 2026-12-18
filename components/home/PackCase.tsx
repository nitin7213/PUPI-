"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePack } from "@/components/pack/PackProvider";
import { ShapeIcon } from "@/components/patch/ShapeIcon";
import { Logo } from "@/components/ui/Logo";
import { caseOf, colourOf, sizeOf, type Strip } from "@/lib/pack";
import { pack } from "@/pack.config";

type Case = ReturnType<typeof caseOf>;

/** One sheet of patches (4 to start), the amount the case holds. */
function Sheet({ strip, active }: { strip: Strip; active: boolean }) {
  const cols = Math.ceil(Math.sqrt(pack.patchesPerSheet));
  const colour = colourOf(strip);
  const scale = sizeOf(strip).mm / Math.max(...pack.sizes.map((s) => s.mm));
  return (
    <div
      className={`absolute inset-0 grid place-items-center gap-[6%] rounded-[20%] bg-white p-[13%] transition-shadow ${
        active ? "shadow-[0_0_0_2.5px_#242024]" : "shadow-[0_0_0_1px_color-mix(in_srgb,var(--color-ink)_15%,transparent)]"
      }`}
      style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
    >
      {Array.from({ length: pack.patchesPerSheet }, (_, p) => (
        // Keyed by design, so a change re-grows each patch, one after another.
        <span key={`${strip.shape}-${strip.colour}-${p}`} className="swell grid w-full place-items-center" style={{ animationDelay: `${p * 45}ms` }}>
          <ShapeIcon shape={strip.shape} fill={colour.theme.bubblegum} className="w-full transition-transform duration-500" style={{ transform: `scale(${scale})` }} />
        </span>
      ))}
    </div>
  );
}

/** A strip as it ships: its sheets (3 to start) bundled in a tight stack, the front one showing its patches. */
function Bundle({ strip, active }: { strip: Strip; active: boolean }) {
  const behind = Math.min(pack.sheetsPerStrip, 4) - 1;
  return (
    <div className="relative aspect-square">
      {Array.from({ length: behind }, (_, i) => {
        const depth = behind - i; // farthest first
        return (
          <div
            key={depth}
            className="absolute inset-0 rounded-[20%] bg-white shadow-[0_0_0_1px_color-mix(in_srgb,var(--color-ink)_14%,transparent)]"
            style={{ transform: `translate(${depth * 4}%, ${-depth * 5}%)` }}
          />
        );
      })}
      <Sheet strip={strip} active={active} />
    </div>
  );
}

/** The closed case, front on, with the logo. */
function ClosedCase({ kase }: { kase: Case }) {
  return (
    <div className="relative aspect-square">
      <div className="absolute inset-0 translate-y-[6%] rounded-[27%] transition-colors duration-500" style={{ backgroundColor: kase.shade.deep }} />
      <div
        className="absolute inset-0 grid place-items-center overflow-hidden rounded-[27%] transition-colors duration-500"
        style={{ backgroundColor: kase.shade.base, boxShadow: "inset 0 2px 0 rgb(255 255 255 / 0.45)" }}
      >
        {/* light from the top left, and the seam where the lid closes */}
        <div className="absolute inset-0 bg-[linear-gradient(150deg,rgb(255_255_255/0.5),transparent_48%,rgb(58_31_42/0.12))]" />
        <div className="absolute inset-x-0 top-[17%] h-[1.5px] bg-[rgb(58_31_42/0.12)]" />
        <span className="relative w-[64%] transition-colors duration-500" style={{ color: kase.logo }}>
          <Logo className="w-full" tm />
        </span>
      </div>
    </div>
  );
}

/** The open case: the mirror in the lid, an empty tray below. */
function OpenCase({ kase }: { kase: Case }) {
  const id = useId().replace(/:/g, "");
  const s = kase.shade;
  const fade = { transition: "fill 500ms ease" };
  return (
    <svg viewBox="0 0 200 300" className="w-full overflow-visible">
      <defs>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.55" stopColor="#EEE8EB" />
          <stop offset="1" stopColor="#D6CDD2" />
        </linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.45" />
          <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${id}c`}>
          <rect x="35" y="21" width="130" height="104" rx="26" />
        </clipPath>
      </defs>

      {/* lid, standing open, with the mirror */}
      <rect x="12" y="5" width="176" height="148" rx="44" style={{ fill: s.deep, ...fade }} />
      <rect x="12" y="0" width="176" height="148" rx="44" style={{ fill: s.base, ...fade }} />
      <rect x="12" y="0" width="176" height="148" rx="44" fill={`url(#${id}s)`} />
      <rect x="25" y="12" width="150" height="122" rx="33" style={{ fill: s.dark, ...fade }} />
      <rect x="35" y="21" width="130" height="104" rx="26" fill={`url(#${id}m)`} />
      <g clipPath={`url(#${id}c)`} fill="#FFFFFF" opacity="0.7">
        <path d="M70 21h34L56 125H22Z" />
        <path d="M114 21h10L76 125H66Z" />
      </g>

      {/* hinge */}
      <rect x="72" y="140" width="56" height="16" rx="6" style={{ fill: s.deep, ...fade }} />
      {/* base, the same size as the lid: its front edge, the top, the empty tray */}
      <rect x="12" y="157" width="176" height="143" rx="44" style={{ fill: s.deep, ...fade }} />
      <rect x="12" y="150" width="176" height="143" rx="44" style={{ fill: s.base, ...fade }} />
      <rect x="12" y="150" width="176" height="143" rx="44" fill={`url(#${id}s)`} />
      <rect x="25" y="162" width="150" height="119" rx="33" style={{ fill: s.dark, ...fade }} />
      <rect x="31" y="168" width="138" height="107" rx="28" style={{ fill: s.light, ...fade }} />
    </svg>
  );
}

const caseShadow = { filter: "drop-shadow(0 8px 10px rgb(58 31 42 / 0.22))" };

/**
 * Every strip in the box, as a bundle of sheets. Up to five sit in one row;
 * more go into a second row behind, so a full pack still fits the same box.
 * The strip being edited rises highest; tapping a bundle selects it. The box
 * and the PUPI cases in front of it (one closed, one open to show the mirror)
 * are in the case colour picked for the pack, never the patch colour.
 */
export function PackCase() {
  const { strips, active, caseId, select } = usePack();
  const kase = caseOf(caseId);
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [settled, setSettled] = useState(false);

  // The bundles rise out of the box the first time the pack comes into view.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        // in view, or already scrolled past it (a quick scroll can skip over it)
        if (entry.intersectionRatio < 0.3 && entry.boundingClientRect.bottom > 0) return;
        setOpen(true);
        setTimeout(() => setSettled(true), 900);
        io.disconnect();
      },
      { threshold: [0, 0.3] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const n = strips.length;
  const rows = n > 5 ? 2 : 1;
  const back = rows === 2 ? Math.ceil(n / 2) : 0; // bundles in the back row

  return (
    <div ref={ref} className="relative mx-auto aspect-[5/6] w-full max-w-md" aria-hidden="true">
      {/* Box back */}
      <div className="absolute inset-x-[6%] top-[44%] bottom-0 rounded-[2rem] transition-colors duration-500" style={{ backgroundColor: kase.shade.dark }} />

      {strips.map((strip, i) => {
        const inBack = i < back;
        const k = inBack ? i : i - back;
        const count = inBack ? back : n - back;
        // Bundles share the box width; fewer bundles are bigger.
        const width = Math.min(26, (84 / count) * 1.02);
        const span = 84 - width;
        const left = 8 + (count === 1 ? span / 2 : (span * k) / (count - 1));
        const tilt = count === 1 ? 0 : (k / (count - 1) - 0.5) * (rows === 2 ? 8 : 12);
        const isActive = strip.id === active.id;
        // % of the box height; the box is 5:6, so a square's height is its width x 5/6.
        const height = width * (5 / 6);
        const frontTop = 61 - height * (rows === 2 ? 0.86 : 0.8);
        const restTop = inBack ? frontTop - height * 0.62 : frontTop;
        const top = !open ? 62 : isActive ? restTop - 6 : restTop;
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
            <Bundle strip={strip} active={isActive} />
          </div>
        );
      })}

      {/* Box front */}
      <div
        className="pointer-events-none absolute inset-x-[6%] top-[60%] bottom-0 z-50 flex flex-col justify-between rounded-t-lg rounded-b-[2rem] p-[7%] transition-colors duration-500"
        style={{ backgroundColor: kase.shade.base }}
      >
        <div className="absolute inset-0 rounded-[inherit] bg-[linear-gradient(160deg,rgb(255_255_255/0.35),transparent_45%)]" />
        <span className="relative w-[44%]" style={{ color: kase.logo }}>
          <Logo className="w-full" tm />
        </span>
        <p className="relative text-[clamp(0.6rem,2.6vw,1rem)] leading-tight font-semibold whitespace-nowrap text-[#242024]">
          Protective Ultra-thin
          <br />
          Patch Indicator
        </p>
      </div>

      {/* The case that comes with the pack: closed, and open to show the mirror */}
      <div
        className="pointer-events-none absolute top-[73%] left-[51%] z-[60] w-[22%] -rotate-6 transition-[opacity,translate] duration-700 ease-[cubic-bezier(0.2,0.7,0.2,1)]"
        style={{ ...caseShadow, opacity: open ? 1 : 0, translate: open ? "0 0" : "0 20%" }}
      >
        <ClosedCase kase={kase} />
      </div>
      <div
        className="pointer-events-none absolute top-[66%] left-[75%] z-[60] w-[22%] rotate-3 transition-[opacity,translate] delay-100 duration-700 ease-[cubic-bezier(0.2,0.7,0.2,1)]"
        style={{ ...caseShadow, opacity: open ? 1 : 0, translate: open ? "0 0" : "0 20%" }}
      >
        <OpenCase kase={kase} />
      </div>
    </div>
  );
}
