import type { Kit } from "../kit";
import { BOTTLES, CANS, DRINK_PARTS as PARTS, DRINK_SHEET, MARKS, MARK_SHEET, type BottleId, type CanId, type DrinkCell, type DrinkPart } from "../marks";
import { shade } from "../steelwork";
import { around, GLOW, on, sign, spot, step, unseen, type Dir, type Face, type Rect } from "./forms";
import { blend, luck, near, seen, turned, type Luck, type Turn } from "./hand";
import { batch, cross, dot, mix, rgb, sub, unit, type V2, type V3 } from "./mesh";
import { pane, type Ware } from "./panes";
import { mark, strip, TAGS } from "./wear";

/*
 * Cans, bottles, and the machine that sells them. Everything but `vending`'s plain box is drawn only, and a machine's window breaks: not solid, not in the bake, and off the kit's dice, so it can go on a map that's already baked.
 * What has happened to each one comes from where on the map it stands. The art comes from `tools/drinks.ts`.
 */

/** Where drinks stand: x to the right of whoever is looking, y up and z toward them, whichever way round the map is drawn. */
export interface Stand { g: Kit; put: Turn; way: Turn }
/** Which way along the wall is to the right of somebody looking at it. */
const rightward = (f: Face) => ((f.side === "z+" || f.side === "x-") !== f.k.mirrored ? 1 : -1);
/** Against a wall, round the spot `u` along it. z is how far out from it. */
export function against(f: Face, u: number): Stand {
  const r = rightward(f), [nx, nz] = step(f.side), X = f.side[0] === "x";
  return { g: f.k, put: ([x, y, z]) => spot(f, u + x * r, y, z), way: ([x, y, z]) => (X ? [nx * z, y, x * r] : [x * r, y, nz * z]) };
}
/** Out in the open, looking the way `yaw` says. */
export function standing(g: Kit, p: V3, yaw = 0): Stand { const t = turned(p, yaw), e = g.mirrored ? -1 : 1; return { g, put: ([x, y, z]) => t.put([x * e, y, z]), way: ([x, y, z]) => t.way([x * e, y, z]) }; }
/** Moved and turned from where it stood. `pitch` tips its head toward you, and `roll` to your left. */
export function moved(s: Stand, p: V3, yaw = 0, pitch = 0, roll = 0): Stand { const t = turned(p, yaw, pitch, roll); return { g: s.g, put: (q) => s.put(t.put(q)), way: (q) => s.way(t.way(q)) }; }

const uvIn = ([x, y, w, h]: DrinkCell, s: number, t: number): V2 => { const e = 0.75; return [mix(x + e, x + w - e, s) / DRINK_SHEET, 1 - mix(y + h - e, y + e, t) / DRINK_SHEET]; };
/** One flat piece off the sheet. `at` says where on its cell each corner is, from 0,0 at the bottom left. `lit` is how much light gets to each: 1 is all there is, and past that it glows. */
function piece(s: Stand, pts: V3[], n: V3 | V3[], cell: DrinkCell, at: V2[], tint: number, lit: number | number[]) {
  const b = batch(s.g, "drinks"), base = b.pos.length / 3, P = pts.map(s.put), each = Array.isArray(n[0]), N = pts.map((_, i) => s.way(each ? (n as V3[])[i]! : (n as V3))), c = rgb(tint), back = dot(cross(sub(P[1]!, P[0]!), sub(P[2]!, P[0]!)), N[0]!) < 0;
  P.forEach((p, i) => { b.pos.push(...p); b.nor.push(...N[i]!); b.uv.push(...uvIn(cell, ...at[i]!)); b.col.push(...c); (b.fade ??= []).push(typeof lit === "number" ? lit : lit[i]!); });
  for (let i = 1; i < P.length - 1; i++) b.idx.push(base, base + (back ? i + 1 : i), base + (back ? i : i + 1));
}
const WHOLE: V2[] = [[0, 0], [1, 0], [1, 1], [0, 1]], FRONT: V3 = [0, 0, 1], UP: V3 = [0, 1, 0], DOWN: V3 = [0, -1, 0], RIGHT: V3 = [1, 0, 0], LEFT: V3 = [-1, 0, 0];
/** A picture facing out: x0 to x1, y0 to y1, at z. */
const picture = (s: Stand, [x0, x1, y0, y1]: Rect, z: number, cell: DrinkCell, lit: number | number[] = 1, tint = 0xffffff, at = WHOLE) => piece(s, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], FRONT, cell, at, tint, lit);
/** Something plain, any way up. */
const flat = (s: Stand, pts: V3[], n: V3, tint: number, lit: number | number[], cell: DrinkPart = "plain") => piece(s, pts, n, PARTS[cell], pts.map((): V2 => [0.5, 0.5]), tint, lit);

// ---------------------------------------------------------------- cans and bottles

