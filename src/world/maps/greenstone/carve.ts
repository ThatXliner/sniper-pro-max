/** What the masons and painters of both cities did to a plain wall: pictures cut from a grid, dressed stones, slabs with joints, flaked paint, boards and rope. It's all only drawn. */
import { Kit, linear, Turned, vertex } from "../../kit";
import { sign, spot, type Face, type V2, type V3 } from "../../parts/forms";
import { luck, sizes, squeeze, type Luck } from "../../parts/hand";
import { batch, cross, rgb, unit } from "../../parts/mesh";
import { surfaceOf, type SurfaceId } from "../../surfaces";

/**
 * Keeps what feet, bullets and the bake meet, and draws none of it. Boxes go straight into the soup, corner for corner as `Kit.box` puts them there, without working out the picture first.
 * A new drawing goes over it with `seen`.
 */
export function ghost(k: Kit, make: () => void) {
  const drawn = k.batches, was = k.box; k.batches = new Map();
  if (was === Kit.prototype.box) k.box = (s, x, y, z, w, h, d, o = {}) => {
    if (k.drawnOnly) return; const R = new Turned(o.yaw, o.pitch, o.roll), cy = y + h / 2, C = CORNERS, { pos, surface, albedo, solid } = k.soup;
    for (let i = 0; i < 8; i++) { const p = i & 1 ? w / 2 : -w / 2, q = i & 2 ? h / 2 : -h / 2, r = i & 4 ? d / 2 : -d / 2; C[i * 3] = x + R.x(p, q, r); C[i * 3 + 1] = cy + R.y(p, q, r); C[i * 3 + 2] = z + R.z(p, q, r); }
    // the kit puts down the first triangle, and the other eleven take their surface and light from it
    const at = surface.length; k.tri(s, NOWHERE, NOWHERE, NOWHERE, linear(o.tint ?? 0xffffff), o.solid ?? true); const S = surface[at]!, r0 = albedo[at * 3]!, r1 = albedo[at * 3 + 1]!, r2 = albedo[at * 3 + 2]!, hard = solid[at]!; pos.length = at * 9;
    for (let i = 0; i < 36; i += 3) { const p = ROUND[i]! * 3, q = ROUND[i + 1]! * 3, r = ROUND[i + 2]! * 3; pos.push(C[p]!, C[p + 1]!, C[p + 2]!, C[q]!, C[q + 1]!, C[q + 2]!, C[r]!, C[r + 1]!, C[r + 2]!); if (i) { surface.push(S); albedo.push(r0, r1, r2); solid.push(hard); } }
  };
  try { make(); } finally { k.batches = drawn; /* put back, not deleted: a kit with something deleted from it is slow ever after */ k.box = was; }
}
const ROUND = [[5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4], [4, 5, 7, 6], [1, 0, 2, 3]].flatMap(([a, b, c, d]) => [a!, b!, c!, a!, c!, d!]), CORNERS = new Array<number>(24).fill(0), NOWHERE: V3 = [0, 0, 0];

const pens = new WeakMap<Map<SurfaceId, unknown>, Kit>();
/** `seen` from the hand kit with one drawing kit for a whole batch map, since this map has two thousand small things to draw. */
export function seen(k: Kit, make: (g: Kit) => void) { let g = pens.get(k.batches); if (!g) { g = new Kit(); g.drawnOnly = true; g.batches = k.batches; g.hung = k.hung; g.works = k.works; pens.set(k.batches, g); } g.mirrored = k.mirrored; g.panes = k.panes; g.looseThings = k.looseThings; make(g); }
/** Builds a solid stair without the backs and undersides of its lips, which lie against the next step, or its ends where `walled` says a wall stands against them. `way` is where it climbs. */
export const steps = (k: Kit, way: V2, make: () => void, walled: (z: number) => boolean = () => false) => shed(k, make, (_x, _y, z, nx, ny, nz) => { const on = nx * way[0] + nz * way[1], side = Math.abs(nx * way[1] + nz * way[0]); return side > 0.6 ? walled(z) : ny < 0.3 && on > -0.3; });

