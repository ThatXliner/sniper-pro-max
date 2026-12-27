import { linear, vertex, type Kit } from "../kit";
import { BINDINGS, BOOK_PARTS, MARK_SHEET, SPINE, type BookPart } from "../marks";
import { shade } from "../steelwork";
import { mix, on, spot, step, type Face, type V2, type V3 } from "./forms";
import { surfaceOf } from "../surfaces";
import { ball, batch } from "./mesh";
import { dice, trim, type Dice } from "./wear";

/*
 * Old books on a real shelf: `books(face, row)` stands them, `board`, `post` and `recess` are the joinery round them. Everything is drawn only. Nothing here is solid, in the bake, or rolls the kit's dice.
 * The caller says which books there are. What each one has been through comes from where it stands.
 */

/** One book standing up: where it starts along the shelf, how thick and how tall it is, and its colour. */
export interface Volume { u: number; w: number; high: number; hide: number; /** books bought together share a number */ set: number; gilt?: boolean }
/** Books lying on their backs, from the bottom up. */
export interface Pile { from: number; to: number; hides: number[] }
export interface Row {
  /** the board they stand on, and the one over them */ y: number; roof: number; /** how far out from the wall their spines come, and how far back the shelf goes */ front: number; back: number;
  volumes: Volume[]; piles?: Pile[]; /** the uprights at either end of the row, for books to lean toward and hide against */ from: number; to: number;
  /** people can stand near it and look down on it: tops, and the odd thing that isn't a book. 2 more triangles a book */ close?: boolean;
}
type Cell = readonly [x: number, y: number, w: number, h: number];
type Binding = (typeof BINDINGS)[number];
const PLAIN: Binding[] = ["blind", "bare", "bare", "blind", "faded", "upright", "vellum", "titled", "paperLabel", "printed", "ledger"], GILT: Binding[] = ["ornate", "redLabel", "twoLabels", "banded", "greenLabel", "redLabel"], SETS: Binding[] = ["redLabel", "twoLabels", "blind", "ornate", "bare", "banded"];
const LEATHERS = [0x7a4a2c, 0x5a3420, 0x8c3a2a, 0x38483a, 0x2f3a52, 0xb89468, 0x6a2c2c, 0x40302a, 0x9a6a3a, 0x54603c, 0x4a3a50, 0xc8b088];
const spineOf = (b: Binding, worn: number): Cell => [BINDINGS.indexOf(b) * SPINE.w, worn * SPINE.h, SPINE.w, SPINE.h];
const blend = (a: number, b: number, t: number) => [16, 8, 0].reduce((c, s) => c | (Math.round(mix((a >> s) & 255, (b >> s) & 255, t)) << s), 0);
/** Which way along the wall is to the right of somebody looking at it. */
const rightward = (f: Face) => ((f.side === "z+" || f.side === "x-") !== f.k.mirrored ? 1 : -1);

/** A flat piece of a book. Corners go round either way, `at` says where each one is on its cell from 0,0 at the bottom left, and `lit` how much light gets to it. */
function leaf(k: Kit, pts: V3[], n: V3, cell: Cell, at: V2[], tint: number, lit: number[]) {
  const [a, b, c] = pts as [V3, V3, V3], px = b[0] - a[0], py = b[1] - a[1], pz = b[2] - a[2], qx = c[0] - a[0], qy = c[1] - a[1], qz = c[2] - a[2], out = (py * qz - pz * qy) * n[0] + (pz * qx - px * qz) * n[1] + (px * qy - py * qx) * n[2];
  const [x, y, w, h] = cell, e = 0.75, m = pts.length, q = batch(k, "books"), tile = surfaceOf("books").tile, col = linear(tint), base = q.pos.length / 3, fade = (q.fade ??= []);
  for (let j = 0; j < m; j++) { const i = out < 0 ? m - 1 - j : j, p = pts[i]!, t = at[i]!; vertex(q, p[0], p[1], p[2], n[0], n[1], n[2], mix(x + e, x + w - e, t[0]) / MARK_SHEET / tile, (1 - mix(y + h - e, y + e, t[1]) / MARK_SHEET) / tile, col); fade.push(lit[i]!); }
  for (let i = 1; i + 1 < m; i++) q.idx.push(base, base + i, base + i + 1);
}