/** One strip of something round, between two rings of [radius, height]. */
interface Band { lo: V2; hi: V2; cell: DrinkCell; /** how far up its cell it starts and ends */ v?: V2; tint?: number; lit: V2 }
export interface Drawn { /** sides, all the way round */ seg?: number; /** how far round to draw it to either side of the front, in radians. All of it unless told */ show?: number; /** how far it has been turned, in radians: at PI you get the small print */ turn?: number; /** the light at its foot and at its top */ lit?: V2 }
function spin(s: Stand, bands: Band[], { seg = 9, show = Math.PI, turn = 0 }: Drawn) {
  // sides start from the join of the label, so no side has the join in the middle of it
  const w = (Math.PI * 2) / seg; for (let i = 0; i < seg; i++) {
    const a = -Math.PI + i * w - turn; if (Math.cos(a + w / 2) < Math.cos(Math.min(Math.PI, show)) - 1e-6) continue;
    for (const { lo, hi, cell, v = [0, 1], tint = 0xffffff, lit } of bands) { const lean = (lo[0] - hi[0]) / (hi[1] - lo[1] || 1e-6), L = Math.hypot(1, lean), P = (b: number, [r, y]: V2): V3 => [Math.sin(b) * r, y, Math.cos(b) * r], n = (b: number): V3 => [Math.sin(b) / L, lean / L, Math.cos(b) / L], u = i / seg, e = (i + 1) / seg, z = a + w; piece(s, [P(a, lo), P(z, lo), P(z, hi), P(a, hi)], [n(a), n(z), n(z), n(a)], cell, [[u, v[0]], [e, v[0]], [e, v[1]], [u, v[1]]], tint, [lit[0], lit[0], lit[1], lit[1]]); }
  }
}
/** The round end of something, with its picture the right way up for whoever looks down on it. */
const end = (s: Stand, r: number, y: number, cell: DrinkCell, lit: number, { seg = 9, turn = 0 }: Drawn, up = 1, tint = 0xffffff) => { const a = Array.from({ length: seg }, (_, i) => (i / seg) * Math.PI * 2 - Math.PI - turn); piece(s, a.map((b): V3 => [Math.sin(b) * r, y, Math.cos(b) * r]), up > 0 ? UP : DOWN, cell, a.map((b): V2 => [0.5 + Math.sin(b + turn) * 0.49, 0.5 - Math.cos(b + turn) * 0.49]), tint, lit); };

