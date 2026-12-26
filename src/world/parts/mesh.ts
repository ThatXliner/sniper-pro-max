/** What the outdoor parts are drawn with: bent sheets, tapering limbs, leaf cards, and the noise that roughens them. */
import type { Batch, Kit } from "../kit";
import { SURFACE_IDS, hexLinear, surfaceAlbedo, surfaceOf, type SurfaceId } from "../surfaces";
import { within } from "./hand";

export type V3 = [number, number, number];
export type V2 = [number, number];

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const hash = (i: number, j: number) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
/** Smooth noise from 0 to 1. One hump is about a unit across. */
export const noise = (x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };

export const add = (a: V3, b: V3, s = 1): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** Two directions square to `d` and to each other, the first of them level. */
export const frame = (d: V3): [V3, V3] => { const e = Math.abs(d[1]) > 0.98 ? ([1, 0, 0] as V3) : unit(cross([0, 1, 0], d)); return [e, unit(cross(d, e))]; };
export const rgb = (hex: number, f = 1): V3 => { const c = hexLinear(hex); return [c[0] * f, c[1] * f, c[2] * f]; };

export const batch = (k: Kit, s: SurfaceId): Batch => { let b = k.batches.get(s); if (!b) k.batches.set(s, (b = { pos: [], nor: [], uv: [], col: [], idx: [] })); return b; };
/** One triangle for bullets, feet and the bake. */
export function solidTri(k: Kit, s: SurfaceId, a: V3, b: V3, c: V3, tint: V3, solid: boolean, albedo = surfaceAlbedo(s)) { k.soup.pos.push(...a, ...b, ...c); k.soup.surface.push(SURFACE_IDS.indexOf(s)); k.soup.albedo.push(albedo[0] * tint[0], albedo[1] * tint[1], albedo[2] * tint[2]); k.soup.solid.push(solid ? 1 : 0); }

