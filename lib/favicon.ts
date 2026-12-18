import { shapePath } from "@/lib/shapes";
import type { ShapeId } from "@/pack.config";

const LIVE_ID = "pupi-live-icon";

/**
 * Draw the tab icon: just the patch shape in its colour, with the cloudy white
 * centre. A thin darker edge keeps pale colours visible on light tab bars.
 */
function draw(shape: ShapeId, fill: string): string | null {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d");
  if (!g) return null;
  g.translate(1.5, 1.5);
  g.scale(0.61, 0.61); // shape paths are drawn in a 100 x 100 box
  const path = new Path2D(shapePath(shape));
  g.fillStyle = fill;
  g.fill(path);
  g.lineWidth = 3.5;
  g.strokeStyle = "rgba(36, 32, 36, 0.28)";
  g.stroke(path);
  g.fillStyle = "#FFFFFF";
  g.beginPath();
  g.arc(50, 50, 14, 0, Math.PI * 2);
  g.fill();
  return canvas.toDataURL("image/png");
}

/**
 * Point the browser tab at a new icon. Browsers hold on to the first icon they
 * load, so every icon link is repointed (PNG works everywhere SVG might not)
 * and our own link is replaced with a fresh element, which forces a redraw.
 * Safari keeps its own cached icon and may not show the change.
 */
let current: { shape: ShapeId; fill: string } | null = null;
let watching = false;

export function setLiveFavicon(shape: ShapeId, fill: string) {
  current = { shape, fill };
  watch();
  const url = draw(shape, fill);
  if (!url) return;
  document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]').forEach((link) => {
    if (link.id === LIVE_ID) return;
    link.type = "image/png";
    link.href = url;
  });
  document.getElementById(LIVE_ID)?.remove();
  const link = document.createElement("link");
  link.id = LIVE_ID;
  link.rel = "icon";
  link.type = "image/png";
  link.href = url;
  document.head.appendChild(link);
}

/**
 * The site's default icon link can be added after the page loads. Whenever an
 * icon link that isn't ours appears, point it at the live icon too.
 */
function watch() {
  if (watching) return;
  watching = true;
  new MutationObserver((records) => {
    const foreign = records.some((r) =>
      Array.from(r.addedNodes).some(
        (n) => n instanceof HTMLLinkElement && /\bicon\b/.test(n.rel) && n.id !== LIVE_ID,
      ),
    );
    if (foreign && current) setLiveFavicon(current.shape, current.fill);
  }).observe(document.head, { childList: true });
}