export const CAN = { r: 0.033, high: 0.115 } as const, BOTTLE = { r: 0.032, high: 0.212 } as const;
/** A can: straight sides, a neck, and a lid with its ring pull. 61 triangles, or 25 to 30 with only its front showing and `stood` on something that hides its foot. */
export function can(s: Stand, id: CanId, o: Drawn & { stood?: boolean; /** somebody has finished with it */ crushed?: boolean } = {}) {
  const [a, b] = o.lit ?? [1, 1], cell = CANS[id], line: [V2, number][] = o.crushed ? [[[0.033, 0.007], 0], [[0.024, 0.03], 0.4], [[0.034, 0.048], 0.88], [[0.0285, 0.062], 1]] : [[[0.033, o.stood ? 0 : 0.008], 0], [[0.033, 0.1], 0.88], [[0.0285, 0.115], 1]], top = line.at(-1)![0], light = (v: number) => mix(a, b, v);
  spin(s, line.slice(1).map(([hi, v], i): Band => ({ lo: line[i]![0], hi, cell, v: [line[i]![1], v], lit: [light(line[i]![1]), light(v)] })), o); end(s, top[0], top[1], PARTS.lid, b, o);
  if (!o.stood) { spin(s, [{ lo: [0.025, 0], hi: line[0]![0], cell: PARTS.metal, tint: 0xc8ccd0, lit: [a, a] }], o); end(s, 0.025, 0, PARTS.base, a, o, -1); }
}
const DRINK: Record<BottleId, { full: number; cap: number }> = { puddle: { full: 0xa8d0dc, cap: 0x2f78a8 }, peril: { full: 0xc06a1c, cap: 0xe0b040 }, yellow: { full: 0xf0d428, cap: 0x2a2a2a }, tuesday: { full: 0xe86a94, cap: 0xf0f0ec } };
/** A bottle of something bright, up to its shoulders in it. `lit` past 1 shines through the drink. 60 triangles with only its front showing. */
export function bottle(s: Stand, id: BottleId, o: Drawn = {}) {
  const [a, b] = o.lit ?? [1, 1], { full, cap } = DRINK[id], q = { seg: 8, ...o }, through = 1.25, gloss = PARTS.gloss;
  spin(s, [{ lo: [0.029, 0], hi: [0.032, 0.05], cell: gloss, tint: full, lit: [a * 0.8, a * through] }, { lo: [0.0328, 0.05], hi: [0.0328, 0.122], cell: BOTTLES[id], lit: [a, mix(a, b, 0.6)] }, { lo: [0.032, 0.122], hi: [0.024, 0.158], cell: gloss, tint: full, lit: [b, b * through] }, { lo: [0.024, 0.158], hi: [0.0125, 0.188], cell: gloss, tint: blend(full, 0xe8f0f0, 0.7), lit: [b, b] }, { lo: [0.0145, 0.188], hi: [0.0145, 0.212], cell: PARTS.plain, tint: cap, lit: [b * 0.8, b] }], q); end(s, 0.0145, 0.212, PARTS.cap, b, q, 1, cap);
}
const SPIRITS = [0x2a5a38, 0x8a4a1c, 0xc09040, 0x4a6e84, 0x5c2418, 0xa8b4a8], PAPERS: DrinkCell[] = Object.values(BOTTLES);
/** Something stronger, with a paper label nobody has read. `wide` is its radius. 36 triangles from the front. */
export function spirit(s: Stand, l: Luck, high = 0.28, wide = 0.038, o: Drawn = {}) {
  const [a, b] = o.lit ?? [1, 1], tint = near(l, l.pick(SPIRITS), 0.12), H = (t: number) => t * high, slope = l(0.62, 0.74), q = { seg: 7, show: 1.7, turn: l(-0.5, 0.5), ...o }, gloss = PARTS.gloss;
  spin(s, [{ lo: [wide, 0], hi: [wide, H(slope)], cell: gloss, tint, lit: [a * 0.8, b] }, { lo: [wide, H(slope)], hi: [wide * 0.38, H(0.82)], cell: gloss, tint, lit: [b, b] }, { lo: [wide * 0.38, H(0.82)], hi: [wide * 0.36, H(1)], cell: PARTS.plain, tint: l.pick([0x1c1a18, 0xb89040, 0x8c2420, 0xd8d0c0]), lit: [b * 0.8, b] }], q);
  const y0 = H(l(0.12, 0.2)), y1 = H(slope - l(0.1, 0.2)); if (!l.one(6)) spin(s, [{ lo: [wide + 0.0012, y0], hi: [wide + 0.0012, y1], cell: l.pick(PAPERS), lit: [a, b] }], { ...q, show: 1 });
}
/** What shows of a full crate from above, `wide` by `deep`: the dark between the bottles, and their necks. The crate's own top is at y 0. 14 triangles a bottle. */
export function necks(s: Stand, wide: number, deep: number, l: Luck) {
  const w = wide / 2 - 0.022, d = deep / 2 - 0.022, glass = l.pick([0x3a2410, 0x24402a, 0x3a2410]); flat(s, [[-w, 0.002, d], [w, 0.002, d], [w, 0.002, -d], [-w, 0.002, -d]], UP, 0x15120f, 0.35, "matt");
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { if (l.one(5)) continue; const at = moved(s, [(i - 1.5) * (w / 2), 0.002, (j - 1) * (d / 1.5)], l(0, 6), l(-0.08, 0.08), l(-0.08, 0.08)), shut = l.one(4); spin(at, [{ lo: [0.024, 0], hi: [0.012, 0.055], cell: PARTS.gloss, tint: glass, lit: [0.4, 1] }], { seg: 5 }); end(at, 0.012, 0.055, shut ? PARTS.cap : PARTS.matt, shut ? 1 : 0.5, { seg: 5 }, 1, shut ? 0xc8a040 : 0x0c0a08); }
}
export const CAN_IDS = Object.keys(CANS) as CanId[], BOTTLE_IDS = Object.keys(BOTTLES) as BottleId[];
/** A can somebody has left behind: on its feet, on its side, or stamped on. */
export function litter(g: Kit, p: V3, l: Luck) { const s = standing(g, p, l(0, 6.28)), id = l.pick(CAN_IDS), how = l(); if (how < 0.3) can(s, id); else if (how < 0.6) can(s, id, { crushed: true }); else can(moved(s, [0, CAN.r, 0], 0, Math.PI / 2), id, { turn: l(0, 6), crushed: how > 0.85 }); }

// ---------------------------------------------------------------- the machine