interface Skin { tint?: number | ((i: number, j: number) => V3); solid?: boolean; /** false leaves it out of the bake and of the way */ soup?: boolean; /** the last column joins the first */ closed?: boolean; /** faces that meet at a sharper angle than this keep a hard edge. A cosine */ crease?: number; flip?: boolean; /** each face keeps one colour, so a painted line has an edge */ sharp?: boolean; uv?: (i: number, j: number) => V2; skip?: (i: number, j: number) => boolean }
/** A bent sheet through a grid of points. Seen from the side where the first index runs right and the second runs up. */
export function skin(k: Kit, s: SurfaceId, P: V3[][], o: Skin = {}) {
  const n = P.length, m = P[0]!.length, U = o.closed ? n : n - 1, V = m - 1, b = batch(k, s), tile = surfaceOf(s).tile, solid = o.solid ?? true, crease = o.crease ?? 0.5, flat = typeof o.tint === "function" ? null : rgb(o.tint ?? 0xffffff), tint = (i: number, j: number) => flat ?? (o.tint as (i: number, j: number) => V3)(i % n, j);
  const at = (i: number, j: number) => P[i % n]![j]!, N: V3[][] = [];
  for (let i = 0; i < U; i++) { N.push([]); for (let j = 0; j < V; j++) { const c = cross(sub(at(i + 1, j + 1), at(i, j)), sub(at(i, j + 1), at(i + 1, j))), l = Math.hypot(...c); N[i]!.push(l < 1e-9 ? [0, 0, 0] : [c[0] / l, c[1] / l, c[2] / l]); } }
  const lu = [0], lv = [0], mid = Math.floor(m / 2), half = Math.floor(n / 2); for (let i = 1; i <= U; i++) lu.push(lu[i - 1]! + Math.max(...[0, mid, m - 1].map((j) => Math.hypot(...sub(at(i, j), at(i - 1, j)))))); for (let j = 1; j < m; j++) lv.push(lv[j - 1]! + Math.max(Math.hypot(...sub(at(0, j), at(0, j - 1))), Math.hypot(...sub(at(half, j), at(half, j - 1)))));
  const uv = o.uv ?? ((i: number, j: number): V2 => [lu[i]!, lv[j]!]), sg = o.flip ? -1 : 1;
  for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) {
    if (o.skip?.(i, j)) continue;
    const f = N[i]![j]!, base = b.pos.length / 3, q: [number, number][] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
    for (const [a, c] of q) {
      let v: V3 = [0, 0, 0];
      for (const [da, dc] of [[-1, -1], [0, -1], [-1, 0], [0, 0]] as const) { let x = a + da; const y = c + dc; if (o.closed) x = (x + U) % U; const g = N[x]?.[y]; if (g && dot(g, f) > crease) v = add(v, g); }
      v = unit(v); if (!v[0] && !v[1] && !v[2]) v = f; b.pos.push(...at(a, c)); b.nor.push(v[0] * sg, v[1] * sg, v[2] * sg); b.col.push(...(o.sharp ? tint(i, j) : tint(a, c))); const t = uv(a, c); b.uv.push(t[0] / tile, t[1] / tile);
    }
    const four = q.map(([a, c]) => at(a, c)) as [V3, V3, V3, V3], tris: [number, number, number][] = o.flip ? [[0, 2, 1], [0, 3, 2]] : [[0, 1, 2], [0, 2, 3]];
    for (const [a, c, d] of tris) { if (Math.hypot(...cross(sub(four[c]!, four[a]!), sub(four[d]!, four[a]!))) < 1e-7) continue; const g = cross(sub(four[c]!, four[a]!), sub(four[d]!, four[a]!)), agrees = [[a, c, d], [c, d, a], [d, a, c]].find(([v]) => dot(g, [b.nor[(base + v!) * 3]!, b.nor[(base + v!) * 3 + 1]!, b.nor[(base + v!) * 3 + 2]!]) > 0);
      if (agrees) b.idx.push(...agrees.map((v) => base + v));
      else { const u = unit(g), e = b.pos.length / 3; for (const v of [a, c, d]) { b.pos.push(...four[v]!); b.nor.push(...u); b.col.push(...b.col.slice((base + v) * 3, (base + v) * 3 + 3)); b.uv.push(b.uv[(base + v) * 2]!, b.uv[(base + v) * 2 + 1]!); } b.idx.push(e, e + 1, e + 2); }
      if (o.soup !== false) solidTri(k, s, four[a]!, four[c]!, four[d]!, tint(i, j), solid); }
  }
}
/** Rings joined into a hull, first to last, with the ends closed over. Each ring runs counter-clockwise seen from the far end. */
export function loft(k: Kit, s: SurfaceId, rings: V3[][], o: Skin & { ends?: boolean } = {}) {
  const n = rings[0]!.length, P = Array.from({ length: n }, (_, i) => rings.map((r) => r[i]!)); skin(k, s, P, { closed: true, ...o });
  if (o.ends === false) return; const mid = (r: V3[]): V3 => { let c: V3 = [0, 0, 0]; for (const p of r) c = add(c, p, 1 / n); return c; }, a = rings[0]!, z = rings[rings.length - 1]!, ma = mid(a), mz = mid(z);
  skin(k, s, a.map((p) => [ma, p]), { ...o, closed: true, crease: 0.9, uv: undefined, skip: undefined }); skin(k, s, z.map((p) => [p, mz]), { ...o, closed: true, crease: 0.9, uv: undefined, skip: undefined });
}
/** A tapering limb through some points. */
export function limb(k: Kit, s: SurfaceId, pts: V3[], r: (t: number) => number, seg: number, o: Skin & { cap?: boolean } = {}) {
  const n = pts.length, rings = pts.map((p, i) => { const d = unit(sub(pts[Math.min(n - 1, i + 1)]!, pts[Math.max(0, i - 1)]!)); let [e, f] = frame(d); if (Math.abs(d[1]) > 0.7) { e = unit(sub([1, 0, 0], [d[0] * d[0], d[1] * d[0], d[2] * d[0]])); f = unit(cross(d, e)); } const q = r(i / (n - 1)); return Array.from({ length: seg }, (_, j): V3 => { const a = (j / seg) * Math.PI * 2; return add(add(p, e, Math.cos(a) * q), f, Math.sin(a) * q); }); });
  loft(k, s, rings, { ends: o.cap ?? false, ...o });
}
/** A rounded rectangle across a hull: half width, bottom, top and corner radius at `z` along it. */
export function hoop(z: number, w: number, y0: number, y1: number, r: number, per = 3, tuck = 0): V3[] {
  const out: V3[] = [], q = Math.min(r, w * 0.98, (y1 - y0) * 0.49); for (const [cx, cy, a0, u] of [[w - q, y1 - q, 0, 1], [-w + q, y1 - q, 1, 1], [-w + q, y0 + q, 2, 0], [w - q, y0 + q, 3, 0]] as const) for (let i = 0; i <= per; i++) { const a = (a0 + i / per) * (Math.PI / 2), x = cx + Math.cos(a) * q; out.push([x * (1 - tuck * (u ? 1 : 0)), cy + Math.sin(a) * q, z]); } return out;
}

// ---------------------------------------------------------------- leaves

