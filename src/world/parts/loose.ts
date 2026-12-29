/**
 * Things that come off when they're shot, and stay off until the next round: snow on a roof, an icicle, a flowerpot. Say what sort of thing it is and draw it, and the rest is seen to.
 * It's only the picture that goes. Something people can stand on or hide behind keeps its solid, so save this for what's too small for that.
 */
import * as THREE from "three";
import type { Kit, LooseKind, LooseThing, Part, PropPlacement, Sheet } from "../kit";
import type { PropId } from "../props";
import { seen, sizes } from "./hand";
import { cross, mix, unit, type V3 } from "./mesh";

/** The common sorts. Change one for a single map by spreading it: `{ ...LOOSE.pot, bits: [...] }`. */
export const LOOSE = {
  snow: { does: "slides", dust: { n: 26, hex: 0xf2f6ff }, bits: [{ n: 8, size: 0.075, hex: 0xf4f8ff }], leaves: "heap", shy: 1.5, off: ["snow_slip", 0.8], land: ["snow_drop", 1.1] },
  /** snow on something long, all of which goes when any of it does. There's a lot of it at once, so each lump makes little dust */ slab: { does: "slides", dust: { n: 7, hex: 0xf2f6ff }, bits: [{ n: 6, size: 0.075, hex: 0xf4f8ff }], leaves: "heap", shy: 1.5, runs: 11, off: ["snow_slip", 0.8], land: ["snow_drop", 1.1] },
  icicle: { does: "drops", bits: [{ n: 5, size: 0.05, hex: 0xe8f6ff, glass: true }], dust: { n: 2, hex: 0xeaf4ff }, shy: 0.22, off: ["hit_ice", 0.5, 1.25], land: ["icicle_smash", 0.7] },
  tile: { does: "slides", bits: [{ n: 7, size: 0.06, hex: 0xa8583c }], dust: { n: 4, hex: 0xb89078 }, off: ["hit_tile", 0.6], land: ["hit_tile", 1, 0.85] },
  /** tiles off a wall, a few still stuck together: hit one and more let go after it */ wallTile: { does: "drops", leaves: "whole", bits: [{ n: 4, size: 0.035, hex: 0xe0f0ee }, { n: 2, size: 0.03, hex: 0xb8b0a0 }], dust: { n: 4, hex: 0xd8d2c4 }, shy: 0.34, off: ["hit_tile", 0.5, 1.15], land: ["pot_smash", 0.6, 1.3] },
  pot: { does: "bursts", bits: [{ n: 13, size: 0.075, hex: 0x8c4a30 }, { n: 7, size: 0.05, hex: 0x4a382c }, { n: 9, size: 0.055, hex: 0x3a5a26 }], dust: { n: 9, hex: 0x5a4434 }, off: ["pot_smash", 1.1] },
  /** sugar glass: a few big flakes, a lot of little ones, and a puff of sugar. `bottled` gives it another colour */ bottle: { does: "bursts", bits: [{ n: 9, size: 0.055, hex: 0xa8d8b8, glass: true }, { n: 18, size: 0.026, hex: 0xa8d8b8, glass: true }, { n: 14, size: 0.012, hex: 0xffffff }], dust: { n: 6, hex: 0xf4faf6 }, off: ["bottle_break", 1] },
  crockery: { does: "bursts", bits: [{ n: 8, size: 0.035, hex: 0xf0ece4 }, { n: 10, size: 0.016, hex: 0xf0ece4 }], dust: { n: 4, hex: 0xf4f0e8 }, off: ["pot_smash", 0.5, 1.25] },
  hat: { does: "drops", leaves: "whole", pops: 4.2, off: ["hit_metal", 0.5, 1.25], land: ["hit_metal", 0.45, 1.1] },
  card: { does: "drops", leaves: "whole", off: ["hit_wood", 0.6, 1.1], land: ["hit_wood", 0.45, 1.2] },
  fruit: { does: "bursts", bits: [{ n: 7, size: 0.028, hex: 0xe8a040 }], dust: { n: 5, hex: 0xf0c070 }, off: ["potato_hit", 0.7, 1.2] },
  crystal: { does: "drops", bits: [{ n: 2, size: 0.035, hex: 0xffffff }, { n: 1, size: 0.05, hex: 0xf4f8ff, glass: true }], glints: [0xfff0c8, 0xffffff, 0xc8e0ff, 0xffd0d8], shy: 0.7, off: ["hit_ice", 0.35, 1.3], land: ["icicle_smash", 0.5, 1.2] },
  coconut: { does: "drops", leaves: "whole", off: ["hit_wood", 0.5, 1.2], land: ["hit_wood", 0.8, 0.85] },
  fish: { does: "drops", leaves: "whole", shy: 0.2, off: ["hit_cloth", 0.5], land: ["potato_hit", 0.6] },
  plaster: { does: "drops", bits: [{ n: 8, size: 0.045, hex: 0xe8e0d0 }], dust: { n: 8, hex: 0xe8e0d0 }, off: ["hit_stone", 0.4], land: ["hit_stone", 0.7] },
  sand: { does: "trickles", dust: { n: 3, hex: 0xd8b880 }, off: ["hit_sand", 0.7] },
  mortar: { does: "trickles", dust: { n: 7, hex: 0xd6ceb4 }, bits: [{ n: 7, size: 0.045, hex: 0xb8b098 }], off: ["hit_sand", 0.5] },
  /** a small tin of paint, and a drum of it that runs out where it's hit. `painted` gives them another colour */ pail: { does: "drops", leaves: "whole", flies: 1.8, bits: [{ n: 7, size: 0.03, hex: 0xd0583a }], dust: { n: 2, hex: 0xd0583a }, off: ["can_clank", 0.9], land: ["can_drop", 0.9] },
  paint: { does: "trickles", bits: [{ n: 7, size: 0.03, hex: 0xd0583a }], dust: { n: 6, hex: 0xd0583a }, off: ["paint_pour", 1.1] },
  straw: { does: "trickles", dust: { n: 4, hex: 0xd8c08a }, bits: [{ n: 12, size: 0.06, hex: 0xd8b868, cloth: true }], off: ["leaf_burst", 0.5] },
  spice: { does: "spills", dust: { n: 24, hex: 0xd98e1f }, off: ["hit_sand", 1] },
  basket: { does: "drops", leaves: "whole", flies: 2, off: ["hit_wood", 0.35, 1.4], land: ["hit_wood", 0.3, 1.5] },
  brass: { does: "drops", leaves: "whole", flies: 1.8, off: ["can_clank", 0.9, 0.8], land: ["can_drop", 0.9, 0.75] },
  /** a prize off a shelf, which may take the one beside it along */ toy: { does: "drops", leaves: "whole", flies: 1.9, shy: 0.3, off: ["hit_cloth", 0.7, 1.15], land: ["hit_cloth", 0.6, 0.85] },
  /** one of a stack */ tin: { does: "drops", leaves: "whole", flies: 2.2, shy: 0.14, off: ["can_clank", 0.9, 1.05], land: ["can_drop", 0.8] },
  ball: { does: "drops", leaves: "whole", flies: 2, off: ["hit_wood", 0.5, 1.5], land: ["hit_wood", 0.4, 1.6] },
  /** one off a shelf, see src/game/shelves.ts. No map has to ask for it */ book: { does: "slides", leaves: "whole", flies: 1.9, dust: { n: 3, hex: 0xb8a890 }, off: ["page_burst", 0.9], land: ["book_drop", 0.9] },
  shield: { does: "drops", leaves: "whole", off: ["hit_metal", 0.6], land: ["hit_metal", 1.1, 0.8] },
  laden: { does: "sheds", dust: { n: 26, hex: 0xf2f6ff }, bits: [{ n: 9, size: 0.09, hex: 0xf4f8ff }], off: ["snow_drop", 0.5, 1.15], land: ["snow_drop", 1] },
  leafy: { does: "scatters", dust: { n: 14, hex: 0xa8b878 }, off: ["leaf_burst", 1] },
  balloon: { does: "bursts", bits: [{ n: 7, size: 0.05, hex: 0xd8303a }], off: ["balloon_pop", 1] },
  suitcase: { does: "bursts", bits: [{ n: 5, size: 0.17, cloth: true }, { n: 3, size: 0.24, hex: 0xe8e0d0, cloth: true }, { n: 2, size: 0.2, hex: 0xc8402f, cloth: true }, { n: 2, size: 0.22, hex: 0x3a78a8, cloth: true }, { n: 2, size: 0.18, hex: 0xe0a838, cloth: true }, { n: 2, size: 0.12, hex: 0x4a8a58, cloth: true }], dust: { n: 4, hex: 0xb8ac98 }, off: ["hit_cloth", 1.3, 0.85] },
  /** a shop dummy: hard hollow plastic, that goes over in one piece and lies there */ dummy: { does: "topples", leaves: "whole", dust: { n: 7, hex: 0xc8bca8 }, off: ["hit_wood", 0.7, 0.9], land: ["dummy_drop", 1] },
  /** something on a shelf that keeps its shape: knocked off the front of it, and lies on the floor */ ware: { does: "slides", leaves: "whole", stands: true, flies: 1.7, off: ["hit_cloth", 0.6], land: ["hit_cloth", 0.6, 1.1] },
  wheelie: { does: "rolls", leaves: "whole", off: ["bag_roll", 1], land: ["hit_cloth", 1.1, 0.8] },
  duck: { does: "drops", leaves: "whole", off: ["bell_duck", 0.8, 1.3], land: ["hit_cloth", 0.5, 1.3] },
} as const satisfies Record<string, LooseKind>;

