import type { Kit, Opening } from "../kit";
import { rod, shade } from "../steelwork";
import { CREAM, GLOW, IRON, STONE, around, beam, mix, on, opposite, paint, prism, sign, solid, spot, step, type BoxOpts, type Dir, type Face, type Front, type Paint, type Rect, type V2, type V3, yawOf } from "./forms";
import { against, doorstep, dressed, drawn, lived, planted, pots, rooftop, tiles } from "./fronts";
import { instead, luck, near, pare, seen } from "./hand";
import { furnish, type Dress, type Under } from "./inside";
import { placed } from "./mesh";
import { place, type Spot } from "./plan";
import { STYLES, type Style, type StyleId } from "./styles";
import { rail, runOf, spread, stairs } from "./ways";

export { STYLES, type Style, type StyleId } from "./styles";

/** An opening in a wall: which side, where its middle is along that wall, which storey (0 is the ground). */
export type Way = [side: Dir, at: number, floor?: number, o?: { w?: number; h?: number; sill?: number; /** a door that's shut, for looks */ shut?: boolean; /** nothing hung in it */ bare?: boolean }];
export interface StairSpec { /** the wall it climbs along */ side: Dir; /** where its foot is, along that wall */ from: number; toward: "+" | "-"; w?: number; /** from which storey to which, the whole way up unless told */ floors?: [number, number] }
export interface Building {
  x0: number; x1: number; z0: number; z1: number; /** the ground it stands on */ y?: number; floors?: number; style: StyleId | Style;
  /** ways in and out that people use */ doors?: Way[]; /** windows that are really open. The rest are glazed, and nobody can appear in them */ windows?: Way[]; /** doors onto a small balcony */ balconies?: Way[];
  /** no glazed windows on these sides, or on part of one */ blank?: (Dir | [Dir, number, number])[];
  stairs?: StairSpec[]; /** a hut over the stair head on a flat roof, or just a railed hole */ head?: "hut" | "open" | "none";
  /** walls inside: runs along x or z, at this z or x, with doorways at these places, on this storey */ walls?: [axis: "x" | "z", at: number, doors: number[], floor?: number][];
  /** what each storey is furnished as, from the ground up */ dress?: (Dress | null)[]; /** keep these bits of floor clear, on every storey */ clear?: Rect[]; /** holes in the ground floor, for something sunk into it */ sunk?: Rect[];
  /** gaps in the parapet: side, middle, width */ gaps?: [Dir, number, number][]; /** sides with no parapet */ bare?: Dir[]; /** which way the ridge runs */ ridge?: "x" | "z"; chimneys?: V2[]; /** share of glazed windows with a light on */ lit?: number;
}
export interface Built { style: Style; /** height of each storey's floor, then the roof or eaves */ y: number[]; /** its real windows and doors, storey by storey */ windows: Spot[][]; doors: Spot[][]; /** gaps between merlons */ gaps: Spot[]; /** its outside walls, for `weatherHouse` */ fronts: Front[]; /** the inside of its roof, if there's no ceiling under it */ under?: Under }

interface Hole { at: number; w: number; /** heights from the foot of the building */ lo: number; hi: number; kind: "door" | "window"; open: boolean; bare?: boolean; balcony?: boolean; floor: number }
const along = (d: Dir): "x" | "z" => (d[0] === "x" ? "z" : "x");
const box = (b: { x0: number; x1: number; z0: number; z1: number }, d: Dir) => ({ "x+": b.x1, "x-": b.x0, "z+": b.z1, "z-": b.z0 })[d];
const LEAN: Record<Dir, 1 | -1> = { "x+": 1, "x-": -1, "z+": 1, "z-": -1 };

/** Wall with openings stacked over each other, cut in upright strips so the piers between windows stay whole. */
export function skin(k: Kit, m: Paint, axis: "x" | "z", fixed: number, a: number, b: number, y0: number, y1: number, thick: number, holes: { at: number; w: number; lo: number; hi: number }[], draw?: NonNullable<Parameters<Kit["box"]>[7]>["draw"]) {
  const span = holes.map((g) => ({ l: Math.max(a, g.at - g.w / 2), r: Math.min(b, g.at + g.w / 2), lo: Math.max(y0, g.lo), hi: Math.min(y1, g.hi) })).filter((g) => g.r > g.l && g.hi > g.lo), cuts = [...new Set([a, b, ...span.flatMap((g) => [g.l, g.r])])].sort((p, q) => p - q);
  const put = (p: number, q: number, lo: number, hi: number) => { if (q - p > 0.005 && hi - lo > 0.005) k.wall(m.surf, axis, fixed, p, q, lo, hi, thick, [], { tint: m.tint, draw }); }; let from = a;
  for (let i = 0; i + 1 < cuts.length; i++) { const p = cuts[i]!, q = cuts[i + 1]!, mid = (p + q) / 2, through = span.filter((g) => g.l < mid && g.r > mid).sort((c, d) => c.lo - d.lo); if (!through.length) continue; put(from, p, y0, y1); from = q; let y = y0; for (const g of through) { put(p, q, y, g.lo); y = Math.max(y, g.hi); } put(p, q, y, y1); }
  put(from, b, y0, y1);
}
/** A piece of trim leaning in the plane of the wall. */
const lean = (f: Face, m: Paint, u: number, y: number, o: number, wide: number, high: number, deep: number, angle: number, opt: BoxOpts = {}) => on(f, m.surf, u, y - high / 2, o, wide, high, deep, { tint: m.tint, ...(f.side[0] === "x" ? { pitch: -angle } : { roll: angle }), ...opt });

// ---------------------------------------------------------------- openings

