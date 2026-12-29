import { surfaceOf, type SurfaceId } from "./surfaces";
import type { V3 } from "./parts/forms";

type Numbers = ArrayLike<number>;
interface Drawn { pos: Numbers; col: Numbers; idx: Numbers; fade?: Numbers }
/** One thing that gives light, as far as the eye can tell: a tube, a bulb, a letter of neon, a screen, a window with somebody home. A hit puts it out. What it lights up is baked, and stays. */
export interface Light {
  /** its middle, and how far it reaches from there */ at: V3; r: number; /** what moves and takes it along, by its place in the kit's `hung`, or -1 */ on: number;
  /** it's a window, so its glass falls out, and nobody can see a light behind it */ pane: boolean;
  /** its corners, by surface */ corners: { surf: SurfaceId; list: number[] }[];
}

/** Longer than this it's a whole ceiling or the sky, and no one shot puts that out. */
const LONGEST = 14, /** a window's panes go out together, and no more of a wall than this */ WINDOW = 4, /** how high glass has to be before it's a window, and not a screen */ HIGH = 0.8;
/** What's nearer than this is one light: the strokes of a letter, a tube and its cap. Panes have bars between them, and two windows side by side have a hand's breadth of wall. */
const GAP = 0.03, BAR = 0.095, /** and all of one hanging lamp goes together */ LAMP = 0.3;
const WINDOWS: SurfaceId[] = ["winWarm", "winDim", "winBlue"];

/** Whether a corner has light of its own that can go. Fires and hot iron have been marked, see `aglow`. */
function glows(id: SurfaceId): ((b: Drawn, v: number) => boolean) | null {
  const s = surfaceOf(id); if (s.emissive !== undefined) return (b, v) => b.col[v * 3]! >= 0;
  if (id === "lens") return (b, v) => { const kind = Math.floor(b.col[v * 3 + 2]!); return kind !== 0 && kind !== 2; };
  return s.bound ? (b, v) => (b.fade?.[v] ?? 1) > 1.001 : null;
}

/** Every light on a map, found by what glows and what touches what, so nobody who draws a lamp has to say so. */
export function lightsOf(batches: ReadonlyMap<SurfaceId, Drawn>, pieces: readonly ReadonlyMap<SurfaceId, Drawn>[]): Light[] {
  interface Bit { on: number; win: boolean; lo: number[]; hi: number[]; by: Map<SurfaceId, number[]>; into: Bit | null }
  const bits: Bit[] = [], air: { at: V3; on: number; list: number[] }[] = [];
  const scan = (all: ReadonlyMap<SurfaceId, Drawn>, on: number) => {
    for (const [id, b] of all) {
      if (id === "lampAir") { for (let i = 0; i < b.idx.length; i += 6) { const v = b.idx[i]!; air.push({ at: [b.pos[v * 3]!, b.pos[v * 3 + 1]!, b.pos[v * 3 + 2]!], on, list: [v, v + 1, v + 2, v + 3] }); } continue; }
      const lit = glows(id); if (!lit) continue; const up = new Map<number, number>(), spots = new Map<number, number>(), root = (v: number) => { let r = v; while (up.get(r)! !== r) r = up.get(r)!; while (up.get(v)! !== r) { const n = up.get(v)!; up.set(v, r); v = n; } return r; };
      const add = (v: number) => { if (up.has(v)) return; up.set(v, v); const c = (k: number) => Math.round(b.pos[v * 3 + k]! * 250) & 0x1ffff, key = (c(0) * 0x20000 + c(1)) * 0x20000 + c(2), was = spots.get(key); if (was === undefined) spots.set(key, v); else up.set(root(v), root(was)); };
      for (let i = 0; i < b.idx.length; i += 3) { const x = b.idx[i]!, y = b.idx[i + 1]!, z = b.idx[i + 2]!; if (!lit(b, x)) continue; add(x); add(y); add(z); up.set(root(y), root(x)); up.set(root(z), root(x)); }
      const made = new Map<number, Bit>(); for (const v of up.keys()) {
        const r = root(v); let q = made.get(r); if (!q) { made.set(r, (q = { on, win: WINDOWS.includes(id), lo: [Infinity, Infinity, Infinity], hi: [-Infinity, -Infinity, -Infinity], by: new Map([[id, []]]), into: null })); bits.push(q); }
        q.by.get(id)!.push(v); for (let k = 0; k < 3; k++) { const p = b.pos[v * 3 + k]!; q.lo[k] = Math.min(q.lo[k]!, p); q.hi[k] = Math.max(q.hi[k]!, p); }
      }
    }
  };
  scan(batches, -1); pieces.forEach(scan);
  const top = (q: Bit) => { while (q.into) q = q.into; return q; }, long = (lo: number[], hi: number[]) => Math.max(hi[0]! - lo[0]!, hi[1]! - lo[1]!, hi[2]! - lo[2]!);
  // swept along x, so each only looks at the few beside it
  bits.sort((a, b) => a.lo[0]! - b.lo[0]!); let near: Bit[] = [];
  for (const q of bits) {
    const x = q.lo[0]!; near = near.filter((o) => o.hi[0]! + LAMP >= x);
    for (const o of near) {
      const a = top(o), b = top(q); if (a === b || o.on !== q.on) continue; const both = o.win && q.win, gap = q.on >= 0 ? LAMP : both ? BAR : GAP; if ([0, 1, 2].some((k) => o.lo[k]! > q.hi[k]! + gap || q.lo[k]! > o.hi[k]! + gap)) continue;
      const lo = a.lo.map((v, k) => Math.min(v, b.lo[k]!)), hi = a.hi.map((v, k) => Math.max(v, b.hi[k]!)); if (long(lo, hi) > (both ? WINDOW : LONGEST)) continue;
      b.into = a; a.lo = lo; a.hi = hi; for (const [s, l] of b.by) { const to = a.by.get(s); if (to) for (const v of l) to.push(v); else a.by.set(s, l); }
    }
    near.push(q);
  }
  const out = bits.filter((q) => !q.into && long(q.lo, q.hi) <= LONGEST).map((q): Light => ({ at: [0, 1, 2].map((k) => (q.lo[k]! + q.hi[k]!) / 2) as V3, r: Math.hypot(...q.lo.map((v, k) => q.hi[k]! - v)) / 2, on: q.on, pane: q.on < 0 && q.hi[1]! - q.lo[1]! > HIGH && WINDOWS.some((s) => q.by.has(s)), corners: [...q.by].map(([surf, list]) => ({ surf, list })) }));
  // the glow and the moths go with the lamp they're round
  for (const { at, on, list } of air) { let best: Light | null = null, d = 0.5; for (const l of out) { const far = l.on === on ? Math.hypot(l.at[0] - at[0], l.at[1] - at[1], l.at[2] - at[2]) : d; if (far < d) { d = far; best = l; } } const has = best?.corners.find((c) => c.surf === "lampAir"); if (has) has.list.push(...list); else best?.corners.push({ surf: "lampAir", list }); }
  return out;
}