/** A bottle of this colour. */
export const bottled = (hex: number): LooseKind => ({ ...LOOSE.bottle, bits: LOOSE.bottle.bits.map((b) => ("glass" in b ? { ...b, hex } : b)) });

/** A `pail` or a drum of `paint` in this colour. */
export const painted = (sort: "pail" | "paint", hex: number): LooseKind => ({ ...LOOSE[sort], bits: LOOSE[sort].bits.map((b) => ({ ...b, hex })), dust: { ...LOOSE[sort].dust, hex } });

interface Loosely {
  /** for one that slides: which way is down the roof, and how far there is to go from the middle of it until it's over the edge. `either` if it could as well go off the other side */ slope?: { down: V3; far: number; either?: boolean };
  /** the model it's drawn with, the last one put down, say, and how big round and high that is */ prop?: PropPlacement; size?: readonly [r: number, high: number];
  /** it stands in something solid, a shelf, say, and a round that stops on that still gets it: how far along `slope.down` the front is, counted from 0,0,0. It slides out past there, whatever `far` is */ front?: number;
  /** what it hangs on, as `hung` gave it back: it swings along, and a knock on that shakes some of them off */ hangs?: number;
  /** goes when it does but can't be hit itself: a balloon's string */ tail?: (g: Kit) => void;
  /** the part of a machine it is, which has drawn it already */ on?: Part;
}
/** The colour there's most of in what was drawn, near enough. */
const mainly = (drawn: LooseThing["drawn"]) => { const b = [...drawn.values()].sort((p, q) => q.pos.length - p.pos.length)[0], c = [0, 0, 0], n = (b?.col.length ?? 0) / 3; for (let i = 0; i < n * 3; i++) c[i % 3]! += b!.col[i]! / n; return new THREE.Color(...(c as V3)).getHex(); };
/** How much bigger than it looks a thing is to a bullet, all round. Thin ones would be hopeless to hit otherwise. */
const EASY = 0.03;
/** Draws something that comes off when it's shot. What `draw` puts down is only looked at. */
export function loose(k: Kit, kind: LooseKind | keyof typeof LOOSE, draw: (g: Kit) => void = () => {}, { slope, prop, tail, size: [r, high] = [0.2, 0.4], front, hangs, on }: Loosely = {}) {
  const drawn: LooseThing["drawn"] = on?.drawn ?? new Map(); if (!on) seen(k, (g) => g.apart(drawn, () => draw(g), true));
  const down = slope && unit(slope.down), along = down && unit(cross([0, 1, 0], down)), axes: LooseThing["axes"] = down && along ? [along, unit(cross(down, along)), down] : [[1, 0, 0], [0, 1, 0], [0, 0, 1]], lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity];
  const reach = (x: number, y: number, z: number) => axes.forEach((a, i) => { const d = a[0] * x + a[1] * y + a[2] * z; lo[i] = Math.min(lo[i]!, d); hi[i] = Math.max(hi[i]!, d); });
  for (const { pos } of drawn.values()) for (let i = 0; i < pos.length; i += 3) reach(pos[i]!, pos[i + 1]!, pos[i + 2]!); if (prop) for (const e of [-1, 1]) reach(prop.pos[0] + e * r, prop.pos[1] + (e > 0 ? high : 0), prop.pos[2] + e * r); if (lo[0] > hi[0]) return; if (tail && !on) seen(k, (g) => g.apart(drawn, () => tail(g), true));
  const mid = lo.map((v, i) => (v + hi[i]!) / 2), at = [0, 1, 2].map((j) => axes.reduce((s, a, i) => s + a[j]! * mid[i]!, 0)) as V3;
  const sort: LooseKind = typeof kind === "string" ? LOOSE[kind] : kind, own = sort.bits?.some((b) => b.hex === undefined) ? mainly(drawn) : 0;
  // what topples is met where it stands, not out at its elbows, and goes over the rim of its foot
  let foot: number | undefined; if (sort.does === "topples") { const low = prop ? [[prop.pos[0] - r, 0, prop.pos[2] - r], [prop.pos[0] + r, 0, prop.pos[2] + r]] : [...drawn.values()].flatMap(({ pos }) => { const all: V3[] = []; for (let i = 0; i < pos.length; i += 3) if (pos[i + 1]! < lo[1] + 0.02) all.push([pos[i]!, pos[i + 1]!, pos[i + 2]!]); return all; }), span = [0, 2].map((j) => { const v = low.map((p) => p[j]!); return [Math.min(...v), Math.max(...v)] as const; }); foot = Math.max(...span.map(([a, b]) => (b - a) / 2)); for (const [j, [a, b]] of [[0, span[0]!], [2, span[1]!]] as const) { at[j] = (a + b) / 2; lo[j] = at[j]! - foot; hi[j] = at[j]! + foot; } }
  const out = front === undefined ? undefined : front - mid[2]!, half = lo.map((v, i) => (hi[i]! - v) / 2 + EASY) as V3;
  k.looseThings.push({ kind: own ? { ...sort, bits: sort.bits!.map((b) => ({ hex: own, ...b })) } : sort, at, axes, half, far: out === undefined ? (slope?.far ?? 0) : out + half[2], either: slope?.either, prop, foot, front: out, hangs, drawn: on ? new Map() : drawn, on });
}
/** Draws a tree with snow on it, standing at `p` and `h` high, that lets go of it when a round goes through or something goes off beside it. It's the same tree after, only green from there on down, so it costs nothing until then. `wide` is how far its lowest branches reach. */
export function laden(k: Kit, p: V3, h: number, wide: number, draw: () => void) {
  const count = () => sizes(k).get("leaves")?.[0] ?? 0, from = count(); draw(); const to = count(); if (to === from) return; const low = h * 0.1, high = h * 0.85, half: V3 = [wide * 0.6, (high - low) / 2, wide * 0.6];
  k.looseThings.push({ kind: LOOSE.laden, at: [p[0], p[1] + (low + high) / 2, p[2]], axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], half, far: 0, drawn: new Map(), leaves: [from, to] });
}
/** How long a stretch of old stone lets go of its dust at once, in metres. */
const JOINT = 5;
/** Lets dust and crumbs pour out of old stone for a while wherever it's shot, or paint out of a drum, or straw out of what's stuffed with it. Nothing is drawn: `lo` and `hi` are the corners of what's built already. */
export function crumbles(k: Kit, lo: V3, hi: V3, of: LooseKind | "mortar" | "straw" = "mortar") {
  const long = hi[0] - lo[0] > hi[2] - lo[2] ? 0 : 2, n = Math.max(1, Math.round((hi[long]! - lo[long]!) / JOINT)), half = lo.map((v, j) => (hi[j]! - v) / 2 / (j === long ? n : 1) + 0.015) as V3;
  for (let i = 0; i < n; i++) k.looseThings.push({ kind: typeof of === "string" ? LOOSE[of] : of, at: lo.map((v, j) => (j === long ? mix(v, hi[j]!, (i + 0.5) / n) : (v + hi[j]!) / 2)) as V3, axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], half, far: 0, drawn: new Map() });
}
/** Cloth that comes off at one corner. */
const TEARS: LooseKind = { does: "tears", dust: { n: 5, hex: 0xd8ccb8 }, off: ["cloth_rip", 1], land: ["cloth_flap", 0.8] };
/**
 * Lets cloth tear loose where it's hung up. Hit near one end of the edge it hangs from, it rips from there to the other end, drops, swings from the corner that's left and hangs there askew until the next round.
 * `corners` are the four that `draw` gives to `k.drape`: the two ends of that edge first. Whatever `draw` puts on the cloth, in `cloth` too, comes along. It stays part of the map's own cloth, so it costs nothing until it's hit.
 * `out` points away from the wall behind it, which it then never swings through. `only` is the one end that may come off, 0 or 1, where it would hang in front of a window or a doorway from the other.
 * Leave out cloth that somebody can stand behind: it wouldn't hide them any more.
 */