/** Stone or timber round a hole, outside and in, with a sill to climb over. */
export function surround(f: Face, u: number, y: number, w: number, high: number, o: { m?: Paint; thick?: number; sill?: boolean; arch?: boolean; inside?: boolean } = {}) {
  const m = o.m ?? paint("limewash", STONE), T = o.thick ?? 0.3, x = f.side[0] === "x", set = 0.014, lip: V3 = x ? [0, 0, set] : [set, 0, 0];
  for (const d of o.inside === false ? [0.02] : [0.02, -T - 0.05]) {
    for (const e of [-1, 1]) on(f, m.surf, u + e * (w / 2 + 0.07), y, d, 0.14, o.arch && d > 0 ? high - w * 0.4 - 0.05 : high, 0.08, { tint: m.tint, draw: e < 0 ? { max: lip } : { min: x ? [0, 0, -set] : [-set, 0, 0] } });
    if (o.arch && d > 0) { const rise = w * 0.4, spring = y + high - rise - 0.05; for (let i = 0; i <= 8; i++) { const a = (Math.PI * i) / 8, c = Math.cos(a), s = Math.sin(a); lean(f, i === 4 ? paint(m.surf, shade(m.tint, 0.94)) : m, u + c * (w / 2 + 0.08), spring + s * (rise + 0.1), 0.025, w * 0.2 + 0.06, i === 4 ? 0.3 : 0.2, 0.1, a - Math.PI / 2); } } else on(f, m.surf, u, y + high, d, w + 0.3, 0.16, 0.1, { tint: m.tint, draw: { min: [0, -set, 0] } });
  }
  if (o.sill) on(f, m.surf, u, y - 0.08, -T / 2 + 0.02, w + 0.24, 0.085, T + 0.26, { tint: m.tint });
}
/** Glass and bars in a frame `wide` by `high`, `o` out from the wall. */
export function glazing(f: Face, kind: Style["window"]["kind"], u: number, y: number, w: number, h: number, o: number, tint: number, lit = false) {
  const k = f.k, t = { tint }, bar = (x: number, q: number, a: number, b: number, d = 0.05) => on(f, "enamel", u + x, y + q, o + 0.045, a, b, d, t), n = kind === "lattice" ? 3 : kind === "factory" ? Math.round(w / 0.5) : kind === "modern" ? 1 : 2, rows = kind === "lattice" ? 4 : kind === "factory" ? Math.round(h / 0.5) : kind === "sash" ? 4 : kind === "modern" ? 1 : 3;
  on(f, lit ? (k.rand() < 0.3 ? "winDim" : "winWarm") : "pane", u, y, o, w, h, 0.03);
  if (kind !== "factory" && !lit && kind !== "slit") { const c = k.rand(0.14, 0.32) * w; instead(k, () => { for (const e of [-1, 1]) on(f, "cloth", u + e * (w / 2 - c / 2), y, o + 0.018, c, h, 0.006, { tint: k.pick([0xf4ece0, 0xe8d8c0, 0xd8c8b8]) }); }, (g) => dressed({ ...f, k: g }, u, y, w, h, o, false)); } else if (lit) seen(k, (g) => dressed({ ...f, k: g }, u, y, w, h, o, true));
  for (const e of [-1, 1]) bar(e * (w / 2 - 0.035), 0, 0.07, h, 0.08); for (const q of [0, h - 0.07]) bar(0, q, w - 0.1, 0.07, 0.08);
  for (let i = 1; i < n; i++) bar(-w / 2 + (w * i) / n, 0, kind === "casement" ? 0.07 : 0.03, h, 0.06); for (let i = 1; i < rows; i++) bar(0, (h * i) / rows, w, kind === "sash" && i === 2 ? 0.07 : 0.03, 0.05);
}
/** Louvred shutter folded back, or a boarded one on a barn. */
function shutterLeaf(f: Face, u: number, y: number, w: number, high: number, tint: number, boards: boolean) {
  if (boards) { const c = Math.round(w / 0.16); for (let i = 0; i < c; i++) on(f, "wood", u - w / 2 + (w * (i + 0.5)) / c, y, 0.03, w / c - 0.01, high, 0.04, { tint: shade(tint, 0.94 + (i % 2) * 0.08) }); for (const q of [0.12, high - 0.24]) on(f, "wood", u, y + q, 0.06, w, 0.12, 0.03, { tint: CREAM }); return; }
  on(f, "enamel", u, y, 0.03, w, high, 0.035, { tint }); for (let q = 0.12; q < high - 0.12; q += 0.16) on(f, "enamel", u, y + q, 0.055, w - 0.12, 0.06, 0.02, { tint }); for (const e of [-1, 1]) on(f, "enamel", u + e * (w / 2 - 0.03), y, 0.06, 0.06, high, 0.03, { tint }); on(f, "enamel", u, y + high / 2 - 0.04, 0.06, w - 0.06, 0.08, 0.03, { tint });
}
/** The same, as they hang after some years: not quite one colour, and one in sixteen off its bottom hinge. */
function leaf(f: Face, u: number, y: number, w: number, high: number, tint: number, boards: boolean) {
  instead(f.k, () => shutterLeaf(f, u, y, w, high, tint, boards), (g) => { const l = luck(spot(f, u, y, 0), 1), slip = l.one(16) ? l.pick([-0.07, 0.07]) : 0, face: Face = { k: g, side: "z+", at: 0 }; placed(g, spot(f, u, y - (slip ? 0.02 : 0), 0), yawOf(f.side), () => pare(g, () => shutterLeaf(face, 0, 0, w, high, near(l, tint, 0.09), boards), against(face)), { roll: slip }); });
}
const BLOOMS = [0xd8506a, 0xe8b04a, 0xc06fb8, 0xf0ece0, 0xe07040];
/** Box of flowers under a window. */
export function flowerBox(f: Face, u: number, y: number, w: number) { instead(f.k, () => sown(f, u, y, w), (g) => planted({ ...f, k: g }, u, y, w)); }
/** The bed the light was baked with. */
function sown(f: Face, u: number, y: number, w: number) {
  const k = f.k, c = k.pick(BLOOMS), n = [sign(f.side) * +(f.side[0] === "x"), sign(f.side) * +(f.side[0] === "z")] as const; on(f, "wood", u, y - 0.22, 0.2, w, 0.2, 0.22, { tint: 0xb98a5a });
  for (let i = 0; i < Math.round(w * 26); i++) { const t = k.rand(-w / 2 + 0.05, w / 2 - 0.05), q = k.rand(), a = k.rand(0, 6.28), s = k.rand(0.05, 0.1), [x, yy, z] = spot(f, u + t, y - 0.04 + q * 0.2 - (q < 0.3 ? 0.12 : 0), 0.2 + k.rand(-0.09, 0.13) + (q < 0.3 ? 0.08 : 0)), P = (g: number, r: number): V3 => [x + Math.cos(a + g) * r, yy + Math.sin(g * 1.3) * r * 0.6, z + Math.sin(a + g) * r]; k.poly("cloth", [P(0, s), P(1.57, s * 0.6), P(3.14, s), P(4.71, s * 0.6)], [n[0] * 0.6, 0.8, n[1] * 0.6], [[0, 0], [0.1, 0.1], [0.2, 0], [0.1, -0.1]], q > 0.55 ? c : k.pick([0x5f8a45, 0x47703a, 0x7ba050]), false, false); }
}
/** A door leaf standing open against a wall, or shut in its frame. */
function leafDoor(f: Face, st: Style, u: number, y: number, w: number, h: number, o: number) {
  const d = st.door, m = paint("wood", d.tint);
  if (d.kind === "roller") { on(f, "shutter", u, y, o, w, h, 0.05, { tint: d.tint }); return; } if (d.kind === "glazed") { glazing(f, "modern", u, y, w, h, o, d.tint); return; }
  on(f, m.surf, u, y, o, w, h, 0.06, { tint: m.tint }); if (d.kind === "panel") for (const e of [-0.24, 0.24]) for (const [q, a] of [[0.12, 0.3], [0.5, 0.42]] as const) on(f, m.surf, u + e * w, y + q * h, o + 0.035, w * 0.36, a * h, 0.02, { tint: shade(m.tint, 1.2) }); else { const n = Math.round(w / 0.2); for (let i = 1; i < n; i++) on(f, "rubber", u - w / 2 + (w * i) / n, y, o + 0.031, 0.012, h, 0.004); for (const q of [0.16, 0.78]) on(f, "enamel", u, y + q * h, o + 0.04, w - 0.1, 0.09, 0.02, { tint: IRON }); } on(f, "zinc", u + w * 0.38, y + 1.02, o + 0.06, 0.05, 0.13, 0.06);
}

function opening(f: Face, st: Style, g: Hole, y0: number, tint: { shutter?: number }, lit: number) {
  const { k } = f, T = st.thick, y = y0 + g.lo, h = g.hi - g.lo, W = st.window, slit = W.kind === "slit" && g.kind === "window", inFace: Face = { k, side: opposite(f.side), at: f.at - sign(f.side) * T }, arched = !!st.arch && !slit;
  if (arched) k.arch(g.floor && st.upper ? st.upper.surf : st.wall.surf, along(f.side), f.at - (sign(f.side) * T) / 2, g.at, g.w, y + h - g.w * 0.4 - 0.05, y + h, T, 0, g.floor && st.upper ? st.upper.tint : st.wall.tint);
  const flush = (make: () => void) => (g.open ? make() : pare(k, make, against(f)));
  flush(() => { if (st.window.kind !== "modern" || g.kind === "door") surround(f, g.at, y, g.w, h, { m: st.trim, thick: T, sill: g.kind === "window", arch: arched, inside: g.open }); else { on(f, "enamel", g.at, y + h, -T / 2, g.w + 0.1, 0.05, T + 0.1, { tint: st.frame, draw: { min: [0, -0.014, 0] } }); on(f, "enamel", g.at, y - 0.05, -T / 2, g.w + 0.1, 0.05, T + 0.1, { tint: st.frame, draw: { max: [0, 0.014, 0] } }); } });
  if (g.kind === "door") {
    if (!g.open) { flush(() => leafDoor(f, st, g.at, y, g.w, h, -0.12)); k.box(st.wall.surf, ...spot(f, g.at, y, -T / 2 - 0.05), f.side[0] === "x" ? T - 0.14 : g.w, h, f.side[0] === "x" ? g.w : T - 0.14, { bevel: 0, tint: 0x333333 }); }
    else if (!g.bare && st.door.kind === "roller") on(f, "shutter", g.at, y + h - 0.02, -T - 0.22, g.w + 0.2, 0.36, 0.36, { tint: st.door.tint, bevel: 0.08 });
    else if (!g.bare && !g.balcony) leafDoor(inFace, st, g.at + LEAN[f.side] * (g.w * (g.w > 2 ? 0.75 : 1) + 0.06) , y, g.w > 2 ? g.w / 2 : g.w - 0.06, h - 0.06, 0.09);
    if (g.floor === 0 && g.kind === "door") on(f, "blocks", g.at, y - 0.05, 0.2, g.w + 0.5, 0.09, 0.5, { solid: true, bevel: 0.02, tint: 0xd8d0c6 }); if (g.floor === 0 && !g.bare) seen(k, (q) => doorstep({ ...f, k: q }, g.at, y, g.w, h, { plain: arched || st.door.kind === "roller" }));
  } else {
    if (!g.open) { const i = Math.min(0.14, T * 0.5); const on = k.rand() < lit; flush(() => glazing(f, W.kind, g.at, y, g.w, h, -i, st.frame, on)); k.box(st.wall.surf, ...spot(f, g.at, y, -(T + i) / 2 - 0.01), f.side[0] === "x" ? T - i : g.w, h, f.side[0] === "x" ? g.w : T - i, { bevel: 0, tint: 0x333333 }); }
    else if (!g.bare && W.kind !== "slit" && W.kind !== "barn" && W.kind !== "factory" && W.kind !== "modern") for (const e of [-1, 1]) { // casements thrown open, and a curtain either side
      const c = g.at + e * (g.w * 0.75 + 0.1), q = g.w / 2, t = { tint: st.frame }; if (!tint.shutter) { for (const s of [0, h - 0.1]) on(f, "enamel", c, y + 0.02 + s, 0.09, q, 0.06, 0.05, t); for (const s of [0.03, q - 0.03]) on(f, "enamel", c - q / 2 + s, y + 0.02, 0.09, 0.06, h - 0.04, 0.05, t); on(f, "enamel", c, y + h / 2, 0.09, q - 0.06, 0.035, 0.03, t); }
      const drape = k.pick([0xf4e8d8, 0xd8a090, 0xa8c4c0]), at = (a: number, b: number, d: number) => spot(f, g.at + e * a, y + b, -T - d); k.drape(at(g.w / 2 + 0.1, h - 0.02, 0.12), at(g.w / 2 - 0.2, h - 0.02, 0.12), at(g.w / 2 - 0.12, -0.2, 0.18), at(g.w / 2 + 0.16, -0.2, 0.18), 0.02, [drape], 4, "wall");
    } else if (!g.bare && W.kind === "modern") for (const e of [-1, 1]) on(f, "enamel", g.at + e * (g.w / 2 - 0.02), y, -T / 2, 0.05, h, 0.08, { tint: st.frame });
    if (tint.shutter && !slit) for (const e of [-1, 1]) leaf(f, g.at + e * (g.w * 0.75 + 0.16), y + 0.01, g.w / 2 + 0.02, h - 0.02, tint.shutter, W.kind === "barn");
    if (W.kind === "barn") { for (const e of [-1, 1]) leaf(f, g.at + e * (g.w * 0.75 + 0.16), y, g.w / 2, h, st.door.tint, true); }
    if (!g.open && k.rand() < (W.boxes ?? 0)) flowerBox(f, g.at, y - 0.02, g.w + 0.1);
  }
}