/** The sprays on the leaf sheet, from `tools/leaves.ts`. */
export const LEAF = { pine: 0, fir: 1, snow: 2, broad: 3, birch: 4, olive: 5, palm: 6, fern: 7, jungle: 8, big: 9, grass: 10, straw: 11, reed: 12, ivy: 13, flower: 14, wheat: 15 } as const;
export type Leaf = keyof typeof LEAF;
const GLOW: Record<Leaf, V3> = { pine: [0.09, 0.09, 0.05], fir: [0.07, 0.09, 0.04], snow: [0.5, 0.52, 0.55], broad: [0.08, 0.13, 0.03], birch: [0.14, 0.18, 0.04], olive: [0.12, 0.12, 0.07], palm: [0.13, 0.19, 0.05], fern: [0.08, 0.12, 0.03], jungle: [0.06, 0.11, 0.03], big: [0.08, 0.13, 0.05], grass: [0.12, 0.18, 0.05], straw: [0.35, 0.27, 0.12], reed: [0.18, 0.2, 0.07], ivy: [0.08, 0.12, 0.04], flower: [0.2, 0.18, 0.06], wheat: [0.45, 0.32, 0.12] };
interface Card { cell: Leaf; /** where the stem comes in, and the way it goes */ at: V3; dir: V3; /** which way the width runs. It needn't be square to `dir` */ side: V3; long: number; wide: number; /** how far each half folds down along the stem, in radians */ fold?: number; /** how far the tip hangs below straight, in metres, over this many lengths of card */ droop?: number; parts?: number; /** what the leaves are gathered round, which they face away from */ round?: V3; up?: number; tint?: V3; /** how dark it is at the stem */ deep?: number; /** 0 to 1: how much of the light it stops in the bake */ block?: number }
/** A spray of leaves: two triangles flat, or a bent and folded one. Never in anybody's way. */
export function card(k: Kit, c: Card) {
  const b = batch(k, "leaves"), cell = LEAF[c.cell], cu = cell % 4, cv = 3 - Math.floor(cell / 4), pad = 0.008, U = (u: number) => (cu + pad + u * (1 - pad * 2)) / 4, W = (v: number) => (cv + pad + v * (1 - pad * 2)) / 4;
  const d = unit(c.dir), e = unit(c.side), n0 = unit(cross(e, d)), up = n0[1] < 0 ? -1 : 1, f = c.fold ?? 0, parts = c.parts ?? 1, cols = f ? [-1, 0, 1] : [-1, 1], tint = c.tint ?? [1, 1, 1], deep = c.deep ?? 0.62, base = b.pos.length / 3, P: V3[] = [];
  for (let j = 0; j <= parts; j++) for (const x of cols) { const t = j / parts, fall = x && f ? Math.sin(f) * c.wide * 0.5 : 0; let p = add(add(c.at, d, c.long * t), e, x * c.wide * 0.5 * (f ? Math.cos(f) : 1)); p = add(p, n0, -up * fall); p[1] -= (c.droop ?? 0) * t * t; P.push(p); }
  for (const [i, p] of P.entries()) {
    const t = Math.floor(i / cols.length) / parts, x = cols[i % cols.length]!, own: V3 = [n0[0] * up, n0[1] * up, n0[2] * up], out = c.round ? unit(sub(p, c.round)) : own, n = unit(add(add(out, own, 0.25), [0, c.up ?? 0.45, 0])), g = mix(deep, 1.08, t);
    b.pos.push(...p); b.nor.push(...n); b.uv.push(U((x + 1) / 2), W(t)); b.col.push(tint[0] * g, tint[1] * g, tint[2] * g);
  }
  const w = cols.length; for (let j = 0; j < parts; j++) for (let i = 0; i < w - 1; i++) { const q = base + j * w + i; for (const [l, r, s] of [[q, q + 1, q + w + 1], [q, q + w + 1, q + w]] as const) { const A = P[l - base]!, B = P[r - base]!, C = P[s - base]!, g = cross(sub(B, A), sub(C, A)), nl: V3 = [b.nor[l * 3]!, b.nor[l * 3 + 1]!, b.nor[l * 3 + 2]!]; if (dot(g, nl) < 0) b.idx.push(l, s, r); else b.idx.push(l, r, s); } }
  if (c.block && k.rand() < c.block) { const l = P.length, q: [V3, V3, V3, V3] = [P[0]!, P[w - 1]!, P[l - 1]!, P[l - w]!]; solidTri(k, "leaves", q[0], q[1], q[2], tint, false, GLOW[c.cell]); solidTri(k, "leaves", q[0], q[2], q[3], tint, false, GLOW[c.cell]); }
}

