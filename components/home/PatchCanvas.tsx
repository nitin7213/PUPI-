"use client";

import { useEffect, useRef, useState } from "react";
import { usePack } from "@/components/pack/PackProvider";
import { createStage, loadThree } from "@/components/patch/kit";
import { colourOf } from "@/lib/pack";
import type { ShapeId } from "@/pack.config";

type Look = { shape: ShapeId; colour: string; sheen: string; glass: boolean };

/**
 * The hero patch: one glossy 3D patch in the shape and colour being built.
 * - Leans toward the cursor and tips flat as you scroll.
 * - Draws a frame only while it is actually moving, then stops. The gentle
 *   idle float is a CSS transform, so it costs no rendering.
 * - three.js loads on demand; without WebGL a CSS disc stays in its place.
 */
export function PatchCanvas() {
  const { active } = usePack();
  const colour = colourOf(active);
  const look: Look = { shape: active.shape, colour: colour.patch, sheen: colour.theme.bubblegum, glass: Boolean(colour.glass) };

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(look);
  const apply = useRef<((look: Look) => void) | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    latest.current = look;
    apply.current?.(look);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [look.shape, look.colour, look.sheen, look.glass]);

  useEffect(() => {
    const el = wrap.current;
    const cv = canvas.current;
    if (!el || !cv) return;

    let disposed = false;
    let cleanup = () => {};

    loadThree().then((lib) => {
      if (disposed) return;
      let stage: ReturnType<typeof createStage>;
      try {
        stage = createStage(lib, cv);
      } catch {
        return; // No WebGL: the CSS disc stays.
      }

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const REST = { x: -0.42, y: 0.5 };
      const pointer = { x: 0, y: 0 };
      const current = { x: REST.x, y: REST.y };
      const FULL = 1.28; // resting size of the patch
      let size = FULL;
      let scroll = 0;
      let visible = true;
      let raf = 0;

      const target = () => ({
        x: REST.x + pointer.y * 0.35 + scroll * 1.05,
        y: REST.y + pointer.x * 0.55 - scroll * 0.5,
      });

      const frame = () => {
        raf = 0;
        const t = target();
        const ease = reduce ? 1 : 0.07;
        current.x += (t.x - current.x) * ease;
        current.y += (t.y - current.y) * ease;
        stage.rig.rotation.set(current.x, current.y, 0);
        size += (FULL - size) * (reduce ? 1 : 0.06);
        stage.rig.scale.setScalar(size);
        stage.rig.position.y = scroll * 0.25;
        stage.render();
        // Keep drawing only until the patch has settled.
        if (Math.abs(t.x - current.x) + Math.abs(t.y - current.y) + Math.abs(FULL - size) > 0.002) invalidate();
      };
      const invalidate = () => {
        if (!raf && visible && !document.hidden && !disposed) raf = requestAnimationFrame(frame);
      };

      const onPointer = (e: PointerEvent) => {
        pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
        invalidate();
      };
      const onScroll = () => {
        scroll = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.9)));
        invalidate();
      };
      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        invalidate();
      });
      const resizer = new ResizeObserver(() => {
        stage.setSize(el.clientWidth);
        invalidate();
      });

      apply.current = (next) => {
        stage.setPatch(next.shape, next.colour, next.sheen, next.glass);
        if (!reduce) {
          current.y += 0.9; // a new look turns into place
          size = 0.15; // and swells up from a point
        }
        invalidate();
      };

      stage.setSize(el.clientWidth);
      stage.setPatch(latest.current.shape, latest.current.colour, latest.current.sheen, latest.current.glass);
      onScroll();
      Object.assign(current, target());
      observer.observe(el);
      resizer.observe(el);
      if (!reduce) window.addEventListener("pointermove", onPointer, { passive: true });
      window.addEventListener("scroll", onScroll, { passive: true });
      document.addEventListener("visibilitychange", invalidate);
      frame();
      setReady(true);

      cleanup = () => {
        cancelAnimationFrame(raf);
        apply.current = null;
        observer.disconnect();
        resizer.disconnect();
        window.removeEventListener("pointermove", onPointer);
        window.removeEventListener("scroll", onScroll);
        document.removeEventListener("visibilitychange", invalidate);
        stage.dispose();
      };
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <div ref={wrap} className="bob relative aspect-square w-full" aria-hidden="true">
      {/* Soft contact shadow */}
      <div className="absolute inset-x-[16%] bottom-[6%] h-[14%] rounded-[50%] bg-ink/20 blur-2xl" />
      {/* CSS disc: shown until WebGL is ready, and kept if it never is. */}
      <div
        className={`absolute inset-[14%] rounded-full transition-opacity duration-500 ${ready ? "opacity-0" : "opacity-100"}`}
        style={{
          background:
            "radial-gradient(circle at 50% 50%, rgba(255,255,255,.9) 0 16%, rgba(255,255,255,0) 34%), radial-gradient(circle at 32% 26%, rgba(255,255,255,.75), color-mix(in srgb, var(--color-blush) 70%, transparent) 45%, color-mix(in srgb, var(--color-bubblegum) 60%, transparent))",
          boxShadow: "inset 0 0 0 1px rgba(255,255,255,.7)",
        }}
      />
      <canvas
        ref={canvas}
        className={`absolute inset-0 size-full transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}