/** Posts, rails and braces laid over a storey of plaster, round whatever holes are in it. */
export function framing(f: Face, a: number, b: number, y0: number, y1: number, tint: number, holes: { at: number; w: number; lo: number; hi: number }[] = [], pad = 0.16) {
  const m = paint("wood", tint), P = 0.19, O = 0.022, D = 0.07; for (const y of [y0, y1 - P]) if (y > y0 || !holes.length) on(f, m.surf, (a + b) / 2, y, O + 0.006, b - a, P, D + 0.012, { tint }); else { let from = a; for (const g of [...holes.filter((h) => h.lo < y0 + 0.2)].sort((p, q) => p.at - q.at)) { on(f, m.surf, (from + g.at - g.w / 2) / 2, y, O + 0.006, g.at - g.w / 2 - from, P, D + 0.012, { tint }); from = g.at + g.w / 2; } on(f, m.surf, (from + b) / 2, y, O + 0.006, b - from, P, D + 0.012, { tint }); }
  const ups = [a + P / 2, b - P / 2], solidTo = holes.map((g) => [g.at - g.w / 2 - pad, g.at + g.w / 2 + pad] as const); for (const [l, r] of solidTo) ups.push(l - P / 2, r + P / 2); const order = [...new Set(ups)].filter((u) => u >= a && u <= b).sort((p, q) => p - q), all: number[] = [];
  order.forEach((u, i) => { if (i && u - order[i - 1]! < P * 0.9) return; all.push(u); const next = order[i + 1]; if (next === undefined || solidTo.some(([l, r]) => (u + next) / 2 > l && (u + next) / 2 < r)) return; const n = Math.round((next - u) / 1.5); for (let j = 1; j < n; j++) all.push(mix(u, next, j / n)); });
  for (const u of all) on(f, m.surf, u, y0, O, P, y1 - y0, D, { tint });
  all.sort((p, q) => p - q); const midY = y0 + (y1 - y0) * 0.5; for (let i = 0; i + 1 < all.length; i++) {
    const [p, q] = [all[i]! + P / 2, all[i + 1]! - P / 2], c = (p + q) / 2, over = solidTo.some(([l, r]) => c > l && c < r); if (q - p < 0.3 || over) continue; on(f, m.surf, c, midY - P / 2, O - 0.004, q - p, P * 0.8, D - 0.01, { tint }); const up = i % 2 ? 1 : -1;
    for (const [lo, hi, s] of [[y0 + P, midY - P / 2, up], [midY + P / 2, y1 - P, -up]] as const) if ((i + (s > 0 ? 0 : 1)) % 3 < 2 && q - p > 0.7) { const A = spot(f, s > 0 ? p : q, lo, O - 0.01), B = spot(f, s > 0 ? q : p, hi, O - 0.01); beam(f.k, m, A, B, f.side[0] === "x" ? D - 0.02 : D - 0.02, P * 0.72); }
  }
}
/** Moulding along the top of a wall. */
export function cornice(f: Face, a: number, b: number, y: number, deep = 0.26, m: Paint = paint("limewash", STONE)) {
  const c = (a + b) / 2, w = b - a; on(f, m.surf, c, y - 0.16, deep / 2, w, 0.16, deep, { tint: m.tint, bevel: 0.03 }); on(f, m.surf, c, y - 0.3, deep / 4, w, 0.14, deep / 2, { tint: m.tint, bevel: 0.02 }); for (let u = a + 0.3; u < b - 0.1; u += 0.62) on(f, m.surf, u, y - 0.32, deep * 0.36, 0.14, 0.16, deep * 0.7, { tint: m.tint });
}
/** A ledge with a rail, good for a fight or a climb. */
export function balcony(f: Face, u: number, y: number, w: number, deep = 1.1, o: { wood?: boolean; tint?: number } = {}): Spot {
  const { k } = f, t = o.tint ?? (o.wood ? 0xa88060 : IRON), [ox, oz] = step(f.side), P = (a: number, d: number): V3 => spot(f, a, y, d); on(f, o.wood ? "woodLight" : "concrete", u, y - 0.14, deep / 2, w, 0.14, deep, { solid: true, bevel: 0.02, tint: o.wood ? 0xd8c0a0 : 0xded6cc });
  for (const a of spread(u - w / 2 + 0.2, u + w / 2 - 0.2, 2)) { on(f, o.wood ? "wood" : "limewash", a, y - 0.4, deep * 0.3, 0.13, 0.26, deep * 0.6, { tint: o.wood ? t : STONE }); }
  const kind = o.wood ? "wood" : "bars", l = u - w / 2 + 0.04, r = u + w / 2 - 0.04; rail(k, P(l, deep - 0.05), P(r, deep - 0.05), kind, t, 0.95); for (const a of [l, r]) rail(k, P(a, 0.06), P(a, deep - 0.05), kind, t, 0.95);
  seen(k, (g) => lived({ ...f, k: g }, u, y, w, deep)); return { at: P(u, deep - 0.35), out: [ox, oz], kind: "door" };
}

// ---------------------------------------------------------------- roofs

