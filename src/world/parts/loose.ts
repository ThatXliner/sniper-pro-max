/**
 * Things that come off when they're shot, and stay off until the next round: snow on a roof, an icicle, a flowerpot. Say what sort of thing it is and draw it, and the rest is seen to.
 * It's only the picture that goes. Something people can stand on or hide behind keeps its solid, so save this for what's too small for that.
 */
import type { Kit, LooseKind, LooseThing, PropPlacement } from "../kit";
import { seen, sizes } from "./hand";
import { cross, unit, type V3 } from "./mesh";

/** The common sorts. Change one for a single map by spreading it: `{ ...LOOSE.pot, bits: [...] }`. */
export const LOOSE = {
  snow: { does: "slides", dust: { n: 26, hex: 0xf2f6ff }, bits: [{ n: 8, size: 0.075, hex: 0xf4f8ff }], leaves: "heap", shy: 1.5, off: ["snow_slip", 0.8], land: ["snow_drop", 1.1] },
  icicle: { does: "drops", bits: [{ n: 5, size: 0.05, hex: 0xe8f6ff, glass: true }], dust: { n: 2, hex: 0xeaf4ff }, shy: 0.22, off: ["hit_ice", 0.5, 1.25], land: ["icicle_smash", 0.7] },
  tile: { does: "slides", bits: [{ n: 7, size: 0.06, hex: 0xa8583c }], dust: { n: 4, hex: 0xb89078 }, off: ["hit_tile", 0.6], land: ["hit_tile", 1, 0.85] },
  pot: { does: "bursts", bits: [{ n: 13, size: 0.075, hex: 0x8c4a30 }, { n: 7, size: 0.05, hex: 0x4a382c }, { n: 9, size: 0.055, hex: 0x3a5a26 }], dust: { n: 9, hex: 0x5a4434 }, off: ["pot_smash", 1.1] },
  bottle: { does: "bursts", bits: [{ n: 10, size: 0.03, hex: 0xd8f0e0, glass: true }], off: ["bottle_break", 0.7] },
  fruit: { does: "bursts", bits: [{ n: 7, size: 0.028, hex: 0xe8a040 }], dust: { n: 5, hex: 0xf0c070 }, off: ["potato_hit", 0.7, 1.2] },
  coconut: { does: "drops", leaves: "whole", off: ["hit_wood", 0.5, 1.2], land: ["hit_wood", 0.8, 0.85] },
  fish: { does: "drops", leaves: "whole", shy: 0.2, off: ["hit_cloth", 0.5], land: ["potato_hit", 0.6] },
  plaster: { does: "drops", bits: [{ n: 8, size: 0.045, hex: 0xe8e0d0 }], dust: { n: 8, hex: 0xe8e0d0 }, off: ["hit_stone", 0.4], land: ["hit_stone", 0.7] },
  sand: { does: "trickles", dust: { n: 3, hex: 0xd8b880 }, off: ["hit_sand", 0.7] },
  shield: { does: "drops", leaves: "whole", off: ["hit_metal", 0.6], land: ["hit_metal", 1.1, 0.8] },
  laden: { does: "sheds", dust: { n: 26, hex: 0xf2f6ff }, bits: [{ n: 9, size: 0.09, hex: 0xf4f8ff }], off: ["snow_drop", 0.5, 1.15], land: ["snow_drop", 1] },
  balloon: { does: "bursts", bits: [{ n: 5, size: 0.03, hex: 0xd8303a }], off: ["bottle_pop", 1.2] },
} as const satisfies Record<string, LooseKind>;

interface Loosely {
  /** for one that slides: which way is down the roof, and how far there is to go from the middle of it until it's over the edge. `either` if it could as well go off the other side */ slope?: { down: V3; far: number; either?: boolean };
  /** the model it's drawn with, the last one put down, say, and how big round and high that is */ prop?: PropPlacement; size?: readonly [r: number, high: number];
}
/** How much bigger than it looks a thing is to a bullet, all round. Thin ones would be hopeless to hit otherwise. */
const EASY = 0.03;
/** Draws something that comes off when it's shot. What `draw` puts down is only looked at. */
export function loose(k: Kit, kind: LooseKind | keyof typeof LOOSE, draw: (g: Kit) => void = () => {}, { slope, prop, size: [r, high] = [0.2, 0.4] }: Loosely = {}) {
  const drawn: LooseThing["drawn"] = new Map(); seen(k, (g) => g.apart(drawn, () => draw(g), true));
  const down = slope && unit(slope.down), along = down && unit(cross([0, 1, 0], down)), axes: LooseThing["axes"] = down && along ? [along, unit(cross(down, along)), down] : [[1, 0, 0], [0, 1, 0], [0, 0, 1]], lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity];
  const reach = (x: number, y: number, z: number) => axes.forEach((a, i) => { const d = a[0] * x + a[1] * y + a[2] * z; lo[i] = Math.min(lo[i]!, d); hi[i] = Math.max(hi[i]!, d); });
  for (const { pos } of drawn.values()) for (let i = 0; i < pos.length; i += 3) reach(pos[i]!, pos[i + 1]!, pos[i + 2]!); if (prop) for (const e of [-1, 1]) reach(prop.pos[0] + e * r, prop.pos[1] + (e > 0 ? high : 0), prop.pos[2] + e * r); if (lo[0] > hi[0]) return;
  const mid = lo.map((v, i) => (v + hi[i]!) / 2), at = [0, 1, 2].map((j) => axes.reduce((s, a, i) => s + a[j]! * mid[i]!, 0)) as V3;
  k.looseThings.push({ kind: typeof kind === "string" ? LOOSE[kind] : kind, at, axes, half: lo.map((v, i) => (hi[i]! - v) / 2 + EASY) as V3, far: slope?.far ?? 0, either: slope?.either, prop, drawn });
}
/** Draws a tree with snow on it, standing at `p` and `h` high, that lets go of it when a round goes through or something goes off beside it. It's the same tree after, only green from there on down, so it costs nothing until then. `wide` is how far its lowest branches reach. */
export function laden(k: Kit, p: V3, h: number, wide: number, draw: () => void) {
  const count = () => sizes(k).get("leaves")?.[0] ?? 0, from = count(); draw(); const to = count(); if (to === from) return; const low = h * 0.1, high = h * 0.85, half: V3 = [wide * 0.6, (high - low) / 2, wide * 0.6];
  k.looseThings.push({ kind: LOOSE.laden, at: [p[0], p[1] + (low + high) / 2, p[2]], axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], half, far: 0, drawn: new Map(), leaves: [from, to] });
}
