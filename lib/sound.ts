/**
 * The sound played when a pack goes into the cart: the recording in
 * public/sounds/add-to-cart.mp3. It's fetched and decoded once, on the first
 * click, so it plays instantly when the pack lands in the cart.
 */
const SRC = "/sounds/add-to-cart.mp3";
const VOLUME = 0.42; // 70% of the earlier 0.6

let ctx: AudioContext | null = null;
let buffer: Promise<AudioBuffer | null> | null = null;

/** Call straight from the click, before any waiting, so browsers allow sound afterwards. */
export function primeSound() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    const ac = ctx;
    buffer ??= fetch(SRC)
      .then((r) => r.arrayBuffer())
      .then((data) => ac.decodeAudioData(data))
      .catch(() => null);
  } catch {
    ctx = null; // no Web Audio: stay silent
  }
}

/** Play the add-to-cart sound. Silent if the browser can't. */
export async function playPupi() {
  if (!ctx) primeSound();
  const ac = ctx;
  const audio = buffer ? await buffer : null;
  if (!ac || !audio) return;
  const src = ac.createBufferSource();
  src.buffer = audio;
  const gain = ac.createGain();
  gain.gain.value = VOLUME;
  src.connect(gain).connect(ac.destination);
  src.start();
}
