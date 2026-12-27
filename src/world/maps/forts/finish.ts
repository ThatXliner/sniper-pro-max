/**
 * What's gone over once the walls stand: which way the wood runs, shutters that clear the timbers, dirt where dirt gathers, and the faces nobody can see. It only touches what's drawn, so feet, bullets, the bake and the bots know nothing of it.
 * Everything here finds its faces by their shape. A part draws a flat face as four corners of its own and two triangles, and leaves it at that.
 */
import { linear, Turned, type Batch, type Kit } from "../../kit";
import { sizes } from "../../parts/hand";
import { clamp, hash, mix, smooth, type V3 } from "../../parts/mesh";
import type { SurfaceId } from "../../surfaces";

type Mark = ReturnType<typeof sizes>;
export type Box = { x0: number; x1: number; z0: number; z1: number };
/** Calls `f` with the first corner of every plain four-sided face from triangle end `i0` on, and where its triangles are listed. */
function faces(b: Batch, i0: number, f: (v: number, i: number) => void) {
  const { idx } = b, n = idx.length; for (let i = i0; i + 5 < n;) { const v = idx[i]!; if (idx[i + 1] === v + 1 && idx[i + 2] === v + 2 && idx[i + 3] === v && idx[i + 4] === v + 2 && idx[i + 5] === v + 3) { f(v, i); i += 6; } else i += 3; }
}
/** Math.hypot takes many times as long as this, and these run for every face in the map. */
const far = (p: number[], a: number, b: number) => { const x = p[a * 3]! - p[b * 3]!, y = p[a * 3 + 1]! - p[b * 3 + 1]!, z = p[a * 3 + 2]! - p[b * 3 + 2]!; return Math.sqrt(x * x + y * y + z * z); };
const long3 = (a: V3, b: V3) => { const x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return Math.sqrt(x * x + y * y + z * z); };
/** Takes out the faces that were struck off by pointing all their triangles at one corner. Their corners stay behind: nothing draws them, and closing the gaps takes longer than sending them. */
function sweep(b: Batch, i0: number) { const { idx } = b; let w = i0; for (let i = i0; i < idx.length; i += 3) if (idx[i] !== idx[i + 1]) { idx[w] = idx[i]!; idx[w + 1] = idx[i + 1]!; idx[w + 2] = idx[i + 2]!; w += 3; } idx.length = w; }
const strike = (b: Batch, i: number) => { for (let j = 1; j < 6; j++) b.idx[i + j] = b.idx[i]!; };

// ---------------------------------------------------------------- wood

/** The scans are of nine boards side by side. Dark ones stand up and light ones lie down. */
const FIRST = { wood: 0.114, woodLight: 0.05 }, STEP = 0.1112;
/** Turns the boards to run the long way of whatever is cut from them, and gives anything no wider than a board one board, so no joint crosses a beam or runs down the middle of it. */
export function grain(k: Kit) {
  for (const s of ["wood", "woodLight"] as const) {
    const b = k.batches.get(s); if (!b) continue; const { pos, uv } = b, long = s === "wood" ? 1 : 0, wide = 1 - long;
    faces(b, 0, (v) => {
      const e = far(pos, v, v + 1), f = far(pos, v + 1, v + 2), thin = Math.min(e, f); if (thin > 1.1 || Math.max(e, f) > 60) return;
      const c = v * 2, d = e > f ? c : c + 2, runs = Math.abs(uv[d + 2]! - uv[d]!) > Math.abs(uv[d + 3]! - uv[d + 1]!) ? 0 : 1;
      if (runs !== long && Math.max(e, f) > thin * 1.15) for (let i = c; i < c + 8; i += 2) { const u = uv[i]!; uv[i] = uv[i + 1]!; uv[i + 1] = u; }
      if (thin > 0.32) return; let lo = Infinity, hi = -Infinity; for (let i = c + wide; i < c + 8; i += 2) { const u = uv[i]!; if (u < lo) lo = u; if (u > hi) hi = u; }
      const mid = (lo + hi) / 2, board = FIRST[s] + STEP * Math.round((mid - FIRST[s]) / STEP), g = Math.min(1, 0.084 / (hi - lo + 1e-6)); for (let i = c + wide; i < c + 8; i += 2) uv[i] = board + (uv[i]! - mid) * g;
    });
  }
}

// ---------------------------------------------------------------- what nobody sees

