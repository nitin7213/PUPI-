/** Small colour helpers: one picked colour becomes a whole site palette. */

const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));

function parse(hex: string): [number, number, number] {
  const h = hex.replace("#", "").trim();
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.padEnd(6, "0").slice(0, 6);
  const n = parseInt(full, 16);
  return Number.isNaN(n) ? [243, 175, 200] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const toHex = ([r, g, b]: number[]) => "#" + [r, g, b].map((v) => clamp(v).toString(16).padStart(2, "0")).join("").toUpperCase();

/** Mix `hex` toward `other` by `amount` (0..1). */
export function mix(hex: string, other: string, amount: number) {
  const a = parse(hex);
  const b = parse(other);
  return toHex(a.map((v, i) => v + (b[i] - v) * amount));
}

export const isHex = (s: string) => /^#?[0-9a-fA-F]{6}$/.test(s.trim());