/** Slivers nobody can hit add nothing to the bake but time, so whatever was built since triangle `q0` loses them. */
function sweep(k: Kit, q0: number) {
  const S = k.soup, keep: number[] = []; for (let i = q0; i < S.solid.length; i++) { const c = i * 9, u = [3, 4, 5].map((j) => S.pos[c + j]! - S.pos[c + j - 3]!) as V3, v = [6, 7, 8].map((j) => S.pos[c + j]! - S.pos[c + j - 6]!) as V3; if (S.solid[i] || Math.hypot(...cross(u, v)) > 0.07) keep.push(i); }
  if (keep.length < S.solid.length - q0) { const pos = keep.flatMap((i) => S.pos.slice(i * 9, i * 9 + 9)), al = keep.flatMap((i) => S.albedo.slice(i * 3, i * 3 + 3)), su = keep.map((i) => S.surface[i]!), so = keep.map((i) => S.solid[i]!); S.pos.length = q0 * 9; S.albedo.length = q0 * 3; S.surface.length = S.solid.length = q0; for (const v of pos) S.pos.push(v); for (const v of al) S.albedo.push(v); for (const v of su) S.surface.push(v); for (const v of so) S.solid.push(v); }
}
/** Builds, then sweeps up after itself. */
export const tidy = (k: Kit, make: () => void) => { const q0 = k.soup.solid.length; make(); sweep(k, q0); };
/** Builds something round 0,0,0 facing +z, then sets the whole of it down at `p`, turned. Tip it with `pitch` and `roll`. What it builds must not move anything built before. */
export function placed(k: Kit, p: V3, yaw: number, make: () => void, o: { pitch?: number; roll?: number; scale?: number } = {}) {
  const [cy, sy, cp, sp, cr, sr, g] = [Math.cos(yaw), Math.sin(yaw), Math.cos(o.pitch ?? 0), Math.sin(o.pitch ?? 0), Math.cos(o.roll ?? 0), Math.sin(o.roll ?? 0), o.scale ?? 1];
  const turn = (x: number, y: number, z: number): V3 => { const x1 = cr * x - sr * y, y1 = sr * x + cr * y, y2 = cp * y1 - sp * z, z2 = sp * y1 + cp * z; return [cy * x1 + sy * z2, y2, -sy * x1 + cy * z2]; }, put = (x: number, y: number, z: number) => add(p, turn(x, y, z), g);
  const was = new Map([...k.batches].map(([s, b]) => [s, b.pos.length])), n0 = k.soup.pos.length, q0 = k.soup.solid.length, l0 = k.lamps.length, p0 = k.props.length, d0 = k.batches, e0 = k.bells.length; within((q) => put(...q), make); if (k.batches !== d0) throw new Error("a part left the kit's lists swapped");
  const move = (a: number[], from: number, f: (x: number, y: number, z: number) => V3) => { for (let i = from; i < a.length; i += 3) { const q = f(a[i]!, a[i + 1]!, a[i + 2]!); a[i] = q[0]; a[i + 1] = q[1]; a[i + 2] = q[2]; } };
  sweep(k, q0);
  for (const [s, b] of k.batches) { const from = was.get(s) ?? 0; move(b.pos, from, put); move(b.nor, from, turn); } move(k.soup.pos, n0, put); for (const l of k.lamps.slice(l0)) l.pos = put(...l.pos); for (const q of k.props.slice(p0)) { q.pos = put(...q.pos); q.yaw += yaw; q.scale *= g; } k.carry(e0, (q) => put(...q), (q) => turn(...q), { scale: g });
}
/** A square stick between two points, twelve triangles. */
export function stick(k: Kit, s: SurfaceId, a: V3, b: V3, w: number, h: number, tint = 0xffffff, solid = false) { const d = sub(b, a), L = Math.hypot(...d); k.box(s, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - h / 2, (a[2] + b[2]) / 2, w, h, L, { yaw: Math.atan2(d[0], d[2]), pitch: -Math.asin(d[1] / L), tint, solid, bevel: 0 }); }
/** A small ball, 48 triangles, for show. */
export function ball(k: Kit, s: SurfaceId, p: V3, r: number, tint = 0xffffff) { skin(k, s, Array.from({ length: 8 }, (_, i) => [-90, -30, 30, 90].map((e): V3 => { const a = (-i / 8) * Math.PI * 2, c = Math.cos((e * Math.PI) / 180); return [p[0] + Math.cos(a) * c * r, p[1] + Math.sin((e * Math.PI) / 180) * r, p[2] + Math.sin(a) * c * r]; })), { closed: true, solid: false, soup: false, crease: -0.5, tint }); }