const W = 0.5, H = 1.85, F = 0.79, BEVEL = 0.02, WINDOW: Rect = [-0.44, 0.44, 0.858, 1.602], HEAD: Rect = [-0.44, 0.44, 1.627, 1.819], ADVERT: Rect = [-0.44, 0.09, 0.48, 0.81], HATCH: Rect = [-0.32, 0.22, 0.17, 0.35], COLUMNS = 10, PITCH = 0.086, FLOORS = [0.915, 1.15, 1.385], DEEP = 0.3;
/** How far round the second row goes. It's hidden until what stands in front is knocked off, and then it's seen from well to the side. */
const BEHIND = 1.7;
const columnAt = (i: number) => (i - (COLUMNS - 1) / 2) * PITCH;
interface Dent { x: number; y: number; r: number; deep: number }
/** Painted steel. It takes a dent, which costs it 60 triangles or so. The baked light is too soft to show one, so the top of it is painted darker and the bottom lighter. */
function steel(s: Stand, [x0, x1, y0, y1]: Rect, z: number, tint: number, dents: Dent[] = []) {
  const here = dents.filter((d) => d.x > x0 && d.x < x1 && d.y > y0 && d.y < y1), nx = here.length ? Math.max(2, Math.ceil((x1 - x0) / 0.07)) : 1, ny = here.length ? Math.max(2, Math.ceil((y1 - y0) / 0.06)) : 1, b = batch(s.g, "paint"), base = b.pos.length / 3, c = rgb(tint);
  const push = (x: number, y: number) => { const edge = Math.min(1, Math.min(x - x0, x1 - x, y - y0, y1 - y) / 0.03); return here.reduce((t, d) => t - d.deep * Math.exp(-(((x - d.x) / d.r) ** 2) - ((y - d.y) / d.r) ** 2), 0) * Math.max(0, edge); }, e = 0.02;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = mix(x0, x1, i / nx), y = mix(y0, y1, j / ny); b.pos.push(...s.put([x, y, z + push(x, y)])); const n = unit([push(x - e, y) - push(x + e, y), push(x, y - e) - push(x, y + e), 2 * e]), sky = 1 + Math.max(-0.6, Math.min(0.35, n[1] * 1.3)) - Math.abs(n[0]) * 0.35; b.nor.push(...s.way(n)); b.uv.push(x / 3, y / 3); b.col.push(c[0] * sky, c[1] * sky, c[2] * sky); }
  const P = (i: number): V3 => [b.pos[i * 3]!, b.pos[i * 3 + 1]!, b.pos[i * 3 + 2]!], w = nx + 1, back = dot(cross(sub(P(base + 1), P(base)), sub(P(base + w), P(base))), s.way(FRONT)) < 0;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = base + j * w + i, t = [q, q + 1, q + w + 1, q, q + w + 1, q + w]; if (back) for (const o of [0, 3]) [t[o + 1], t[o + 2]] = [t[o + 2]!, t[o + 1]!]; b.idx.push(...t); }
}
/** Painted steel that faces some other way. */
function plate(s: Stand, pts: V3[], n: V3, tint: number) { const b = batch(s.g, "paint"), base = b.pos.length / 3, P = pts.map(s.put), N = s.way(n), c = rgb(tint), back = dot(cross(sub(P[1]!, P[0]!), sub(P[2]!, P[0]!)), N) < 0; P.forEach((p, i) => { b.pos.push(...p); b.nor.push(...N); b.uv.push((pts[i]![0] + pts[i]![2]) / 3, pts[i]![1] / 3); b.col.push(...c); }); for (let i = 1; i < P.length - 1; i++) b.idx.push(base, base + (back ? i + 1 : i), base + (back ? i : i + 1)); }
/** The four sides of a hole, from the front back to `z`. */
function sides(s: Stand, [x0, x1, y0, y1]: Rect, z: number, tint: number, near: number, far: number) {
  const lit = [near, near, far, far], q = (a: V2, b: V2): V3[] => [[...a, F], [...b, F], [...b, z], [...a, z]]; flat(s, q([x0, y0], [x1, y0]), UP, tint, lit); flat(s, q([x0, y1], [x1, y1]), DOWN, tint, lit); flat(s, q([x0, y0], [x0, y1]), RIGHT, tint, lit); flat(s, q([x1, y0], [x1, y1]), LEFT, tint, lit);
}
/** A small box you see the front, top and ends of. 8 triangles. */
function knob(s: Stand, [x0, x1, y0, y1]: Rect, z: number, out: number, tint: number, cell: DrinkPart = "metal") { const e = z + out; flat(s, [[x0, y0, e], [x1, y0, e], [x1, y1, e], [x0, y1, e]], FRONT, tint, 1, cell); flat(s, [[x0, y1, e], [x1, y1, e], [x1, y1, z], [x0, y1, z]], UP, tint, 1, cell); flat(s, [[x0, y0, e], [x0, y1, e], [x0, y1, z], [x0, y0, z]], LEFT, tint, 1, cell); flat(s, [[x1, y0, e], [x1, y1, e], [x1, y1, z], [x1, y0, z]], RIGHT, tint, 1, cell); }

