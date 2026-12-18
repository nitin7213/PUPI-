import { createStage, loadThree, type Stage } from "./kit";
import type { ShapeId } from "@/pack.config";

/**
 * Pre-rendered patch sprites.
 *
 * Floating patches are not a live 3D scene. Each shape-and-colour pair is drawn
 * once, at five angles, into small transparent images. The first three are
 * tilted for wide screens; the last two are nearly face-on, so on phones, where
 * patches are small, the shape still reads clearly. After that the browser
 * only moves images around with CSS transforms, which costs almost nothing.
 */
const SIZE = 288;
const ANGLES: [number, number, number][] = [
  [-0.5, 0.55, 0.2],
  [0.4, -0.6, -0.35],
  [-0.25, -0.35, 0.7],
  [-0.16, 0.2, 0.25],
  [0.14, -0.18, -0.3],
];
/** Sprites phones use: the nearly face-on ones. */
export const FACE_ON = [3, 4];

let stage: Promise<Stage> | null = null;
let queue: Promise<unknown> = Promise.resolve();
const cache = new Map<string, Promise<string[]>>();

function getStage() {
  return (stage ??= loadThree().then((lib) => {
    const canvas = document.createElement("canvas");
    // Background patches are small, so they get more body and fewer reflections to read clearly.
    const s = createStage(lib, canvas, { preserve: true, opacity: 0.96, reflections: 0.32 });
    s.renderer.setPixelRatio(1);
    s.setSize(SIZE);
    return s;
  }));
}

const toUrl = (canvas: HTMLCanvasElement) =>
  new Promise<string>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(URL.createObjectURL(blob)) : reject(new Error("no blob"))), "image/webp", 0.9),
  );

async function draw(shape: ShapeId, colour: string, sheen: string, glass: boolean) {
  const s = await getStage();
  s.setPatch(shape, colour, sheen, glass);
  const urls: string[] = [];
  for (const [x, y, z] of ANGLES) {
    s.rig.rotation.set(x, y, z);
    s.render();
    urls.push(await toUrl(s.renderer.domElement));
  }
  return urls;
}

/** Five image URLs for a patch. Rejects if WebGL is unavailable. */
export function getSprites(shape: ShapeId, colour: string, sheen: string, glass = false): Promise<string[]> {
  const key = `${shape}|${colour}`;
  let job = cache.get(key);
  if (!job) {
    job = queue.then(() => draw(shape, colour, sheen, glass));
    queue = job.catch(() => {});
    cache.set(key, job);
    job.catch(() => cache.delete(key));
  }
  return job;
}