/** Louvres run into the stiles beside them and glazing bars into their frames, so neither has an end to show. That's two faces in five of every shutter in town. */
export function hidden(k: Kit) {
  const b = k.batches.get("enamel"); if (!b) return; const { pos, nor, idx } = b, n = idx.length, cm = (v: number) => Math.round(v * 100); let w = 0;
  // both sides of a face, short one first, in centimetres
  const buried = (v: number) => {
    const e = cm(far(pos, v, v + 1)); if (e > 8) return false; const f = cm(far(pos, v + 1, v + 2)); if (f > 8) return false; const p = Math.min(e, f), q = Math.max(e, f);
    return (p === 7 && q === 8) || (p === 6 && q === 7) || (p === 3 && q === 5) || (((p === 2 && q === 6) || (p === 3 && q === 6)) && Math.abs(nor[v * 3 + 1]!) <= 0.7);
  };
  for (let i = 0; i < n;) {
    const v = idx[i]!, face = i + 5 < n && idx[i + 1] === v + 1 && idx[i + 2] === v + 2 && idx[i + 3] === v && idx[i + 4] === v + 2 && idx[i + 5] === v + 3, e = i + (face ? 6 : 3); if (face && buried(v)) { i = e; continue; }
    if (w === i) w = i = e; else while (i < e) idx[w++] = idx[i++]!;
  }
  idx.length = w;
}
/** The corners of a box's faces the way the kit walks round them, so what stops feet and bullets comes out the same number for number. */
const SIDES = [[5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4], [4, 5, 7, 6], [1, 0, 2, 3]] as const;
let plain = false;
/** Builds without drawing what's about to be thrown away: when a part puts in a plain box for feet and bullets and shows something better, the box is only ever a shape. That pays for the time everything in here takes. */
export function quick(k: Kit, make: () => void) {
  const drawn = k.batches, full = k.box, sheet = k.poly, cloth = k.drape; plain = false;
  k.box = (s, x, y, z, w, h, d, o = {}) => {
    if (k.batches === drawn) return full.call(k, s, x, y, z, w, h, d, plain ? { ...o, bevel: 0 } : o);
    const R = new Turned(o.yaw, o.pitch, o.roll), hx = w / 2, hy = h / 2, hz = d / 2, cy = y + hy, c = linear(o.tint ?? 0xffffff), hard = o.solid ?? true, P: V3[] = [];
    for (let i = 0; i < 8; i++) { const a = i & 1 ? hx : -hx, b = i & 2 ? hy : -hy, e = i & 4 ? hz : -hz; P.push([x + R.x(a, b, e), cy + R.y(a, b, e), z + R.z(a, b, e)]); }
    for (const q of SIDES) { k.tri(s, P[q[0]]!, P[q[1]]!, P[q[2]]!, c, hard); k.tri(s, P[q[0]]!, P[q[2]]!, P[q[3]]!, c, hard); }
  };
  k.poly = (s, pts, n, uv, tint = 0xffffff, solid = true, soup = true) => { if (k.batches === drawn) return sheet.call(k, s, pts, n, uv, tint, solid, soup); if (!soup) return; const c = linear(tint); for (let i = 1; i < pts.length - 1; i++) k.tri(s, pts[0]!, pts[i]!, pts[i + 1]!, c, solid); };
  // every cloth in the forts is hung afresh, so none of the kit's own gets as far as the picture
  k.drape = (...a) => { const was = k.batches; k.batches = new Map(); try { cloth.apply(k, a); } finally { k.batches = was; } };
  try { make(); } finally { for (const f of ["box", "poly", "drape"] as const) delete (k as Partial<Kit>)[f]; plain = false; }
}
/** Leaves the cut edges off houses that stand behind the garden wall. Nobody gets near enough to see a chamfer 15 mm wide, and it's three quarters of a cornerstone. */
export function distant(make: () => void) { plain = true; try { make(); } finally { plain = false; } }

// ---------------------------------------------------------------- one building at a time

