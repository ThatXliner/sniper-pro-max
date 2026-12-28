/** The land itself: a height you make up, with roads, rivers and level ground worked into it, and something on the skyline. */
import type { Kit } from "../kit";
import { flat } from "../shapes";
import { surfaceOf, type SurfaceId } from "../surfaces";
import { blotched } from "./street";
import { luck, mossy, own, seen, stain } from "./hand";
import { add, hash, batch, card, clamp, dot, mix, noise, rgb, skin, smooth, unit, type V2, type V3 } from "./mesh";

export { noise, smooth, mix, clamp };

export interface Way { /** corners along the middle. It's rounded for you */ pts: V2[]; w: number; s?: SurfaceId; /** metres over which the land comes up or down to meet it */ shoulder?: number; /** two ruts with whatever grows here between them */ track?: boolean; /** dashes down the middle, solid lines at the edges */ lines?: boolean; tint?: number; /** how much higher than the land it runs */ lift?: number }
export interface River { pts: V2[]; w: number; /** half a metre is waded, two is a trench you drop into */ depth?: number; bank?: number; /** a sheet of ice to run along, in place of water */ frozen?: boolean; /** height of the water. Left out, it finds the lowest ground along the way */ level?: number; bed?: SurfaceId; /** leave it dry */ dry?: boolean }
export interface Pad { x: number; z: number; w: number; d: number; yaw?: number; /** left out, it takes the height of the land at its middle */ y?: number; fade?: number; s?: SurfaceId }
/** More of another ground, wherever `where` says so from 0 to 1. The edge is ragged of its own accord. */
export interface Patch { s: SurfaceId; where: (x: number, z: number) => number; tint?: number }
export interface Plan {
  /** the part people can walk on */ x: V2; z: V2;
  height: (x: number, z: number) => number; s?: SurfaceId; tint?: number;
  /** metres between corners. 2 is right for most maps */ step?: number;
  ways?: Way[]; rivers?: River[]; pads?: Pad[]; patches?: Patch[];
  /** what shows where it's too steep for anything to grow. `null` for nothing */ steep?: SurfaceId | null;
  /** the land climbs out of reach past the edge: how high, and over how many metres */ rim?: { h: number; w?: number } | null;
  /** how far the land goes on past the edge */ beyond?: number;
}