/** Builds, then leaves out the faces `gone` picks by a corner and the way they face: the ones against something, and the ones that get a better drawing. The bake keeps them. */
export function shed(k: Kit, make: () => void, gone: (x: number, y: number, z: number, nx: number, ny: number, nz: number) => boolean) {
  const was = sizes(k); make();
  for (const [s, b] of k.batches) { const [v0, i0] = was.get(s) ?? [0, 0], { idx, pos } = b; if (pos.length === v0 * 3) continue; let w = i0; for (let i = i0; i < idx.length; i += 3) { const q = idx[i]! * 3, r = idx[i + 1]! * 3, t = idx[i + 2]! * 3, x = pos[q]!, y = pos[q + 1]!, z = pos[q + 2]!, ax = pos[r]! - x, ay = pos[r + 1]! - y, az = pos[r + 2]! - z, bx = pos[t]! - x, by = pos[t + 1]! - y, bz = pos[t + 2]! - z, nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, L = Math.hypot(nx, ny, nz) || 1; if (gone(x, y, z, nx / L, ny / L, nz / L)) continue; for (let j = 0; j < 3; j++) idx[w++] = idx[i + j]!; } idx.length = w; squeeze(b, v0, i0); }
}

/** A flat place to work on: `o` is its middle or a corner, `r` runs to the right as you look at it, `u` up it and `n` out toward you. */
export interface Board { o: V3; r: V3; u: V3; n: V3 }
/** The board on a wall at `u` along it and `y` up, standing `out` from it. */
export const board = (f: Face, u: number, y: number, out = 0): Board => { const s = sign(f.side), x = f.side[0] === "x"; return { o: spot(f, u, y, out), r: x ? [0, 0, -s] : [s, 0, 0], u: [0, 1, 0], n: x ? [s, 0, 0] : [0, 0, s] }; };
/** One that lies on the ground and reads right for somebody looking along `yaw`. */
export const lying = (o: V3, yaw = 0): Board => { const c = Math.cos(yaw), s = Math.sin(yaw); return { o, r: [-c, 0, s], u: [s, 0, c], n: [0, 1, 0] }; };
/** A board through three corners: where it starts, a point to its right and one up it. */
export const slope = (o: V3, right: V3, up: V3): Board => { const r = unit([right[0] - o[0], right[1] - o[1], right[2] - o[2]]), u = unit([up[0] - o[0], up[1] - o[1], up[2] - o[2]]); return { o, r, u, n: cross(r, u) }; };
export const upon = (b: Board, x: number, y: number, z = 0): V3 => [b.o[0] + b.r[0] * x + b.u[0] * y + b.n[0] * z, b.o[1] + b.r[1] * x + b.u[1] * y + b.n[1] * z, b.o[2] + b.r[2] * x + b.u[2] * y + b.n[2] * z];
export const shift = (b: Board, x: number, y: number, z = 0): Board => ({ ...b, o: upon(b, x, y, z) });

const SPECKS = Float32Array.from({ length: 1024 }, (_, i) => { const s = Math.sin(i * 127.1 + 5) * 43758.5453; return s - Math.floor(s); });
/** Smooth noise from 0 to 1 like `noise`, from a table, since every corner of every stone asks twice. */
export function grain(x: number, z: number) { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (i * 71 + j * 163) & 1023, p = SPECKS[h]!, q = SPECKS[(h + 163) & 1023]!; return (p + (SPECKS[(h + 71) & 1023]! - p) * a) * (1 - b) + (q + (SPECKS[(h + 234) & 1023]! - q) * a) * b; }
/** How a stone surface has aged at a spot: paler and darker by the metre, and greener where it's damp. */
export const age = (p: V3, green = 0.25): V3 => { const f = 0.8 + 0.34 * grain(p[0] * 0.9 + p[1] * 0.37 + 7, p[2] * 0.9 - p[1] * 0.6 + 3); if (!green) return [f, f, f]; const w = Math.max(0, grain(p[0] * 0.5 + 31, p[2] * 0.5 + p[1] * 0.8) - 0.45) * green * 1.3; return [f * (1 - w), f * (1 - w * 0.55), f * (1 - w * 1.05)]; };
type Tone = (p: V3, x: number, y: number) => V3;
const times = (c: Readonly<V3>, t: V3, f = 1): V3 => [c[0] * t[0] * f, c[1] * t[1] * f, c[2] * t[2] * f];

// ---------------------------------------------------------------- pictures cut from a grid