/** Hangs the shutters clear of the timbers, turns the scraps in the window boxes into leaves and flowers, and lets the bulbs hang out of their shades. `b` is the building that was just put up. */
export function hang(k: Kit, was: Mark, b: Box) {
  const out = (x: number, z: number): V3 => (x < b.x0 - 0.005 ? [-1, 0, b.x0 - x] : x > b.x1 + 0.005 ? [1, 0, x - b.x1] : z < b.z0 - 0.005 ? [0, -1, b.z0 - z] : z > b.z1 + 0.005 ? [0, 1, z - b.z1] : [0, 0, 0]);
  const e = k.batches.get("enamel"), c = k.batches.get("cloth"), w = k.batches.get("lampWarm");
  if (e) for (let i = (was.get("enamel")?.[0] ?? 0) * 3, { pos } = e; i < pos.length; i += 3) {
    const x = pos[i]!, z = pos[i + 2]!; if (x < b.x0 - 0.005) { if (b.x0 - x > 0.01 && b.x0 - x < 0.12) pos[i] = x - 0.044; } else if (x > b.x1 + 0.005) { if (x - b.x1 > 0.01 && x - b.x1 < 0.12) pos[i] = x + 0.044; } else if (z < b.z0 - 0.005) { if (b.z0 - z > 0.01 && b.z0 - z < 0.12) pos[i + 2] = z - 0.044; } else if (z > b.z1 + 0.01 && z - b.z1 < 0.12) pos[i + 2] = z + 0.044;
  }
  if (w) for (let i = (was.get("lampWarm")?.[0] ?? 0) * 3 + 1; i < w.pos.length; i += 3) w.pos[i]! -= 0.03;
  if (c) faces(c, was.get("cloth")?.[1] ?? 0, (v) => {
    const { pos, nor, col, uv } = c, q = v * 3; if (Math.abs(nor[q + 1]! - 0.8) > 1e-6) return; const x = (pos[q]! + pos[q + 6]!) / 2, y = (pos[q + 1]! + pos[q + 7]!) / 2, z = (pos[q + 2]! + pos[q + 8]!) / 2, [ox, oz, d] = out(x, z); if (d < 0.02) return;
    const r = (n: number) => hash(Math.round(x * 211 + n * 17), Math.round(z * 197 + y * 89)), green = col[q + 1]! > col[q]! * 1.02 && col[q + 1]! > col[q + 2]! * 1.3, low = green && d > 0.3, side = (r(0) - 0.5) * 0.16, long = green ? mix(0.12, 0.2, r(1)) : 0.027, fat = green ? long * 0.17 : 0.027;
    // a leaf stands up out of the box and bends over the edge, and a flower looks out at you
    const root: V3 = green ? (low ? [x - ox * 0.025, y + 0.1, z - oz * 0.025] : [x - ox * 0.03, y - long * 0.45, z - oz * 0.03]) : [x, y - long, z], tip: V3 = green ? (low ? [x + ox * 0.05 - oz * side, y - long * 0.8, z + oz * 0.05 + ox * side] : [x + ox * 0.06 - oz * side, y + long * 0.55, z + oz * 0.06 + ox * side]) : [x + ox * 0.012, y + long, z + oz * 0.012];
    const m: V3 = [mix(root[0], tip[0], 0.5) + ox * (green ? 0.018 : 0), mix(root[1], tip[1], green ? 0.58 : 0.5), mix(root[2], tip[2], 0.5) + oz * (green ? 0.018 : 0)], P: V3[] = [root, [m[0] - oz * fat, m[1], m[2] + ox * fat], tip, [m[0] + oz * fat, m[1], m[2] - ox * fat]];
    for (let i = 0; i < 4; i++) { const g = green ? [0.4, 0.85, 1.2, 0.85][i]! : [0.6, 0.9, 1.15, 1][i]!; for (let j = 0; j < 3; j++) { pos[q + i * 3 + j] = P[i]![j]!; col[q + i * 3 + j]! *= g; } nor[q + i * 3] = ox * 0.75; nor[q + i * 3 + 1] = 0.66; nor[q + i * 3 + 2] = oz * 0.75; uv[(v + i) * 2]! *= 0.4; uv[(v + i) * 2 + 1]! *= 0.4; }
  });
}
/** Hoops that hug a barrel narrower at the top than at the foot. */
export function hoops(k: Kit, was: Mark, at: V3, r: number, high: number) {
  const b = k.batches.get("rubber"); if (!b) return; for (let i = (was.get("rubber")?.[0] ?? 0) * 3; i < b.pos.length; i += 3) { const x = b.pos[i]! - at[0], z = b.pos[i + 2]! - at[2], d = Math.sqrt(x * x + z * z); if (d < r * 0.9 || d > r + 0.04) continue; const f = (r * (1 - (0.04 * (b.pos[i + 1]! - at[1])) / high) + 0.012) / d; b.pos[i] = at[0] + x * f; b.pos[i + 2] = at[2] + z * f; }
}