export interface FlatRoof { x0: number; x1: number; z0: number; z1: number; y: number; wall: Paint; floor?: Paint; coping?: Paint; /** "merlons" gives you teeth to hide behind and gaps to shoot through */ edge?: "parapet" | "merlons" | "none"; high?: number; gaps?: [Dir, number, number][]; bare?: Dir[]; holes?: Rect[] }
export const ROOF_FINISH = 0.008;
/** A deck to fight on, inside a parapet with gaps where people cross. Returns the gaps between merlons. */
export function flatRoof(k: Kit, r: FlatRoof): Spot[] {
  const { x0, x1, z0, z1, y } = r, T = 0.3, m = r.floor ?? paint("tarRoof"), cop = r.coping ?? paint("limewash", STONE), edge = r.edge ?? "parapet", teeth = edge === "merlons", PH = r.high ?? (teeth ? 0.92 : 0.6), out: Spot[] = [];
  const IN = 0.01, felt = ROOF_FINISH; // keep the roof finish clear of the wall caps
  for (const [a, b, c, d] of around([x0 + IN, x1 - IN, z0 + IN, z1 - IN], r.holes)) k.slab(m.surf, a, b, y - 0.26, y, c, d, { bevel: 0, tint: m.tint, draw: { max: [0, felt, 0] } });
  if (edge !== "none") for (const side of ["x-", "x+", "z-", "z+"] as const) {
    if (r.bare?.includes(side)) continue; const X = side[0] === "x", [a, b] = X ? [z0, z1] : [x0 + T, x1 - T], c = box(r, side) - (sign(side) * T) / 2, gaps = (r.gaps ?? []).filter((g) => g[0] === side).map(([, at, w]) => ({ at, w, h: PH })).sort((p, q) => p.at - q.at), f: Face = { k, side, at: box(r, side) };
    k.wall(r.wall.surf, X ? "z" : "x", c, a, b, y, y + PH, T, gaps, { tint: r.wall.tint });
    let from = a; for (const g of [...gaps, { at: b + 1, w: 2 }]) {
      const end = Math.min(b, g.at - g.w / 2), L = end - from; if (L > 0.2) { on(f, cop.surf, (from + end) / 2, y + PH, -T / 2, L, 0.07, T + 0.1, { solid: true, bevel: 0.02, tint: cop.tint });
        if (teeth && L > 1.6) { const n = Math.max(1, Math.round((L - 1.1) / 2.05)), p = (L - 1.1) / n; for (let i = 0; i <= n; i++) { const u = from + 0.55 + p * i; on(f, r.wall.surf, u, y + PH + 0.07, -T / 2, 1.1, 0.98, T, { solid: true, tint: r.wall.tint, bevel: 0.015 }); on(f, cop.surf, u, y + PH + 1.05, -T / 2, 1.2, 0.1, T + 0.12, { solid: true, tint: cop.tint, bevel: 0.025 }); if (i < n) out.push({ at: spot(f, u + p / 2, y, -T), out: step(side), kind: "gap" }); } } }
      from = g.at + g.w / 2;
    }
  }
  if (!teeth) seen(k, (g) => rooftop(g, { x0, x1, z0, z1, y, edge: edge === "none" || r.bare?.length || r.gaps?.length ? 0 : PH + 0.07 }));
  if (m.surf === "tarRoof") {
    for (let z = z0 + 1.3; z < z1 - 0.5; z += 1.9) for (const [a, b, c, d] of around([x0 + 0.32, x1 - 0.32, z - 0.035, z + 0.035], r.holes)) k.slab("rubber", a, b, y - 0.02, y + felt + 0.006, c, d, { solid: false, bevel: 0, tint: 0x8a8a90 });
    const patches: { x: number; z: number; w: number; d: number; layer: number }[] = [];
    for (let i = 0; i < ((x1 - x0) * (z1 - z0)) / 34; i++) {
      const x = k.rand(x0 + 1.6, x1 - 1.6), z = k.rand(z0 + 1.6, z1 - 1.6);
      if ((r.holes ?? []).some((h) => x > h[0] - 1.3 && x < h[1] + 1.3 && z > h[2] - 1.3 && z < h[3] + 1.3)) continue;
      const w = k.rand(1, 2.4), d = k.rand(0.8, 1.9);
      let layer = 0;
      for (const p of patches) if (Math.abs(p.x - x) * 2 < p.w + w && Math.abs(p.z - z) * 2 < p.d + d) layer = Math.max(layer, p.layer + 1);
      patches.push({ x, z, w, d, layer });
      k.box("tarRoof", x, y - 0.03, z, w, 0.042, d, { solid: false, bevel: 0, tint: k.pick([0xb7b2b8, 0xe9dccb, 0x9fa6b5]), draw: { max: [0, felt + 0.008 * layer, 0] } });
    }
  }
  return out;
}

export interface PitchedRoof { x0: number; x1: number; z0: number; z1: number; /** height of the wall it sits on */ y: number; m: Paint; wall: Paint; pitch?: number; over?: number; ridge?: "x" | "z"; trim?: Paint; timber?: number; /** see the rafters from inside, instead of a ceiling */ open?: boolean }
const ridgeOf = (r: { x0: number; x1: number; z0: number; z1: number; ridge?: "x" | "z" }) => r.ridge ?? (r.x1 - r.x0 >= r.z1 - r.z0 ? "x" : "z");
/** The inside of a gable roof. */
const underGable = (r: { x0: number; x1: number; z0: number; z1: number; ridge?: "x" | "z" }, y: number, pitch = 0.6): Under => (x, z) => y + pitch * (ridgeOf(r) === "x" ? (r.z1 - r.z0) / 2 - Math.abs(z - (r.z0 + r.z1) / 2) : (r.x1 - r.x0) / 2 - Math.abs(x - (r.x0 + r.x1) / 2));
/** Two slopes you can run up and over, with a gable wall at each end. Returns the height of the ridge. */
export function gableRoof(k: Kit, r: PitchedRoof): number {
  const ridge = ridgeOf(r), long = ridge === "x" ? r.x1 - r.x0 : r.z1 - r.z0, half = (ridge === "x" ? r.z1 - r.z0 : r.x1 - r.x0) / 2, p = r.pitch ?? 0.6, over = r.over ?? 0.35, T = 0.16, top = half * p, trim = r.trim ?? paint("wood", 0xb09070), dark = paint(r.m.surf, shade(r.m.tint, 0.7)), metal = r.m.surf === "corrugated" || r.m.surf === "zinc", END = Math.min(over, 0.55);
  // drawn with the ridge along x, then turned
  place(k, { x: (r.x0 + r.x1) / 2, y: r.y, z: (r.z0 + r.z1) / 2, yaw: ridge === "x" ? 0 : Math.PI / 2 }, () => {
    const L = long / 2 + END, reach = half + over, at = (z: number) => top - Math.abs(z) * p;
    for (const e of [-1, 1]) {
      prism(k, r.m, "x", -L, L, [[0, top], [e * reach, at(reach)], [e * reach, at(reach) + T], [0, top + T]]);
      const rows = metal ? 1 : Math.round(reach / 0.42); for (let i = 1; i < rows; i++) { const z = (reach * i) / rows; pare(k, () => prism(k, dark, "x", -L + 0.01, L - 0.01, [[e * z, at(z) + T - 0.01], [e * (z + 0.05), at(z + 0.05) + T - 0.01], [e * (z + 0.05), at(z + 0.05) + T + 0.02], [e * z, at(z) + T + 0.035]], false), (_x, ny) => ny < -0.1); } if (!metal) seen(k, (g) => tiles(g, r.m, L, reach, e as 1 | -1, p, (z) => at(z) + T));
      if (metal) for (const x of spread(-L + 0.1, L - 0.1, 1.0)) beam(k, dark, [x, top + T + 0.02, 0], [x, at(reach) + T + 0.02, e * reach], 0.05, 0.04);
      for (const x of spread(-long / 2 + 0.15, long / 2 - 0.15, 1.1)) beam(k, trim, [x, r.open ? top - 0.01 : at(half - 0.1) - 0.01, r.open ? 0 : e * (half - 0.1)], [x, at(reach - 0.05) - 0.01, e * (reach - 0.05)], 0.09, 0.13);
      k.box("zinc", 0, at(reach) - 0.05, e * (reach + 0.05), 2 * L, 0.1, 0.12, { solid: false, bevel: 0.03, tint: 0x9a9088 });
      // gable wall, as two halves so the ridge has something under it
      prism(k, r.wall, "x", e * (long / 2) - (e > 0 ? 0.24 : 0), e * (long / 2) + (e < 0 ? 0.24 : 0), [[-half, 0], [half, 0], [0, top]]);
      for (const s of [-1, 1]) beam(k, trim, [e * (L + 0.02), top + T + 0.03, 0], [e * (L + 0.02), at(reach) + T + 0.03, s * (reach + 0.02)], 0.06, 0.3);
      const f: Face = { k, side: e > 0 ? "x+" : "x-", at: e * (long / 2) }, round = Math.min(0.42, top * 0.2); if (top > 1.5) { on(f, "pane", 0, top * 0.36, 0.01, round * 1.6, round * 2, 0.03); on(f, "enamel", 0, top * 0.36, 0.03, 0.05, round * 2, 0.04, { tint: CREAM }); on(f, "enamel", 0, top * 0.36 + round * 0.95, 0.03, round * 1.6, 0.05, 0.04, { tint: CREAM }); for (const s of [-1, 1]) on(f, trim.surf, s * (round * 0.8 + 0.06), top * 0.36 - 0.05, 0.03, 0.13, round * 2 + 0.1, 0.09, { tint: trim.tint }); for (const q of [-0.13, round * 2]) on(f, trim.surf, 0, top * 0.36 + q, 0.035, round * 1.6 + 0.34, 0.13, 0.1, { tint: trim.tint }); }
      if (r.timber) { const t = paint("wood", r.timber); on(f, t.surf, 0, 0.0, 0.03, half * 2, 0.19, 0.08, { tint: t.tint }); for (const s of [-1, 1]) { beam(k, t, [e * (long / 2 + 0.02), top - 0.12, 0], [e * (long / 2 + 0.02), 0.02, s * (half - 0.12)], 0.07, 0.17); for (const q of [0.34, 0.68]) if (at(half * q) > 0.5) on(f, t.surf, s * half * q, 0.15, 0.018, 0.17, at(half * q) - 0.25, 0.07, { tint: t.tint }); } }
    }
    k.box(r.m.surf, 0, top + T - 0.04, 0, 2 * L, 0.12, 0.3, { solid: false, bevel: 0.04, tint: shade(r.m.tint, 0.86) });
    if (r.open) for (const x of spread(-long / 2 + 2, long / 2 - 2, 3.6)) { beam(k, trim, [x, 0.12, -half + 0.1], [x, 0.12, half - 0.1], 0.18, 0.22); k.box(trim.surf, x, 0.1, 0, 0.16, top - 0.2, 0.16, { solid: false, bevel: 0, tint: trim.tint }); for (const s of [-1, 1]) beam(k, trim, [x, 0.3, s * 0.1], [x, top * 0.55, s * half * 0.42], 0.1, 0.12); }
  });
  return r.y + top + T;
}
/** Four slopes, all walkable. Returns the height of the top. */
export function hipRoof(k: Kit, r: PitchedRoof): number {
  const over = r.over ?? 0.35, p = r.pitch ?? 0.55, [x0, x1, z0, z1] = [r.x0 - over, r.x1 + over, r.z0 - over, r.z1 + over], half = Math.min(x1 - x0, z1 - z0) / 2, lo = r.y - 0.02, y = lo + 0.14, top = y + half * p, X = x1 - x0 >= z1 - z0, a: V3 = X ? [x0 + half, top, (z0 + z1) / 2] : [(x0 + x1) / 2, top, z0 + half], b: V3 = X ? [x1 - half, top, (z0 + z1) / 2] : [(x0 + x1) / 2, top, z1 - half], C = (t: number): V3[] => [[x0, t, z0], [x1, t, z0], [x1, t, z1], [x0, t, z1]], [c0, c1, c2, c3] = C(y) as [V3, V3, V3, V3], [d0, d1, d2, d3] = C(lo) as [V3, V3, V3, V3], dark = paint(r.m.surf, shade(r.m.tint, 0.84)), square = Math.abs(x1 - x0 - (z1 - z0)) < 0.05;
  solid(k, r.m, [...(X ? [[c0, a, c3], [c1, b, c2], square ? [c0, c1, a] : [c0, c1, b, a], square ? [c3, c2, a] : [c3, c2, b, a]] : [[c0, a, c1], [c3, b, c2], [c0, c3, b, a], [c1, c2, b, a]]), [d0, d1, d2, d3], [c0, c1, d1, d0], [c1, c2, d2, d1], [c2, c3, d3, d2], [c3, c0, d0, d3]]);
  for (const [c, t] of X ? [[c0, a], [c3, a], [c1, b], [c2, b]] as const : [[c0, a], [c1, a], [c3, b], [c2, b]] as const) beam(k, dark, [c![0], c![1] + 0.06, c![2]], [t[0], t[1] + 0.06, t[2]], 0.24, 0.1); if (!square) beam(k, dark, [a[0], a[1] + 0.08, a[2]], [b[0], b[1] + 0.08, b[2]], 0.28, 0.12);
  // courses of tiles, one ring at a time
  const n = Math.max(2, Math.round(half / 0.5)); for (let i = 1; i < n; i++) { const t = i / n, s = half * t, q = y + s * p + 0.012, R: V3[] = [[x0 + s, q, z0 + s], [x1 - s, q, z0 + s], [x1 - s, q, z1 - s], [x0 + s, q, z1 - s]]; R.forEach((v, j) => beam(k, paint(r.m.surf, shade(r.m.tint, 0.72)), v, R[(j + 1) % 4]!, 0.045, 0.03)); }
  for (const side of ["x-", "x+", "z-", "z+"] as const) { const f: Face = { k, side, at: box({ x0, x1, z0, z1 }, side) }, [u, v] = side[0] === "x" ? [z0, z1] : [x0, x1]; on(f, "zinc", (u + v) / 2, y - 0.1, 0.05, v - u + 0.16, 0.1, 0.12, { tint: 0x9a9088, bevel: 0.03 }); }
  return top;
}
export function chimney(k: Kit, x: number, y: number, z: number, high = 1.8, m: Paint = paint("oldBrick"), w = 0.7, d = 1.1) {
  k.box(m.surf, x, y, z, w, high, d, { tint: m.tint, bevel: 0.01 }); k.box("concrete", x, y + high, z, w + 0.14, 0.09, d + 0.14, { tint: STONE }); instead(k, () => { for (const e of [-0.28, 0.28]) { k.cyl("terracotta", x, y + high + 0.09, z + e * d, 0.13, 0.1, 0.42, 10, { tint: 0xffe2d0 }); k.cyl("rubber", x, y + high + 0.5, z + e * d, 0.07, 0.07, 0.02, 8, { solid: false }); } }, (g) => pots(g, [x, y + high + 0.09, z], d));
}

