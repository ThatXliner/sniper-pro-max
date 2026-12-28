/** Small painted things, all on the `drinks` sheet: one draw call for the lot, any colour, and light of their own where they have some. Drawn only. */
import { Kit, linear, vertex } from "../../kit";
import { DRINK_PARTS, DRINK_SHEET, type DrinkCell, type DrinkPart } from "../../marks";
import { add, batch, cross, dot, frame, rgb, sub, unit, type V2, type V3 } from "../../parts/mesh";
import { lathe, turned, type Lathe, type Turn } from "../../parts/hand";

export type Lit = number | ((p: V3, n: V3) => number);
/** Whatever `make` draws on `drinks` is made of one plain part of the sheet. `lit` is how much light gets to it: 1 is all there is, and past that it glows. */
export function as(g: Kit, part: DrinkPart, make: () => void, lit: Lit = 1) {
  const b = batch(g, "drinks"), fade = (b.fade ??= []), from = b.pos.length / 3; make(); const [x, y, w, h] = DRINK_PARTS[part], u = (x + w / 2) / DRINK_SHEET, v = 1 - (y + h / 2) / DRINK_SHEET;
  for (let i = from, e = b.pos.length / 3; i < e; i++) { b.uv[i * 2] = u; b.uv[i * 2 + 1] = v; fade[i] = typeof lit === "number" ? lit : lit([b.pos[i * 3]!, b.pos[i * 3 + 1]!, b.pos[i * 3 + 2]!], [b.nor[i * 3]!, b.nor[i * 3 + 1]!, b.nor[i * 3 + 2]!]); }
}
/** Something round, from its outline. */
export const round = (g: Kit, part: DrinkPart, at: V3, line: readonly V2[], o: Lathe = {}, lit: Lit = 1) => as(g, part, () => lathe(g, "drinks", at, line, o), lit);
/** A flat face, turned to look along `n`. Give it a `cell` for a picture, with its corners from the bottom left round. */
export function face(g: Kit, pts: readonly V3[], n: V3 | readonly V3[], tint: number | readonly number[], lit: number | readonly number[] = 1, part: DrinkPart = "plain", cell?: DrinkCell) {
  // thousands of these in a map, so it works in plain numbers and makes no lists
  const b = batch(g, "drinks"), fade = (b.fade ??= []), base = b.pos.length / 3, each = typeof n[0] === "number" ? null : (n as readonly V3[]), one = each ? each[0]! : (n as V3), [x, y, w, h] = cell ?? DRINK_PARTS[part], a = pts[0]!, count = pts.length;
  for (let i = 0; i < count; i++) { const p = pts[i]!, q = each ? each[i]! : one, c = linear(typeof tint === "number" ? tint : tint[i]!), s = cell ? (i === 1 || i === 2 ? w - 1.5 : 1.5) : w / 2, t = cell ? (i > 1 ? 1.5 : h - 1.5) : h / 2; vertex(b, p[0], p[1], p[2], q[0], q[1], q[2], (x + s) / DRINK_SHEET, 1 - (y + t) / DRINK_SHEET, c); fade.push(typeof lit === "number" ? lit : lit[i]!); }
  const side = (p: V3, q: V3) => { const ux = p[0] - a[0], uy = p[1] - a[1], uz = p[2] - a[2], vx = q[0] - a[0], vy = q[1] - a[1], vz = q[2] - a[2]; return (uy * vz - uz * vy) * one[0] + (uz * vx - ux * vz) * one[1] + (ux * vy - uy * vx) * one[2]; }, back = side(pts[1]!, pts[2]!) < 0;
  for (let i = 1; i < count - 1; i++) { /* the inside of a tight bend folds over itself: that half is behind the rest, so it goes */ if (i > 1 && side(pts[i]!, pts[i + 1]!) < 0 !== back) continue; b.idx.push(base, base + (back ? i + 1 : i), base + (back ? i : i + 1)); }
}
export interface Spot { put: Turn; way: Turn }
/** A place to build round, turned. */
export const at = (p: V3, yaw = 0, pitch = 0, roll = 0): Spot => turned(p, yaw, pitch, roll);
/** One thing set down on another. */
export const on2 = (s: Spot, p: V3, yaw = 0, pitch = 0, roll = 0): Spot => { const t = turned(p, yaw, pitch, roll); return { put: (q) => s.put(t.put(q)), way: (q) => s.way(t.way(q)) }; };
const CORNERS: readonly V3[] = [[-1, -1, -1], [1, -1, -1], [-1, 1, -1], [1, 1, -1], [-1, -1, 1], [1, -1, 1], [-1, 1, 1], [1, 1, 1]];
const SIX: readonly { name: string; n: V3; at: readonly [number, number, number, number] }[] = [{ name: "x+", n: [1, 0, 0], at: [5, 1, 3, 7] }, { name: "x-", n: [-1, 0, 0], at: [0, 4, 6, 2] }, { name: "y+", n: [0, 1, 0], at: [6, 7, 3, 2] }, { name: "y-", n: [0, -1, 0], at: [0, 1, 5, 4] }, { name: "z+", n: [0, 0, 1], at: [4, 5, 7, 6] }, { name: "z-", n: [0, 0, -1], at: [1, 0, 2, 3] }];
/** A plain block, `x` and `z` its middle and `y` its underside. `skip` names the faces nobody sees: "x+", "x-", "y+", "y-", "z+", "z-". Without its underside unless told, so 10 triangles. `foot` is how dark it gets at the bottom. */
export function block(g: Kit, s: Spot, x: number, y: number, z: number, w: number, h: number, d: number, tint: number, o: { part?: DrinkPart; skip?: string; lit?: number; foot?: number } = {}) {
  const a = w / 2, b = h / 2, c = d / 2, m = y + b, skip = o.skip ?? "y-", lit = o.lit ?? 1, foot = o.foot ?? lit, up = [foot, foot, lit, lit], P = CORNERS.map(([i, j, k]) => s.put([x + i * a, m + j * b, z + k * c]));
  for (const { name, n, at: q } of SIX) if (!skip.includes(name)) face(g, [P[q[0]]!, P[q[1]]!, P[q[2]]!, P[q[3]]!], s.way(n), tint, name[0] !== "y" ? up : name === "y+" ? lit : foot, o.part);
}

