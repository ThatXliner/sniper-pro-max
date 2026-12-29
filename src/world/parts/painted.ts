import type { SurfaceId } from "../surfaces";
import { moved, standing, type Stand } from "./drinks";
import type { Rect } from "./forms";
import { add, batch, cross, dot, frame, mix, rgb, sub, unit, type V2, type V3 } from "./mesh";

/*
 * Building with pictures: shapes are for outlines and for what stands out, and everything else is painted on a sheet.
 * `lit` is how much of the room's light gets to a corner. 1 is all of it, and past that it glows.
 */
export { moved, standing, type Stand };
/** Where something is on a sheet: x, y, width and height in pixels from the top left. */
export type Cell = readonly [x: number, y: number, w: number, h: number];
export type Light = number | number[];
const UP: V3 = [0, 1, 0], FRONT: V3 = [0, 0, 1];
export const WHOLE: V2[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
/** Part of a cell: from a to b across it, and c to d up it. */
export const cut = (a: number, b: number, c = 0, d = 1): V2[] => [[a, c], [b, c], [b, d], [a, d]];
export interface Turned { seg?: number; tint?: number; cell?: Cell; lit?: Light; /** how far round to go to either side of the front. All of it unless told */ show?: number; /** the angle where one face stops blending into the next, as a cosine. -1 is smooth all over */ crease?: number; /** how many times its cell goes round */ round?: number; /** its cell once across the part that shows, instead of once round */ fit?: boolean; /** pushes a point in or out: how far round it is, and which ring */ dent?: (a: number, j: number) => number }

/** The shapes, for one sheet: which surface draws it, how big it is, and where on it is a patch of nothing in particular. */
export function painted(surface: SurfaceId, size: readonly [number, number], plain: Cell) {
  const onto = ([x, y, w, h]: Cell, s: number, t: number): V2 => { const e = 1; return [mix(x + e, x + w - e, s) / size[0], 1 - mix(y + h - e, y + e, t) / size[1]]; };
  /** A flat or bent piece, its corners in order round it. `at` is where on its cell each one is, from 0,0 at the bottom left. */
  function piece(s: Stand, pts: V3[], n: V3 | V3[], cell: Cell, at: V2[], tint = 0xffffff, lit: Light = 1) {
    const b = batch(s.g, surface), base = b.pos.length / 3, P = pts.map(s.put), N = pts.map((_, i) => s.way(Array.isArray(n[0]) ? (n as V3[])[i]! : (n as V3))), c = rgb(tint), back = dot(cross(sub(P[1]!, P[0]!), sub(P[2]!, P[0]!)), N[0]!) < 0;
    P.forEach((p, i) => { b.pos.push(...p); b.nor.push(...N[i]!); b.uv.push(...onto(cell, ...at[i]!)); b.col.push(...c); (b.fade ??= []).push(typeof lit === "number" ? lit : lit[i]!); }); for (let i = 1; i < P.length - 1; i++) b.idx.push(base, base + (back ? i + 1 : i), base + (back ? i : i + 1));
  }
  /** A picture facing out: x0 to x1, y0 to y1, at z. */
  const picture = (s: Stand, [x0, x1, y0, y1]: Rect, z: number, cell: Cell, o: { lit?: Light; tint?: number; at?: V2[] } = {}) => piece(s, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], FRONT, cell, o.at ?? WHOLE, o.tint, o.lit);
  /** Four corners of something plain, any way up. It faces whichever way they go round. */
  function slab(s: Stand, pts: V3[], tint: number, lit: Light = 1, cell: Cell = plain, at: V2[] = WHOLE) { piece(s, pts, unit(cross(sub(pts[1]!, pts[0]!), sub(pts[2]!, pts[0]!))), cell, at, tint, lit); }
  /** A box, showing the sides asked for: front, back, left, right, top and underneath. */
  function crate(s: Stand, [x0, x1, y0, y1, z0, z1]: readonly [number, number, number, number, number, number], tint: number, o: { show?: string; cell?: Cell; front?: Cell; foot?: number } = {}) {
    const { show = "flrt", cell = plain, foot = 0.7 } = o, d = (a: V3, b: V3, c: V3, e: V3, w: Cell, l: Light) => slab(s, [a, b, c, e], tint, l, w), L = [foot, foot, 1, 1];
    if (show.includes("f")) d([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], o.front ?? cell, L); if (show.includes("b")) d([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], o.front ?? cell, L); if (show.includes("l")) d([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], cell, L); if (show.includes("r")) d([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], cell, L);
    if (show.includes("t")) d([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], cell, 1); if (show.includes("u")) d([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], cell, 0.5);
  }
  /** Something round, from rings of [radius, height]. Its cell goes once round it and from bottom to top. */
  function turn(s: Stand, line: V2[], o: Turned = {}) {
    const { seg = 12, tint = 0xffffff, cell = plain, lit = 1, show = Math.PI, crease = 0.5, round = 1, dent, fit } = o, n = line.slice(1).map((q, i): V2 => { const p = line[i]!, L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / L, (p[0] - q[0]) / L]; }), tall = line.reduce((v, q, i) => (i ? v + Math.hypot(q[0] - line[i - 1]![0], q[1] - line[i - 1]![1]) : 0), 0), steps = Math.max(3, Math.round((seg * show) / Math.PI)); let run = 0;
    for (let j = 0; j < n.length; j++) {
      const a = line[j]!, b = line[j + 1]!, soft = (p: V2 | undefined): V2 => { if (!p || p[0] * n[j]![0] + p[1] * n[j]![1] < crease) return n[j]!; const x = p[0] + n[j]![0], y = p[1] + n[j]![1], L = Math.hypot(x, y) || 1; return [x / L, y / L]; }, lo = soft(n[j - 1]), hi = soft(n[j + 1]), v0 = run / tall; run += Math.hypot(b[0] - a[0], b[1] - a[1]); const v1 = run / tall, la = typeof lit === "number" ? lit : lit[j]!, lb = typeof lit === "number" ? lit : lit[j + 1]!;
      for (let i = 0; i < steps; i++) { const w = [i / steps, (i + 1) / steps].map((t) => -show + t * show * 2), P = (t: number, [r, y]: V2, k: number): V3 => { const q = r * (dent ? dent(t, k) : 1); return [Math.sin(t) * q, y, Math.cos(t) * q]; }, N = (t: number, m: V2): V3 => [Math.sin(t) * m[0], m[1], Math.cos(t) * m[0]], u = (t: number) => (fit ? (t / show + 1) / 2 : ((t / (Math.PI * 2) + 0.5) * round) % 1.0001); const p0 = P(w[0]!, a, j), p1 = P(w[1]!, a, j), p2 = P(w[1]!, b, j + 1), p3 = P(w[0]!, b, j + 1), u0 = u(w[0]!), u1 = Math.max(u0, u(w[1]!)); if (a[0] < 1e-4) piece(s, [p0, p2, p3], [N(w[0]!, lo), N(w[1]!, hi), N(w[0]!, hi)], cell, [[(u0 + u1) / 2, v0], [u1, v1], [u0, v1]], tint, [la, lb, lb]); else if (b[0] < 1e-4) piece(s, [p0, p1, p2], [N(w[0]!, lo), N(w[1]!, lo), N(w[0]!, hi)], cell, [[u0, v0], [u1, v0], [(u0 + u1) / 2, v1]], tint, [la, la, lb]); else piece(s, [p0, p1, p2, p3], [N(w[0]!, lo), N(w[1]!, lo), N(w[1]!, hi), N(w[0]!, hi)], cell, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], tint, [la, la, lb, lb]); }
    }
  }
  /** A round top, with its picture the right way up for whoever stands in front of it. */
  const lid = (s: Stand, r: number, y: number, o: { cell?: Cell; tint?: number; seg?: number; lit?: number } = {}) => { const seg = o.seg ?? 12, a = Array.from({ length: seg }, (_, i) => (i / seg) * Math.PI * 2 - Math.PI); piece(s, a.map((b): V3 => [Math.sin(b) * r, y, Math.cos(b) * r]), UP, o.cell ?? plain, a.map((b): V2 => [0.5 + Math.sin(b) * 0.49, 0.5 - Math.cos(b) * 0.49]), o.tint, o.lit); };
  /** A ball. Its cell goes round it once. */
  const orb = (s: Stand, r: number, o: Turned & { rows?: number } = {}) => { const m = o.rows ?? 6; turn(s, Array.from({ length: m + 1 }, (_, i): V2 => { const a = (i / m) * Math.PI - Math.PI / 2; return [Math.max(0, Math.cos(a) * r), Math.sin(a) * r]; }), { seg: 12, crease: -1, ...o }); };
  /** A bar bent through points, the same all along or thinner to one end. */
  function bar(s: Stand, path: V3[], r: number | ((t: number) => number), o: { seg?: number; tint?: number; cell?: Cell; lit?: number; ends?: boolean; closed?: boolean } = {}) {
    const { seg = 5, tint = 0xffffff, cell = plain, lit = 1 } = o, m = path.length, R = (i: number) => (typeof r === "number" ? r : r(i / (m - 1))); let last: V3 | undefined; const rings = path.map((p, i) => { /* each ring turned as little as it can be from the one before, or a bend wrings the bar */ const q = o.closed ? sub(path[(i + 1) % m]!, path[(i + m - 1) % m]!) : sub(path[Math.min(m - 1, i + 1)]!, path[Math.max(0, i - 1)]!), t = unit(q); let [e, f] = frame(t); if (last) { const d = dot(last, t); e = unit([last[0] - t[0] * d, last[1] - t[1] * d, last[2] - t[2] * d]); const g = cross(t, e); f = dot(cross(t, frame(t)[0]), frame(t)[1]) > 0 ? g : [-g[0], -g[1], -g[2]]; } last = e; return Array.from({ length: seg + 1 }, (_, j) => { const a = (j / seg) * Math.PI * 2, n = add([e[0] * Math.cos(a), e[1] * Math.cos(a), e[2] * Math.cos(a)], f, Math.sin(a)); return { n, p: add(p, n, R(i)) }; }); });
    for (let i = 0; i < (o.closed ? m : m - 1); i++) for (let j = 0; j < seg; j++) { const a = rings[i]!, b = rings[(i + 1) % m]!, u = i / (m - 1), v = Math.min(1, (i + 1) / (m - 1)); piece(s, [a[j]!.p, a[j + 1]!.p, b[j + 1]!.p, b[j]!.p], [a[j]!.n, a[j + 1]!.n, b[j + 1]!.n, b[j]!.n], cell, [[u, j / seg], [u, (j + 1) / seg], [v, (j + 1) / seg], [v, j / seg]], tint, lit); }
    if (o.ends) for (const [i, q] of [[0, 1], [m - 1, m - 2]] as const) piece(s, rings[i]!.slice(0, seg).map((c) => c.p), unit(sub(path[i]!, path[q]!)), cell, rings[i]!.slice(0, seg).map((): V2 => [i ? 0.99 : 0.01, 0.5]), tint, lit);
  }
  /** A sheet bent over a grid of points, `rows` from the bottom up, drawn from one side. */
  function sheetOver(s: Stand, rows: V3[][], cell: Cell, at: (i: number, j: number) => V2, o: { tint?: number; lit?: (i: number, j: number) => number } = {}) {
    const J = rows.length, I = rows[0]!.length, P = (i: number, j: number) => rows[Math.max(0, Math.min(J - 1, j))]![Math.max(0, Math.min(I - 1, i))]!, N = (i: number, j: number) => unit(cross(sub(P(i + 1, j), P(i - 1, j)), sub(P(i, j + 1), P(i, j - 1)))), b = batch(s.g, surface), base = b.pos.length / 3, c = rgb(o.tint ?? 0xffffff);
    for (let j = 0; j < J; j++) for (let i = 0; i < I; i++) { b.pos.push(...s.put(P(i, j))); b.nor.push(...s.way(N(i, j))); b.uv.push(...onto(cell, ...at(i, j))); b.col.push(...c); (b.fade ??= []).push(o.lit ? o.lit(i, j) : 1); }
    const flip = dot(cross(sub(s.put(P(1, 0)), s.put(P(0, 0))), sub(s.put(P(0, 1)), s.put(P(0, 0)))), s.way(cross(sub(P(1, 0), P(0, 0)), sub(P(0, 1), P(0, 0))))) < 0; for (let j = 0; j < J - 1; j++) for (let i = 0; i < I - 1; i++) { const q = base + j * I + i, t = [q, q + 1, q + I + 1, q, q + I + 1, q + I]; if (flip) for (const e of [0, 3]) [t[e + 1], t[e + 2]] = [t[e + 2]!, t[e + 1]!]; b.idx.push(...t); }
  }
  return { piece, picture, slab, crate, turn, lid, orb, bar, sheetOver };
}