export function tears(k: Kit, corners: Sheet["corners"], draw: () => void, { out, only }: Pick<Sheet, "out" | "only"> = {}) {
  const count = () => sizes(k).get("cloth")?.[0] ?? 0, from = count(); draw(); const to = count(), b = k.batches.get("cloth"); if (to === from || !b || k.still) return;
  const [p, q, , d] = corners, less = (x: V3, y: V3): V3 => [x[0] - y[0], x[1] - y[1], x[2] - y[2]], edge = less(q, p), down = less(d, p), wide = Math.hypot(...edge), long = Math.hypot(...down), along = unit(edge), face = unit(cross(edge, down)), under = cross(face, along), /* anywhere along the top will do, since nobody can aim at a corner from fifty metres */ deep = Math.min(long * 0.45, Math.max(0.6, wide * 0.5));
  const hex = new THREE.Color(b.col[from * 3]!, b.col[from * 3 + 1]!, b.col[from * 3 + 2]!).getHex(), sign = under[0] * down[0] + under[1] * down[1] + under[2] * down[2] < 0 ? -1 : 1;
  k.looseThings.push({ kind: { ...TEARS, bits: [{ n: 4, size: 0.07, hex, cloth: true }] }, at: p.map((v, j) => v + edge[j]! / 2 + (under[j]! * sign * deep) / 2) as V3, axes: [along, under, face], half: [wide / 2 + EASY, deep / 2 + EASY, 0.05 + EASY], far: 0, drawn: new Map(), sheet: { corners, out, only, from, to } });
}
/** How far round a spot among the leaves a round may pass and still count as a hit on them. */
const CLUMP = 0.9;
/**
 * Draws a tree, a bush or a hedge that bursts into leaves where it's shot. They drift down and lie there until the next round. The ones it was drawn with all stay, so it hides just as much after as before.
 * `leaf` is how long one is in metres, `many` how many fly at a hit from a big gun, and `times` how often it can do it in a round.
 */