// ---------------------------------------------------------------- bent tube

/** Rounds the corners of a line off by `r`, and sharp ones by enough to bend a tube of radius `w` round. Letters are cut with their corners off already, so the slight turns that leaves stay one point, and so does every turn with no `steps`. */
export function bend(p: readonly V2[], r: number, steps: number, closed = false, w = 0): V2[] {
  const n = p.length, out: V2[] = [], L = (a: V2, b: V2) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let i = 0; i < n; i++) {
    const c = p[i]!; if (!steps || (!closed && (!i || i === n - 1))) { out.push(c); continue; } const a = p[(i + n - 1) % n]!, b = p[(i + 1) % n]!, la = L(a, c), lb = L(c, b), cos = ((a[0] - c[0]) * (b[0] - c[0]) + (a[1] - c[1]) * (b[1] - c[1])) / (la * lb); if (cos < -0.6) { out.push(c); continue; } const q = Math.min(Math.max(r, 1.3 * w * Math.sqrt((1 + cos) / Math.max(1e-6, 1 - cos))), la * 0.45, lb * 0.45), s: V2 = [c[0] + ((a[0] - c[0]) * q) / la, c[1] + ((a[1] - c[1]) * q) / la], e: V2 = [c[0] + ((b[0] - c[0]) * q) / lb, c[1] + ((b[1] - c[1]) * q) / lb];
    for (let j = 0; j <= steps; j++) { const t = j / steps, u = 1 - t; out.push([u * u * s[0] + 2 * u * t * c[0] + t * t * e[0], u * u * s[1] + 2 * u * t * c[1] + t * t * e[1]]); }
  }
  return out;
}
/** A line on a board as cross-sections: the middle, and how far its left side is from there. `dark` is the capped end of a tube, past the end of the line. */
interface Cut { u: number; v: number; a: number; b: number; dark: boolean }
/** Cuts a line across at each of its corners, for a tube or a brush of radius `r`. `tips` caps an end, and `square` carries both ends on by half the width. */
export function cuts(line: readonly V2[], closed: boolean, r: number, tips: readonly [boolean, boolean] = [false, false], square = false): Cut[] {
  const n = line.length, out: Cut[] = [], dir = (a: V2, b: V2): V2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  for (let i = 0; i < n + (closed ? 1 : 0); i++) {
    const c = line[i % n]!, d0 = closed || i ? dir(line[(i + n - 1) % n]!, c) : dir(c, line[1]!), d1 = closed || i < n - 1 ? dir(c, line[(i + 1) % n]!) : d0, x = -(d0[1] + d1[1]), y = d0[0] + d1[0], l = Math.max(0.5, Math.hypot(x, y)), e = 2 / (l * l), q: Cut = { u: c[0], v: c[1], a: x * e, b: y * e, dark: false };
    if (closed || (i && i < n - 1)) { out.push(q); continue; } const s = i ? r : -r; if (square) { q.u += d0[0] * s; q.v += d0[1] * s; } if (!tips[i ? 1 : 0]) { out.push(q); continue; } const t: Cut = { ...q, u: c[0] + d0[0] * s * 1.5, v: c[1] + d0[1] * s * 1.5, dark: true }; if (i) out.push(q, t); else out.push(t, q);
  }
  return out;
}
const MIDDLE = (part: DrinkPart): V2 => { const [x, y, w, h] = DRINK_PARTS[part]; return [(x + w / 2) / DRINK_SHEET, 1 - (y + h / 2) / DRINK_SHEET]; }, PLAIN = MIDDLE("plain");
/** Glass tube with gas in it, laid along a line on a board: hot down the middle, its colour at the sides, and dark where it's capped. `put` takes a point of the board and how far off it. The line can be a drawing of any size: `o` says where its corner goes, how much bigger to draw it and how thick the tube is then. 4 triangles a leg. */
export function tube(g: Kit, line: readonly Cut[], o: readonly [u: number, v: number, size: number, r: number], colour: number, core: number, put: (u: number, v: number, o: number) => V3) {
  const [u0, v0, size, r] = o, zero = put(0, 0, 0), X = unit(sub(put(1, 0, 0), zero)), Y = unit(sub(put(0, 1, 0), zero)), N = unit(sub(put(0, 0, 1), zero)), b = batch(g, "drinks"), fade = (b.fade ??= []), ccw = dot(cross(X, Y), N) > 0, flat = 0.6;
  const row = (q: Cut, dark: boolean) => {
    const u = u0 + q.u * size, v = v0 + q.v * size, L = Math.hypot(q.a, q.b, flat), edge = linear(dark ? 0x2a2624 : colour), mid = linear(dark ? 0x6a5a50 : core);
    for (let e = 1; e > -2; e--) { const p = put(u + q.a * r * e, v + q.b * r * e, e ? 0 : r * (q.dark ? 0.4 : 1.1)), a = (q.a * e) / L, c = (q.b * e) / L, f = e ? flat / L : 1; vertex(b, p[0], p[1], p[2], X[0] * a + Y[0] * c + N[0] * f, X[1] * a + Y[1] * c + N[1] * f, X[2] * a + Y[2] * c + N[2] * f, PLAIN[0], PLAIN[1], e ? edge : mid); fade.push(dark ? 1 : e ? 4.2 : 9.5); }
  };
  for (let i = 0, was: boolean | null = null; i + 1 < line.length; i++) { const p = line[i]!, q = line[i + 1]!, dark = p.dark || q.dark; if (dark !== was) row(p, dark); was = dark; row(q, dark); const n = b.pos.length / 3 - 6; for (let e = 0; e < 2; e++) { const k = n + e; if (ccw) b.idx.push(k, k + 1, k + 4, k, k + 4, k + 3); else b.idx.push(k, k + 4, k + 1, k, k + 3, k + 4); } }
}
/** One straight tube, or any line drawn at its own size. */
export const glow = (g: Kit, line: readonly V2[], closed: boolean, r: number, colour: number, core: number, put: (u: number, v: number, o: number) => V3, tips: readonly [boolean, boolean] = [true, true]) => tube(g, cuts(line, closed, r, tips), [0, 0, 1, r], colour, core, put);
/** A painted line of one width with its corners joined, laid out the way `tube` is. */
export function brush(g: Kit, line: readonly Cut[], [u0, v0, size, r]: readonly [number, number, number, number], tint: number, put: (u: number, v: number) => V3, n: V3) {
  const b = batch(g, "drinks"), fade = (b.fade ??= []), c = linear(tint), zero = put(0, 0), ccw = dot(cross(sub(put(1, 0), zero), sub(put(0, 1), zero)), n) > 0;
  line.forEach((q, i) => { const u = u0 + q.u * size, v = v0 + q.v * size; for (let e = 1; e > -2; e -= 2) { const p = put(u + q.a * r * e, v + q.b * r * e); vertex(b, p[0], p[1], p[2], n[0], n[1], n[2], PLAIN[0], PLAIN[1], c); fade.push(1); } if (!i) return; const k = b.pos.length / 3 - 4; if (ccw) b.idx.push(k, k + 1, k + 3, k, k + 3, k + 2); else b.idx.push(k, k + 3, k + 1, k, k + 2, k + 3); });
}

