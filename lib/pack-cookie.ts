import { pack } from "@/pack.config";
import { isValidCase, isValidChoice, type Strip } from "@/lib/pack";

/**
 * The pack being built is also kept in a small cookie, so the server can draw
 * the shopper's own patches and colours on the first paint after a reload,
 * instead of the default pack flashing first.
 */
export const PACK_COOKIE = "pupi_pack";
export type SavedPack = { strips: Strip[]; activeId: string; caseId: string };

export function encodePack(p: SavedPack): string {
  const active = Math.max(0, p.strips.findIndex((s) => s.id === p.activeId));
  return JSON.stringify({ a: active, c: p.caseId, s: p.strips.map((s) => [s.size, s.shape, s.colour]) });
}

export function decodePack(raw: string | undefined | null): SavedPack | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as { a?: unknown; c?: unknown; s?: unknown };
    if (!Array.isArray(v.s)) return null;
    const strips: Strip[] = [];
    for (const [i, t] of v.s.entries()) {
      if (!Array.isArray(t)) return null;
      const choice = { size: t[0], shape: t[1], colour: t[2] };
      if (!isValidChoice(choice)) return null;
      strips.push({ id: `s${i + 1}`, ...choice });
    }
    if (strips.length < pack.minStrips || strips.length > pack.maxStrips) return null;
    const a = typeof v.a === "number" && strips[v.a] ? v.a : 0;
    return { strips, activeId: strips[a].id, caseId: isValidCase(v.c) ? v.c : pack.defaults.case };
  } catch {
    return null;
  }
}