// ---------------------------------------------------------------- whole buildings

const styleOf = (s: StyleId | Style) => (typeof s === "string" ? STYLES[s] : s);
/** The outside of one wall: skin, openings, frame, corners and mouldings. */
function outside(k: Kit, st: Style, b: { x0: number; x1: number; z0: number; z1: number }, side: Dir, y0: number, levels: number[], holes: Hole[], lit: number, joined: (d: Dir) => boolean): Front {
  const X = side[0] === "x", T = st.thick, f: Face = { k, side, at: box(b, side) }, top = levels.at(-1)!, u0 = X ? b.z0 : b.x0 + (joined("x-") ? T : 0), u1 = X ? b.z1 : b.x1 - (joined("x+") ? T : 0), [a, c] = X ? [b.z0, b.z1] : [b.x0, b.x1], mid = f.at - (sign(side) * T) / 2, cuts = holes.map((h) => ({ ...h, lo: y0 + h.lo, hi: y0 + h.hi })), shutter = st.window.shutters && k.pick(st.window.shutters);
  if (st.upper && levels.length > 2) { skin(k, st.wall, along(side), mid, u0, u1, y0, levels[1]!, T, cuts); skin(k, st.upper, along(side), mid, u0, u1, levels[1]!, top, T, cuts); } else skin(k, st.wall, along(side), mid, u0, u1, y0, top, T, cuts);
  for (const h of holes) opening(f, st, h, y0, { shutter: h.kind === "window" ? shutter : undefined }, lit);
  pare(k, () => {
  if (st.base) { const e = st.base, low = cuts.filter((h) => h.lo < y0 + e.high), parts: V2[] = []; let from = a - 0.04; for (const h of low.sort((p, q) => p.at - q.at)) { parts.push([from, h.at - h.w / 2 - 0.14]); from = h.at + h.w / 2 + 0.14; } parts.push([from, c + 0.04]); for (const [p, q] of parts) if (q - p > 0.05) { on(f, e.surf, (p + q) / 2, y0, 0.03, q - p, e.high, 0.08, { tint: e.tint }); on(f, st.trim.surf === "wood" ? e.surf : st.trim.surf, (p + q) / 2, y0 + e.high, 0.035, q - p, 0.07, 0.11, { tint: shade(st.trim.surf === "wood" ? e.tint : st.trim.tint, 0.94), bevel: 0.02 }); } }
  if (st.bands) for (const y of levels.slice(1, -1)) on(f, st.trim.surf, (a + c) / 2, y - 0.14, 0.03, c - a, 0.15, 0.09, { tint: st.trim.tint });
  if (st.timber) levels.slice(0, -1).forEach((y, i) => { if (i >= st.timber!.from) framing(f, a, c, i === 0 && st.base ? y + st.base.high + 0.07 : y, levels[i + 1]!, st.timber!.tint, cuts.filter((h) => h.hi > y + 0.1 && h.lo < levels[i + 1]!)); });
  if (st.quoins) for (const e of [a, c]) for (let y = y0 + (st.base?.high ?? 0) + 0.08, i = 0; y < top - 0.5; y += 0.42, i++) { const w = i % 2 ? 0.52 : 0.32; on(f, st.trim.surf, e + (e === a ? 1 : -1) * (w / 2 - 0.03), y, 0.012, w, 0.39, 0.07, { tint: shade(st.trim.tint, i % 3 ? 1 : 0.94), bevel: 0.015 }); }
  if (st.crown === "cornice") cornice(f, a, c, top, 0.28, st.trim); else if (st.crown === "coping") on(f, st.trim.surf, (a + c) / 2, top - 0.22, 0.03, c - a + 0.1, 0.22, 0.1, { tint: st.trim.tint, bevel: 0.02 }); else if (st.crown === "brackets") for (const u of spread(a + 0.3, c - 0.3, 1.5)) beam(k, st.trim, spot(f, u, top - 0.75, 0.05), spot(f, u, top - 0.1, 0.42), 0.12, 0.12);
  }, against(f));
  const swing = shutter || st.window.kind === "barn" || st.window.kind === "casement" || st.window.kind === "sash" || st.window.kind === "lattice", ledge = st.crown ? { cornice: 0.46, coping: 0.22, brackets: 0.75 }[st.crown] : 0;
  return { face: f, from: a, to: c, y0, y1: top - ledge, wall: st.wall, upper: st.upper && levels.length > 2 ? { ...st.upper, y: levels[1]! } : undefined, foot: st.base && st.base.high + 0.07, gaps: cuts.map((h) => ({ at: h.at, w: h.w, lo: h.lo, hi: h.hi, shut: !h.open, door: h.kind === "door", reach: h.kind === "window" && swing && (shutter || st.window.kind === "barn" || h.open) ? h.w + 0.18 : h.w / 2 + 0.16 })) };
}
/** A parapet carries the wall on up, where nobody crosses it. */
const carried = (f: Front, st: Style, b: { gaps?: [Dir, number, number][]; bare?: Dir[] }): Front => (st.roof.kind === "flat" && !st.crown && !b.bare?.includes(f.face.side) && !b.gaps?.some((g) => g[0] === f.face.side) ? { ...f, y1: f.y1 + 0.6 } : f);
/** Glazed windows wherever the wall has room for them. */
function glazed(st: Style, side: Dir, a: number, b: number, levels: number[], y0: number, real: Hole[], blank: Building["blank"] = []): Hole[] {
  if (blank.includes(side)) return []; const { w, h, sill, every } = st.window, n = Math.max(0, Math.floor((b - a - 1.2) / every) || (b - a > w + 1.4 ? 1 : 0)), out: Hole[] = [], room = st.window.shutters || st.window.kind === "barn" ? w * 0.6 : 0.3;
  for (let i = 0; i < n; i++) { const u = a + ((b - a) * (i + 0.5)) / n; if (blank.some((r) => typeof r !== "string" && r[0] === side && u > r[1] - w / 2 && u < r[2] + w / 2)) continue; levels.slice(0, -1).forEach((y, fl) => { const lo = y - y0 + sill, hi = Math.min(lo + h, levels[fl + 1]! - y0 - 0.35); if (hi - lo > 0.5 && !real.some((g) => Math.abs(g.at - u) < (g.w + w) / 2 + room && g.lo < hi + 0.3 && g.hi > lo - 0.3)) out.push({ at: u, w, lo, hi, kind: "window", open: false, floor: fl }); }); }
  return out;
}
const pitched = (k: Kit, st: Style, b: { x0: number; x1: number; z0: number; z1: number; ridge?: "x" | "z" }, y: number, open: boolean) => (st.roof.kind === "hip" ? hipRoof : gableRoof)(k, { ...b, y, m: st.roof.m, wall: st.upper ?? st.wall, pitch: st.roof.pitch, over: st.roof.over, timber: st.timber?.tint, trim: st.trim.surf === "wood" ? st.trim : undefined, open });