interface Stood extends Volume { front: number; back: number; /** radians, its head to the left when it's over 0 */ lean: number; /** where its lower left corner is */ foot: number; lift: number; binding: Binding; worn: number; tint: number; inward: boolean }
/** Decides what has happened to each book: some are gone, some have been pushed in or have fallen against the next. */
function settle(row: Row, roll: Dice): Stood[] {
  const out: Stood[] = [], all = [...row.volumes].sort((a, b) => a.u - b.u); let set = NaN, alike = false, binding: Binding = "blind", push = 0, base = 0;
  for (let i = 0; i < all.length; i++) {
    let v = all[i]!; const next = all[i + 1];
    if (v.set !== set) { set = v.set; alike = roll() < 0.4; binding = SETS[Math.floor(roll() * SETS.length)]!; push = roll(-0.022, 0.012); base = roll(0, 0.4); }
    const own = v.gilt ? GILT : PLAIN, r = [roll(), roll(), roll(), roll(), roll(), roll(), roll(), roll(), roll()] as const;
    if (r[0] < 0.028 && next) continue;
    let fat = false; if (next && next.set === v.set && v.w < (row.close ? 0.07 : 0.09) && r[1] < (alike ? 0.03 : row.close ? 0.42 : 0.6)) { v = { ...v, w: v.w + next.w, high: Math.max(v.high, next.high) }; fat = true; i++; }
    const kind = fat ? (["blind", "redLabel", "bare", "blind"] as const)[Math.floor(r[2] * 4)]! : alike ? binding : own[Math.floor(r[2] * own.length)]!, was = out.at(-1), mark = Math.min(3, Math.floor(r[3] ** 1.25 * 4)), /* never the same book twice running */ worn = was?.binding === kind && was.worn === mark ? (mark + 1) % 4 : mark, hue = alike ? v.hide : r[4] < 0.45 ? LEATHERS[Math.floor(r[4] / 0.45 * LEATHERS.length)]! : v.hide;
    const front = row.front + push + (r[5] - 0.5) * (alike ? 0.008 : 0.022) + (r[6] < 0.05 ? 0.02 : r[6] > 0.93 ? -0.045 : 0), high = alike ? v.high : Math.min(row.roof - row.y - 0.012, v.high * mix(0.9, 1.07, r[7]));
    out.push({ ...v, high, front, back: Math.max(row.back, front - Math.max(0.12, high * 0.72)), lean: 0, foot: v.u, lift: 0, binding: kind, worn, inward: !fat && r[8] < 0.013, tint: shade(blend(hue, 0x4c3626, alike ? base * 0.8 : r[7] * 0.4), mix(0.78, 1.18, r[8])) });
  }
  // whoever stands next to a gap may have fallen toward the ones still standing
  out.forEach((b, i) => {
    const a = out[i - 1], c = out[i + 1], room = (c ? c.u : row.to) - b.u - b.w; if (!a || a.lean || b.u - a.u - a.w > 0.012 || room < 0.03 || b.w > b.high * 0.4 || roll() > 0.62) return;
    const slide = Math.min(room - 0.008, b.high * 0.3, roll(0.03, 0.1)), prop = Math.min(a.high, b.high); b.lean = Math.atan(slide / prop); b.foot = b.u + slide; if (b.high * Math.cos(b.lean) + b.w * Math.sin(b.lean) > row.roof - row.y - 0.004) { b.lean = 0; b.foot = b.u; }
  });
  return out;
}

