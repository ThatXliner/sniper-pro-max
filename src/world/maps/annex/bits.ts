/** What everything small in Night Shift is put together from. All of it is only looked at, so hand it the kit that `seen` or `instead` gives you. */
import { linear, type Batch, type Kit } from "../../kit";
import { DRINK_PARTS, DRINK_SHEET, type DrinkCell, type DrinkPart } from "../../marks";
import { spot, yawOf, type Dir, type Face } from "../../parts/forms";
import { within } from "../../parts/hand";
import { batch, mix, noise, type V2, type V3 } from "../../parts/mesh";
import { letters, textWidth } from "../../steelwork";
import { surfaceOf, type SurfaceId } from "../../surfaces";

export type Rect = readonly [x0: number, x1: number, y0: number, y1: number];
export const TEAL = 0x2e8a8a, DEEP = 0x1f5558, CREAM = 0xd8d4c4, INK = 0x15191c, STEEL = 0x9aa2a5, SUN = 0xe8b02e, RED = 0xb63a28;

/** Where the thing being built has its feet, how high that is on the map, and whether it hangs on a wall. `placed` and `hang` keep these up to date. */
let feet = 0, onWall = false;
/** Nobody's eyes get lower than this, so whatever faces down below it is left out. */
const EYES = 0.5;
/** Sides of a box, to leave out the ones that nobody can get to see. */
export const HIDE = { right: 1, left: 2, top: 4, under: 8, front: 16, back: 32 } as const;
type Lit = Batch & { fade?: number[] };
/** One face of four corners, straight into the batch. */
function face(b: Batch, tile: number, c: Readonly<V3>, nx: number, ny: number, nz: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, dx: number, dy: number, dz: number) {
  const v = b.pos.length / 3; b.pos.push(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz); b.nor.push(nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz); b.col.push(c[0], c[1], c[2], c[0], c[1], c[2], c[0], c[1], c[2], c[0], c[1], c[2]); b.idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
  if (nx) b.uv.push(az / tile, ay / tile, bz / tile, by / tile, cz / tile, cy / tile, dz / tile, dy / tile); else if (ny) b.uv.push(ax / tile, az / tile, bx / tile, bz / tile, cx / tile, cz / tile, dx / tile, dz / tile); else b.uv.push(ax / tile, ay / tile, bx / tile, by / tile, cx / tile, cy / tile, dx / tile, dy / tile);
}
/** Plain box standing at x, y, z. 12 triangles at most: its underside stays out where nobody can look up at it, its back where it's against a wall, and `hide` takes more. Edges are only rounded from 2 cm up, where you can tell. */
export function box(g: Kit, s: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, tint: number, bevel = 0, hide = 0) {
  if (bevel >= 0.02) return g.box(s, x, y, z, w, h, d, { solid: false, bevel, tint });
  const b = batch(g, s), tile = surfaceOf(s).tile, c = linear(tint), x0 = x - w / 2, x1 = x + w / 2, y1 = y + h, z0 = z - d / 2, z1 = z + d / 2;
  if (!(hide & 1)) face(b, tile, c, 1, 0, 0, x1, y, z0, x1, y1, z0, x1, y1, z1, x1, y, z1);
  if (!(hide & 2)) face(b, tile, c, -1, 0, 0, x0, y, z0, x0, y, z1, x0, y1, z1, x0, y1, z0);
  if (!(hide & 4)) face(b, tile, c, 0, 1, 0, x0, y1, z0, x0, y1, z1, x1, y1, z1, x1, y1, z0);
  if (!(hide & 8) && feet + y > EYES) face(b, tile, c, 0, -1, 0, x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1);
  if (!(hide & 16)) face(b, tile, c, 0, 0, 1, x0, y, z1, x1, y, z1, x1, y1, z1, x0, y1, z1);
  if (!(hide & 32) && !(onWall && z0 < 0.03)) face(b, tile, c, 0, 0, -1, x0, y, z0, x0, y1, z0, x1, y1, z0, x1, y, z0);
}
/** A cushion: a box that is only soft along the top of its front, and has no back or underside. 12 triangles. */
export function pad(g: Kit, s: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, tint: number, r = 0.035) {
  const b = batch(g, s), tile = surfaceOf(s).tile, c = linear(tint), x0 = x - w / 2, x1 = x + w / 2, y1 = y + h, z0 = z - d / 2, z1 = z + d / 2, i = 0.6, o = 0.8;
  face(b, tile, c, 0, 0, 1, x0, y, z1, x1, y, z1, x1, y1 - r, z1, x0, y1 - r, z1); face(b, tile, c, 0, o, i, x0, y1 - r, z1, x1, y1 - r, z1, x1, y1, z1 - r, x0, y1, z1 - r); face(b, tile, c, 0, 1, 0, x0, y1, z1 - r, x1, y1, z1 - r, x1, y1, z0, x0, y1, z0);
  face(b, tile, c, -1, 0, 0, x0, y, z0, x0, y, z1, x0, y1 - r, z1, x0, y1 - r, z0); face(b, tile, c, 1, 0, 0, x1, y, z1, x1, y, z0, x1, y1 - r, z0, x1, y1 - r, z1); face(b, tile, c, -1, 0, 0, x0, y1 - r, z0, x0, y1 - r, z1, x0, y1, z1 - r, x0, y1, z0); face(b, tile, c, 1, 0, 0, x1, y1 - r, z1, x1, y1 - r, z0, x1, y1, z0, x1, y1, z1 - r);
}
const SIDES = [5, 1, 3, 5, 3, 7, 0, 4, 6, 0, 6, 2, 6, 7, 3, 6, 3, 2, 0, 1, 5, 0, 5, 4, 4, 5, 7, 4, 7, 6, 1, 0, 2, 1, 2, 3] as const;
/** The box that feet, bullets and the bake know of, corner for corner what `k.box` tells them, for where something better is drawn: nothing is built only to be thrown away. */
export function shape(k: Kit, s: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, o: { tint?: number; solid?: boolean } = {}) {
  const c = linear(o.tint ?? 0xffffff), cy = y + h / 2, P: V3[] = []; for (let i = 0; i < 8; i++) P.push([x + (i & 1 ? w / 2 : -w / 2), cy + (i & 2 ? h / 2 : -h / 2), z + (i & 4 ? d / 2 : -d / 2)]);
  for (let i = 0; i < 36; i += 3) k.tri(s, P[SIDES[i]!]!, P[SIDES[i + 1]!]!, P[SIDES[i + 2]!]!, c, o.solid ?? true);
}
/** The same, given by its ends. */
export const slabShape = (k: Kit, s: SurfaceId, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, o: { tint?: number; solid?: boolean } = {}) => shape(k, s, (x0 + x1) / 2, Math.min(y0, y1), (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), o);
/** An upright cylinder as feet, bullets and the bake know it, the same as `k.cyl` tells them. */
export function tubeShape(k: Kit, s: SurfaceId, x: number, y: number, z: number, r0: number, r1: number, h: number, seg: number, o: { tint?: number; solid?: boolean } = {}) {
  const c = linear(o.tint ?? 0xffffff), solid = o.solid ?? true, ring = (r: number, up: number) => Array.from({ length: seg }, (_, i): V3 => { const a = (i / seg) * Math.PI * 2; return [x + Math.cos(a) * r, y + up, z + Math.sin(a) * r]; }), lo = ring(r0, 0), hi = ring(r1, h);
  for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; k.tri(s, lo[i]!, hi[i]!, hi[j]!, c, solid); k.tri(s, lo[i]!, hi[j]!, lo[j]!, c, solid); if (i > 0 && i < seg - 1) { k.tri(s, hi[0]!, hi[j]!, hi[i]!, c, solid); k.tri(s, lo[0]!, lo[i]!, lo[j]!, c, solid); } }
}
/** An upright tube with nothing on its ends, drawn just as `k.cyl` draws one. */
export function tube(g: Kit, s: SurfaceId, x: number, y: number, z: number, r: number, h: number, seg: number, tint: number) {
  const { pos, nor, uv, col, idx } = batch(g, s), v = pos.length / 3, tile = surfaceOf(s).tile, c = linear(tint), up = h / tile, ring = round(seg);
  for (let i = 0; i <= seg; i++) { const [nx, nz] = ring[i % seg]!, px = x + nx * r, pz = z + nz * r, u = ((i / seg) * Math.PI * 2 * r) / tile; pos.push(px, y, pz, px, y + h, pz); nor.push(nx, 0, nz, nx, 0, nz); uv.push(u, 0, u, up); col.push(c[0], c[1], c[2], c[0], c[1], c[2]); }
  for (let i = 0, q = v; i < seg; i++, q += 2) idx.push(q, q + 1, q + 3, q, q + 3, q + 2);
}
/** The climb along z that `k.stairs` tells feet and the bake about, `way` 1 going up towards +z. */
export function stairShape(k: Kit, s: SurfaceId, x: number, y: number, z: number, way: 1 | -1, width: number, run: number, rise: number) {
  const n = Math.max(2, Math.round(rise / 0.2)), sr = run / n, sh = rise / n, at = (t: number, side: number, h: number): V3 => [x + side, y + h, z + way * t], hw = width / 2, c = linear(0xffffff);
  for (let i = 0; i < n; i++) shape(k, s, x, y, z + way * (sr * (i + 0.5)), width, sh * (i + 1), sr, { solid: false });
  const a = at(0, -hw, 0), b = at(0, hw, 0), t0 = at(run, -hw, rise), t1 = at(run, hw, rise), g0 = at(run, -hw, 0), g1 = at(run, hw, 0); for (const q of [[a, b, t1], [a, t1, t0], [g0, t0, t1], [g0, t1, g1], [a, t0, g0], [b, g1, t1]] as [V3, V3, V3][]) k.tri(s, q[0], q[1], q[2], c, true);
}
/** A box that stops things and is drawn, without the sides that `hide` names. */
export function block(k: Kit, s: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, o: { tint?: number; solid?: boolean } = {}, hide = 0) { shape(k, s, x, y, z, w, h, d, o); box(k, s, x, y, z, w, h, d, o.tint ?? 0xffffff, 0, hide); }
/** `on` from the shared parts, without the side that lies against the wall. */
export function on(f: Face, m: SurfaceId, u: number, y: number, o: number, wide: number, high: number, deep: number, opt: { tint: number; bevel?: number; hide?: number }) {
  const out = f.side[1] === "+" ? 1 : -1, p = f.at + out * o, back = o - deep / 2 < 0.03 ? 1 : 0;
  if (f.side[0] === "x") box(f.k, m, p, y, u, deep, high, wide, opt.tint, opt.bevel, (opt.hide ?? 0) | (back && (out > 0 ? HIDE.left : HIDE.right))); else box(f.k, m, u, y, p, wide, high, deep, opt.tint, opt.bevel, (opt.hide ?? 0) | (back && (out > 0 ? HIDE.back : HIDE.front)));
}
/** What the shared `placed` does, for a kit that only draws: no solid shapes, lamps or props to look after, and one number at a time. */
export function placed(k: Kit, p: V3, yaw: number, make: () => void, o: { pitch?: number; roll?: number } = {}) {
  if (!k.drawnOnly) throw new Error("only for what's looked at");
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(o.pitch ?? 0), sp = Math.sin(o.pitch ?? 0), cr = Math.cos(o.roll ?? 0), sr = Math.sin(o.roll ?? 0), [px, py, pz] = p;
  const a = cy * cr + sy * sp * sr, b = -cy * sr + sy * sp * cr, c = sy * cp, d = cp * sr, e = cp * cr, f = -sp, g = -sy * cr + cy * sp * sr, h = sy * sr + cy * sp * cr, i = cy * cp;
  const was: number[] = [], loose = k.loose, low = feet, hung = onWall; for (const q of k.batches.values()) was.push(q.pos.length); let at = 0;
  feet += py; onWall = false; try { within(([x, y, z]) => [px + a * x + b * y + c * z, py + d * x + e * y + f * z, pz + g * x + h * y + i * z], make); } finally { feet = low; onWall = hung; }
  for (const q of k.batches.values()) {
    const { pos, nor } = q, n = pos.length;
    for (let j = was[at++] ?? 0; j < n; j += 3) { const x = pos[j]!, y = pos[j + 1]!, z = pos[j + 2]!, u = nor[j]!, v = nor[j + 1]!, w = nor[j + 2]!; pos[j] = px + a * x + b * y + c * z; pos[j + 1] = py + d * x + e * y + f * z; pos[j + 2] = pz + g * x + h * y + i * z; nor[j] = a * u + b * v + c * w; nor[j + 1] = d * u + e * v + f * w; nor[j + 2] = g * u + h * v + i * w; }
  }
  k.carry(loose, ([x, y, z]) => [px + a * x + b * y + c * z, py + d * x + e * y + f * z, pz + g * x + h * y + i * z], ([u, v, w]) => [a * u + b * v + c * w, d * u + e * v + f * w, g * u + h * v + i * w]);
}
/** Something flat in any colour, off the drinks sheet's plain patches. `lit` is 1 for paint, and past that it shines by itself. */
export function print(g: Kit, pts: readonly V3[], tint: number | Readonly<V3>, lit: number | number[] = 1, cell: DrinkCell | DrinkPart = "plain", at?: V2[]) {
  const q = typeof cell === "string" ? DRINK_PARTS[cell] : cell, b = batch(g, "drinks") as Lit, base = b.pos.length / 3, c = typeof tint === "number" ? linear(tint) : tint, [p0, p1, p2] = pts as [V3, V3, V3], ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2], bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
  let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const L = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1, fade = (b.fade ??= []); nx /= L; ny /= L; nz /= L;
  for (let i = 0; i < pts.length; i++) { const p = pts[i]!, u = at ? at[i]![0] : 0.5, v = at ? at[i]![1] : 0.5; b.pos.push(p[0], p[1], p[2]); b.nor.push(nx, ny, nz); b.uv.push((q[0] + 0.75 + (q[2] - 1.5) * u) / DRINK_SHEET, 1 - (q[1] + q[3] - 0.75 - (q[3] - 1.5) * v) / DRINK_SHEET); b.col.push(c[0], c[1], c[2]); fade.push(typeof lit === "number" ? lit : lit[i]!); }
  for (let i = 1; i < pts.length - 1; i++) b.idx.push(base, base + i, base + i + 1);
}
const WHOLE: V2[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
/** Four corners facing +z in one colour, straight onto the sheet. */
function patch(g: Kit, ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number, z: number, tint: number, lit: number | number[], cell: DrinkPart) {
  const q = DRINK_PARTS[cell], b = batch(g, "drinks") as Lit, v = b.pos.length / 3, c = linear(tint), s = (q[0] + q[2] / 2) / DRINK_SHEET, t = 1 - (q[1] + q[3] / 2) / DRINK_SHEET, fade = (b.fade ??= []);
  b.pos.push(ax, ay, z, bx, by, z, cx, cy, z, dx, dy, z); b.nor.push(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1); b.uv.push(s, t, s, t, s, t, s, t); b.col.push(c[0], c[1], c[2], c[0], c[1], c[2], c[0], c[1], c[2], c[0], c[1], c[2]); if (typeof lit === "number") fade.push(lit, lit, lit, lit); else fade.push(lit[0]!, lit[1]!, lit[2]!, lit[3]!); b.idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
}
/** An upright patch facing +z. */
export const plate = (g: Kit, [x0, x1, y0, y1]: Rect, z: number, tint: number, lit: number | number[] = 1, cell: DrinkPart = "plain") => { if (x1 < x0) [x0, x1] = [x1, x0]; patch(g, x0, y0, x1, y0, x1, y1, x0, y1, z, tint, lit, cell); };
/** A picture off the drinks sheet, facing +z. */
export const picture = (g: Kit, [x0, x1, y0, y1]: Rect, z: number, cell: DrinkPart, lit = 1, tint = 0xffffff) => print(g, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], tint, lit, cell, WHOLE);
/** A line from a to b, as wide as you say, facing +z. */
export function line(g: Kit, a: V2, b: V2, z: number, wide: number, tint: number, lit = 1) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (-(b[1] - a[1]) / L) * wide * 0.5, y = ((b[0] - a[0]) / L) * wide * 0.5; patch(g, a[0] - x, a[1] - y, b[0] - x, b[1] - y, b[0] + x, b[1] + y, a[0] + x, a[1] + y, z, tint, lit, "plain"); }
const rounds = new Map<number, V2[]>(), round = (n: number) => { let r = rounds.get(n); if (!r) rounds.set(n, (r = Array.from({ length: n }, (_, i): V2 => [Math.cos((i / n) * Math.PI * 2), Math.sin((i / n) * Math.PI * 2)]))); return r; };
/** A dot, facing +z. */
export const dotAt = (g: Kit, x: number, y: number, z: number, r: number, tint: number, lit = 1, n = 8) => print(g, round(n).map(([c, s]): V3 => [x + c * r, y + s * r, z]), tint, lit);
/** The strokes of a letter, each run on where it bends into the next just as far as the corner needs, so that there's no notch and nothing sticks out. */
function joined(all: readonly V2[][]): V2[][] {
  // letters() puts a round dot between two strokes that meet
  const way = (q: V2[]): V2 => { const x = q[1]![0] - q[0]![0], y = q[1]![1] - q[0]![1], L = Math.hypot(x, y) || 1; return [x / L, y / L]; };
  const mid = (q: V2[], end: number): V2 => { const [a, b] = end > 0 ? [q[1]!, q[2]!] : [q[0]!, q[3]!]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  return all.flatMap((q, i) => {
    if (q.length !== 4) return []; const [a, b, c, d] = q as [V2, V2, V2, V2], [x, y] = way(q), half = Math.hypot(d[0] - a[0], d[1] - a[1]) / 2;
    const run = (step: number) => {
      let other = i + 2 * step, had = 0;
      if (all[i + step]?.length !== 8) { let j = i; while (all[j - step]?.length === 8) j -= 2 * step; const [m, n] = [mid(q, step), mid(all[j]!, -step)]; if (j === i || Math.hypot(m[0] - n[0], m[1] - n[1]) > half * 3) return 0; other = j; had = half; } // a loop ends where it began
      const o = way(all[other]!), dot = o[0] * x + o[1] * y; return half * (dot < -0.5 ? 0.3 : Math.min(1, Math.sqrt((1 - dot) / (1 + dot)))) - had;
    }, e = run(-1), f = run(1);
    return [[[a[0] - x * e, a[1] - y * e], [b[0] + x * f, b[1] + y * f], [c[0] + x * f, c[1] + y * f], [d[0] - x * e, d[1] - y * e]]];
  });
}
const words = new Map<string, V2[][]>();
/** The strokes of some words one metre high, from 0, 0. Worked out once for each, since the same few hang everywhere. */
export function strokes(text: string, bold: number) { const id = `${bold} ${text}`; let w = words.get(id); if (!w) words.set(id, (w = joined(letters(text, 0, 0, 1, bold)))); return w; }
/** Words facing +z, `size` high, from x on, or round it with `mid`. Capitals, digits, - ! and a full stop. */
export function say(g: Kit, text: string, x: number, y: number, z: number, size: number, tint: number, o: { lit?: number; mid?: boolean; bold?: number; s?: SurfaceId } = {}) {
  const X = o.mid ? x - textWidth(text, size) / 2 : x;
  for (const [a, b, c, d] of strokes(text, o.bold ?? 0.16) as [V2, V2, V2, V2][]) {
    const ax = X + a[0] * size, ay = y + a[1] * size, bx = X + b[0] * size, by = y + b[1] * size, cx = X + c[0] * size, cy = y + c[1] * size, dx = X + d[0] * size, dy = y + d[1] * size;
    if (o.s) face(batch(g, o.s), surfaceOf(o.s).tile, linear(tint), 0, 0, 1, ax, ay, z, bx, by, z, cx, cy, z, dx, dy, z); else patch(g, ax, ay, bx, by, cx, cy, dx, dy, z, tint, o.lit ?? 1, "plain");
  }
}
/** Which way to go, facing +z: 1 is right and -1 left. */
export function arrow(g: Kit, x: number, y: number, z: number, size: number, way: 1 | -1, tint: number, o: { lit?: number; s?: SurfaceId } = {}) {
  const h = size / 2, tri: V2[] = way > 0 ? [[x + h, y], [x, y + h], [x, y - h]] : [[x - h, y], [x, y - h], [x, y + h]], bar: V2[] = way > 0 ? [[x - h, y - h * 0.32], [x, y - h * 0.32], [x, y + h * 0.32], [x - h, y + h * 0.32]] : [[x, y - h * 0.32], [x + h, y - h * 0.32], [x + h, y + h * 0.32], [x, y + h * 0.32]];
  for (const q of [tri, bar]) { const p = q.map(([u, v]): V3 => [u, v, z]); if (o.s) g.poly(o.s, p, [0, 0, 1], q, tint, false, false); else print(g, p, tint, o.lit ?? 1); }
}

/** Builds something against a wall: +x runs right as you look at it, +z comes out. */
export const hang = (f: Face, u: number, y: number, make: (g: Kit) => void) => placed(f.k, spot(f, u, y, 0), yawOf(f.side), () => { onWall = true; make(f.k); });
/** The stretches of `from` to `to` that no gap takes. */
export function between(from: number, to: number, gaps: readonly V2[]): V2[] { const out: V2[] = []; let at = from; for (const [a, b] of [...gaps].sort((p, q) => p[0] - q[0])) { if (a - at > 0.05) out.push([at, Math.min(a, to)]); at = Math.max(at, b); } if (to - at > 0.05) out.push([at, to]); return out; }
const RIGHT: Record<Dir, 1 | -1> = { "x+": -1, "x-": 1, "z+": 1, "z-": -1 };
/** A coat of paint on a wall, rubbed and dirtied most along its foot, with nothing where the gaps are. 4 triangles for every 2 m. */
export function coat(f: Face, s: SurfaceId, from: number, to: number, y0: number, y1: number, hex: number, gaps: readonly V2[] = [], o: { out?: number; dirt?: number; step?: number } = {}) {
  const c = linear(hex), dirt = o.dirt ?? 0.4, up = y1 - y0 > 0.4 ? [y0, y0 + (y1 - y0) * 0.35, y1] : [y0, y1], rows = up.length, across = f.side[0] === "x", out = f.side[1] === "+" ? 1 : -1, p = f.at + out * (o.out ?? 0.012), b = batch(f.k, s), tile = surfaceOf(s).tile, right = RIGHT[f.side] > 0;
  for (const [a, e] of between(from, to, gaps)) {
    const n = Math.max(1, Math.round((e - a) / (o.step ?? 2))), base = b.pos.length / 3;
    for (let i = 0; i <= n; i++) for (let j = 0; j < rows; j++) { const u = mix(a, e, i / n), y = up[j]!, q = 1 - dirt * (j === 0 ? 0.45 + 0.55 * noise(u * 0.9 + 7, f.at) : 0.5 * noise(u * 0.7 + 31, f.at + j * 3)); if (across) { b.pos.push(p, y, u); b.nor.push(out, 0, 0); } else { b.pos.push(u, y, p); b.nor.push(0, 0, out); } b.uv.push(u / tile, y / tile); b.col.push(c[0] * q, c[1] * q, c[2] * q * (1 - dirt * 0.08)); }
    for (let i = 0; i < n; i++) for (let j = 0; j < rows - 1; j++) { const q = base + i * rows + j, r = q + rows; if (right) b.idx.push(q, r, r + 1, q, r + 1, q + 1); else b.idx.push(r, q, q + 1, r, q + 1, r + 1); }
  }
}