/** A line through its corners with the corners rounded off, a point about every `gap` metres. */
export function trace(pts: V2[], gap = 1.2): V2[] {
  if (pts.length < 2) return pts; const out: V2[] = [], at = (i: number) => pts[clamp(i, 0, pts.length - 1)]!;
  for (let i = 0; i < pts.length - 1; i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], L = Math.hypot(c[0] - b[0], c[1] - b[1]), n = Math.max(1, Math.round(L / gap)); for (let j = 0; j < n; j++) { const t = j / n, q = (p0: number, p1: number, p2: number, p3: number) => 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3); out.push([q(a[0], b[0], c[0], d[0]), q(a[1], b[1], c[1], d[1])]); } }
  out.push([...pts[pts.length - 1]!]); return out;
}
/** How far a point is from a line, and how far along it, looked up in squares so a long road costs nothing. */
function near(line: V2[], reach: number) {
  const C = 8, cells = new Map<number, number[]>(), key = (i: number, j: number) => (i + 512) * 1024 + j + 512;
  for (let n = 0; n < line.length - 1; n++) { const a = line[n]!, b = line[n + 1]!; for (let i = Math.floor((Math.min(a[0], b[0]) - reach) / C); i <= Math.floor((Math.max(a[0], b[0]) + reach) / C); i++) for (let j = Math.floor((Math.min(a[1], b[1]) - reach) / C); j <= Math.floor((Math.max(a[1], b[1]) + reach) / C); j++) { const q = key(i, j), l = cells.get(q); if (l) l.push(n); else cells.set(q, [n]); } }
  return (x: number, z: number) => { let d = Infinity, along = 0; for (const n of cells.get(key(Math.floor(x / C), Math.floor(z / C))) ?? []) { const a = line[n]!, b = line[n + 1]!, ux = b[0] - a[0], uz = b[1] - a[1], t = clamp(((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1)), q = Math.hypot(x - a[0] - ux * t, z - a[1] - uz * t); if (q < d) { d = q; along = n + t; } } return { d, along }; };
}
const RIVER_LIP = 0.32;

export type Land = ReturnType<typeof ground>;
/** Works out the land. `build` draws it; everything else answers questions about it, so other things can sit on it. */
export function ground(plan: Plan) {
  const step = plan.step ?? 2, FAR = step * 4, snap = (v: number, f: (n: number) => number) => f(v / FAR) * FAR, X: V2 = [snap(plan.x[0], Math.floor), snap(plan.x[1], Math.ceil)], Z: V2 = [snap(plan.z[0], Math.floor), snap(plan.z[1], Math.ceil)], rim = plan.rim, main = plan.s ?? "grass";
  const past = (x: number, z: number) => Math.hypot(Math.max(plan.x[0] - x, x - plan.x[1], 0), Math.max(plan.z[0] - z, z - plan.z[1], 0));
  const bare = (x: number, z: number) => { const y = plan.height(x, z); if (!rim) return y; const u = past(x, z) + (noise(x / 9, z / 9) - 0.5) * 3, w = rim.w ?? rim.h * 0.8; return y + rim.h * smooth(0.5, w, u) * (0.72 + 0.56 * noise(x / 23 + 4, z / 23)) + rim.h * 0.3 * smooth(2, w, u) * (Math.abs(noise(x / 11 + 2, z / 11) - 0.5) * 2 - 0.4) + rim.h * 0.35 * smooth(w, w * 5, u) * noise(x / 60, z / 60 + 9); };
  const ways = (plan.ways ?? []).map((w) => { const line = trace(w.pts), raw = line.map(([x, z]) => bare(x, z) + (w.lift ?? 0)), R = 8, ys = raw.map((_, i) => { let s = 0, c = 0; for (let j = Math.max(0, i - R); j <= Math.min(raw.length - 1, i + R); j++) { const q = R + 1 - Math.abs(i - j); s += raw[j]! * q; c += q; } return s / c; }), shoulder = w.shoulder ?? 4; return { ...w, line, ys, shoulder, to: near(line, w.w / 2 + shoulder + 2) }; });
  const rivers = (plan.rivers ?? []).map((r) => { const line = trace(r.pts), bank = r.bank ?? 3.5; return { ...r, line, bank, depth: r.depth ?? 0.55, level: r.level ?? Math.min(...line.map(([x, z]) => bare(x, z))) - RIVER_LIP, to: near(line, r.w / 2 + bank + 2) }; });
  const shaped = (x: number, z: number) => {
    let y = bare(x, z);
    for (const w of ways) { const { d, along } = w.to(x, z); if (d < w.w / 2 + w.shoulder) { const i = Math.floor(along), t = along - i; y = mix(mix(w.ys[i]!, w.ys[Math.min(w.ys.length - 1, i + 1)]!, t), y, smooth(w.w / 2 + 0.4, w.w / 2 + w.shoulder, d)); } }
    for (const r of rivers) { const { d } = r.to(x, z), half = r.w / 2; if (d < half + r.bank) { const shore = Math.max(y, r.level + RIVER_LIP), bed = r.level - r.depth * (1 - (d / (half + 0.01)) ** 4 * 0.45) + (noise(x / 3, z / 3) - 0.5) * 0.12; y = d < half ? bed : mix(r.level - r.depth * 0.55, shore, smooth(0, r.bank, d - half)); } }
    return y;
  };
  const pads = (plan.pads ?? []).map((p) => ({ ...p, y: p.y ?? shaped(p.x, p.z), fade: p.fade ?? 5, c: Math.cos(p.yaw ?? 0), n: Math.sin(p.yaw ?? 0) }));
  const off = (p: (typeof pads)[number], x: number, z: number) => { const u = x - p.x, v = z - p.z; return Math.hypot(Math.max(Math.abs(p.c * u - p.n * v) - p.w / 2, 0), Math.max(Math.abs(p.n * u + p.c * v) - p.d / 2, 0)); };
  const height = (x: number, z: number) => { let y = shaped(x, z); for (const p of pads) { const q = off(p, x, z); if (q < p.fade + step) y = mix(p.y, y, smooth(step * 0.8, p.fade + step, q)); } return y; };
  // read off the same triangles that get drawn, so things sit on the ground and not near it
  const sheet = (x0: number, z0: number, e: number, f: (x: number, z: number) => number) => {
    const memo = new Map<number, number>(), at = (i: number, j: number) => { const q = (i + 2048) * 4096 + j + 2048; let y = memo.get(q); if (y === undefined) memo.set(q, (y = f(x0 + i * e, z0 + j * e))); return y; };
    return (x: number, z: number) => { const u = (x - x0) / e, v = (z - z0) / e, i = Math.floor(u + 1e-9), j = Math.floor(v + 1e-9), p = u - i, q = v - j, a = at(i, j); if (Math.abs(p) < 1e-6 && Math.abs(q) < 1e-6) return a; const c = at(i + 1, j + 1); return q >= p ? a + (at(i, j + 1) - a) * q + (c - at(i, j + 1)) * p : a + (at(i + 1, j) - a) * p + (c - at(i + 1, j)) * q; };
  };
  const outer = sheet(X[0], Z[0], FAR, height), inside = (x: number, z: number) => x > X[0] + 1e-6 && x < X[1] - 1e-6 && z > Z[0] + 1e-6 && z < Z[1] - 1e-6, inner = sheet(X[0], Z[0], step, (x, z) => (inside(x, z) ? height(x, z) : outer(x, z)));
  const y = (x: number, z: number) => (x >= X[0] && x <= X[1] && z >= Z[0] && z <= Z[1] ? inner(x, z) : outer(x, z));
  const slope = (x: number, z: number, d = 1) => Math.hypot(y(x + d, z) - y(x - d, z), y(x, z + d) - y(x, z - d)) / (2 * d);
  const land = {
    plan, y, slope,
    /** the spot on the ground at x,z, raised by `up` */ at: (x: number, z: number, up = 0): V3 => [x, y(x, z) + up, z],
    /** the lowest ground under something `r` across, so no corner of it hangs in the air */ sit: (x: number, z: number, r: number) => Math.min(...[[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => y(x + a! * r, z + b! * r))),
    /** how a flat thing has to tip to lie along the slope: pitch and roll for `k.box` */ tilt: (x: number, z: number, yaw = 0, r = 1) => { const c = Math.cos(yaw), s = Math.sin(yaw); return { pitch: -Math.atan((y(x + s * r, z + c * r) - y(x - s * r, z - c * r)) / (2 * r)), roll: Math.atan((y(x + c * r, z - s * r) - y(x - c * r, z + s * r)) / (2 * r)) }; },
    /** metres from the nearest road, river or level ground, so trees stay off them. Below 0 you're on it */ clear: (x: number, z: number) => Math.min(99, ...ways.map((w) => w.to(x, z).d - w.w / 2), ...rivers.map((r) => r.to(x, z).d - r.w / 2 - 0.5), ...pads.map((p) => off(p, x, z) || -1)),
    /** a spot `t` of the way along road `i`, with the way it's heading and `side` metres to the right of it */ along: (i: number, t: number, side = 0) => { const l = ways[i]!.line, q = clamp(t) * (l.length - 1), n = Math.min(l.length - 2, Math.floor(q)), a = l[n]!, b = l[n + 1]!, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, x = mix(a[0], b[0], q - n) - uz * side, z = mix(a[1], b[1], q - n) + ux * side; return { x, z, y: y(x, z), yaw: Math.atan2(ux, uz) }; },
    water: rivers.map((r) => r.level),
    build(k: Kit) {
      const c0 = rgb(plan.tint ?? 0xffffff), tint = (x: number, z: number, _y: number, n: V3): V3 => { const v = 0.9 + 0.2 * noise(x / 17 + 6, z / 17) - clamp((0.9 - n[1]) * 1.2, 0, 0.25); return [c0[0] * v, c0[1] * v, c0[2] * v]; };
      const nx = Math.round((X[1] - X[0]) / step), nz = Math.round((Z[1] - Z[0]) / step), grid = { x0: X[0], z0: Z[0], step, nx, nz }; k.field(main, grid, inner, tint);
      const beyond = Math.ceil((plan.beyond ?? 160) / FAR) * FAR, wide = { x0: X[0] - beyond, z0: Z[0] - beyond, step: FAR, nx: Math.round((X[1] - X[0] + beyond * 2) / FAR), nz: Math.round((Z[1] - Z[0] + beyond * 2) / FAR) }, within = (x: number, z: number) => x >= X[0] - 1e-6 && x < X[1] - 1e-6 && z >= Z[0] - 1e-6 && z < Z[1] - 1e-6; if (beyond) k.field(main, wide, outer, tint, { solid: false, skip: within });
      const steep = plan.steep === undefined ? "greyRock" : plan.steep, all: Patch[] = [...(steep ? [{ s: steep, tint: 0xc4c0b4, where: (x: number, z: number) => smooth(0.7, 1.1, slope(x, z, step) + 0.3 * (noise(x / 5, z / 5) - 0.5)) }] : []), ...(plan.patches ?? []), ...pads.filter((p) => p.s).map((p) => ({ s: p.s!, where: (x: number, z: number) => 1 - smooth(0.2, step * 1.2, off(p, x, z)) })), ...rivers.map((r) => ({ s: r.bed ?? ("soil" as const), where: (x: number, z: number) => 1 - smooth(r.w / 2, r.w / 2 + r.bank * 0.6, r.to(x, z).d) }))];
      all.forEach((p, i) => { const up = (i + 1) * 0.008; lay(k, p, grid, inner, up); if (beyond) lay(k, p, wide, outer, up, within); });
      for (const w of ways) { const l = luck([...land.at(w.line[0]![0], w.line[0]![1])], 92), s = l(0, 90); stain(k, () => road(k, w, y), ([px, , pz]) => (0.86 + 0.24 * noise(px / 2.1 + s, pz / 2.1)) * (hash(Math.floor(px / 3.1), Math.floor(pz / 3.1) + Math.floor(s)) < 0.05 ? 0.7 : 1)); if (w.lines) seen(k, (g) => { for (let i = 9; i < w.line.length - 4; i++) if (l.one(26)) { const [a, b] = [w.line[i]!, w.line[i + 1]!], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L] as const, o = w.w * 0.27 * l.pick([-1, 1]), c = [a[0] - d[1] * o, a[1] + d[0] * o] as const, q = (u: number, v: number, up: number): V3 => { const X = c[0] + d[0] * u - d[1] * v, Z = c[1] + d[1] * u + d[0] * v; return [X, y(X, Z) + up, Z]; }; const R = 0.33, ring = (r: number, up: number) => Array.from({ length: 10 }, (_, j): V3 => q(Math.sin((j / 10) * 6.2832) * r, Math.cos((j / 10) * 6.2832) * r, up)); flat(g, "zinc", ring(R, 0.052), 0x5a5854, false); for (const m of [-0.16, 0, 0.16]) flat(g, "zinc", [q(-0.22, m - 0.03, 0.068), q(-0.22, m + 0.03, 0.068), q(0.22, m + 0.03, 0.068), q(0.22, m - 0.03, 0.068)], 0x2a2826, false); } }); }
      for (const r of rivers) if (!r.dry) { const half = r.w / 2 + r.bank * 0.75, L = r.line, off = (i: number, s: number): V3 => { const a = L[Math.max(0, i - 1)]!, b = L[Math.min(L.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [L[i]![0] + ((b[1] - a[1]) / l) * s, r.level, L[i]![1] - ((b[0] - a[0]) / l) * s]; }; for (let i = 0; i < L.length - 1; i += 2) { const j = Math.min(L.length - 1, i + 2); flat(k, r.frozen ? "packIce" : "river", [off(i, -half), off(j, -half), off(j, half), off(i, half)], 0xffffff, !!r.frozen); } }
    },
  };
  return land;
}
/** Draws one ground over another on the same corners, thinning out toward the edges. */
function lay(k: Kit, p: Patch, g: { x0: number; z0: number; step: number; nx: number; nz: number }, height: (x: number, z: number) => number, up: number, skip?: (x: number, z: number) => boolean) {
  const b = batch(k, p.s), c = rgb(p.tint ?? 0xffffff), w = g.nx + 1, e = g.step, how = new Float32Array(w * (g.nz + 1)), index = new Int32Array(how.length).fill(-1), tile = tileOf(p.s); let any = false;
  for (let j = 0; j <= g.nz; j++) for (let i = 0; i <= g.nx; i++) { const v = clamp(p.where(g.x0 + i * e, g.z0 + j * e)); how[j * w + i] = v; if (v > 0.01) any = true; } if (!any) return;
  const fade = (b.fade ??= []); while (fade.length < b.pos.length / 3) fade.push(2);
  const put = (i: number, j: number) => { const q = j * w + i; if (index[q]! < 0) { const x = g.x0 + i * e, z = g.z0 + j * e, n = unit([height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)]), v = 0.9 + 0.2 * noise(x / 13, z / 13 + 3); index[q] = b.pos.length / 3; b.pos.push(x, height(x, z) + up, z); b.nor.push(...n); b.uv.push(x / tile, z / tile); b.col.push(c[0] * v, c[1] * v, c[2] * v); fade.push(how[q]!); } return index[q]!; };
  for (let j = 0; j < g.nz; j++) for (let i = 0; i < g.nx; i++) { if (skip?.(g.x0 + i * e, g.z0 + j * e)) continue; const q = j * w + i; if (Math.max(how[q]!, how[q + 1]!, how[q + w]!, how[q + w + 1]!) < 0.02) continue; const a = put(i, j), r = put(i + 1, j), u = put(i, j + 1), o = put(i + 1, j + 1); b.idx.push(a, u, o, a, o, r); }
}
const tileOf = (s: SurfaceId) => surfaceOf(s).tile;
/** A road as its own ribbon, so its edge follows the bends and not the squares of the land. */
function road(k: Kit, w: { line: V2[]; w: number; s?: SurfaceId; track?: boolean; lines?: boolean; tint?: number }, y: (x: number, z: number) => number) {
  const s = w.s ?? "tarmac", b = batch(k, s), tile = tileOf(s), h = w.w / 2, c = rgb(w.tint ?? 0xffffff), L = w.line, cols: [at: number, fade: number, up: number][] = w.track ? [[-h - 0.5, 0, 0], [-h + 0.15, 1, 0.02], [-h * 0.42, 0.75, 0.02], [0, 0.25, 0.01], [h * 0.42, 0.75, 0.02], [h - 0.15, 1, 0.02], [h + 0.5, 0, 0]] : [[-h - 0.6, 0, 0], [-h + 0.1, 1, 0.025], [-h * 0.45, 1, 0.03], [0, 1, 0.035], [h * 0.45, 1, 0.03], [h - 0.1, 1, 0.025], [h + 0.6, 0, 0]];
  const fade = (b.fade ??= []); while (fade.length < b.pos.length / 3) fade.push(2); const base = b.pos.length / 3, n = cols.length; let run = 0;
  const off = (i: number, d: number): V2 => { const a = L[Math.max(0, i - 1)]!, e = L[Math.min(L.length - 1, i + 1)]!, l = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1; return [L[i]![0] + ((e[1] - a[1]) / l) * d, L[i]![1] - ((e[0] - a[0]) / l) * d]; };
  for (let i = 0; i < L.length; i++) { if (i) run += Math.hypot(L[i]![0] - L[i - 1]![0], L[i]![1] - L[i - 1]![1]); for (const [d, f, up] of cols) { const [x, z] = off(i, d), e = 0.8, m = unit([y(x - e, z) - y(x + e, z), 2 * e, y(x, z - e) - y(x, z + e)]), v = 0.86 + 0.24 * noise(run / 6, d + 40) - (Math.abs(Math.abs(d) - h * 0.45) < 0.1 && !w.track ? 0.06 : 0); b.pos.push(x, y(x, z) + up, z); b.nor.push(...m); b.uv.push(d / tile, run / tile); b.col.push(c[0] * v, c[1] * v, c[2] * v); fade.push(f < 1 ? f : 1); } }
  for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < n - 1; j++) { const q = base + i * n + j; b.idx.push(q, q + n, q + n + 1, q, q + n + 1, q + 1); }
  if (!w.lines) return; const stripe = (d: number, i: number, wide: number) => { const [a, e, f, g] = [off(i, d + wide), off(i + 1, d + wide), off(i + 1, d - wide), off(i, d - wide)], p = (q: V2): V3 => [q[0], y(q[0], q[1]) + 0.05, q[1]]; flat(k, "limewash", [p(g), p(f), p(e), p(a)], 0xd8d4c8, false); };
  for (let i = 0; i < L.length - 1; i++) { if (i % 7 < 3) stripe(0, i, 0.06); if (h > 2.6) for (const e of [-1, 1]) stripe(e * (h - 0.35), i, 0.05); }
}

// ---------------------------------------------------------------- stone

/** A boulder split along flat faces, sunk a little into the ground. The top is flat enough to stand on. 220 triangles. */
export function boulder(k: Kit, p: V3, r = 1, h = r * 1.1, o: { s?: SurfaceId; tint?: number; yaw?: number; snow?: boolean } = {}) {
  const U = 14, V = 9, s = o.s ?? "greyRock", planes: [V3, number][] = [[[0, 1, 0], k.rand(0.72, 0.8)]], seed = k.rand(0, 90); for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.28 * 5 + k.rand(-0.4, 0.4), e = k.rand(-0.35, 0.85); planes.push([unit([Math.cos(a), e, Math.sin(a)]), k.rand(0.7, 1)]); }
  const wide = k.rand(0.85, 1.25), yaw = o.yaw ?? k.rand(0, 6.28), c = Math.cos(yaw), n = Math.sin(yaw), P = Array.from({ length: U }, (_, i) => Array.from({ length: V }, (_, j): V3 => { const a = (i / U) * Math.PI * 2, e = -0.6 + (j / (V - 1)) * (Math.PI / 2 + 0.6), d: V3 = [Math.cos(a) * Math.cos(e), Math.sin(e), -Math.sin(a) * Math.cos(e)]; let q = 1.25; for (const [m, l] of planes) { const t = dot(m, d); if (t > 0.05) q = Math.min(q, l / t); } q *= 0.96 + 0.08 * noise(a * 3 + seed, e * 4); const x = d[0] * q * r * wide, z = (d[2] * q * r) / wide; return [p[0] + c * x + n * z, p[1] + d[1] * q * h * 1.28 - h * 0.05, p[2] - n * x + c * z]; }));
  const t = rgb(o.tint ?? k.pick([0xffffff, 0xf2f0ec, 0xe6e8ea]));
  stain(k, () => skin(k, s, P, { closed: true, crease: 0.93, tint: (_, j) => { const v = mix(0.72, 1.05, smooth(0, 4, j)); return [t[0] * v, t[1] * v, t[2] * v]; } }), o.snow || o.s ? blotched(luck(p, 90), 0.3, r) : mossy(luck(p, 90), p[1], h * 1.6, 0.75));
  if (o.snow) skin(k, "snow", P.map((row) => row.slice(V - 4).map((q): V3 => [q[0], q[1] + 0.05, q[2]])), { closed: true, solid: false, soup: false, crease: 0 });
}
/** Loose stones round a spot. Dressing. About 24 triangles each. */
export function stones(k: Kit, land: Land, x: number, z: number, r: number, n = 12, s: SurfaceId = "greyRock", tint = 0xffffff) { for (let i = 0; i < n; i++) { const a = k.rand(0, 6.28), q = Math.sqrt(k.rand()) * r, u = x + Math.cos(a) * q, v = z + Math.sin(a) * q, e = 0.07 + 0.28 * k.rand() ** 2.5; const l = luck([u, 0, v], 91), wash: V3 | 0 = e > 0.12 && l.one(70) ? l.pick<V3>([[1, 0.12, 0.08], [0.2, 0.4, 1.1], [1.2, 0.9, 0.15]]) : 0, f = l(0.82, 1.12); stain(k, () => k.box(s, u, land.y(u, v) - e * 0.35, v, e * k.rand(1, 1.8), e, e * k.rand(0.8, 1.4), { yaw: k.rand(0, 6), pitch: k.rand(-0.4, 0.4), roll: k.rand(-0.4, 0.4), bevel: e * 0.24, solid: false, tint }), () => wash || f); } }
/** A rock face along a line, for the edge of a map. It faces `toward`, stands on the ground and leans back into a slope you can't get up. About 15 triangles a metre at 12 m high. */
export function cliff(k: Kit, land: Pick<Land, "y">, pts: V2[], o: { h?: number; s?: SurfaceId; tint?: number; toward?: V2; /** how rough, 0 to 1 */ rough?: number; top?: SurfaceId; snow?: boolean } = {}) {
  const line = trace(pts, 1.7), h = o.h ?? 12, s = o.s ?? "greyRock", to = o.toward ?? [0, 0], seed = k.rand(0, 90), rough = o.rough ?? 0.7, rows = Math.max(5, Math.round(h / 1.35)), m = line[Math.floor(line.length / 2)]!, a = line[Math.max(0, Math.floor(line.length / 2) - 1)]!, right: V2 = [m[1] - a[1], -(m[0] - a[0])], face = right[0] * (to[0] - m[0]) + right[1] * (to[1] - m[1]) > 0 ? 1 : -1;
  const P = line.map((q, i) => { const b = line[Math.max(0, i - 1)]!, c = line[Math.min(line.length - 1, i + 1)]!, L = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, n: V2 = [((c[1] - b[1]) / L) * face, (-(c[0] - b[0]) / L) * face], tall = h * (0.72 + 0.5 * noise(i / 7 + seed, 3)) * mix(0.25, 1, smooth(-1, 3, Math.min(i, line.length - 1 - i))), foot = land.y(q[0], q[1]);
    return Array.from({ length: rows + 3 }, (_, j): V3 => {
      if (j > rows) { const back = (j - rows) * 6; return [q[0] - n[0] * back, foot + tall * (1 + 0.1 * (j - rows)) + noise(i / 4, j) * 1.2, q[1] - n[1] * back]; }
      const t = j / rows, bed = Math.floor(t * (h / 3.2) + noise(i / 9 + seed, 8) * 0.8), out = ((hash(Math.floor(i / 2 + hash(bed, 5) * 2), bed + Math.floor(seed)) - 0.5) * 1.7 + (noise(i / 2.3 + seed, bed * 3.7 + 1) - 0.5) * 2 + (noise(i / 5.5 + seed, t * 3) - 0.5) * 4 + (noise(i * 0.9, j * 0.9 + seed) - 0.5) * 1.1) * rough * smooth(0.02, 0.22, t) - t * h * 0.13; return [q[0] + n[0] * out, foot - 0.6 + (tall + 0.6) * t, q[1] + n[1] * out];
    }); });
  const c = rgb(o.tint ?? 0xffffff), dark = (i: number, j: number): V3 => { const v = 0.72 + 0.4 * noise(i / 3 + seed, j / 1.4) + (j < 2 ? -0.12 : 0.05); return [c[0] * v, c[1] * v, c[2] * v]; };
  skin(k, s, P.map((r) => r.slice(0, rows + 1)), { flip: face > 0, crease: 0.9, tint: dark }); skin(k, o.snow ? "snow" : o.top ?? "meadow", P.map((r) => r.slice(rows)), { flip: face > 0, solid: true, crease: 0.4 });
}