/** Stands a row of books on a shelf. */
export function books(f: Face, row: Row) {
  const { k } = f, roll = dice(f.side, Math.round(f.at * 100), Math.round(row.y * 100), Math.round(row.to * 100), k.batches.get("books")?.pos.length ?? 0), stood = settle(row, roll), [dx, dz] = step(f.side), out: V3 = [dx, 0, dz], along: V3 = f.side[0] === "x" ? [0, 0, 1] : [1, 0, 0], right = rightward(f), s = (t: number) => (right > 0 ? t : 1 - t);
  /** Light falls away toward the back, and under the board above. */
  const lit = (y: number, o: number) => mix(0.42, 1, Math.min(1, Math.max(0, (row.roof - y) / 0.13))) * mix(1, 0.1, Math.min(1, Math.max(0, (row.front + 0.02 - o) / 0.15)));
  stood.forEach((b, i) => {
    const c = Math.cos(b.lean), n = Math.sin(b.lean), P = (across: number, up: number, o: number) => spot(f, b.foot + across * c - up * n, row.y + across * n + up * c, o), H = b.high, W = b.w, y = row.y + H, o = b.front;
    const cell = b.inward ? BOOK_PARTS[b.set % 2 ? "edgeA" : "edgeB"] : spineOf(b.binding, b.worn), lo = lit(row.y, o) * 0.82, hi = lit(y, o);
    leaf(k, [P(0, 0, o), P(W, 0, o), P(W, H, o), P(0, H, o)], out, cell, [[s(0), 0], [s(1), 0], [s(1), 1], [s(0), 1]], b.tint, [lo, lo, hi, hi]);
    // the round of the spine is painted on the end of the pages, and in the spine's own bumps
    if (row.close) { const back = lit(y, b.back); leaf(k, [P(0, H, o), P(W, H, o), P(W, H, b.back), P(0, H, b.back)], [-n * along[0], c, -n * along[2]], BOOK_PARTS[(["topA", "topB", "topC", "topD"] as const)[Math.floor(roll() * 4)]!], [[0, 0.012], [1, 0.012], [1, 1], [0, 1]], b.tint, [hi, hi, back, back]); }
    for (const e of [-1, 1] as const) {
      const by = stood[i + e], touching = by && !by.lean && !b.lean && (e > 0 ? by.u - b.u - b.w : b.u - by.u - by.w) < 0.012, deep = !touching || (row.close && by.high < H - 0.034) ? b.back : by.front - 0.012; if (!by && !b.lean && (e > 0 ? row.to - b.u - b.w : b.u - row.from) < 0.03) continue; if (o - deep < (row.close ? 0.04 : 0.05)) continue;
      const a = e > 0 ? W : 0, far = (o - deep) / 0.2, near = touching ? 0.72 : 0.88, half = b.set % 3 === 0; leaf(k, [P(a, 0, o), P(a, 0, deep), P(a, H, deep), P(a, H, o)], [e * c * along[0], e * n, e * c * along[2]], BOOK_PARTS[half ? "marbled" : "cover"], [[0, 0], [far, 0], [far, 1], [0, 1]], b.tint, [lo * near, lit(row.y, deep) * near, lit(y, deep) * near, hi * near]);
    }
    if (row.close && !b.lean && row.roof - y > 0.02 && roll() < 0.03) {
      const slip = BOOK_PARTS[(["slipA", "slipB", "ribbon", "ticket", "slipA"] as const)[Math.floor(roll() * 5)]!], tall = Math.min(row.roof - y - 0.006, roll(0.018, 0.05)), w = Math.min(W * 0.7, 0.026), a = roll(0.004, W - w - 0.004), z = o - roll(0.03, 0.06), tip = roll(-0.008, 0.008), cut = tall / 0.055;
      for (const e of [1, -1]) leaf(k, [P(a, H - 0.004, z), P(a + w, H - 0.004, z), P(a + w + tip, H + tall, z + 0.006), P(a + tip, H + tall, z + 0.006)], [out[0] * e, 0, out[2] * e], slip, [[s(0), 1 - cut], [s(1), 1 - cut], [s(1), 1], [s(0), 1]], 0xffffff, [hi, hi, 1, 1]);
    }
  });
  for (const p of row.piles ?? []) pile(f, row, p, roll, lit, s);
  if (row.close) oddments(f, row, stood, roll);
}
/** Books lying one on another, none of them quite square. */
function pile(f: Face, row: Row, p: Pile, roll: Dice, lit: (y: number, o: number) => number, s: (t: number) => number) {
  const { k } = f, [dx, dz] = step(f.side), long = p.to - p.from; let y = row.y;
  p.hides.forEach((hide, i) => {
    const thick = roll(0.03, 0.052), a = p.from + roll(0, 0.035), b = p.from + long - roll(0, 0.05), o = row.front + roll(-0.03, 0.012), turn = roll(-0.022, 0.022), back = Math.max(row.back, o - 0.17), tint = shade(blend(hide, 0x4c3626, roll(0, 0.5)), roll(0.75, 1.1)), top = y + thick; if (top > row.roof - 0.01) return;
    const own = roll() < 0.5 ? GILT : PLAIN, cell = spineOf(own[Math.floor(roll() * own.length)]!, Math.floor(roll() * 4)), F = [o + turn, o - turn] as const, at = (u: number, h: number, z: number) => spot(f, u, h, z), L = lit(top, o), B = lit(top, back), last = i === p.hides.length - 1;
    leaf(k, [at(a, y, F[0]), at(b, y, F[1]), at(b, top, F[1]), at(a, top, F[0])], [dx, 0, dz], cell, [[0, 1 - s(0)], [0, 1 - s(1)], [1, 1 - s(1)], [1, 1 - s(0)]], tint, [L * 0.7, L * 0.7, L, L]);
    if (last || row.close) leaf(k, [at(a, top, F[0]), at(b, top, F[1]), at(b, top, back), at(a, top, back)], [0, 1, 0], BOOK_PARTS.cover, [[0, 0], [0, 1], [0.7, 1], [0.7, 0]], tint, [L, L, B, B]);
    for (const [u, z, e] of [[a, F[0], -1], [b, F[1], 1]] as const) leaf(k, [at(u, y, z), at(u, y, back), at(u, top, back), at(u, top, z)], f.side[0] === "x" ? [0, 0, e] : [e, 0, 0], BOOK_PARTS.edgeA, [[0, 0.1], [0, 0.6], [1, 0.6], [1, 0.1]], tint, [L * 0.8, B, B, L * 0.9]); y = top + 0.001;
  });
}

