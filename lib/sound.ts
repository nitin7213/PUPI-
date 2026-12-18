/**
 * The sound played when a pack goes into the cart: one quick "p-you-p",
 * made in the browser (no audio file). A "p" pop, a voice-like vowel gliding
 * from "ee" to "oo" (that's the "you"), then the lips close on a last tiny "p".
 * About a fifth of a second.
 */
let ctx: AudioContext | null = null;

/** Call straight from the click, before any waiting, so browsers allow sound afterwards. */
export function primeSound() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
  } catch {
    ctx = null; // no Web Audio: stay silent
  }
}

/** A tiny puff of air: the "p". */
function puff(ac: AudioContext, out: AudioNode, at: number, level: number) {
  const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.015), ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
  const src = ac.createBufferSource();
  src.buffer = buf;
  const f = ac.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = 1100;
  f.Q.value = 0.9;
  const g = ac.createGain();
  g.gain.value = level;
  src.connect(f).connect(g).connect(out);
  src.start(at);
}

/** Play "p-you-p". Quiet and short, and silent if the browser can't. */
export function playPupi() {
  if (!ctx) primeSound();
  const ac = ctx;
  if (!ac) return;
  const t0 = ac.currentTime + 0.005;
  const glide = t0 + 0.05; // "ee" becomes "oo" by here
  const t1 = t0 + 0.16; // lips close

  const master = ac.createGain();
  master.gain.value = 0.24;
  const soften = ac.createBiquadFilter();
  soften.type = "lowpass";
  soften.frequency.value = 4200;
  master.connect(soften).connect(ac.destination);

  puff(ac, master, t0, 0.5);

  // the voice: a quick pitch hop up then down, like a cheerful little blip
  const pitch = (o: OscillatorNode) => {
    o.frequency.setValueAtTime(360, t0);
    o.frequency.exponentialRampToValueAtTime(470, t0 + 0.05);
    o.frequency.exponentialRampToValueAtTime(390, t1);
  };
  const voice = ac.createOscillator();
  voice.type = "sawtooth";
  pitch(voice);
  const env = ac.createGain();
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(1, t0 + 0.01);
  env.gain.setValueAtTime(1, t1 - 0.025);
  env.gain.exponentialRampToValueAtTime(0.0001, t1); // the closing "p"
  voice.connect(env);

  // vowel shape gliding from "ee" (the y) to "oo"
  const formants: [number, number, number, number, number][] = [
    // [from Hz, to Hz, Q, from gain, to gain]
    [290, 330, 5, 1.2, 1.6],
    [2200, 850, 7, 0.9, 0.7],
    [3000, 2400, 9, 0.35, 0.15],
  ];
  for (const [from, to, q, g0, g1] of formants) {
    const f = ac.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = q;
    f.frequency.setValueAtTime(from, t0);
    f.frequency.exponentialRampToValueAtTime(to, glide);
    const g = ac.createGain();
    g.gain.setValueAtTime(g0, t0);
    g.gain.linearRampToValueAtTime(g1, glide);
    env.connect(f).connect(g).connect(master);
  }

  // a soft round tone underneath, so it's friendly rather than buzzy
  const body = ac.createOscillator();
  body.type = "sine";
  pitch(body);
  const bodyGain = ac.createGain();
  bodyGain.gain.setValueAtTime(0.0001, t0);
  bodyGain.gain.exponentialRampToValueAtTime(0.35, t0 + 0.01);
  bodyGain.gain.setValueAtTime(0.35, t1 - 0.025);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, t1);
  body.connect(bodyGain).connect(master);

  voice.start(t0);
  body.start(t0);
  voice.stop(t1 + 0.01);
  body.stop(t1 + 0.01);

  // the lips part again just a touch: a tiny final "p"
  puff(ac, master, t1 + 0.01, 0.22);
}