interface Cut { loops: V2[][]; w: number; h: number }
/** Walks round every patch of `ink` in the picture, with stone on the left. Corners are cut off by up to half a square, so steps of one square come out as a slope. */
function trace(rows: readonly string[], ink: string, cut: number): Cut {
  const H = rows.length, W = Math.max(...rows.map((r) => r.length)), on = (x: number, y: number) => ink.includes(rows[H - 1 - y]?.[x] ?? ".") && x >= 0 && y >= 0, next = new Map<string, V2[]>(), key = (p: V2) => `${p[0]},${p[1]}`, edge = (a: V2, b: V2) => { const q = next.get(key(a)); if (q) q.push(b); else next.set(key(a), [b]); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on(x, y)) { if (!on(x, y - 1)) edge([x, y], [x + 1, y]); if (!on(x + 1, y)) edge([x + 1, y], [x + 1, y + 1]); if (!on(x, y + 1)) edge([x + 1, y + 1], [x, y + 1]); if (!on(x - 1, y)) edge([x, y + 1], [x, y]); }
  const loops: V2[][] = [];
  for (const [k0] of next) while (next.get(k0)?.length) {
    const loop: V2[] = [], start = k0.split(",").map(Number) as V2; let at = start, dir: V2 = [0, 0];
    do { loop.push(at); const list = next.get(key(at))!; /* where two patches touch at a corner, stay with this one */ let i = 0; if (list.length > 1) i = list.findIndex((b) => dir[0] * (b[1] - at[1]) - dir[1] * (b[0] - at[0]) > 0); const to = list.splice(Math.max(0, i), 1)[0]!; dir = [to[0] - at[0], to[1] - at[1]]; at = to; } while (at[0] !== start[0] || at[1] !== start[1]);
    const straight = (l: V2[]) => l.filter((p, i) => { const a = l[(i + l.length - 1) % l.length]!, b = l[(i + 1) % l.length]!; return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1e-6; });
    let l = straight(loop); if (cut) l = straight(l.flatMap((p, i): V2[] => { const a = l[(i + l.length - 1) % l.length]!, b = l[(i + 1) % l.length]!, to = (q: V2): V2 => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.min(cut, L / 2) / L; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }; return [to(a), to(b)]; }).filter((p, i, all) => { const a = all[(i + all.length - 1) % all.length]!; return Math.hypot(p[0] - a[0], p[1] - a[1]) > 1e-6; }));
    loops.push(l);
  }
  for (const l of loops) ease(l, loops); return { loops, w: W, h: H };
}
/** Takes out the corners nobody would miss, the slightest first, so a curve is a few long strokes and not a stair of short ones. */
function ease(l: V2[], all: V2[][]) {
  const size = (i: number) => { const a = l[(i + l.length - 1) % l.length]!, b = l[i]!, c = l[(i + 1) % l.length]!, t = turn(a, b, c) / 2; if (Math.abs(t) > SLIGHT) return Infinity; const s = Math.sign(t) || 1; return all.some((o) => o.some((q) => q !== a && q !== b && q !== c && turn(a, b, q) * s >= 0 && turn(b, c, q) * s >= 0 && turn(c, a, q) * s >= 0)) ? Infinity : Math.abs(t); };
  while (l.length > 4) { let best = Infinity, at = -1; for (let i = 0; i < l.length; i++) { const s = size(i); if (s < best) { best = s; at = i; } } if (at < 0) return; l.splice(at, 1); }
}
const SLIGHT = 0.4;
const area = (l: V2[]) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]!; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2, turn = (a: V2, b: V2, c: V2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/** Fills in between the loops: the ones that go round the other way are holes. */
function fill(loops: V2[][]): { tris: number[] } {
  const pts = loops.flat(), first = loops.map((_, i) => loops.slice(0, i).reduce((s, l) => s + l.length, 0)), ring = (i: number) => loops[i]!.map((_, j) => first[i]! + j), outs = loops.map((l, i) => i).filter((i) => area(loops[i]!) > 0), tris: number[] = [];
  const within = (p: V2, l: V2[]) => { let c = false; l.forEach((a, i) => { const b = l[(i + 1) % l.length]!; if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; }); return c; }, crosses = (a: V2, b: V2, c: V2, d: V2) => turn(a, b, c) * turn(a, b, d) < -1e-9 && turn(c, d, a) * turn(c, d, b) < -1e-9;
  const same = (p: V2, q: V2) => p[0] === q[0] && p[1] === q[1], blocks = (q: V2, a: V2, b: V2, c: V2) => turn(a, b, q) > -1e-9 && turn(b, c, q) > -1e-9 && turn(c, a, q) > -1e-9 && !same(q, a) && !same(q, b) && !same(q, c);
  for (const o of outs) {
    let poly = ring(o); const holes = loops.map((_, i) => i).filter((i) => area(loops[i]!) < 0 && within(loops[i]![0]!, loops[o]!) && !outs.some((q) => q !== o && area(loops[q]!) < area(loops[o]!) && within(loops[i]![0]!, loops[q]!))).sort((a, b) => Math.max(...loops[b]!.map((p) => p[0])) - Math.max(...loops[a]!.map((p) => p[0])));
    // a hole is let in by a cut to the nearest corner that nothing stands in front of
    for (const h of holes) { const r = ring(h), walls = [poly, ...holes.map(ring)]; let best = [Infinity, 0, 0]; poly.forEach((a, i) => r.forEach((b, j) => { const L = Math.hypot(pts[a]![0] - pts[b]![0], pts[a]![1] - pts[b]![1]); if (L < best[0]! && !walls.some((w) => w.some((q, e) => crosses(pts[a]!, pts[b]!, pts[q]!, pts[w[(e + 1) % w.length]!]!)))) best = [L, i, j]; })); const [, i, j] = best as V3; poly = [...poly.slice(0, i + 1), ...r.slice(j), ...r.slice(0, j + 1), ...poly.slice(i)]; }
    for (let guard = 0; poly.length > 3 && guard < 900; guard++) {
      // corners in turn, so the pieces don't all fan out from one of them
      let ear = -1; for (let e = 0; e < poly.length && ear < 0; e++) { const i = (e + guard) % poly.length, a = poly[(i + poly.length - 1) % poly.length]!, b = poly[i]!, c = poly[(i + 1) % poly.length]!, A = pts[a]!, B = pts[b]!, C = pts[c]!, t = turn(A, B, C); if (t < -1e-9) continue; if (t < 1e-9 || !poly.some((q) => q !== a && q !== b && q !== c && blocks(pts[q]!, A, B, C))) ear = i; }
      if (ear < 0) break; const a = poly[(ear + poly.length - 1) % poly.length]!, b = poly[ear]!, c = poly[(ear + 1) % poly.length]!; if (Math.abs(turn(pts[a]!, pts[b]!, pts[c]!)) > 1e-9) tris.push(a, b, c); poly.splice(ear, 1);
    }
    if (poly.length === 3) tris.push(...poly);
  }
  return { tris };
}
export interface Picture { rows: readonly string[]; /** which squares are stone. Everything that isn't a dot or a blank unless told otherwise */ ink?: string; /** how much comes off each corner, in squares */ cut?: number }
export interface Stamp { /** metres a square */ cell: number; deep: number; tint: number | V3; flip?: boolean; green?: number; /** no edges, for paint */ flat?: boolean; /** how far the edges lean in, in squares */ lean?: number; s?: SurfaceId; plain?: boolean }
/** A picture ready to be put down: for every corner, where it is in squares, how far out (0 or 1), which way it faces and how light it is; then the triangles. */
interface Block { at: Float32Array; idx: number[]; w: number; h: number }
const blocks = new WeakMap<Picture, Map<number, Block>>();
function block(pic: Picture, flat: boolean, lean: number): Block {
  let mine = blocks.get(pic); if (!mine) blocks.set(pic, (mine = new Map())); const id = flat ? -1 : lean, had = mine.get(id); if (had) return had;
  const c = trace(pic.rows, pic.ink ?? "#", pic.cut ?? 0.5), out: number[] = [], rims: V2[][] = [];
  for (const l of c.loops) { const inset: V2[] = []; rims.push(inset); for (let i = 0; i < l.length; i++) { const p = l[i]!; if (!lean) { inset.push(p); continue; } const a = l[(i + l.length - 1) % l.length]!, z = l[(i + 1) % l.length]!, d = unit([p[0] - a[0], p[1] - a[1], 0]), w = unit([z[0] - p[0], z[1] - p[1], 0]), m: V2 = [-d[1] - w[1], d[0] + w[0]], room = 0.3 * Math.min(Math.hypot(p[0] - a[0], p[1] - a[1]), Math.hypot(z[0] - p[0], z[1] - p[1])), k = Math.min(lean, room) / Math.max(0.5, (m[0] * m[0] + m[1] * m[1]) / 2); inset.push([p[0] + m[0] * k, p[1] + m[1] * k]); } }
  // the front is filled in after its edges have moved, so no piece of it can turn over
  const inset = rims.flat(), idx = fill(rims).tris;
  for (const p of inset) out.push(p[0] - c.w / 2, p[1], 1, 0, 0, 1, 1);
  let e = 0; if (!flat) for (const l of c.loops) { for (let i = 0; i < l.length; i++) { const j = (i + 1) % l.length, d = unit([l[j]![0] - l[i]![0], l[j]![1] - l[i]![1], 0]), nx = d[1] * 0.94, ny = -d[0] * 0.94, k = out.length / 7; for (const [p, z, s] of [[l[i]!, 0, 0.5], [l[j]!, 0, 0.5], [inset[e + j]!, 1, 0.92], [inset[e + i]!, 1, 0.92]] as const) out.push(p[0] - c.w / 2, p[1], z, nx, ny, 0.34, s); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); } e += l.length; }
  const made = { at: Float32Array.from(out), idx, w: c.w, h: c.h }; mine.set(id, made); return made;
}
/** Puts a picture on a board, its foot in the middle at the board's own point. Carved, with edges that lean in and go dark at the bottom, or flat for a painting. */
export function stamp(g: Kit, board: Board, pic: Picture, o: Stamp) {
  const c = block(pic, !!o.flat, o.flat ? 0 : (o.lean ?? 0.1)), s = o.s ?? "concrete", b = batch(g, s), tile = surfaceOf(s).tile, col = typeof o.tint === "number" ? rgb(o.tint) : o.tint, q = o.cell, f = o.flip ? -1 : 1, { r, u, n } = board, base = b.pos.length / 3, A = c.at, high = c.h * q;
  const lo = o.plain ? ONE : age(board.o, o.green), hi = o.plain ? ONE : age(upon(board, 0, high), o.green);
  for (let i = 0; i < A.length; i += 7) {
    const x = A[i]! * q * f, y = A[i + 1]! * q, z = A[i + 2]! * o.deep, nx = A[i + 3]! * f, ny = A[i + 4]!, nz = A[i + 5]!, d = A[i + 6]!, t = y / high, px = board.o[0] + r[0] * x + u[0] * y + n[0] * z, py = board.o[1] + r[1] * x + u[1] * y + n[1] * z, pz = board.o[2] + r[2] * x + u[2] * y + n[2] * z;
    b.pos.push(px, py, pz); b.nor.push(r[0] * nx + u[0] * ny + n[0] * nz, r[1] * nx + u[1] * ny + n[1] * nz, r[2] * nx + u[2] * ny + n[2] * nz); b.uv.push((px * r[0] + py * r[1] + pz * r[2] + z * nx) / tile, (px * u[0] + py * u[1] + pz * u[2] + z * ny) / tile);
    b.col.push(col[0] * d * (lo[0] + (hi[0] - lo[0]) * t), col[1] * d * (lo[1] + (hi[1] - lo[1]) * t), col[2] * d * (lo[2] + (hi[2] - lo[2]) * t));
  }
  const I = c.idx; for (let i = 0; i < I.length; i += 3) if (o.flip) b.idx.push(base + I[i]!, base + I[i + 2]!, base + I[i + 1]!); else b.idx.push(base + I[i]!, base + I[i + 1]!, base + I[i + 2]!);
}
const ONE: V3 = [1, 1, 1];
/** Four mitred stones round a rectangle whose foot is in the middle at the board's point. */
export function frame(g: Kit, at: Board, w: number, h: number, band: number, deep: number, tint: number, s: SurfaceId = "concrete") {
  const q = (z: number, i: number): V3[] => [upon(at, -w / 2 + i, i, z), upon(at, w / 2 - i, i, z), upon(at, w / 2 - i, h - i, z), upon(at, -w / 2 + i, h - i, z)], e = Math.min(0.03, band * 0.2), R = [q(0, 0), q(deep, e), q(deep, band - e), q(0, band)], c = rgb(tint);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(g, s, [R[r]![i]!, R[r]![j]!, R[r + 1]![j]!, R[r + 1]![i]!], (p, _x, y) => times(c, age(p), r === 1 ? 1 : (r === 0) === (y < 0.5) ? 0.55 : 0.95)); }
}
/** Three or four corners, counter-clockwise from the front, with a colour for each: `f` gets the corner's place, and how far along and up it is from 0 to 1. */
export function quad(g: Kit, s: SurfaceId, P: readonly V3[], f: Tone, shiftUv: V2 = [0, 0]) {
  const b = batch(g, s), t = surfaceOf(s).tile, [A, B] = P as [V3, V3], D = P[P.length - 1]!, m = cross([B[0] - A[0], B[1] - A[1], B[2] - A[2]], [D[0] - A[0], D[1] - A[1], D[2] - A[2]]); if (Math.abs(m[0]) + Math.abs(m[1]) + Math.abs(m[2]) < 1e-9) return; const n = unit(m), a: V3 = [Math.abs(n[0]), Math.abs(n[1]), Math.abs(n[2])], i = b.pos.length / 3;
  const flat = a[1] > 0.75, side = a[0] > a[2]; for (let j = 0; j < P.length; j++) { const p = P[j]!; vertex(b, p[0], p[1], p[2], n[0], n[1], n[2], (!flat && side ? p[2] : p[0]) / t + shiftUv[0], (flat ? p[2] : p[1]) / t + shiftUv[1], f(p, j === 1 || j === 2 ? 1 : 0, j > 1 ? 1 : 0)); }
  b.idx.push(i, i + 1, i + 2); if (P.length > 3) b.idx.push(i, i + 2, i + 3);
}
/** A stretch of a board in squares, so its colour can change across it. */
export function sheet(g: Kit, s: SurfaceId, at: Board, x0: number, x1: number, y0: number, y1: number, nx: number, ny: number, f: Tone) {
  const b = batch(g, s), t = surfaceOf(s).tile, base = b.pos.length / 3, { r, u, n } = at; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = i / nx, y = j / ny, p = upon(at, x0 + (x1 - x0) * x, y0 + (y1 - y0) * y); vertex(b, p[0], p[1], p[2], n[0], n[1], n[2], (p[0] * r[0] + p[1] * r[1] + p[2] * r[2]) / t, (p[0] * u[0] + p[1] * u[1] + p[2] * u[2]) / t, f(p, x, y)); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = base + j * (nx + 1) + i, w = nx + 1; b.idx.push(q, q + 1, q + w + 1, q, q + w + 1, q + w); }
}
/** Slabs laid over a board from 0,0 to `w`,`h` with a joint round each: courses about `high`, each stone about `long`, every one from another bed. `rim` metres of worn edge lead down into the joint. */
export function slabs(g: Kit, s: SurfaceId, at: Board, w: number, h: number, long: number, high: number, tint: number, o: { up?: number; rim?: number; gap?: number; green?: number; vary?: number; skip?: (x: number, y: number) => boolean } = {}) {
  const l = luck(at.o, 311), rows = Math.max(1, Math.round(h / high)), H = h / rows, up = o.up ?? 0.014, rim = o.rim ?? 0.03, gap = (o.gap ?? 0.02) / 2, c = rgb(tint), vary = o.vary ?? 0.13;
  for (let j = 0; j < rows; j++) for (let x = j % 2 ? -long * l(0.3, 0.6) : 0; x < w - 0.02; ) {
    const L = long * l(0.75, 1.25), a = Math.max(0, x) + gap, e = w - x - L < long * 0.35 ? w : x + L, b = Math.min(w, e) - gap; x = e; if (b - a < 0.08) continue; const y0 = j * H + gap, y1 = (j + 1) * H - gap, f = l(1 - vary, 1 + vary), warm = l(-0.05, 0.05), uv: V2 = [l(), l()]; if (o.skip?.((a + b) / 2, (y0 + y1) / 2)) continue; stone(g, s, at, a, b, y0, y1, up, rim, (p) => { const q = age(p, o.green); return [c[0] * q[0] * (f + warm), c[1] * q[1] * f, c[2] * q[2] * (f - warm)]; }, uv);
  }
}
/** One slab with worn edges: 10 triangles, or 2 with no `rim`. */
export function stone(g: Kit, s: SurfaceId, at: Board, a: number, b: number, y0: number, y1: number, up: number, rim: number, f: (p: V3) => V3, uv: V2 = [0, 0]) {
  const r = Math.min(rim, (b - a) / 4, (y1 - y0) / 4), I = [upon(at, a + r, y0 + r, up), upon(at, b - r, y0 + r, up), upon(at, b - r, y1 - r, up), upon(at, a + r, y1 - r, up)], C = I.map(f); let n = 0; quad(g, s, I, () => C[n++]!, uv); if (!rim) return;
  const O = [upon(at, a, y0), upon(at, b, y0), upon(at, b, y1), upon(at, a, y1)];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(g, s, [O[i]!, O[j]!, I[j]!, I[i]!], (_p, x, y) => { const q = C[x ? j : i]!, d = y ? 1.06 : 0.5; return [q[0] * d, q[1] * d, q[2] * d]; }, uv); }
}
/** A ragged patch where paint or plaster has come away, or where some is left. `edge` keeps it from going past a line, 1 for the top of a band and -1 for its foot. */
export function flake(g: Kit, s: SurfaceId, at: Board, x: number, y: number, rx: number, ry: number, tint: number, l: Luck, n = 8, edge = 0) {
  const c = rgb(tint, l(0.85, 1.1)), b = batch(g, s), t = surfaceOf(s).tile, base = b.pos.length / 3, put = (u: number, v: number) => { const q = upon(at, u, v), w = age(q); vertex(b, q[0], q[1], q[2], at.n[0], at.n[1], at.n[2], (q[0] * at.r[0] + q[2] * at.r[2]) / t, (q[1] * at.u[1] + q[0] * at.u[0] + q[2] * at.u[2]) / t, times(c, w)); };
  put(x, y); for (let i = 0; i < n; i++) { const a = edge ? (i / (n - 1) + (edge > 0 ? 1 : 0)) * Math.PI : ((i + l(0, 0.7)) / n) * Math.PI * 2, r = l(0.6, 1.1); put(x + Math.cos(a) * r * rx, y + Math.sin(a) * r * ry); } for (let i = 1; i < (edge ? n : n + 1); i++) b.idx.push(base, base + i, base + (i % n) + 1);
}

