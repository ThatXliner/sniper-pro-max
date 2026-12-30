/** Falling water, for anywhere from a dam to a garden pond. */
import type { Kit } from "../kit";
import { batch, cross, hash, sub, unit, type V2, type V3 } from "./mesh";

const G = 9.8;
export interface Falls {
  /** which way it pours: 0 is +z, positive turns toward +x */ yaw?: number;
  /** metres of water running flat to the edge before it drops */ lip?: number;
  /** how fast it leaves the edge, in m/s. Faster lands farther out */ speed?: number;
  /** from 0, a trickle with gaps in it, to 1, a torrent */ flow?: number;
  /** spray and foam where it lands. On when the drop is over two metres */ splash?: boolean;
  /** picks its pattern. Without one the map's own dice do */ seed?: number;
}
/**
 * Water going over an edge `width` metres wide and dropping `height` metres. `at` is the middle of the edge, just above what the water runs over.
 * Only something to look at: bullets, people and the baked light all go through it, and it casts no shadow.
 */
export function falls(k: Kit, at: V3, width: number, height: number, o: Falls = {}) {
  const { yaw = 0, lip = 0, speed = 1.1, flow = 0.7, splash = height > 2 } = o, b = batch(k, "falls"), s = Math.sin(yaw), c = Math.cos(yaw), land = Math.sqrt((2 * height) / G);
  // across, up and out, turned to face the way it pours
  const turn = (a: number, u: number, f: number): V3 => [a * c + f * s, u, -a * s + f * c], quad = (corners: { p: V3; uv: V2; col: V3 }[], n: V3) => { const i = b.pos.length / 3; for (const q of corners) { const p = turn(...q.p); b.pos.push(at[0] + p[0], at[1] + p[1], at[2] + p[2]); b.nor.push(...turn(...n)); b.uv.push(...q.uv); b.col.push(...q.col); } b.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  // a second sheet behind the first gives a big one depth
  for (let layer = 0; layer < (height > 2 ? 2 : 1); layer++) {
    const out = speed * (1 - layer * 0.3), seed = o.seed === undefined ? k.rand(0, 60) : o.seed + layer * 23, w = width * (1 - layer * 0.06), rows = Math.max(3, Math.ceil(land / 0.12)), side: { f: number; u: number; t: number; down: number }[] = lip && !layer ? [{ f: -lip, u: 0, t: -lip / out, down: 0 }] : [];
    for (let i = 0; i <= rows; i++) { const t = (land * i) / rows; side.push({ f: out * t, u: -0.5 * G * t * t, t, down: (0.5 * G * t * t) / height }); }
    for (let i = 1; i < side.length; i++) {
      const p = side[i - 1]!, q = side[i]!, len = Math.hypot(q.f - p.f, q.u - p.u), corner = (e: typeof p, r: number) => ({ p: [(r - 0.5) * w, e.u, e.f] as V3, uv: [r * w, e.t + seed] as V2, col: [w, e.down, flow] as V3 });
      quad([corner(q, 0), corner(q, 1), corner(p, 1), corner(p, 0)], [0, (q.f - p.f) / len, (p.u - q.u) / len]);
    }
  }
  if (!splash) return;
  const foot = speed * land, tall = Math.min(3.4, 0.6 + height * 0.26), card = (a0: number, f0: number, a1: number, f1: number, h: number) => { const L = Math.hypot(a1 - a0, f1 - f0), P = (r: number, y: number) => ({ p: [a0 + (a1 - a0) * r, y * h - height, f0 + (f1 - f0) * r] as V3, uv: [r, y] as V2, col: [L, y, 2] as V3 }); quad([P(0, 0), P(1, 0), P(1, 1), P(0, 1)], [-(f1 - f0) / L, 0, (a1 - a0) / L]); };
  const half = width / 2 + tall * 0.4; for (const [f, h] of [[-0.35, 0.8], [0.25, 1], [0.9, 0.6]] as const) card(-half, foot + f * tall, half, foot + f * tall, tall * h);
  const n = Math.max(1, Math.round(width / 2)); for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n - 0.5) * width; card(a, foot + tall * 0.9, a, foot - tall * 0.7, tall * 0.9); }
  const F = (a: number, f: number) => ({ p: [a * (width / 2 + tall * 0.7), 0.02 - height, foot + 0.2 * tall + f * tall] as V3, uv: [a, f] as V2, col: [width, 1, 3] as V3 }); quad([F(-1, 1), F(1, 1), F(1, -1), F(-1, -1)], [0, 1, 0]);
}

/**
 * A thin stream out of a spout: clear, wobbling, breaking up lower down, with rings running out over the water it lands in. It leaves `from` along `out`, at that many m/s, and lands `drop` metres lower. `r` is how thick it is, from its middle.
 * Only something to look at, like `falls`. About 130 triangles.
 */
export function stream(k: Kit, from: V3, out: V3, drop: number, r = 0.02, /** how far out the rings run, in metres. 0 for none */ rings = 0.45) {
  const b = batch(k, "falls"), seg = 8, up = out[1], land = (up + Math.sqrt(up * up + 2 * G * drop)) / G, n = 7, seed = hash(from[0] * 7, from[2] * 7) * 40, side = unit(cross(Math.hypot(out[0], out[2]) > 1e-3 ? [out[0], 0, out[2]] : [1, 0, 0], [0, 1, 0]));
  const at = (t: number): V3 => [from[0] + out[0] * t, from[1] + up * t - (G * t * t) / 2, from[2] + out[2] * t], base = b.pos.length / 3;
  for (let i = 0; i <= n; i++) {
    const t = (land * i) / n, p = at(t), along = unit(sub(at(t + 0.01), at(t - 0.01))), f = cross(side, along), /* it gets thinner as it speeds up */ w = r * (1 - 0.3 * (i / n));
    for (let j = 0; j <= seg; j++) { const a = (j / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), N: V3 = [side[0] * c + f[0] * s, side[1] * c + f[1] * s, side[2] * c + f[2] * s]; b.pos.push(p[0] + N[0] * w, p[1] + N[1] * w, p[2] + N[2] * w); b.nor.push(...N); b.uv.push(j / seg, t + seed); b.col.push(w, i / n, 4); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const q = base + i * (seg + 1) + j, d = q + seg + 1; b.idx.push(q, d, q + 1, q + 1, d, d + 1); }
  if (rings) froth(k, at(land), rings, r);
}
/** Where something pours into still water, at `p`: rings that run `far` metres out, and froth as far as about three times `r`. 2 triangles. */
export function froth(k: Kit, p: V3, far: number, r: number) { const b = batch(k, "falls"), i = b.pos.length / 3; for (const [u, v] of [[-1, 1], [1, 1], [1, -1], [-1, -1]] as const) { b.pos.push(p[0] + u * far, p[1] + 0.008, p[2] + v * far); b.nor.push(0, 1, 0); b.uv.push(u, v); b.col.push(far, r, 5); } b.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); }