// ---------------------------------------------------------------- many of one thing

interface Shape { pos: number[]; nor: number[]; uv: number[]; fade: number[]; idx: number[]; /** which of the paints each corner has */ ink: number[] }
const shapes = new Map<string, Shape>();
/** The first time anybody asks for a `name`, `make` builds one at 0,0,0 in paints numbered from 1. After that it's copied: turned by `yaw`, in the colours of `tints`, with whatever is higher up than `over` lifted by `lift`. Only for things all on `drinks`. */
export function stamp(g: Kit, name: string, [x, y, z]: V3, yaw: number, tints: readonly number[], make: (g: Kit) => void, over = Infinity, lift = 0) {
  let s = shapes.get(name); if (!s) { const t = new Kit(); t.drawnOnly = true; make(t); const b = batch(t, "drinks"), inks = tints.map((_, i) => linear(i + 1)[2]); shapes.set(name, (s = { pos: b.pos, nor: b.nor, uv: b.uv, fade: b.fade!, idx: b.idx, ink: b.fade!.map((_, i) => inks.indexOf(b.col[i * 3 + 2]!)) })); }
  const b = batch(g, "drinks"), fade = (b.fade ??= []), base = b.pos.length / 3, c = Math.cos(yaw), n = Math.sin(yaw), { pos, nor, uv } = s, cols = tints.map(linear);
  for (let i = 0, e = s.fade.length; i < e; i++) { const p = i * 3, X = pos[p]!, Y = pos[p + 1]!, Z = pos[p + 2]!, u = nor[p]!, w = nor[p + 2]!; vertex(b, c * X + n * Z + x, Y + y + (Y > over ? lift : 0), -n * X + c * Z + z, c * u + n * w, nor[p + 1]!, -n * u + c * w, uv[i * 2]!, uv[i * 2 + 1]!, cols[s.ink[i]!]!); fade.push(s.fade[i]!); }
  for (const i of s.idx) b.idx.push(base + i);
}
/** A hose, a wire or a bent rail through some points, without a twist in it. */
export function hose(g: Kit, part: DrinkPart, pts: readonly V3[], r: number, seg: number, tint: number, o: { closed?: boolean; lit?: Lit; ends?: boolean } = {}) {
  as(g, part, () => {
    const b = batch(g, "drinks"), base = b.pos.length / 3, n = pts.length, c = rgb(tint), dir = (i: number) => unit(sub(pts[o.closed ? (i + 1) % n : Math.min(n - 1, i + 1)]!, pts[o.closed ? (i + n - 1) % n : Math.max(0, i - 1)]!)); let e = frame(dir(0))[0];
    for (let i = 0; i < n; i++) { const d = dir(i); e = unit(add(e, d, -dot(e, d))); const f = cross(d, e); for (let j = 0; j < seg; j++) { const a = (j / seg) * Math.PI * 2, w = add([e[0] * Math.cos(a), e[1] * Math.cos(a), e[2] * Math.cos(a)], f, Math.sin(a)); b.pos.push(...add(pts[i]!, w, r)); b.nor.push(...w); b.uv.push(0, 0); b.col.push(...c); } }
    const legs = o.closed ? n : n - 1; for (let i = 0; i < legs; i++) for (let j = 0; j < seg; j++) { const p = base + i * seg + j, q = base + i * seg + ((j + 1) % seg), i2 = (i + 1) % n, s = base + i2 * seg + j, t = base + i2 * seg + ((j + 1) % seg); b.idx.push(p, q, t, p, t, s); }
    if (o.ends) for (const [i, d] of [[0, -1], [n - 1, 1]] as const) { const v = b.pos.length / 3, w = dir(i), m: V3 = [w[0] * d, w[1] * d, w[2] * d]; for (let j = 0; j < seg; j++) { const q = (base + i * seg + j) * 3; b.pos.push(b.pos[q]!, b.pos[q + 1]!, b.pos[q + 2]!); b.nor.push(...m); b.uv.push(0, 0); b.col.push(...c); } for (let j = 1; j < seg - 1; j++) b.idx.push(v, v + (d > 0 ? j : j + 1), v + (d > 0 ? j + 1 : j)); }
  }, o.lit);
}

/** Cloth that lies on something: a real weave, and a colour at each corner. The `drinks` sheet lets dust settle on whatever looks up, which is right for a bottle and wrong for a rug. */
export function woven(g: Kit, pts: readonly V3[], n: V3, tint: number | readonly number[]) {
  const back = dot(cross(sub(pts[1]!, pts[0]!), sub(pts[2]!, pts[0]!)), n) < 0, order = pts.map((_, i) => (back ? pts.length - 1 - i : i)), P = order.map((i) => pts[i]!), flat = Math.abs(n[1]) > 0.5;
  g.poly("cloth", P, n, P.map((p): V2 => (flat ? [p[0], p[2]] : [p[0] + p[2], p[1]])), 0xffffff, false, false);
  const b = batch(g, "cloth"), from = b.col.length - P.length * 3; order.forEach((i, at) => rgb(typeof tint === "number" ? tint : tint[i]!).forEach((c, j) => { b.col[from + at * 3 + j] = c; }));
}