// ---------------------------------------------------------------- stones with weight

export interface Rock { yaw?: number; /** how much is worn off its upright edges */ round?: number; /** and off its top and bottom edges */ rim?: number; /** the bottom edge shows, and not only the top one */ foot?: boolean; /** something stands on it */ topless?: boolean; green?: number; s?: SurfaceId; /** its top is this much smaller all round */ taper?: number; plain?: boolean; low?: number; /** it stands out over what holds it up, so its underside shows */ under?: boolean }
/** `m` nearer to nought, and never past it. */
const near0 = (v: number, m: number) => v - Math.sign(v) * Math.min(m, Math.abs(v));
/** One dressed stone with worn corners, 38 triangles, standing with the middle of its foot at `p`. No scan lies the same way on two of them. */
export function rock(g: Kit, p: V3, w: number, h: number, d: number, tint: number, o: Rock = {}) {
  const s = o.s ?? "concrete", b = batch(g, s), t = surfaceOf(s).tile, l = luck(p, 77), c = rgb(tint, l(0.92, 1.06)), R = new Turned(o.yaw), r = Math.min(o.round ?? 0.05, w / 4, d / 4), e = Math.min(o.rim ?? 0.04, h / 4), du = l(0, 3), dv = l(0, 3), T = o.taper ?? 0;
  const X = w / 2, Z = d / 2, ring: [number, number, number, number][] = [[X - r, Z, 0, 1], [r - X, Z, 0, 1], [-X, Z - r, -1, 0], [-X, r - Z, -1, 0], [r - X, -Z, 0, -1], [X - r, -Z, 0, -1], [X, r - Z, 1, 0], [X, Z - r, 1, 0]];
  const rows: [number, number, number, number][] = [...(o.foot ? [[0, e, -1, 0.62] as [number, number, number, number]] : []), [o.foot ? e : 0, 0, 0, o.low ?? 0.72], ...(o.topless && !o.foot ? [[h, 0, 0, 1] as [number, number, number, number]] : [[h - e, 0, 0, 1], [h, e, 1, 1.08]] as [number, number, number, number][])];
  /* it ages by its four sides, foot and top, which is enough for one stone */ const worn = [0, 1, 2, 3].map((i): V3 => (o.plain ? ONE : age([p[0] + (i & 1 ? X : -X), p[1] + (i & 2 ? h : 0), p[2] + (i & 1 ? Z : -Z)], o.green))) as [V3, V3, V3, V3];
  const put = (x: number, y: number, z: number, nx: number, ny: number, nz: number, side: boolean, f: number) => { const px = R.x(x, 0, z) + p[0], pz = R.z(x, 0, z) + p[2], u = (x / X + z / Z) / 4 + 0.5, w = y / h, m = (j: 0 | 1 | 2) => (worn[0][j] * (1 - u) + worn[1][j] * u) * (1 - w) + (worn[2][j] * (1 - u) + worn[3][j] * u) * w, a: V3 = [m(0), m(1), m(2)]; vertex(b, px, p[1] + y, pz, R.x(nx, 0, nz), ny, R.z(nx, 0, nz), (side ? z : x) / t + du, (ny > 0.9 ? z : y) / t + dv, times(c, a, f)); };
  for (let i = 0; i < 8; i++) { const A = ring[i]!, B = ring[(i + 1) % 8]!, side = Math.abs(A[2]) + Math.abs(B[2]) > Math.abs(A[3]) + Math.abs(B[3]); for (let j = 0; j + 1 < rows.length; j++) { const k = b.pos.length / 3; for (const [v, q] of [[A, rows[j]!], [A, rows[j + 1]!], [B, rows[j + 1]!], [B, rows[j]!]] as const) { const m = q[1] + T * (q[0] / h), x = near0(v[0], m), z = near0(v[1], m), up = q[2]; put(x, q[0], z, up ? v[2] * 0.4 : v[2], up * 0.92, up ? v[3] * 0.4 : v[3], side, q[3]); } b.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); } }
  if (o.under) { const k = b.pos.length / 3, m = o.foot ? e : 0; for (const v of ring) put(near0(v[0], m), 0, near0(v[1], m), 0, -1, 0, false, 0.55); for (let i = 1; i < 7; i++) b.idx.push(k, k + i, k + i + 1); }
  if (o.topless) return; const k = b.pos.length / 3; for (const v of ring) { const m = e + T; put(near0(v[0], m), h, near0(v[1], m), 0, 1, 0, false, 1.04); } for (let i = 1; i < 7; i++) b.idx.push(k, k + i + 1, k + i);
}