// ---------------------------------------------------------------- past the edge

export type Skyline = "hills" | "mountains" | "snowyMountains" | "forest" | "sea" | "city";
/** Something for the land to end in. Seen, never touched. Give maps with one a `haze` in their look, or take a mood that has it. */
export function horizon(k: Kit, kind: Skyline, o: { /** how far off it starts */ r?: number; y?: number; tint?: number; s?: SurfaceId; /** where the middle is */ at?: V2; /** leave a gap: from and to, in radians, 0 along +x and turning toward +z */ gap?: V2; /** city windows lit */ lit?: boolean; high?: number } = {}) {
  const [cx, cz] = o.at ?? [0, 0], R = o.r ?? 210, y = o.y ?? 0, seed = k.rand(0, 99), open = (a: number) => { if (!o.gap) return false; const t = ((a % 6.2832) + 6.2832) % 6.2832; return o.gap[0] < o.gap[1] ? t > o.gap[0] && t < o.gap[1] : t > o.gap[0] || t < o.gap[1]; };
  /** One rank of high ground, seen from inside. */
  const rank = (r: number, h: number, s: SurfaceId, N: number, sharp: number, tint: (t: number, a: number, ny: number) => V3) => {
    const prof: V2[] = [[0, -0.12], [0.14, 0.12], [0.3, 0.32], [0.48, 0.55], [0.66, 0.78], [0.82, 0.95], [1, 1], [1.3, 0.8]], P: V3[][] = [];
    for (let i = 0; i <= N; i++) { const a = (i / N) * 6.28319, ca = Math.cos(a), sa = Math.sin(a), f = (q: number, e: number) => noise(ca * q + seed + r, sa * q + e), ridge = 1 - Math.abs(f(6, 1) * 2 - 1), peak = mix(0.35 + 0.65 * f(3.2, 0) + 0.25 * (f(9, 4) - 0.5), 0.22 + 0.55 * ridge * (0.4 + f(2.6, 7)) + 0.45 * (1 - Math.abs(f(15, 5) * 2 - 1)) * ridge, sharp); P.push(prof.map(([u, v]): V3 => { const d = r + u * h * (sharp > 0.5 ? 1.5 : 3.2) + (noise(ca * 14 + v * 5 + seed, sa * 14) - 0.5) * h * (sharp > 0.5 ? 0.12 : 0.5) * Math.sin(Math.min(1, u) * 3.14), lift = v * h * peak * (1 + sharp * 0.2 * (noise(ca * 22 + seed, sa * 22 + v * 4) - 0.5)); return [cx + ca * d, y + (v < 0 ? v * h * 0.4 : lift), cz + sa * d]; })); }
    skin(k, s, P, { solid: false, soup: false, crease: sharp > 0.5 ? 0.7 : 0.2, skip: (i) => open((i / N) * 6.2832), tint: (i, j) => { const a = P[Math.min(N, i)]!, q = a[j]!; const e = a[Math.min(prof.length - 1, j + 1)]!, up = clamp((e[1] - q[1]) / (Math.hypot(e[0] - q[0], e[2] - q[2]) + 0.01), 0, 2); return tint((q[1] - y) / h, i / N, up); } });
  };
  const t0 = rgb(o.tint ?? 0xffffff), by = (c: V3, f = 1): V3 => [c[0] * t0[0] * f, c[1] * t0[1] * f, c[2] * t0[2] * f];
  if (kind === "hills") for (const [q, h, f] of [[1, 34, 0.95], [1.9, 62, 0.8], [3.4, 105, 0.7]] as const) rank(R * q, h * (o.high ?? 1), o.s ?? "meadow", 110, 0, (t, a) => { const wood = smooth(0.42, 0.62, noise(a * 60 + seed, t * 5 + q)); return by([mix(0.95, 0.24, wood), mix(1, 0.34, wood), mix(0.8, 0.26, wood)], f); });
  if (kind === "mountains" || kind === "snowyMountains") { const deep = kind === "snowyMountains"; for (const [q, h] of [[1.15, 95], [2, 190], [3.3, 330]] as const) rank(R * q, h * (o.high ?? 1), o.s ?? "massif", 150, 1, (t, a, up) => { const line = deep ? 0.12 : 0.42, w = smooth(line, line + 0.12, t + (noise(a * 140 + seed, t * 9) - 0.5) * 0.3) * (deep ? 1 : smooth(1.6, 0.7, up)), v = 0.7 + 0.5 * noise(a * 90, t * 12 + seed), low = smooth(0.3, 0.05, t) * (deep ? 0 : 0.7); return by([mix(mix(v, 0.3, low), 2.7, w), mix(mix(v, 0.42, low), 2.8, w), mix(mix(v * 1.03, 0.24, low), 3, w)]); }); }
  if (kind === "sea") { const N = 64, ring = (r: number, i: number): V3 => { const a = (i / N) * 6.28319; return [cx + Math.cos(a) * r, y, cz - Math.sin(a) * r]; }; for (const [a, b] of [[R * 0.2, R], [R, R * 2.4], [R * 2.4, 1450]] as const) for (let i = 0; i < N; i++) if (!open(-((i + 0.5) / N) * 6.28319)) flat(k, "sea", [ring(a, i), ring(b, i), ring(b, i + 1), ring(a, i + 1)], o.tint ?? 0xffffff, false); }
  if (kind === "forest") for (const [q, h, n] of [[1, 13, 150], [1.12, 16, 130], [1.3, 21, 110]] as const) for (let i = 0; i < n; i++) { const a = ((i + k.rand(-0.4, 0.4)) / n) * 6.28319; if (open(a)) continue; const d = R * q * k.rand(0.97, 1.04), H = h * k.rand(0.7, 1.15), at: V3 = [cx + Math.cos(a) * d, y - 0.5, cz + Math.sin(a) * d], side: V3 = [-Math.sin(a), 0, Math.cos(a)], shade = k.rand(0.55, 0.85) / q; for (const [u, l, w] of [[0.02, 0.5, 0.5], [0.3, 0.46, 0.38], [0.58, 0.42, 0.24]] as const) card(k, { cell: o.s === "snow" ? "snow" : "fir", at: add(at, [0, H * u, 0]), dir: [0, 1, 0], side, long: H * l * 1.15, wide: H * w * 1.15, round: [cx + Math.cos(a) * (d + 9), y - 4, cz + Math.sin(a) * (d + 9)], tint: by([shade, shade, shade]), deep: 0.5 }); }
  if (kind === "city") for (const [q, n, h] of [[1, 54, 34], [1.45, 60, 62], [2.2, 64, 100]] as const) for (let i = 0; i < n; i++) { const a = ((i + k.rand(-0.3, 0.3)) / n) * 6.28319; if (open(a)) continue; const d = R * q * k.rand(0.95, 1.1), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, w = k.rand(0.055, 0.1) * R * q, H = h * (0.35 + k.rand() ** 1.8) * (o.high ?? 1), yaw = -a + Math.PI / 2, s: SurfaceId = k.pick(["concrete", "limewash", "tanBrick", "concrete"] as const), v = k.rand(0.5, 0.95), hex = [v, v, v * 1.03].reduce((c, e, j) => c | (Math.round(Math.min(1, e) * 255) << (16 - j * 8)), 0), n0 = k.soup.solid.length; own(k, luck([x, y, z], 93), () => k.box(s, x, y - 2, z, w, H, w * 0.8, { yaw, bevel: 0, tint: hex, solid: false }), 0.1); if (k.rand() < 0.5) k.box(s, x, y + H - 2, z, w * 0.6, H * k.rand(0.06, 0.25), w * 0.5, { yaw, bevel: 0, tint: hex, solid: false });
      // rows of windows on the side that faces you
      const rows = Math.min(9, Math.floor(H / 5)), nx = -Math.cos(a), nz = -Math.sin(a), sx = -Math.sin(a), sz = Math.cos(a), f = w * 0.4 + 0.12; for (let j = 0; j < rows; j++) { const yy = y + ((j + 0.7) / rows) * (H - 4), hh = (H / rows) * 0.42, e = w * 0.42, P = (u: number, v: number): V3 => [x + nx * f + sx * u, yy + v, z + nz * f + sz * u], strip = (g: SurfaceId, from: number, to: number, out: number) => flat(k, g, [P(from, 0), P(to, 0), P(to, hh), P(from, hh)].map((q): V3 => [q[0] + nx * out, q[1], q[2] + nz * out]), 0xffffff, false); strip("pane", -e, e, 0); if (o.lit) for (let m = 0; m < 3; m++) if (k.rand() < 0.5) { const from = k.rand(-e, e * 0.75); strip(k.rand() < 0.7 ? "winWarm" : "winBlue", from, Math.min(e, from + k.rand(0.08, 0.35) * e), 0.2); } }
      for (const key of ["surface", "solid"] as const) k.soup[key].length = n0; k.soup.pos.length = n0 * 9; k.soup.albedo.length = n0 * 3; }
}
/** Invisible walls round the play area, and a lid. */
export function hemIn(k: Kit, x: V2, z: V2, top: number, low = -12) { const t = 1; k.clip(x[0] - t, x[0], low, top, z[0] - t, z[1] + t); k.clip(x[1], x[1] + t, low, top, z[0] - t, z[1] + t); k.clip(x[0] - t, x[1] + t, low, top, z[0] - t, z[0]); k.clip(x[0] - t, x[1] + t, low, top, z[1], z[1] + t); }
/** Tries `n` spots and calls `put` on those that are at least `gap` from each other, off the roads and not too steep. */
export function scatter(k: Kit, land: Land, x: V2, z: V2, n: number, gap: number, put: (p: V3, i: number) => void, ok: (x: number, z: number) => boolean = () => true) { const taken: V2[] = []; for (let i = 0; i < n; i++) { const u = k.rand(...x), v = k.rand(...z); if (land.clear(u, v) < gap * 0.45 || land.slope(u, v) > 0.75 || !ok(u, v) || taken.some(([a, b]) => Math.hypot(a - u, b - v) < gap)) continue; taken.push([u, v]); put(land.at(u, v), taken.length - 1); } return taken; }