/**
 * A building people can go into: walls with real doors and windows, floors, stairs that work, furniture, and a roof you can stand on.
 * It throws when something can't work, such as a stair that runs into a wall, and says what to change.
 */
export function building(k: Kit, b: Building): Built {
  const st = styleOf(b.style), T = st.thick, n = b.floors ?? 1, y0 = b.y ?? 0, H = st.storey, levels = Array.from({ length: n + 1 }, (_, i) => y0 + H * i), top = levels[n]!, flat = st.roof.kind === "flat" || st.roof.kind === "merlons", sides = ["x-", "x+", "z-", "z+"] as const, holes: Record<Dir, Hole[]> = { "x-": [], "x+": [], "z-": [], "z+": [] };
  const [ix0, ix1, iz0, iz1] = [b.x0 + T, b.x1 - T, b.z0 + T, b.z1 - T], out: Built = { style: st, y: levels, windows: levels.map(() => []), doors: levels.map(() => []), gaps: [], fronts: [] }, oops = (why: string): never => { throw new Error(`building at ${b.x0}..${b.x1}, ${b.z0}..${b.z1}: ${why}`); };
  const cut = ([side, at, floor = 0, o = {}]: Way, kind: "door" | "window", balcony = false) => {
    const w = o.w ?? (kind === "door" ? st.door.w : st.window.w), lo = floor * H + (kind === "door" ? 0 : o.sill ?? st.window.sill), hi = lo + (o.h ?? (kind === "door" ? Math.min(st.door.h, H - 0.3) : st.window.h)), [a, c] = side[0] === "x" ? [b.z0, b.z1] : [b.x0, b.x1];
    if (at - w / 2 < a + T || at + w / 2 > c - T) oops(`the ${kind} at ${side} ${at} doesn't fit in the wall, which runs from ${a} to ${c}`); if (floor >= n) oops(`the ${kind} at ${side} ${at} is on storey ${floor}, and the top one is ${n - 1}`); const hit = holes[side].find((g) => Math.abs(g.at - at) < (g.w + w) / 2 + 0.05 && g.lo < hi && g.hi > lo); if (hit) oops(`the ${kind} at ${side} ${at} overlaps the ${hit.kind} at ${hit.at}`);
    holes[side].push({ at, w, lo, hi, kind, open: !o.shut, bare: o.bare, floor, balcony }); const s: Spot = { at: spot({ k, side, at: box(b, side) }, at, y0 + floor * H, -T), out: step(side), kind }; if (!o.shut) out[kind === "door" ? "doors" : "windows"][floor]!.push(s);
  };
  for (const d of b.doors ?? []) cut(d, "door"); for (const w of b.windows ?? []) cut(w, "window"); for (const w of b.balconies ?? []) cut(w, "door", true);

  // stairs: one lane against a wall, each flight over the last
  const wells: Rect[][] = levels.map(() => []), lanes: Rect[] = [];
  for (const s of b.stairs ?? []) {
    const w = s.w ?? 1.4, [lo, hi] = s.floors ?? [0, flat ? n : n - 1], X = s.side[0] === "x", g = s.toward === "+" ? 1 : -1, run = runOf(H), end = s.from + g * run, [a, c] = X ? [iz0, iz1] : [ix0, ix1], far = end + g * 0.95; if (Math.min(s.from, far) < a - 0.01 || Math.max(s.from, far) > c + 0.01) oops(`the stair along ${s.side} needs ${(run + 0.95).toFixed(1)} m from ${s.from} toward ${s.toward}, and the room only runs from ${a.toFixed(1)} to ${c.toFixed(1)}`);
    if ((g > 0 ? s.from - a : c - s.from) < 0.7) oops(`the stair along ${s.side} starts at ${s.from}, too close to the wall behind it to step onto. Start it 0.7 m clear, ${g > 0 ? `${(a + 0.7).toFixed(1)} or more` : `${(c - 0.7).toFixed(1)} or less`}`);
    const wall = box(b, s.side) - sign(s.side) * T, across = [Math.min(wall, wall - sign(s.side) * w), Math.max(wall, wall - sign(s.side) * w)] as const, mid = (across[0] + across[1]) / 2, dir = ((X ? "z" : "x") + s.toward) as Dir, [dx, dz] = step(dir), [ox, oz] = step(s.side), openSide = (-dz * -ox + dx * -oz > 0 ? 1 : -1) as 1 | -1, rect = (p: number, q: number): Rect => (X ? [across[0], across[1], Math.min(p, q), Math.max(p, q)] : [Math.min(p, q), Math.max(p, q), across[0], across[1]]), m = st.trim.surf === "wood" || st.floor.surf !== "concrete" ? paint(st.floor.surf === "gravel" ? "woodLight" : st.floor.surf, shade(st.floor.tint, 0.94)) : st.floor;
    for (let i = lo; i < hi; i++) {
      stairs(k, X ? mid : s.from, levels[i]!, X ? s.from : mid, dir, w - 0.02, H, { kind: i === lo ? "solid" : "open", above: i > lo, rails: [openSide], rail: st.trim.surf === "wood" ? "wood" : "bars", m });
      const hole = rect(s.from + g * 0.7, end);
      if (i + 1 === n && flat) hole[(X ? 0 : 2) + (sign(s.side) > 0 ? 1 : 0)]! -= sign(s.side) * 0.01;
      wells[i + 1]!.push(hole);
    }
    // the last hole has nothing over it, so it wants a rail of its own
    const Y = levels[hi]!, e = wall - sign(s.side) * (w + 0.04), P = (u: number, v: number): V3 => (X ? [v, Y, u] : [u, Y, v]); if (hi < n || b.head === "open") { rail(k, P(s.from + g * 0.66, e), P(end - g * 0.05, e), st.trim.surf === "wood" ? "wood" : "bars"); rail(k, P(s.from + g * 0.66, wall), P(s.from + g * 0.66, e), st.trim.surf === "wood" ? "wood" : "bars"); }
    if (hi === n && (b.head ?? "hut") === "hut") { const [h0, h1] = [wall + sign(s.side) * (T - 0.32), wall - sign(s.side) * (w + 0.18)], u = [s.from + g * 0.2, end + g * 0.98] as const, r = X ? { x0: Math.min(h0, h1), x1: Math.max(h0, h1), z0: Math.min(...u), z1: Math.max(...u) } : { x0: Math.min(...u), x1: Math.max(...u), z0: Math.min(h0, h1), z1: Math.max(h0, h1) }; hut(k, r, Y, 2.35, st.upper ?? st.wall, dir, mid, 1.2, st.trim); }
    lanes.push(rect(s.from - g * 1.1, far + g * 0.2)); // and room to turn onto it and off it
    for (const [p, q] of [[s.from - g * 1.1, s.from + g * 0.4], [end - g * 0.3, far + g * 0.2]] as const) { const v = wall - sign(s.side) * (w + 1.1), [u0, u1] = [Math.min(p, q), Math.max(p, q)], [v0, v1] = [Math.min(wall, v), Math.max(wall, v)]; lanes.push(X ? [v0, v1, u0, u1] : [u0, u1, v0, v1]); }
  }

  const lit = b.lit ?? 0; for (const side of sides) { const X = side[0] === "x", [a, c] = X ? [b.z0, b.z1] : [b.x0, b.x1]; holes[side].push(...glazed(st, side, a, c, levels, y0, holes[side], b.blank)); out.fronts.push(carried(outside(k, st, b, side, y0, levels, holes[side], lit, () => true), st, b)); }
  // the lining inside, so rooms don't show the street side of the wall
  for (const side of sides) { const X = side[0] === "x", at = box(b, side) - sign(side) * (T + 0.02), [a, c] = X ? [iz0, iz1] : [ix0 + 0.04, ix1 - 0.04], open = holes[side].filter((h) => h.open).map((h) => ({ ...h, lo: y0 + h.lo, hi: y0 + h.hi })); levels.slice(0, -1).forEach((y, i) => skin(k, st.inner, along(side), at, a, c, y, levels[i + 1]! - 0.24, 0.04, open));
    // curtains drawn over the ones nobody opens
    const f: Face = { k, side: opposite(side), at: box(b, side) - sign(side) * (T + 0.04) }, drape = k.pick([0xd8a090, 0xa8c4c0, 0xe0c890, 0xb0b890]); for (const h of holes[side]) if (!h.open && h.kind === "window" && st.window.kind !== "slit") { const y = y0 + h.lo; instead(k, () => { on(f, "cloth", h.at, y - 0.15, 0.03, h.w + 0.24, h.hi - h.lo + 0.2, 0.03, { tint: drape }); for (let q = -2; q <= 2; q++) on(f, "cloth", h.at + (q * (h.w + 0.1)) / 5, y - 0.15, 0.05, 0.1, h.hi - h.lo + 0.18, 0.03, { tint: shade(drape, 0.92) }); on(f, "wood", h.at, y + h.hi - h.lo + 0.05, 0.05, h.w + 0.44, 0.05, 0.05, { tint: 0x8a6448 }); }, (g) => drawn({ ...f, k: g }, h.at, y - 0.15, h.w + 0.24, h.hi - h.lo + 0.2, drape)); }
    if (st.inner.surf !== "blocks") levels.slice(0, -1).forEach((y) => { let from = a; for (const h of [...open.filter((h) => h.lo < y + 0.1 && h.hi > y + 0.2), { at: c + 1, w: 2 }].sort((p, q) => p.at - q.at)) { const end = Math.min(c, h.at - h.w / 2); if (end - from > 0.05) on(f, "wood", (from + end) / 2, y, 0.015, end - from, 0.13, 0.03, { tint: 0xd8c8b4 }); from = h.at + h.w / 2; } }); }
  // floors
  const F = st.floor; for (const [p, q, c, d] of around([b.x0 + 0.02, b.x1 - 0.02, b.z0 + 0.02, b.z1 - 0.02], b.sunk)) k.slab(F.surf, p, q, y0 - 0.3, y0 + 0.012, c, d, { bevel: 0, tint: F.tint });
  const loft = !!st.roof.open; if (loft && st.roof.kind === "gable") out.under = underGable(b, top, st.roof.pitch);
  for (let i = 1; i < n + (flat || loft ? 0 : 1); i++) for (const [p, q, c, d] of around([ix0, ix1, iz0, iz1], wells[i])) { const y = levels[i]!; k.slab(F.surf, p, q, y - 0.06, y, c, d, { bevel: 0, tint: F.tint }); k.slab("limewash", p, q, y - 0.24, y - 0.06, c, d, { bevel: 0, tint: st.ceiling }); }
  for (let i = 1; i <= n; i++) if ((i < n || !loft) && st.trim.surf === "wood") for (const x of spread(ix0 + 1.2, ix1 - 1.2, 2.4)) for (const [, , c, d] of around([x - 0.09, x + 0.09, iz0, iz1], wells[i])) if (d - c > 0.3) k.slab("wood", x - 0.09, x + 0.09, levels[i]! - 0.42, levels[i]! - 0.23, c, d, { solid: false, bevel: 0, tint: st.trim.tint });
  // thresholds in upstairs doorways
  for (const side of sides) for (const h of holes[side]) if (h.kind === "door" && h.open && h.floor) on({ k, side, at: box(b, side) }, F.surf, h.at, y0 + h.lo - 0.05, -T / 2, h.w, 0.052, T + 0.04, { solid: true, tint: F.tint });

  // rooms
  for (const [axis, at, doors, fl = 0] of b.walls ?? []) { const y = levels[fl]!, X = axis === "x", [a, c] = X ? [ix0, ix1] : [iz0, iz1]; k.wall(st.inner.surf, axis, at, a, c, y, y + H - 0.24, 0.14, doors.map((d) => ({ at: d, w: 1.35, h: 2.2 })), { tint: st.inner.tint });
    for (const d of doors) for (const e of [-1, 1]) { const f: Face = { k, side: ((X ? "z" : "x") + (e > 0 ? "+" : "-")) as Dir, at: at + e * 0.07 }; for (const g of [-1, 1]) on(f, "wood", d + g * 0.74, y, 0.015, 0.13, 2.26, 0.04, { tint: st.frame }); on(f, "wood", d, y + 2.2, 0.015, 1.6, 0.13, 0.045, { tint: st.frame }); } }
  levels.slice(0, -1).forEach((y, fl) => {
    const kind = b.dress?.[fl]; if (kind === null) return; const parts = (b.walls ?? []).filter((w) => (w[3] ?? 0) === fl); let rooms: Rect[] = [[ix0 + 0.04, ix1 - 0.04, iz0 + 0.04, iz1 - 0.04]];
    for (const [axis, at] of parts) rooms = rooms.flatMap(([p, q, c, d]): Rect[] => (axis === "x" ? (at > c && at < d ? [[p, q, c, at - 0.07], [p, q, at + 0.07, d]] : [[p, q, c, d]]) : at > p && at < q ? [[p, at - 0.07, c, d], [at + 0.07, q, c, d]] : [[p, q, c, d]]));
    const keep: Rect[] = [...lanes, ...(b.clear ?? [])]; for (const side of sides) for (const h of holes[side]) if (h.open && h.floor === fl) { const w = h.w / 2 + (h.kind === "door" ? 0.35 : 0.1), deep = h.kind === "door" ? 1.7 : 1.2, p = box(b, side), q = p - sign(side) * (T + deep), r = [Math.min(p, q), Math.max(p, q)] as const; keep.push(side[0] === "x" ? [r[0], r[1], h.at - w, h.at + w] : [h.at - w, h.at + w, r[0], r[1]]); }
    for (const [axis, at, doors] of parts) for (const d of doors) keep.push(axis === "x" ? [d - 1, d + 1, at - 1.6, at + 1.6] : [at - 1.6, at + 1.6, d - 1, d + 1]); for (const r of rooms) furnish(k, kind ?? "empty", r, y, H - 0.26, keep, undefined, lanes, fl === n - 1 ? out.under : undefined);
  });

  // roof
  if (flat) out.gaps.push(...flatRoof(k, { ...b, y: top, wall: st.upper ?? st.wall, floor: st.roof.m, coping: st.trim, edge: st.roof.kind === "merlons" ? "merlons" : "parapet", holes: wells[n] })); else pitched(k, st, b, top, loft);
  for (const [x, z] of b.chimneys ?? []) { const p = st.roof.pitch ?? 0.6, half = Math.min(b.x1 - b.x0, b.z1 - b.z0) / 2; chimney(k, x, flat ? top : top - 0.2, z, flat ? 1.8 : half * p + 1.3, st.chimney ?? st.wall); }
  for (const [side, at, fl = 0] of b.balconies ?? []) { const w = st.door.w + 1.3; out.windows[fl]!.push(balcony({ k, side, at: box(b, side) }, at, levels[fl]!, w, 1.1, { wood: st.trim.surf === "wood" })); }
  return out;
}