type Slot = { drink: CanId } | { drink: BottleId; tall: true } | null;
/** What's for sale, a row at a time from the bottom: the same drink in one to three columns running. Null has sold out. */
function stock(l: Luck): Slot[][] {
  const tall = Math.floor(l(0, 3)), from = l.pick([0, 0, 6, 5]), wide = l.pick([3, 4, 5]), order = [...CAN_IDS], rows: Slot[][] = []; for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(l() * (i + 1)); [order[i], order[j]] = [order[j]!, order[i]!]; }
  let next = 0; for (let r = 0; r < FLOORS.length; r++) { const row: Slot[] = []; while (row.length < COLUMNS) { const i = row.length, bottles = r === tall && i >= from && i < from + wide, n = l.pick([1, 1, 2, 2, 3]), drink = order[next++ % order.length]!, glass = l.pick(BOTTLE_IDS); for (let j = 0; j < n && row.length < COLUMNS; j++) { if (r === tall && (row.length >= from && row.length < from + wide) !== bottles) break; row.push(bottles ? { drink: glass, tall: true } : { drink }); } } rows.push(row); }
  for (let n = l.one(3) ? 2 : 1; n > 0; n--) rows[Math.floor(l(0, 3))]![Math.floor(l(0, COLUMNS))] = null; return rows;
}
/** What comes out of each can. */
const INK: Record<CanId, number> = { nearMiss: 0x9a5a28, flat: 0x5c3018, wet: 0xcfe6ee, beige: 0xd8c49a, swamp: 0x7c9a3a, lag: 0xe8dc60, camper: 0xc06a2c, plum: 0x8a4a8c };
/** The lit case: shelves, what stands on them, buttons and prices. `ware` takes whatever stands in front, which can be knocked off. */
function display(s: Stand, l: Luck, on: boolean, ware: (at: Stand, w: Ware, draw: () => void) => void) {
  const z = F - DEEP, [x0, x1, , y1] = WINDOW, rows = stock(l), paint = l.pick([0xe4eef8, 0xf4ecdc, 0xdcecf4, 0xecf0f0]), light = (v: number) => (on ? 1 + v : 0.3 + v * 0.15), strips = ["pricesA", "pricesB", "pricesC"] as const, first = Math.floor(l(0, 3));
  sides(s, WINDOW, z, paint, light(0.5), light(0.35));
  // two things have gone wrong in here, and they aren't in the same place
  const odd = new Map<number, "fallen" | "backwards" | "side">(), all = rows.flatMap((r, y) => r.flatMap((c, x) => (c && !("tall" in c) ? [y * COLUMNS + x] : []))); for (const what of ["backwards", l.one(2) ? "fallen" : "side", ...(l.one(3) ? ["fallen"] as const : [])] as const) odd.set(l.pick(all), what);
  rows.forEach((row, r) => {
    const y = FLOORS[r]!, roof = r + 1 < FLOORS.length ? FLOORS[r + 1]! - 0.055 : y1;
    flat(s, [[x0, y, z], [x1, y, z], [x1, roof, z], [x0, roof, z]], FRONT, paint, [light(0.45), light(0.45), light(1.5), light(1.5)]); flat(s, [[x0, y, F - 0.006], [x1, y, F - 0.006], [x1, y, z], [x0, y, z]], UP, paint, [light(0.3), light(0.3), light(0.1), light(0.1)]); if (r) flat(s, [[x0, y - 0.055, F - 0.006], [x1, y - 0.055, F - 0.006], [x1, y - 0.055, z], [x0, y - 0.055, z]], DOWN, paint, light(0.3));
    // the lip: a button over a price for every column
    flat(s, [[x0, y - 0.03, F - 0.004], [x1, y - 0.03, F - 0.004], [x1, y, F - 0.004], [x0, y, F - 0.004]], FRONT, 0x2c3036, 1); picture(s, [x0, x1, y - 0.055, y - 0.03], F - 0.004, PARTS[strips[(r + first) % 3]!], light(0.12));
    row.forEach((slot, i) => {
      const x = columnAt(i), dead = l.one(16), rub = l.one(9), b: DrinkPart = !on || dead ? "buttonDead" : !slot ? "buttonSoldOut" : rub ? "buttonWorn" : "buttonLit", push = b === "buttonWorn" ? 0.002 : 0.009, e = F + push, a: Rect = [x - 0.026, x + 0.026, y - 0.0285, y - 0.0025];
      picture(s, a, e, PARTS[b], b === "buttonLit" ? 1.7 : b === "buttonSoldOut" ? 2.6 : 1); flat(s, [[a[0], a[3], e], [a[1], a[3], e], [a[1], a[3], F - 0.004], [a[0], a[3], F - 0.004]], UP, 0x565c64, 1);
      if (!slot) { const lit = [light(0.1), light(0.1), light(0), light(0)], back = F - 0.23, h = y + 0.055; for (const e of [-0.026, 0.026]) flat(s, [[x + e - 0.004, y + 0.004, F - 0.02], [x + e + 0.004, y + 0.004, F - 0.02], [x + e + 0.004, y + 0.004, back], [x + e - 0.004, y + 0.004, back]], UP, 0x50565e, lit); flat(s, [[x - 0.034, y, back], [x + 0.034, y, back], [x + 0.034, h, back + 0.02], [x - 0.034, h, back + 0.02]], unit([0, -0.3, 1]), 0x3c424a, light(0.02)); return; }
      const at = moved(s, [x, y, F - 0.064]), lit: V2 = [light(0.3), light(0.8)], q: Drawn = { lit, turn: l(-0.28, 0.28) }, tin = "tall" in slot ? null : { r: CAN.r, high: CAN.high, ink: INK[slot.drink], surf: "drinks" as const }; if ("tall" in slot) { ware(at, { r: BOTTLE.r, high: BOTTLE.high, ink: DRINK[slot.drink].full, surf: "drinks", glass: true }, () => bottle(at, slot.drink, q)); if (!l.one(3)) bottle(moved(at, [0, 0, -0.076]), slot.drink, { lit: [light(0.1), light(0.45)], show: BEHIND, seg: 5 }); return; }
      const how = odd.get(r * COLUMNS + i);
      const stand = how === "fallen" ? moved(s, [x, y + 0.012, F - 0.078], 0, 0.42, l(-0.12, 0.12)) : how === "side" ? moved(s, [x, y + CAN.r, F - 0.125], 0, Math.PI / 2) : at, turn = how === "side" ? l(0, 6) : how === "backwards" ? Math.PI + l(-0.2, 0.2) : how ? 0 : q.turn;
      ware(stand, { ...tin!, slumped: how === "fallen" || how === "side" }, () => can(stand, slot.drink, { lit, turn }));
      if (how !== "side") can(moved(at, [0, 0, -0.074]), slot.drink, { lit: [light(0.05), light(0.4)], show: BEHIND, stood: true, seg: 6, turn: l(-0.6, 0.6) });
    });
  });
  // the tube along the top, behind the edge of the window
  flat(s, [[x0 + 0.02, y1 - 0.016, F - 0.03], [x1 - 0.02, y1 - 0.016, F - 0.03], [x1 - 0.02, y1 - 0.002, F - 0.03], [x0 + 0.02, y1 - 0.002, F - 0.03]], FRONT, on ? 0xf4f8ff : 0x9aa0a8, light(on ? 4 : 0));
}
/** What the glass throws back: two slanted bands of the street, fading as they go down. */
function sheen(s: Stand, l: Luck) {
  const b = batch(s.g, "wear"), [, cy, , ch] = MARKS.coat, uv: V2 = [0.5, 1 - (cy + ch - 10) / MARK_SHEET], [x0, x1, y0, y1] = WINDOW, z = F + 0.003, n = s.way(FRONT), c = rgb(0xc8dcf0); let x = l(0.02, 0.16);
  for (const [w, most] of [[l(0.12, 0.2), 0.2], [l(0.03, 0.06), 0.14]] as const) { const P = ([[x - 0.3, y0], [x - 0.3 + w, y0], [x + w, y1], [x, y1]] as V2[]).map(([a, y]) => s.put([Math.min(x1, Math.max(x0, a)), y, z])), base = b.pos.length / 3, back = dot(cross(sub(P[1]!, P[0]!), sub(P[2]!, P[0]!)), n) < 0; P.forEach((p, i) => { b.pos.push(...p); b.nor.push(...n); b.uv.push(...uv); b.col.push(...c); (b.fade ??= []).push(i < 2 ? 0.015 : most); }); b.idx.push(...(back ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]).map((i) => base + i)); x += w + 0.04; }
}