/** What else ends up on a shelf. Each stands `u` along it and `o` out, on `y`. */
const ODDMENTS: { wide: number; high: number; draw(f: Face, u: number, y: number, o: number, roll: Dice): void }[] = [
  { wide: 0.12, high: 0.15, draw(f, u, y, o) { // a skull, looking out
    const at = (a: number, h: number, z: number) => spot(f, u + a, y + h, o + z), bone = 0xc8b48c, c = at(0, 0.04, -0.03); f.k.sack("clay", c[0], c[1], c[2], f.side[0] === "x" ? 0.15 : 0.11, 0.1, f.side[0] === "x" ? 0.11 : 0.15, 0, bone);
    on(f, "clay", u, y, o + 0.004, 0.062, 0.03, 0.05, { tint: 0xa8946c, bevel: 0.012 }); on(f, "clay", u, y + 0.026, o + 0.012, 0.07, 0.03, 0.066, { tint: 0xc0ac84, bevel: 0.014 });
    // the holes, a hair in front of the bone
    const hole = (pts: V2[], z: number) => leaf(f.k, pts.map(([a, h]) => at(a, h, z)), outward(f), BOOK_PARTS.cover, pts.map((): V2 => [0.5, 0.5]), 0x2a1c14, pts.map(() => 0.08)); for (const e of [-1, 1]) hole([[0.009, 0.066], [0.016, 0.058], [0.03, 0.06], [0.037, 0.07], [0.033, 0.082], [0.018, 0.084], [0.009, 0.077]].map(([a, h]): V2 => [e * a!, h!]), 0.047);
    hole([[-0.008, 0.044], [0.008, 0.044], [0, 0.062]], 0.0475); hole([[-0.026, 0.026], [0.026, 0.026], [0.024, 0.0285], [-0.024, 0.0285]], 0.046); for (let i = -3; i <= 3; i++) hole([[i * 0.0075 - 0.0008, 0.018], [i * 0.0075 + 0.0008, 0.018], [i * 0.0075 + 0.0008, 0.036], [i * 0.0075 - 0.0008, 0.036]], 0.0465);
  } },
  { wide: 0.12, high: 0.2, draw(f, u, y, o) { // a globe on a stand
    const p = spot(f, u, y, o - 0.03); f.k.cyl("wood", ...p, 0.045, 0.035, 0.016, 10, { solid: false, tint: 0x9a6a48 }); f.k.cyl("enamel", p[0], y + 0.016, p[2], 0.006, 0.006, 0.05, 6, { solid: false, tint: 0xa88040 }); ball(f.k, "paint", [p[0], y + 0.118, p[2]], 0.055, 0x5f8a86); on(f, "enamel", u - 0.06, y + 0.06, o - 0.03, 0.005, 0.12, 0.008, { tint: 0xa88040 });
  } },
  { wide: 0.1, high: 0.1, draw(f, u, y, o, roll) { // somebody's tea
    const p = spot(f, u, y, o - 0.03), tint = [0xb8b09c, 0x5a7a86, 0x9a4a38][Math.floor(roll() * 3)]!; f.k.cyl("enamel", ...p, 0.033, 0.036, 0.085, 11, { solid: false, tint, caps: false }); f.k.cyl("rubber", p[0], y + 0.05, p[2], 0.033, 0.034, 0.014, 11, { solid: false, tint: 0x3a2416 }); for (const h of [0.02, 0.06]) on(f, "enamel", u + 0.044, y + h, o - 0.03, 0.02, 0.009, 0.01, { tint }); on(f, "enamel", u + 0.052, y + 0.02, o - 0.03, 0.008, 0.049, 0.01, { tint });
  } },
  { wide: 0.09, high: 0.13, draw(f, u, y, o) { // ink, and the pen left in it
    const p = spot(f, u, y, o - 0.02); f.k.cyl("glass", ...p, 0.03, 0.026, 0.04, 8, { solid: false, tint: 0x6a7a90 }); f.k.cyl("rubber", p[0], y + 0.04, p[2], 0.014, 0.014, 0.012, 8, { solid: false, tint: 0x2a2624 }); on(f, "woodLight", u + 0.014, y + 0.04, o - 0.02, 0.006, 0.1, 0.006, { tint: 0xb08050, bevel: 0 });
  } },
];
/** Now and then puts something in a gap that's wide enough. */
function oddments(f: Face, row: Row, stood: Stood[], roll: Dice) {
  stood.forEach((b, i) => { const from = b.foot + b.w * Math.cos(b.lean) + 0.01, to = stood[i + 1]?.u ?? row.to, chance = roll(), what = ODDMENTS[Math.floor(roll() * ODDMENTS.length)]!; if (chance > 0.24 || to - from < what.wide || row.roof - row.y < what.high + 0.02 || row.piles?.some((p) => p.from < to && p.to > from)) return; trim(f.k, () => what.draw(f, mix(from + what.wide / 2, to - what.wide / 2, roll()), row.y, row.front - 0.03, roll)); });
}