export function leafy(k: Kit, draw: () => void, { leaf = 0.16, many = 90, times = 8 }: { leaf?: number; many?: number; times?: number } = {}) {
  const count = () => sizes(k).get("leaves")?.[0] ?? 0, from = count(); draw(); const to = count(), b = k.batches.get("leaves"); if (to === from || !b) return;
  const clumps: V3[] = [], lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity], tint: V3 = [0, 0, 0];
  for (let v = from; v < to; v++) { const p: V3 = [b.pos[v * 3]!, b.pos[v * 3 + 1]!, b.pos[v * 3 + 2]!]; for (let j = 0; j < 3; j++) { lo[j] = Math.min(lo[j]!, p[j]!); hi[j] = Math.max(hi[j]!, p[j]!); tint[j]! += b.col[v * 3 + j]! / (to - from); } if (!clumps.some((c) => Math.hypot(c[0] - p[0], c[1] - p[1], c[2] - p[2]) < CLUMP)) clumps.push(p); }
  const thing: LooseThing = { kind: LOOSE.leafy, at: lo.map((v, i) => (v + hi[i]!) / 2) as V3, axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], half: lo.map((v, i) => (hi[i]! - v) / 2 + CLUMP) as V3, far: 0, drawn: new Map(), crown: { clumps, r: CLUMP, leaf, many, tint, spray: [Math.floor(b.uv[from * 2]! * 4), Math.floor(b.uv[from * 2 + 1]! * 4)] } };
  for (let i = 0; i < times; i++) k.looseThings.push({ ...thing });
}
/** The same for something the map has always had: `draw` puts it down as it did before, on the map's own dice, and feet and the bake go by it as they did. */
export function comesOff(k: Kit, kind: LooseKind | keyof typeof LOOSE, draw: () => void) { const was: LooseThing["drawn"] = new Map(); k.apart(was, draw); loose(k, kind, (g) => { for (const [s, b] of was) g.batches.set(s, b); }); }