/** Hut over a stair head, open on one side. */
export function hut(k: Kit, r: { x0: number; x1: number; z0: number; z1: number }, y: number, high: number, m: Paint, door: Dir, at: number, w = 1.25, trim: Paint = paint("limewash", STONE)) {
  const T = 0.14, hole = (d: Dir): Opening[] => (d === door ? [{ at, w, h: 2.1 }] : []), { x0, x1, z0, z1 } = r, o = { tint: m.tint }; k.wall(m.surf, "z", x0 + T / 2, z0, z1, y, y + high, T, hole("x-"), o); k.wall(m.surf, "z", x1 - T / 2, z0, z1, y, y + high, T, hole("x+"), o); k.wall(m.surf, "x", z0 + T / 2, x0 + T, x1 - T, y, y + high, T, hole("z-"), o); k.wall(m.surf, "x", z1 - T / 2, x0 + T, x1 - T, y, y + high, T, hole("z+"), o);
  k.slab(trim.surf, x0 - 0.12, x1 + 0.12, y + high, y + high + 0.12, z0 - 0.12, z1 + 0.12, { tint: trim.tint, bevel: 0.02 }); k.slab("tarRoof", x0 - 0.04, x1 + 0.04, y + high + 0.1, y + high + 0.14, z0 - 0.04, z1 + 0.04, { bevel: 0 });
  const f: Face = { k, side: door, at: box(r, door) }; for (const e of [-1, 1]) on(f, "enamel", at + e * (w / 2 + 0.05), y, 0.02, 0.1, 2.16, 0.1, { tint: 0x3f5d60 }); on(f, "enamel", at, y + 2.1, 0.02, w + 0.2, 0.1, 0.1, { tint: 0x3f5d60 }); on(f, "lampWarm", at, y + 2.24, 0.06, 0.24, 0.07, 0.08); k.lamp(spot(f, at, y + 1.9, GLOW), 0xffb56c, 9, 6);
}