// ---------------------------------------------------------------- the joinery
/** Wood with the grain running `along` it or up it, and its own light at each corner. */
function plank(f: Face, pts: [u: number, y: number, o: number][], n: V3, tint: number, lit: number[], grain: (p: [number, number, number]) => V2) {
  const { k } = f; let P = pts.map((p) => spot(f, ...p)), uv = pts.map(grain); const [a, b, c] = P as [V3, V3, V3], p = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, q = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const;
  if ((p[1] * q[2] - p[2] * q[1]) * n[0] + (p[2] * q[0] - p[0] * q[2]) * n[1] + (p[0] * q[1] - p[1] * q[0]) * n[2] < 0) { P = P.reverse(); uv = uv.reverse(); lit = [...lit].reverse(); }
  k.poly("wood", P, n, uv, tint, false, false); const col = k.batches.get("wood")!.col, at = col.length - lit.length * 3; lit.forEach((v, i) => { for (let j = 0; j < 3; j++) col[at + i * 3 + j]! *= v; });
}
const outward = (f: Face): V3 => { const [x, z] = step(f.side); return [x, 0, z]; };
/** Wood so far in that all that's left of it is a brown dark. The first two corners are the nearest ones. */
const deepIn = (f: Face, pts: [number, number, number][], n: V3, lit = [0.5, 0.5, 0.07, 0.07]) => leaf(f.k, pts.map((p) => spot(f, ...p)), n, BOOK_PARTS.cover, [[0.496, 0.498], [0.504, 0.498], [0.504, 0.502], [0.496, 0.502]], 0x6a4430, lit);
/** A shelf from `u0` to `u1` with its top at `y`, reaching from `back` to `front`. 8 triangles. */
export function board(f: Face, u0: number, u1: number, y: number, thick: number, back: number, front: number, tint: number) {
  const lane = Math.abs(Math.round(y * 37 + u0 * 5)) % 9, grain = ([u, h, o]: [number, number, number]): V2 => [lane * 0.176 + 0.05 + (o - back) * 0.32 + (h - y), u], lip = Math.max(back, front - 0.045), lo = y - thick;
  plank(f, [[u0, lo, front], [u1, lo, front], [u1, y, front], [u0, y, front]], outward(f), tint, [0.8, 0.8, 1, 1], grain); plank(f, [[u0, y, front], [u1, y, front], [u1, y, lip], [u0, y, lip]], [0, 1, 0], tint, [1, 1, 0.7, 0.7], grain); if (lip > back) deepIn(f, [[u0, y, lip], [u1, y, lip], [u1, y, back], [u0, y, back]], [0, 1, 0]); deepIn(f, [[u0, lo, front], [u1, lo, front], [u1, lo, back], [u0, lo, back]], [0, -1, 0]);
}
/** An upright between two bays, or the end of a case with its `open` side to the room. 10 triangles. */
export function post(f: Face, u: number, wide: number, y0: number, y1: number, back: number, front: number, tint: number, open: 1 | -1 | 0 = 0) {
  const a = u - wide / 2, b = u + wide / 2, lip = Math.max(back, front - 0.05), side = (e: number): V3 => (f.side[0] === "x" ? [0, 0, e] : [e, 0, 0]), lane = (Math.abs(Math.round(u * 17)) % 9) * 0.176 + 0.02, face = ([v, h]: [number, number, number]): V2 => [lane + v - a, h], cheek = ([, h, o]: [number, number, number]): V2 => [lane + (o - back) * 0.4, h];
  plank(f, [[a, y0, front], [b, y0, front], [b, y1, front], [a, y1, front]], outward(f), tint, [1, 1, 1, 1], face);
  for (const [v, e] of [[a, -1], [b, 1]] as const) { if (e === open) { plank(f, [[v, y0, front], [v, y0, back], [v, y1, back], [v, y1, front]], side(e), tint, [0.95, 0.75, 0.75, 0.95], cheek); continue; } plank(f, [[v, y0, front], [v, y0, lip], [v, y1, lip], [v, y1, front]], side(e), tint, [0.95, 0.7, 0.7, 0.95], cheek); if (lip > back) deepIn(f, [[v, y0, lip], [v, y1, lip], [v, y1, back], [v, y0, back]], side(e)); }
}
/** A flat board facing out, the grain along it. */
export const panel = (f: Face, u0: number, u1: number, y0: number, y1: number, o: number, tint: number) => plank(f, [[u0, y0, o], [u1, y0, o], [u1, y1, o], [u0, y1, o]], outward(f), tint, [1, 1, 0.6, 0.6], ([u, h]) => [0.19 + h - y0, u]);
/** The dark at the back of a shelf. */
export const recess = (f: Face, u0: number, u1: number, y0: number, y1: number, o: number) => deepIn(f, [[u0, y0, o], [u1, y0, o], [u1, y1, o], [u0, y1, o]], outward(f), [0.09, 0.09, 0.09, 0.09]);
/** A little card in a brass frame on the edge of a shelf. */
export function shelfCard(f: Face, u: number, y: number, o: number, which: number) { const s = rightward(f) > 0 ? [0, 1, 1, 0] : [1, 0, 0, 1]; leaf(f.k, [spot(f, u - 0.036, y, o), spot(f, u + 0.036, y, o), spot(f, u + 0.036, y + 0.034, o), spot(f, u - 0.036, y + 0.034, o)], outward(f), BOOK_PARTS[(["cardA", "cardB", "cardC", "cardD"] as const satisfies BookPart[])[which % 4]!], [[s[0]!, 0], [s[1]!, 0], [s[2]!, 1], [s[3]!, 1]], 0xffffff, [1, 1, 1, 1]); }
/** A free-standing case for four rows of books, drawn round x 0 with its back at z 0: 1.3 m wide, 2.1 high. Books start at -0.58. */
export function bookcase(k: Kit, rows: Volume[][]) {
  const f: Face = { k, side: "z+", at: 0 }, OLD = 0xb08058, back = 0.02, front = 0.34, FLOORS = [0.14, 0.62, 1.1, 1.58];
  for (const e of [-1, 1] as const) post(f, e * 0.625, 0.05, 0, 2.06, 0, front + 0.01, OLD, e); recess(f, -0.6, 0.6, 0.14, 2.06, back); panel(f, -0.6, 0.6, 0, 0.105, front - 0.02, OLD); for (const y of FLOORS) board(f, -0.6, 0.6, y, 0.035, back, front, OLD);
  trim(k, () => on(f, "wood", 0, 2.06, 0.18, 1.34, 0.04, 0.38, { tint: OLD })); rows.forEach((volumes, i) => { const y = FLOORS[i]!; books(f, { y, roof: i < 3 ? FLOORS[i + 1]! - 0.035 : 2.06, front: front - 0.035, back, volumes, from: -0.6, to: 0.6, close: i < 3 }); });
}