const JUG: LooseKind = { ...LOOSE.pot, bits: [{ n: 14, size: 0.07, hex: 0xd8d0c0 }, { n: 8, size: 0.035, hex: 0xb8ae9c }], dust: { n: 5, hex: 0xd8d0c0 } };
/** The small models that stand about on tables and floors, how each goes when it's shot, and how big round and high it is. */
const WARES = {
  wicker_basket_01: [LOOSE.basket, 0.25, 0.18], brass_vase_03: [LOOSE.brass, 0.08, 0.36], jug_01: [JUG, 0.14, 0.3], antique_ceramic_vase_01: [JUG, 0.13, 0.44], watering_can_metal_01: [LOOSE.brass, 0.2, 0.2],
  garden_gnome: [{ ...LOOSE.pot, bits: [{ n: 8, size: 0.07, hex: 0xc02a20 }, { n: 10, size: 0.065, hex: 0x8a9a20 }, { n: 8, size: 0.05, hex: 0xe8e4e0 }, { n: 5, size: 0.05, hex: 0x3a5aa0 }], dust: { n: 7, hex: 0xe8dccc } }, 0.12, 0.6],
  rubber_duck_toy: [{ ...LOOSE.duck, flies: 2.2 }, 0.12, 0.28],
} as const satisfies Partial<Record<PropId, readonly [LooseKind, r: number, high: number]>>;
/** Puts down one of those models, for somebody to knock off or smash. */
export function ware(k: Kit, id: keyof typeof WARES, x: number, y: number, z: number, yaw = 0, scale = 1) { const [kind, r, high] = WARES[id]; k.prop(id, x, y, z, yaw, scale); loose(k, kind, undefined, { prop: k.props.at(-1)!, size: [r * scale, high * scale] }); }