// ---------------------------------------------------------------- wood and rope

/** The boards on the scan, by where they start and end up it, so one board never shows the gap between two. */
const GRAIN: readonly V2[] = [[0.115, 0.21], [0.23, 0.3], [0.32, 0.41], [0.44, 0.52], [0.545, 0.62], [0.645, 0.74], [0.765, 0.855]];
/** A sawn board from `a` to `b` with its grain along it. `up` is the way its broad side faces. */
export function plank(g: Kit, a: V3, b: V3, w: number, t: number, tint: number, l: Luck, o: { up?: V3; under?: boolean; ends?: boolean; s?: SurfaceId } = {}) {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), f: V3 = [d[0] / L, d[1] / L, d[2] / L], e = unit(cross(o.up ?? [0, 1, 0], f)), n = cross(f, e), q = batch(g, o.s ?? "woodLight"), c = rgb(tint, l(0.78, 1.12)), warm = l(-0.05, 0.05), row = l.pick(GRAIN), u0 = l(0, 1), u1 = u0 + L / 1.6, h = w / 2;
  const at = (p: V3, x: number, y: number): V3 => [p[0] + e[0] * x + n[0] * y, p[1] + e[1] * x + n[1] * y, p[2] + e[2] * x + n[2] * y], face = (P: V3[], m: V3, uv: V2[], k: number) => { const i = q.pos.length / 3; P.forEach((p, j) => vertex(q, p[0], p[1], p[2], m[0], m[1], m[2], uv[j]![0], uv[j]![1], [c[0] * k * (1 + warm), c[1] * k, c[2] * k * (1 - warm)])); q.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); }, edge: V2 = [row[0] + 0.01, row[0] + 0.03], neg = (v: V3): V3 => [-v[0], -v[1], -v[2]];
  face([at(a, -h, 0), at(b, -h, 0), at(b, h, 0), at(a, h, 0)], n, [[u0, row[0]], [u1, row[0]], [u1, row[1]], [u0, row[1]]], 1);
  for (const s of [-1, 1]) { const P = [at(a, s * h, -t), at(b, s * h, -t), at(b, s * h, 0), at(a, s * h, 0)]; face(s < 0 ? P : [P[1]!, P[0]!, P[3]!, P[2]!], s > 0 ? e : neg(e), [[u0, edge[0]], [u1, edge[0]], [u1, edge[1]], [u0, edge[1]]], 0.7); }
  if (o.under) face([at(a, h, -t), at(b, h, -t), at(b, -h, -t), at(a, -h, -t)], neg(n), [[u0, row[0]], [u1, row[0]], [u1, row[1]], [u0, row[1]]], 0.75);
  if (o.ends !== false) for (const s of [0, 1]) { const p = s ? b : a, P = [at(p, -h, -t), at(p, h, -t), at(p, h, 0), at(p, -h, 0)]; face(s ? P : [P[1]!, P[0]!, P[3]!, P[2]!], s ? f : neg(f), [[u0, edge[0]], [u0 + w / 1.6, edge[0]], [u0 + w / 1.6, edge[1]], [u0, edge[1]]], 0.6); }
}
/** Rope, vine or string through some points, `n` sides. */
export function cord(g: Kit, pts: readonly V3[], r: number, tint: number, n = 4, s: SurfaceId = "thatch") {
  const b = batch(g, s), c = rgb(tint), base = b.pos.length / 3; let run = 0, last: V3 | null = null;
  pts.forEach((p, i) => { const q = pts[Math.min(pts.length - 1, i + 1)]!, o = pts[Math.max(0, i - 1)]!, d = unit([q[0] - o[0], q[1] - o[1], q[2] - o[2]]), from: V3 = last ? cross(d, last) : [0, 0, 0], e = last ? unit(cross(from, d)) : unit(cross(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d)), f = cross(d, e); last = e; if (i) { const w = pts[i - 1]!; run += Math.hypot(p[0] - w[0], p[1] - w[1], p[2] - w[2]); } for (let j = 0; j <= n; j++) { const a = (j / n) * Math.PI * 2 + 0.6, x = Math.cos(a), y = Math.sin(a), m: V3 = [e[0] * x + f[0] * y, e[1] * x + f[1] * y, e[2] * x + f[2] * y], k = 0.62 + 0.5 * Math.max(0, m[1]); vertex(b, p[0] + m[0] * r, p[1] + m[1] * r, p[2] + m[2] * r, m[0], m[1], m[2], (j / n) * 0.08, run * 1.2, [c[0] * k, c[1] * k, c[2] * k]); } });
  const w = n + 1; for (let i = 0; i + 1 < pts.length; i++) for (let j = 0; j < n; j++) { const q = base + i * w + j; b.idx.push(q, q + 1, q + w + 1, q, q + w + 1, q + w); }
}