// ---------------------------------------------------------------- dirt

export interface Weather { /** how far apart the new corners stand */ step: number; /** for walls: how far over the foot of the face, and under its top when it's below 0 */ cuts?: readonly number[]; /** only faces this side of it, in square metres */ from?: number; /** which faces */ only?: (n: V3, p: V3) => boolean; /** what to do to the colour there */ tint: (p: V3, n: V3) => V3 }
/** Cuts up the biggest faces of one surface so they can take dirt, and lays it on. The scan stays exactly where it was, so nothing shows but the dirt. */
export function weather(k: Kit, was: Mark, s: SurfaceId, o: Weather) {
  const b = k.batches.get(s); if (!b) return; const i0 = was.get(s)?.[1] ?? 0, { pos, nor, uv, col, idx } = b, least = o.from ?? 1.5, p: V3 = [0, 0, 0]; let cut = false;
  const list: number[] = []; faces(b, i0, (v, i) => list.push(v, i));
  for (let l = 0; l < list.length; l += 2) {
    const v = list[l]!, i = list[l + 1]!, q = v * 3; if (far(pos, v, v + 1) * far(pos, v + 1, v + 2) < least) continue; const n: V3 = [nor[q]!, nor[q + 1]!, nor[q + 2]!], at = (j: number): V3 => [pos[q + j * 3]!, pos[q + j * 3 + 1]!, pos[q + j * 3 + 2]!], A = at(0), B = at(1), D = at(3); if (o.only && !o.only(n, A)) continue;
    // the two edges from the first corner, the level one first
    const wall = Math.abs(n[1]) < 0.5, flip = wall && Math.abs(B[1] - A[1]) > 0.01, U = flip ? D : B, V = flip ? B : D, u3 = flip ? 3 : 1, w3 = flip ? 1 : 3, lu = long3(U, A), lv = long3(V, A), down = V[1] < A[1];
    const even = (L: number) => { const c = Math.max(1, Math.round(L / o.step)); const all: number[] = []; for (let j = 0; j <= c; j++) all.push(j / c); return all; }, us = even(lu); let vs = even(lv);
    if (wall && o.cuts) { const y = o.cuts.map((c) => (c < 0 ? lv + c : c)).filter((c) => c > 0.05 && c < lv - 0.05).sort((a, c) => a - c); vs = [0, ...y.map((c) => c / lv), 1]; if (down) vs = vs.map((t) => 1 - t).reverse(); }
    const base = pos.length / 3, r0 = col[q]!, g0 = col[q + 1]!, b0 = col[q + 2]!, W = us.length, a2 = v * 2, u2 = (v + u3) * 2, v2 = (v + w3) * 2, ta = uv[a2]!, tb = uv[a2 + 1]!, ua = uv[u2]! - ta, ub = uv[u2 + 1]! - tb, va = uv[v2]! - ta, vb = uv[v2 + 1]! - tb;
    const [ax, ay, az] = A, ux = U[0] - ax, uy = U[1] - ay, uz = U[2] - az, vx = V[0] - ax, vy = V[1] - ay, vz = V[2] - az;
    for (const f of vs) for (const e of us) { p[0] = ax + ux * e + vx * f; p[1] = ay + uy * e + vy * f; p[2] = az + uz * e + vz * f; const g = o.tint(p, n); pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); uv.push(ta + ua * e + va * f, tb + ub * e + vb * f); col.push(r0 * g[0], g0 * g[1], b0 * g[2]); }
    for (let j = 0; j + 1 < vs.length; j++) for (let m = 0; m + 1 < W; m++) { const a = base + j * W + m; if (flip) idx.push(a, a + W, a + W + 1, a, a + W + 1, a + 1); else idx.push(a, a + 1, a + W + 1, a, a + W + 1, a + W); }
    strike(b, i); cut = true;
  }
  if (cut) sweep(b, i0);
}
/** The noise the parts use, with its corners remembered: dirt asks for the same few thousand over and over. */
const SPAN = 256, known = new Float64Array(SPAN * SPAN).fill(-1);
const knot = (i: number, j: number) => { const a = i + 128, b = j + 128; if (a < 0 || b < 0 || a >= SPAN || b >= SPAN) return hash(i, j); const at = a * SPAN + b, v = known[at]!; return v < 0 ? (known[at] = hash(i, j)) : v; };
const noise = (x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), p = knot(i, j), q = knot(i, j + 1), top = p + (knot(i + 1, j) - p) * u; return top + (q + (knot(i + 1, j + 1) - q) * u - top) * v; };
/** Up to `much` of the way from clean to `to`, on top of what's in `c`. */
const soil = (c: V3, to: V3, much: number): V3 => { const t = clamp(much); if (t > 0) { c[0] *= 1 - (1 - to[0]) * t; c[1] *= 1 - (1 - to[1]) * t; c[2] *= 1 - (1 - to[2]) * t; } return c; };
/** Along a wall and up it, or over the ground. */
const flat = (p: V3, n: V3, s: number) => (Math.abs(n[1]) > 0.5 ? noise(p[0] * s + 7, p[2] * s + 3) : noise((Math.abs(n[0]) > 0.5 ? p[2] : p[0]) * s + 11, p[1] * s * 0.6 + 5));
const MUCK: V3 = [0.5, 0.43, 0.34], SOOT: V3 = [0.5, 0.45, 0.4], SLIME: V3 = [0.32, 0.46, 0.24], WET: V3 = [0.42, 0.42, 0.36];
/** Outdoor walls: splashed at the foot, streaked under the top, and never one colour in between. */
export const rain = (foot: number, top: number) => (p: V3, n: V3): V3 => { const a = flat(p, n, 0.55), c = flat(p, n, 1.9); return soil(soil([mix(0.84, 1.08, a), mix(0.85, 1.06, a), mix(0.82, 1.04, a)], MUCK, (1 - smooth(0, 1.1, p[1] - foot)) * mix(0.25, 1, c)), SOOT, smooth(-0.9, 0, p[1] - top) * mix(-0.1, 0.8, c)); };
/** Rooms: scuffed along the skirting, smoked near the ceiling, patched here and there. */
export const lived = (levels: readonly number[]) => (p: V3, n: V3): V3 => { let y = levels[0]!; for (const l of levels) if (p[1] > l - 0.1) y = l; const h = p[1] - y, a = flat(p, n, 0.42), c = flat(p, n, 1.6); return soil(soil([mix(0.8, 1.1, a), mix(0.81, 1.07, a), mix(0.78, 1.04, a)], MUCK, (1 - smooth(0.05, 1.05, h)) * mix(0.2, 0.85, c)), SOOT, smooth(2.5, 3.4, h) * mix(0.1, 0.75, a)); };
/** The canal: green up to where the water used to stand, black at the foot. */
export const tide = (bed: number, line: number) => (p: V3, n: V3): V3 => { const c = flat(p, n, 0.8), h = p[1] - bed, top = line + (c - 0.5) * 0.9; return soil(soil([mix(0.86, 1.08, c), mix(0.87, 1.06, c), mix(0.85, 1.05, c)], SLIME, 1 - smooth(top - 0.35, top + 0.25, h)), WET, 1 - smooth(0, 0.5, h)); };
/** Damp brick underground. */
export const damp = (floor: number) => (p: V3, n: V3): V3 => { const c = flat(p, n, 0.6), h = p[1] - floor; return soil(soil([1, 1, 1], WET, (1 - smooth(0, 1.3, h)) * mix(0.3, 1, c)), SLIME, (1 - smooth(0, 0.8, h)) * smooth(0.45, 0.8, c) * 0.8); };
/** Yards: darker and greener along the foot of whatever stands on them, and patched where rain has lain. */
export const yard = (stands: readonly (readonly [number, number, number, number])[]) => (p: V3, n: V3): V3 => {
  let d = 81; for (const [a, b, c, e] of stands) { const x = Math.max(a - p[0], 0, p[0] - b), z = Math.max(c - p[2], 0, p[2] - e); d = Math.min(d, x * x + z * z); } d = Math.sqrt(d); const w = 1 - smooth(0.1, 1.9, d + flat(p, n, 0.7) * 0.8), a = mix(0.78, 1.12, flat(p, n, 0.28)) * mix(0.92, 1.07, flat(p, n, 0.9));
  return [a * mix(1, 0.6, w), a * mix(1, 0.64, w), a * mix(1, 0.52, w)];
};
