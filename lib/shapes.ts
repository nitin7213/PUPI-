import type { ShapeId } from "@/pack.config";

type Pt = [number, number];

/** Replace each corner of a polygon with a short curve. */
function roundCorners(points: Pt[], radius: number, steps = 6): Pt[] {
  const out: Pt[] = [];
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const prev = points[(i - 1 + n) % n];
    const cur = points[i];
    const next = points[(i + 1) % n];
    const toward = (to: Pt): Pt => {
      const dx = to[0] - cur[0];
      const dy = to[1] - cur[1];
      const len = Math.hypot(dx, dy);
      const d = Math.min(radius, len / 2);
      return [cur[0] + (dx / len) * d, cur[1] + (dy / len) * d];
    };
    const a = toward(prev);
    const b = toward(next);
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const u = 1 - t;
      out.push([
        u * u * a[0] + 2 * u * t * cur[0] + t * t * b[0],
        u * u * a[1] + 2 * u * t * cur[1] + t * t * b[1],
      ]);
    }
  }
  return out;
}

/** Re-space points evenly along the outline so smoothing acts uniformly. */
function resample(points: Pt[], count: number): Pt[] {
  const n = points.length;
  const lengths = points.map((p, i) => Math.hypot(points[(i + 1) % n][0] - p[0], points[(i + 1) % n][1] - p[1]));
  const total = lengths.reduce((a, b) => a + b, 0);
  const out: Pt[] = [];
  let seg = 0;
  let walked = 0;
  for (let k = 0; k < count; k++) {
    const at = (k / count) * total;
    while (walked + lengths[seg] < at) walked += lengths[seg++];
    const t = (at - walked) / lengths[seg];
    const a = points[seg];
    const b = points[(seg + 1) % n];
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}

/** Soften cusps by averaging each point with its neighbours. */
function relax(points: Pt[], passes: number): Pt[] {
  let pts = points;
  for (let p = 0; p < passes; p++) {
    const n = pts.length;
    pts = pts.map(([x, y], i) => {
      const a = pts[(i - 1 + n) % n];
      const b = pts[(i + 1) % n];
      return [(a[0] + 2 * x + b[0]) / 4, (a[1] + 2 * y + b[1]) / 4];
    });
  }
  return pts;
}

const cache = new Map<ShapeId, Pt[]>();

/**
 * Outline of a patch shape as points in a -1..1 box, y pointing up.
 * One source for both the flat SVG icons and the 3D patches.
 */
export function shapeOutline(shape: ShapeId): Pt[] {
  const hit = cache.get(shape);
  if (hit) return hit;
  let pts: Pt[] = [];

  if (shape === "circle") {
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      pts.push([Math.cos(a), Math.sin(a)]);
    }
  } else if (shape === "star") {
    const raw: Pt[] = [];
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i / 10) * Math.PI * 2;
      const r = i % 2 === 0 ? 1 : 0.56;
      raw.push([Math.cos(a) * r, Math.sin(a) * r - 0.04]);
    }
    pts = relax(resample(roundCorners(raw, 0.24, 8), 150), 4);
  } else if (shape === "heart") {
    for (let i = 0; i < 96; i++) {
      const t = (i / 96) * Math.PI * 2;
      const x = 16 * Math.sin(t) ** 3;
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      pts.push([-x / 16.6, (y + 2.6) / 16.6]);
    }
    pts = relax(resample(pts, 140), 30);
  } else {
    for (let i = 0; i < 140; i++) {
      const a = (i / 140) * Math.PI * 2;
      const petal = 0.5 + 0.5 * Math.cos(5 * (a - Math.PI / 2));
      const r = 0.5 + 0.5 * Math.pow(petal, 0.5);
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    pts = relax(resample(pts, 160), 7);
  }

  cache.set(shape, pts);
  return pts;
}

/** SVG path for a shape, drawn in a 0 0 100 100 viewBox. */
export function shapePath(shape: ShapeId): string {
  return (
    shapeOutline(shape)
      .map(([x, y], i) => `${i ? "L" : "M"}${(50 + x * 46).toFixed(2)} ${(50 - y * 46).toFixed(2)}`)
      .join("") + "Z"
  );
}