/** Picked so that one machine in Last Orders is broken, and no two that stand together look the same. */
const SALT = 2331;
/** What a drinks machine looks like, its back against `f` with `u` its middle: 1 m wide, 1.85 high and standing 0.79 out. Drawn only. About 2700 triangles. */
export function machine(f: Face, u: number, y: number, tint: number) {
  const { k } = f, s = moved(against(f, u), [0, y, 0]), along = (x: number) => x * rightward(f), l = luck(spot(f, u, y, 0), SALT), works = !l.one(9), head = l.pick(["headA", "headB", "headC"] as const), advert = l.pick(["advertA", "advertB"] as const), dark = shade(tint, 0.55), black = 0x1c1f24, trim = l.pick([0xd8dce0, 0x3a4048, shade(tint, 0.7)]), /* some have a different skirt */ low = l.one(2) ? tint : l.pick([0x3a4450, 0xd8d4c8, 0xa83028, shade(tint, 0.6)]), SKIRT = 0.42;
  // the cabinet
  const dents: Dent[] = Array.from({ length: l.pick([1, 2, 2, 3]) }, () => (l.one(3) ? { x: l(-0.4, 0.4), y: l(0.1, 0.15), r: l(0.04, 0.07), deep: l(0.014, 0.028) } : { x: l(0.3, 0.42), y: l(0.21, 0.29), r: l(0.045, 0.075), deep: l(0.018, 0.036) }));
  for (const [y0, y1, c] of [[0.07, SKIRT, low], [SKIRT, H - BEVEL, tint]] as const) for (const r of around([-W + BEVEL, W - BEVEL, y0, y1], [WINDOW, HEAD, ADVERT, HATCH])) steel(s, r, F, c, dents);
  for (const e of [-1, 1] as const) { const x = e * W, c = e * (W - BEVEL), side = moved(s, [x, 0, 0], (e * Math.PI) / 2), at: Dent[] = l.one(4) ? [] : [{ x: -e * l(0.3, 0.6), y: l(0.35, 1.2), r: l(0.07, 0.13), deep: l(0.03, 0.06) }]; steel(side, e > 0 ? [-F + BEVEL, -0.01, 0, H] : [0.01, F - BEVEL, 0, H], 0, tint, at); plate(s, [[x, 0, F - BEVEL], [c, 0, F], [c, H - BEVEL, F], [x, H - BEVEL, F - BEVEL]], [e * Math.SQRT1_2, 0, Math.SQRT1_2], tint); plate(s, [[x, H - BEVEL, F - BEVEL], [c, H - BEVEL, F], [c, H, F - BEVEL], [x, H, F - BEVEL]], unit([e, 1, 1]), tint); }
  plate(s, [[-W + BEVEL, H - BEVEL, F], [W - BEVEL, H - BEVEL, F], [W - BEVEL, H, F - BEVEL], [-W + BEVEL, H, F - BEVEL]], [0, Math.SQRT1_2, Math.SQRT1_2], tint); plate(s, [[-W, H, F - BEVEL], [W, H, F - BEVEL], [W, H, 0.01], [-W, H, 0.01]], UP, shade(tint, 0.8)); plate(s, [[-W, 0, 0.01], [W, 0, 0.01], [W, H, 0.01], [-W, H, 0.01]], [0, 0, -1], dark); flat(s, [[-W, 0, F - 0.05], [W, 0, F - 0.05], [W, 0.07, F - 0.05], [-W, 0.07, F - 0.05]], FRONT, black, 0.6, "matt");
  // the window, which breaks. What the machine drops down the hatch when it's jolted was in there all along
  pane(s, WINDOW, F + 0.003, { deep: DEEP, lit: works, shine: () => sheen(s, l), behind: (ware) => {
    display(s, l, works, ware); const m = luck(spot(f, u, y, 0), SALT + 1), at = moved(s, [0.155, HATCH[2] + CAN.r, F - 0.09], 0, 0, Math.PI / 2), id = m.pick(CAN_IDS); ware(at, { r: CAN.r, high: CAN.high, ink: INK[id], surf: "drinks", slumped: true, spare: true }, () => can(at, id, { turn: m(0, 6) }));
  } });
  // the picture along the top and the one below, each behind its own sheet of plastic
  const lip = 0.014; for (const [r, id, glow] of [[HEAD, head, 2.3], [ADVERT, advert, 1.5]] as const) { const lit = works || l.one(2) ? glow : 0.9; sides(s, r, F - lip, trim, 0.9, 0.5); const c = PARTS[id], cut = Math.max(0, 1 - ((r[1] - r[0]) * c[3]) / ((r[3] - r[2]) * c[2])) / 2, over = Math.max(0, 1 - ((r[3] - r[2]) * c[2]) / ((r[1] - r[0]) * c[3])) / 2; picture(s, r, F - lip, c, [lit * 0.8, lit * 0.8, lit, lit], 0xffffff, [[cut, over], [1 - cut, over], [1 - cut, 1 - over], [cut, 1 - over]]); }
  // where the money goes
  const X = 0.19, Y = 0.48, out = 0.012, plateAt: Rect = [X, X + 0.165, Y, Y + 0.33]; knob(s, plateAt, F, out - 0.001, 0x8c9094); picture(s, plateAt, F + out, PARTS.coins, 1); const sx = 0.165 / 128, py = (v: number) => Y + 0.33 - v * (0.33 / 256); knob(s, [X + 25 * sx, X + 103 * sx, py(98), py(90)], F + out, 0.012, 0x3a3e44, "plain"); knob(s, [X + 89 * sx, X + 99 * sx, py(156), py(128)], F + out, 0.014, 0xc8ccd0); picture(s, [X + 58 * sx, X + 70 * sx, py(104), py(99)], F + out + 0.001, PARTS.plain, works ? 3 : 0.4, 0x58e06a);
  // the hatch, with its flap pushed in and perhaps a drink nobody bent down for
  const [hx0, hx1, hy0, hy1] = HATCH, hz = F - 0.2; sides(s, HATCH, hz, black, 0.8, 0.1); flat(s, [[hx0, hy0, hz], [hx1, hy0, hz], [hx1, hy1, hz], [hx0, hy1, hz]], FRONT, black, 0.1); flat(s, [[hx0, hy1 - 0.085, F - 0.05], [hx1, hy1 - 0.085, F - 0.05], [hx1, hy1, F - 0.008], [hx0, hy1, F - 0.008]], unit([0, -0.4, 1]), 0x3c4249, [0.9, 0.9, 1, 1], "gloss"); knob(s, [hx0 - 0.02, hx1 + 0.02, hy1, hy1 + 0.018], F, 0.016, trim);
  if (!l.one(3)) can(moved(s, [l(-0.2, 0.05), hy0 + CAN.r, F - 0.06], l(-0.35, 0.35), 0, Math.PI / 2), l.pick(CAN_IDS), { turn: l(0, 6), lit: [0.95, 0.95] });
  // what people have stuck on it
  const stuck = (id: DrinkPart, x: number, h: number, w: number, roll: number, z = F + 0.004) => { const c = PARTS[id], t = (w * c[3]) / c[2] / 2; picture(moved(s, [x, h, z], 0, 0, roll), [-w / 2, w / 2, -t, t], 0, c); };
  if (!works) { stuck("outOfOrder", l(-0.12, 0.06), 1.27, 0.3, l(-0.09, 0.09), F + 0.014); if (l.one(2)) stuck("ateMyCoin", 0.4, 0.6, 0.12, l(-0.15, 0.15)); } else if (l.one(4)) stuck("ateMyCoin", 0.415, l(0.62, 0.72), 0.11, l(-0.2, 0.2), F + 0.005);
  const stickers = ["stickerA", "stickerB", "stickerC", "stickerD"] as const, one = Math.floor(l(0, 4)); if (!l.one(4)) stuck(stickers[one]!, l(0.3, 0.38), l(0.36, 0.41), 0.12, l(-0.25, 0.25)); if (l.one(2)) stuck(stickers[(one + 1) % 4]!, l(-0.41, -0.39), l(0.2, 0.36), 0.09, l(-0.3, 0.3));
  // where it was kicked the paint has gone
  for (const d of dents) mark(f, "blotch", u + along(d.x), y + d.y, { wide: d.r * 2.4, tint: 0xb0aca4, strength: 0.24, out: F + 0.001 });
  // years of rain, boots and mops
  const DIRT = 0x2c241c, RUST = 0x6a3216, r = l(0, 9), X0 = f.side[0] === "x", ends: [Face, number][] = ([1, -1] as const).map((e) => [{ k, side: ((X0 ? "z" : "x") + (e > 0 ? "+" : "-")) as Dir, at: u + e * W }, e]); strip(f, "grime", u - W + BEVEL, u + W - BEVEL, y + 0.07, l(0.16, 0.34), { tint: DIRT, strength: l(0.85, 1), slide: r, out: F + 0.002 }); strip(f, "grime", u - W + BEVEL, u + W - BEVEL, y + 0.07, l(0.05, 0.14), { tint: RUST, strength: 1, slide: r + 0.7, out: F + 0.0025 });
  for (const [at, high, how] of [[l(-0.3, 0.3), 1.36, l(0.15, 0.3)], [l(-0.35, 0.1), 0.62, l(0.4, 0.75)]] as const) mark(f, l.pick(["streakA", "streakB", "streakC"]), u + at, y + high, { wide: l(0.3, 0.42), tint: DIRT, strength: how, out: F + 0.003, flip: l.one(2) });
  // and hands, all in the one place
  mark(f, "blotch", u + along(0.27), y + 0.42, { wide: 0.42, tint: DIRT, strength: l(0.3, 0.55), out: F + 0.0035 });
  for (const [e, o] of ends) { const a = f.at + sign(f.side) * 0.02, b = f.at + sign(f.side) * (F - BEVEL); strip(e, "grime", Math.min(a, b), Math.max(a, b), y, l(0.2, 0.45), { tint: DIRT, strength: 0.85, slide: r + o, out: 0.002 }); mark(e, l.pick(["streakA", "streakB", "streakC"]), (a + b) / 2, y + 1.18, { wide: 0.62, tint: DIRT, strength: l(0.3, 0.6), out: 0.002, flip: l.one(2) }); if (l.one(3)) mark(e, l.pick(TAGS), (a + b) / 2, y + l(0.8, 1.3), { wide: 0.6, tint: l.pick([0x1b1a22, 0x23263c, 0xf2efe6, 0xb02a32]), strength: 0.9, out: 0.003 }); }
  if (l.one(3)) litter(k, spot(f, u + l(-0.4, 0.4), y + H, l(0.2, 0.6)), l); if (!l.one(3)) litter(k, spot(f, u + l(-0.6, 0.6), y, F + l(0.08, 0.3)), l);
}
/** A drinks machine to put on a map: the look of one, a plain box for feet and bullets, and the light it throws. Its top is 1.85 up. */
export function vending(f: Face, u: number, y: number, tint: number) { unseen(f.k, () => on(f, "enamel", u, y, 0.4, 1, H, 0.78, { solid: true, tint })); seen(f.k, (g) => machine({ ...f, k: g }, u, y, tint)); f.k.lamp(spot(f, u, y + 1.4, GLOW + 0.5), 0xb8ccff, 7, 6); }