export interface Mass { x0: number; x1: number; z0: number; z1: number; y?: number; floors?: number; /** local offsets for the solid core in the picture */ draw?: NonNullable<Parameters<Kit["box"]>[7]>["draw"]; style: StyleId | Style; /** the sides anybody can see */ faces: Dir[]; blank?: Building["blank"]; ridge?: "x" | "z"; doors?: Way[]; gaps?: [Dir, number, number][]; bare?: Dir[]; chimneys?: V2[]; lit?: number }
/** A building nobody goes into. Solid, much cheaper, and just as good from the street. You can still stand on its roof. */
export function mass(k: Kit, m: Mass): Built {
  const st = styleOf(m.style), T = st.thick, y0 = m.y ?? 0, n = m.floors ?? 2, levels = Array.from({ length: n + 1 }, (_, i) => y0 + st.storey * i), top = levels[n]!, has = (d: Dir) => m.faces.includes(d), flat = st.roof.kind === "flat" || st.roof.kind === "merlons", gaps: Spot[] = [], fronts: Front[] = [];
  k.slab(st.wall.surf, m.x0 + (has("x-") ? T : 0), m.x1 - (has("x+") ? T : 0), y0, top - (flat ? 0.26 : 0), m.z0 + (has("z-") ? T : 0), m.z1 - (has("z+") ? T : 0), { bevel: 0, tint: st.wall.tint, draw: m.draw });
  for (const side of m.faces) { const X = side[0] === "x", [a, c] = X ? [m.z0, m.z1] : [m.x0, m.x1], shut: Hole[] = (m.doors ?? []).filter((d) => d[0] === side).map(([, at, fl = 0, o = {}]) => ({ at, w: o.w ?? st.door.w, lo: fl * st.storey, hi: fl * st.storey + Math.min(o.h ?? st.door.h, st.storey - 0.3), kind: "door", open: false, floor: fl })); fronts.push(carried(outside(k, st, m, side, y0, levels, [...shut, ...glazed(st, side, a, c, levels, y0, shut, m.blank)], m.lit ?? 0, has), st, m)); }
  if (flat) gaps.push(...flatRoof(k, { ...m, y: top, wall: st.upper ?? st.wall, floor: st.roof.m, coping: st.trim, edge: st.roof.kind === "merlons" ? "merlons" : "parapet" })); else pitched(k, st, m, top, false);
  for (const [x, z] of m.chimneys ?? []) chimney(k, x, flat ? top : top - 0.2, z, flat ? 1.8 : (Math.min(m.x1 - m.x0, m.z1 - m.z0) / 2) * (st.roof.pitch ?? 0.6) + 1.3, st.chimney ?? st.wall);
  return { style: st, y: levels, windows: [], doors: [], gaps, fronts };
}

export interface Skyline { /** the rectangle it stays out of: the map and a street's width more */ clear: Rect; /** how far out it goes */ deep?: number; count?: number; y?: number; /** lowest and highest */ high?: V2; size?: V2; paints?: Paint[]; roof?: "flat" | "pitched"; roofs?: Paint; /** share of windows with a light on. Give 0 in daylight */ lit?: number; /** only on these sides */ sides?: Dir[]; /** nothing stands here: a river, a road out */ keep?: Rect[] }
/** Buildings outside the map: a box, a roof and a few windows on the side you can see. Around 60 triangles each and none of them solid. */
export function skyline(k: Kit, s: Skyline) {
  const [x0, x1, z0, z1] = s.clear, deep = s.deep ?? 45, sides = s.sides ?? ["x-", "x+", "z-", "z+"], paints = s.paints ?? [paint("limewash", 0xf4e8d8), paint("ochre"), paint("rosePlaster"), paint("tanBrick"), paint("flakedPlaster"), paint("oldBrick")], [lo, hi] = s.high ?? [5, 12], [s0, s1] = s.size ?? [7, 13], y = s.y ?? 0;
  for (let i = 0; i < (s.count ?? 60); i++) {
    const side = sides[i % sides.length]!, X = side[0] === "x", out = k.rand(0, 1) ** 1.3 * deep, w = k.rand(s0, s1), d = k.rand(s0, s1), h = k.rand(lo, hi) + out * 0.08, far = out + (X ? w : d) / 2, u = X ? k.rand(z0 - deep * 0.6, z1 + deep * 0.6) : k.rand(x0 - deep * 0.6, x1 + deep * 0.6), x = X ? (side === "x+" ? x1 + far : x0 - far) : u, z = X ? u : side === "z+" ? z1 + far : z0 - far, m = k.pick(paints), o = { solid: false, bevel: 0 }; if (s.keep?.some((r) => x + w / 2 > r[0] && x - w / 2 < r[1] && z + d / 2 > r[2] && z - d / 2 < r[3])) continue;
    k.box(m.surf, x, y - 1, z, w, h + 1, d, { ...o, tint: shade(m.tint, k.rand(0.88, 1.04)) });
    const r = s.roofs ?? paint("roof", k.pick([0xffffff, 0xe0d0c8, 0xf4e0d0])); if (s.roof === "flat") k.box("concrete", x, y + h, z, w + 0.3, 0.35, d + 0.3, { ...o, tint: 0xd8d0c4 }); else { const g = Math.min(w, d) * 0.32, long = w >= d; prism(k, r, long ? "x" : "z", (long ? x - w / 2 : z - d / 2) - 0.3, (long ? x + w / 2 : z + d / 2) + 0.3, long ? [[z - d / 2 - 0.4, y + h - 0.1], [z + d / 2 + 0.4, y + h - 0.1], [z, y + h + g]] : [[x - w / 2 - 0.4, y + h - 0.1], [x + w / 2 + 0.4, y + h - 0.1], [x, y + h + g]], false); if (k.rand() < 0.6) k.box("oldBrick", x + w * 0.2, y + h, z + d * 0.15, 0.7, g + 0.9, 0.7, o); }
    const f: Face = { k, side: ({ "x+": "x-", "x-": "x+", "z+": "z-", "z-": "z+" } as const)[side], at: X ? x - (sign(side) * w) / 2 : z - (sign(side) * d) / 2 }, wide = X ? d : w, mid = X ? z : x; for (let q = 1.2; q < h - 1.6; q += 3) for (let a = -wide / 2 + 1.3; a < wide / 2 - 0.8; a += 2.5) on(f, k.rand() < (s.lit ?? 0) ? "winWarm" : "pane", mid + a, y + q, 0.02, 1.0, 1.4, 0.05);
  }
}
/** Television aerial, for a roof that looks bare. */
export function aerial(k: Kit, x: number, y: number, z: number, high = 3, yaw = 0.4) { const m = 0x9aa0a6, s = Math.sin(yaw), c = Math.cos(yaw); rod(k, [x, y, z], [x, y + high, z], 0.025, m, "enamel"); beam(k, paint("enamel", m), [x - s * 0.75, y + high - 0.24, z - c * 0.75], [x + s * 0.75, y + high - 0.24, z + c * 0.75], 0.025); for (let i = 0; i < 7; i++) { const t = -0.68 + i * 0.22, w = 0.48 - i * 0.04; beam(k, paint("enamel", 0xb8bec4), [x + s * t - c * w, y + high - 0.23, z + c * t + s * w], [x + s * t + c * w, y + high - 0.23, z + c * t - s * w], 0.014); } }
