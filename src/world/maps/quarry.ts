import type { Kit, MapPlan, Opening, Post } from "../kit";
import type { SurfaceId } from "../surfaces";
import { flat, patch, rig, tube, unseen } from "../shapes";
import { instead, lathe, luck, seen } from "../parts/hand";
import { brush, face, hewn, hole, shard, smear, stop, stopFlat, stopSlab, timber } from "./quarry/stone";
import { beam, DARK, drawCar, drawFlywheel, drawHoist, drawHook, drawLoader, drawTruck, drawWireSaw, foot, girder, merge, pipe, rail, RUST, STEEL, upright, YELLOW } from "./quarry/plant";
import { derrickFoot, frame, lunch, marbleDuck, office as officeThings, rope, shedWalls } from "./quarry/rooms";
import { hash, placed, rgb } from "../parts/mesh";

type V3 = [number, number, number];
type Axis = "x" | "z";

/** The stone comes out in benches one LIFT high. Everything you can stand on sits on one of these levels. */
const LIFT = 2.95, PIT = -2 * LIFT, BENCH = -LIFT, RIM = 2 * LIFT, ROCK = -7.5;
/** Where the yards stop, either way. */
const END = 55.6;
/** The pit turns end for end about this x, so both teams meet the same ground. */
const MID = -2.75;
const flip = (s: number, x: number) => (s > 0 ? x : 2 * MID - x);
const span = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);

const STONE = [0xffffff, 0xf3f5f7, 0xe9ecee, 0xfbf6ec, 0xe0e4e8, 0xf5eee0, 0xffffff];

const posts: Post[] = [];
const post = (cover: V3, peek: V3, extra: Partial<Post> = {}) => posts.push({ cover, peek, team: peek[2] > 0 ? 0 : 1, ...extra });
/** Fight from behind something `hw` by `hd` (half sizes) standing at x, z: hide on your own side of it, lean out past `side`. */
const guard = (x: number, y: number, z: number, hw: number, hd: number, side: 1 | -1, extra: Partial<Post> = {}) => { const f = z > 0 ? 1 : -1; post([x, y, z + f * (hd + 0.8)], [x + side * (hw + 0.6), y, z + f * (hd + 0.4)], extra); };

// ---------------------------------------------------------------- stone

/** Uncut rock. Its faces only show through the joints of whatever clads it. */
const rock = (k: Kit, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, solid = true) => k.slab("marble", x0, x1, y0, y1, z0, z1, { bevel: 0, tint: 0xc9cdd0, solid });

/** The marks a quarry leaves on a wall: big sawn panels, each off by a few centimetres, some split rough, some with drill holes down them. */
function cut(k: Kit, run: Axis, at: number, out: 1 | -1, a: number, b: number, y0: number, y1: number, o: { row?: number; wide?: number; deep?: number; raw?: number; far?: boolean } = {}) {
  const rows = Math.max(1, Math.round((y1 - y0) / (o.row ?? LIFT / 2))), rh = (y1 - y0) / rows, wide = o.wide ?? 1;
  const right: V3 = run === "x" ? [out, 0, 0] : [0, 0, -out], n: V3 = run === "x" ? [0, 0, out] : [out, 0, 0], up: V3 = [0, 1, 0], P = (g: number, y: number, w: number): V3 => (run === "x" ? [g, y, w] : [w, y, g]);
  for (let r = 0; r < rows; r++) for (let p = a; p < b - 0.05; ) {
    let w = k.rand(1.8, 4.6) * wide; if (b - p - w < 1.3 * wide) w = b - p;
    const d = (o.deep ?? 0.1) * k.rand(0.15, 1), raw = k.rand() < (o.raw ?? 0.1), lo = p + 0.012, hi = p + w - 0.012, q0 = y0 + r * rh + (r ? 0.01 : 0), q1 = y0 + (r + 1) * rh - (r === rows - 1 ? 0.025 : 0.01), from = at - out * 0.06, to = at + out * d;
    p += w; if (k.rand() < 0.04 && !o.far) continue;
    const s = raw ? "marbleRaw" : "marble", tint = k.pick(STONE), l = luck(P(lo, q0, to), 3), left = right[0] + right[2] > 0 ? lo : hi, W = hi - lo, H = q1 - q0;
    // only the face stops you: a solid panel has a top a few centimetres wide, and climbing onto it squeezes you into the rock
    if (!o.far) stopFlat(k, s, [[P(lo, q0, to), P(hi, q0, to), P(hi, q1, to), P(lo, q1, to)]]);
    if (run === "x") stopSlab(k, s, lo, hi, q0, q1, from, to, { tint, solid: false }); else stopSlab(k, s, from, to, q0, q1, lo, hi, { tint, solid: false });
    face(k, s, l, P(left, q0, to), right, up, n, W, H, d + 0.015, { tint, chip: o.far ? 0 : 0.11, often: 0.36, raw: raw && !(o.far && y0 > 9) ? Math.min(0.09, d * 0.8) : 0 });
    if (raw || o.far) continue;
    const mid = (g: number, y: number) => P(left + (right[0] + right[2]) * g, y, to);
    // damp and dust where the wall meets the floor, and what the rain has brought down over the top
    if (r === 0) smear(k, "grime", mid(W / 2, q0 + 0.22), right, up, n, W, l(0.34, 0.5), 0x8a7a62, 0.62, { from: l() });
    if (r === rows - 1 && l.one(2)) smear(k, "runoff", mid(W / 2, q1 - 0.35), right, up, n, W - 0.03, l(0.5, 0.75), l.pick([0x8a6a48, 0x6f6e68]), l(0.3, 0.55), { from: l() }); else if (l.one(20)) smear(k, l.pick(["crackA", "crackC", "crackD"]), mid(W * l(0.35, 0.65), (q0 + q1) / 2), right, up, n, Math.min(W * 0.7, l(1, 1.7)), Math.min(H * 0.8, 1), 0x7a746a, 0.4, { flip: l.one(2) });
    if (k.rand() > 0.24) continue;
    const drop = k.rand(0.35, 0.95) * H; const every = l.pick([0.24, 0.3, 0.38]), r1 = l(0.017, 0.026), gap = l.one(3) ? l.pick([2, 3, 4]) : 99;
    const flush = at + out * (d + 0.002); for (let g = lo + 0.2; g < hi - 0.1; g += 0.3) run === "x" ? stop(k, "marble", g, q1 - drop, flush, 0.035, drop - 0.03, 0.008, { solid: false, tint: 0x9d9f9e }) : stop(k, "marble", flush, q1 - drop, g, 0.008, drop - 0.03, 0.035, { solid: false, tint: 0x9d9f9e });
    // half of each hole goes with the block and half stays here
    for (let g = 0.2 + l(0, 0.1), i = 0; g < W - 0.12; g += every * l(0.88, 1.12), i++) if (i % gap !== gap - 1) hole(k, add3(mid(g, q1 - 0.004), n, 0.003), right, n, [right[0] * l(-0.02, 0.02), -1, right[2] * l(-0.02, 0.02)], Math.min(H - 0.12, drop * (l.one(6) ? l(0.3, 0.7) : l(0.9, 1.1))), r1, 0xe6e6e2);
  }
}
const add3 = (a: V3, b: V3, s = 1): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
/** A cut wall you can pass through: rock around the openings, clad on both sides. */
function cutWall(k: Kit, z0: number, z1: number, x0: number, x1: number, y0: number, y1: number, doors: Opening[]) {
  k.wall("marble", "z", (x0 + x1) / 2, z0, z1, y0, y1, x1 - x0, doors, { tint: 0xc9cdd0 });
  let from = z0; const list = [...doors].sort((p, q) => p.at - q.at);
  for (const d of [...list, null]) {
    const to = d ? d.at - d.w / 2 : z1;
    for (const [x, o] of [[x0, -1], [x1, 1]] as const) { cut(k, "z", x, o, from, to, y0, y1); if (d) cut(k, "z", x, o, to, d.at + d.w / 2, y0 + d.h, y1); }
    if (d) from = d.at + d.w / 2;
  }
}
/** A floor left by the saw: broad flags with tight joints. */
function flags(k: Kit, x0: number, x1: number, z0: number, z1: number, y: number, size = 1) {
  for (let z = z0; z < z1 - 0.05; ) {
    let d = k.rand(2.6, 4.8) * size; if (z1 - z - d < 1.4) d = z1 - z;
    for (let x = x0; x < x1 - 0.05; ) { let w = k.rand(2.4, 5.6) * size; if (x1 - x - w < 1.4) w = x1 - x; const tint = k.pick(STONE), l = luck([x, y, z], 5); stopSlab(k, "marble", x + 0.008, x + w - 0.008, y - 0.12, y, z + 0.008, z + d - 0.008, { tint }); face(k, "marble", l, [x + 0.008, y, z + d - 0.008], [1, 0, 0], [0, 0, -1], [0, 1, 0], w - 0.016, d - 0.016, 0.12, { tint, bevel: 0.012, chip: 0.1, often: 0.24 }); if (l.one(4)) smear(k, l.one(3) ? "crackD" : "blotch", [x + w / 2, y, z + d / 2], [1, 0, 0], [0, 0, -1], [0, 1, 0], w * 0.8, d * 0.75, l.pick([0x9a8c74, 0x807a70]), l(0.25, 0.5), { flip: l.one(2) }); x += w; }
    z += d;
  }
}
/** A drift of stone dust: thick in the middle and gone by the edge, with the grit that came down with it. */
let drift = 0;
function dust(k: Kit, x: number, z: number, y: number, rx: number, rz: number, tint = 0xffffff) {
  const n = 22, o = k.rand(0, 6), h = y + 0.006 + (drift++ % 9) * 0.0016;
  const ring = Array.from({ length: n }, (_, i): V3 => { const a = (i / n) * Math.PI * 2, r = 0.9 + 0.11 * Math.sin(a * 3 + o) + 0.07 * Math.sin(a * 5 + o * 2) + k.rand(-0.03, 0.03); return [x + Math.cos(a) * rx * r, h, z - Math.sin(a) * rz * r]; }); stopFlat(k, "rubble", ring.map((p, i) => [[x, h, z], p, ring[(i + 1) % n]!]), tint, false);
  const l = luck([x, y, z], 9), long = rx > rz;
  for (let i = 0; i < 3; i++) { const a = l(0, 6), q = i ? 0.3 : 0, w = (long ? rx : rz) * l(2.1, 2.7) * (i ? 0.75 : 1), d = (long ? rz : rx) * l(2.2, 2.8) * (i ? 0.75 : 1), t = (long ? 0 : Math.PI / 2) + l(-0.25, 0.25), c = Math.cos(t), s = Math.sin(t); smear(k, "blotch", [x + Math.cos(a) * rx * q, y + 0.002 * i, z + Math.sin(a) * rz * q], [c, 0, s], [s, 0, -c], [0, 1, 0], w, d, l.pick([0xc2bdb2, 0xb2ada4, 0xcfcac0]), l(0.5, 0.75), { flip: l.one(2) }); }
  for (let i = Math.round(rx * rz * 3.2) + 3; i > 0; i--) { const a = l(0, 6.3), r = Math.sqrt(l()) * 0.95, q = 0.02 + 0.06 * l() ** 3; shard(k, l.one(3) ? "marbleRaw" : "marble", l, [x + Math.cos(a) * rx * r, y, z + Math.sin(a) * rz * r], [q * 2, q, q * 1.6], l.pick(STONE)); }
}
/** Waste from splitting: angular lumps, half buried. */
function chips(k: Kit, x: number, z: number, y: number, rx: number, rz: number, n: number, big = 0.34) {
  for (let i = 0; i < n; i++) { const s = 0.07 + big * k.rand() ** 3, m = k.rand() < 0.5 ? "marbleRaw" : "marble", at: V3 = [x + k.rand(-rx, rx), y - s * 0.3, z + k.rand(-rz, rz)], w = s * k.rand(0.8, 1.6), d = s * k.rand(0.8, 1.5), o = { yaw: k.rand(0, 6), pitch: k.rand(-0.5, 0.5), roll: k.rand(-0.5, 0.5), solid: false, tint: k.pick(STONE) }; stop(k, m, ...at, w, s, d, o); shard(k, m, luck(at, 1), [at[0], y, at[2]], [w * 1.15, s * 0.85, d * 1.15], o.tint); }
}
/** `bar`, for what's no longer drawn. */
const stopBar = (k: Kit, s: SurfaceId, a: V3, b: V3, w: number, h: number, tint: number) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as V3, L = Math.hypot(...d); stop(k, s, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - h / 2, (a[2] + b[2]) / 2, w, h, L, { yaw: Math.atan2(d[0], d[2]), pitch: -Math.asin(d[1] / L), tint, solid: false }); };
/** How many strokes each of the foreman's old numbers took, which is what the bake knows them by. */
const PAINT = [[[0.1, 0.9, 0.8, 0.9], [0.8, 0.9, 0.35, 0.05]], [[0.2, 0.9, 0.1, 0.4], [0.1, 0.4, 0.85, 0.4], [0.65, 0.95, 0.6, 0.05]], [[0.1, 0.1, 0.9, 0.9], [0.1, 0.9, 0.9, 0.1]], [[0.45, 0.95, 0.45, 0.05], [0.2, 0.7, 0.45, 0.95]], [[0.2, 0.9, 0.2, 0.1], [0.5, 0.9, 0.5, 0.1], [0.8, 0.9, 0.8, 0.1]]];
/** What he writes on them now. */
const SAYS = ["7", "14", "X", "3A", "28", "^", "#", "61", "K9", "40", "5", "v", "19", "X8", "A2", "37"];
/** A quarried block on timber bearers, sawn on most sides and painted with its number. */
function block(k: Kit, x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0, o: { bare?: boolean } = {}) {
  const r = rig(k, x, y, z, yaw), lift = o.bare ? 0 : 0.13, l = luck([x, y, z], 2), way = (a: number, b: number, c: number): V3 => { const p = r.at(a, b, c), q = r.at(0, 0, 0); return [p[0] - q[0], p[1] - q[1], p[2] - q[2]]; };
  if (lift) for (const e of [-1, 1]) {
    const [a, b]: [V3, V3] = w > d ? [[e * w * 0.3, 0, -d / 2 - l(0.06, 0.2)], [e * w * 0.3 + l(-0.06, 0.06), 0, d / 2 + l(0.06, 0.2)]] : [[-w / 2 - l(0.06, 0.2), 0, e * d * 0.3], [w / 2 + l(0.06, 0.2), 0, e * d * 0.3 + l(-0.06, 0.06)]];
    stop(k, "wood", ...r.at(w > d ? e * w * 0.3 : 0, 0, w > d ? 0 : e * d * 0.3), w > d ? 0.2 : w + 0.24, 0.15, w > d ? d + 0.24 : 0.2, { yaw, solid: false }); timber(k, l, r.at(...a), r.at(...b), l(0.17, 0.21), lift + 0.012, l.pick([0xffffff, 0xe8d8c4, 0xd0c4b8]));
  }
  const tint = k.pick(STONE); stop(k, "marble", ...r.at(0, lift, 0), w, h - lift, d, { yaw, tint });
  const side = k.rand() < 0.5 ? 1 : -1, split = k.rand() < 0.65; if (split) stop(k, "marbleRaw", ...r.at(side * (w / 2 + 0.012), lift + 0.05, 0), 0.06, h - lift - 0.1, d - 0.1, { yaw, tint: 0xf4f4f4 });
  const grow = split ? 0.03 : 0; hewn(k, "marble", l, ...r.at((side * grow) / 2, lift, 0), w + grow, h - lift, d, { yaw, tint, split: split ? side : undefined, foot: 0.8 });
  if (k.rand() < 0.5) { for (let q = -d / 2 + 0.2; q < d / 2 - 0.1; q += 0.24) stop(k, "marble", ...r.at(-side * (w / 2 + 0.001), h * 0.45, q), 0.006, h * 0.5, 0.032, { yaw, solid: false, tint: 0x9d9f9e }); const every = l(0.2, 0.3), r1 = l(0.018, 0.026), n = way(-side, 0, 0); for (let q = -d / 2 + l(0.14, 0.26); q < d / 2 - 0.14; q += every * l(0.9, 1.1)) hole(k, r.at(-side * (w / 2 + 0.003), h - 0.05, q), way(0, 0, 1), n, [0, -1, 0], h * (l.one(5) ? l(0.2, 0.4) : l(0.48, 0.56)), r1, 0xe6e6e2); }
  if (h > 0.9 && k.rand() < 0.75) {
    const f = k.rand() < 0.5 ? 1 : -1, u = 0.52, ox = k.rand(-w * 0.3, w * 0.12), oy = lift + (h - lift) * 0.34, was = k.pick([0xc4392b, 0xc4392b, 0x2f5fa8]), old = k.pick(PAINT) as [number, number, number, number][];
    for (const [a, b, c, e] of old) stopBar(k, "plaster", r.at(ox + a * u * f, oy + b * u, f * (d / 2 + 0.001)), r.at(ox + c * u * f, oy + e * u, f * (d / 2 + 0.001)), 0.008, 0.055, was);
    const text = w < 1.2 ? l.pick(["7", "X", "4", "^", "v", "9"]) : l.pick(SAYS), high = Math.min((h - lift) * 0.5, l(0.42, 0.66)), W = text.length * high * 0.72, from = Math.max(-w / 2 + 0.2, Math.min(w / 2 - 0.2 - W, l(-w * 0.35, w * 0.35 - W)));
    brush(k, "plaster", l, text, r.at(f * from, lift + (h - lift) * l(0.24, 0.4), f * (d / 2 + 0.004)), way(f, 0, 0), [0, 1, 0], way(0, 0, f), high, was);
  }
}
/** Stone steps, each one a long slab lying on the last; you walk on the slope through their noses. */
function steps(k: Kit, x: number, y: number, z: number, dir: "x+" | "x-" | "z+" | "z-", w: number, run: number, rise: number) {
  const n = Math.max(2, Math.round(rise / 0.2)), sr = run / n, sh = rise / n, sgn = dir[1] === "+" ? 1 : -1, ax = dir[0] === "x", at = (t: number, side: number, h: number): V3 => (ax ? [x + sgn * t, y + h, z + side] : [x + side, y + h, z + sgn * t]);
  for (let i = 0; i < n; i++) { const l = run - sr * i, c = at(sr * i + l / 2, k.rand(-0.012, 0.012), sh * i); const tint = k.pick(STONE), q = luck(c, 4); stop(k, "marble", ...c, ax ? l : w, sh - 0.004, ax ? w : l, { solid: false, tint }); hewn(k, "marble", q, ...c, ax ? l : w, sh - 0.004, ax ? w : l, { tint, bevel: 0.016, chip: 0.05, often: 0.22, skip: (a, g) => (a === 1 ? g < 0 : a === (ax ? 0 : 2) && g === sgn) }); }
  const e = w / 2, a = at(0, -e, 0), b = at(0, e, 0), c = at(run, -e, rise), d = at(run, e, rise), g = at(run, -e, 0), h = at(run, e, 0); k.flights.push({ foot: at(0, 0, 0), head: at(run, 0, rise), w });
  stopFlat(k, "marble", [[a, b, d, c], [g, h, d, c], [a, c, g], [b, h, d]]);
}

/** `k.cable`, drawn round. */
const lead = (k: Kit, a: V3, b: V3, sag: number, r = 0.012) => instead(k, () => k.cable(a, b, sag, r), (g) => rope(g, a, b, sag, r));
/** Chequer-plate gangway with cleats and handrails. */
function gangway(k: Kit, a: V3, b: V3, w: number, tint = STEEL) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], run = Math.hypot(dx, dz), L = Math.hypot(run, dy), sx = (-dz / run) * (w / 2), sz = (dx / run) * (w / 2);
  const p = (t: number, s: number, h = 0): V3 => [a[0] + dx * t + sx * s, a[1] + dy * t + h, a[2] + dz * t + sz * s]; if (dy > 1) k.flights.push({ foot: a, head: b, w });
  flat(k, "tread", [p(0, 1), p(1, 1), p(1, -1), p(0, -1)], tint); flat(k, "tread", [p(0, -1, -0.03), p(1, -1, -0.03), p(1, 1, -0.03), p(0, 1, -0.03)], tint, false);
  for (let i = 0.5; i < L / 0.32; i++) girder(k, p((i * 0.32) / L, -0.94, 0.02), p((i * 0.32) / L, 0.94, 0.02), 0.05, 0.05, 0x767f85);
  for (const s of [-1, 1]) { girder(k, p(0, s, -0.02), p(1, s, -0.02), 0.07, 0.22, RUST); railing(k, p(0, s), p(1, s)); }
}
/** Tube handrail that follows a slope. */
function railing(k: Kit, a: V3, b: V3, tint = YELLOW) {
  const up = (p: V3, h: number): V3 => [p[0], p[1] + h, p[2]], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(L / 1.6));
  for (let i = 0; i <= n; i++) { const p = a.map((v, j) => v + ((b[j]! - v) * i) / n) as V3; tube(k, "enamel", p, up(p, 1.02), 0.022, tint, false, 6); seen(k, (g) => g.box("paint", p[0], p[1], p[2], 0.1, 0.014, 0.1, { bevel: 0, tint })); }
  for (const h of [0.52, 1.02]) tube(k, "enamel", up(a, h), up(b, h), 0.022, tint, false, 6);
}

// ---------------------------------------------------------------- the pit

function pit(k: Kit) {
  const W = flip(-1, 6), E = 6, wb = flip(-1, 12), eb = 12;
  // the four benches the pit is cut down from
  rock(k, wb, W, ROCK, BENCH - 0.05, -33, 33); rock(k, E, eb, ROCK, BENCH - 0.05, -33, 33);
  flags(k, wb, W, -33, 33, BENCH); flags(k, E, eb, -33, 33, BENCH);
  for (const s of [1, -1]) {
    const [x0, x1] = span(flip(s, -11.5), flip(s, 0)), [z0, z1] = span(s * 26, s * 33);
    rock(k, x0, x1, ROCK, BENCH - 0.05, z0, z1); flags(k, x0, x1, z0, z1, BENCH);
    cut(k, "x", s * 26, -s as 1 | -1, x0, x1, PIT, BENCH, { raw: 0.2 });
    cut(k, "z", flip(s, 0), s as 1 | -1, z0, z1, PIT, BENCH);
    haul(k, s);
    // a slab that slipped off the bench and stayed
    const top: V3 = [flip(s, -6), BENCH + 0.02, s * 26.3], foot: V3 = [flip(s, -6), PIT, s * 21.6];
    slipped(k, top, foot, 2.5); chips(k, foot[0], foot[2], PIT, 2.4, 1.2, 16);
    // steps down the side, and a second slipped slab across from them
    const sx = flip(s, -10.5), sw = s * -1;
    steps(k, sx, PIT, s * 18.6, sw > 0 ? "z+" : "z-", 1.95, 4.2, LIFT);
    const [l0, l1] = span(s * 12.6, s * 14.4), [b0, b1] = span(flip(s, -11.5), flip(s, -9.52)); rock(k, b0, b1, PIT, BENCH - 0.05, l0, l1); flags(k, b0, b1, l0, l1, BENCH); cut(k, "z", flip(s, -9.52), s as 1 | -1, l0, l1, PIT, BENCH, { deep: 0.05 });
    slipped(k, [flip(-s, -11.2), BENCH + 0.02, s * 17], [flip(-s, -6.6), PIT, s * 17], 2.3); chips(k, flip(-s, -7), s * 17, PIT, 1.2, 1.8, 14);
    post([flip(s, -10.5), BENCH, s * 13.3], [flip(s, -9.9), BENCH, s * 12.9], { crouch: true });
  }
  cut(k, "z", W, 1, -42, 26, PIT, BENCH, { raw: 0.16 }); cut(k, "z", E, -1, -26, 42, PIT, BENCH, { raw: 0.16 });
  // floor, with the hollow the pump never quite empties
  const hx: [number, number] = [-8.6, 3.1], hz = 11.2, bed = PIT - 0.62, mud = 0xe9e4da;
  rock(k, W, E, ROCK, bed - 0.05, -26, 26);
  for (const [a, b, c, d] of [[W, E, hz, 26], [W, E, -26, -hz], [W, hx[0], -hz, hz], [hx[1], E, -hz, hz]] as const) k.slab("rubble", a, b, bed - 0.05, PIT, c, d, { bevel: 0, tint: mud });
  const edge: [number, number][] = [], per = 2 * (hx[1] - hx[0]) + 4 * hz, n = 44;
  for (let i = 0; i < n; i++) { let t = (i / n) * per; const w = hx[1] - hx[0]; if (t < w) edge.push([hx[0] + t, hz]); else if ((t -= w) < 2 * hz) edge.push([hx[1], hz - t]); else if ((t -= 2 * hz) < w) edge.push([hx[1] - t, -hz]); else edge.push([hx[0], -hz + t - w]); }
  const cx = (hx[0] + hx[1]) / 2, inner = edge.map(([x, z], i): V3 => { const q = 0.68 + 0.1 * Math.sin(i * 1.7) + 0.07 * Math.sin(i * 0.6 + 2); return [cx + (x - cx) * q, bed, z * (q + 0.1)]; });
  edge.forEach(([x, z], i) => { const j = (i + 1) % n, [x1, z1] = edge[j]!; const p: V3 = [x, PIT, z], q: V3 = [x1, PIT, z1]; flat(k, "rubble", [p, q, inner[j]!], 0xd6d2c4); flat(k, "rubble", [p, inner[j]!, inner[i]!], 0xd6d2c4); });
  // corners the even spacing skips
  for (const [x, z] of [[hx[1], hz], [hx[1], -hz], [hx[0], -hz], [hx[0], hz]] as const) { let bi = 0, bd = 9; edge.forEach(([ex, ez], i) => { const [nx, nz] = edge[(i + 1) % n]!; const d = Math.hypot(ex - x, ez - z) + Math.hypot(nx - x, nz - z); if (d < bd) { bd = d; bi = i; } }); const e0 = edge[bi]!, e1 = edge[(bi + 1) % n]!; if (e0[0] !== e1[0] && e0[1] !== e1[1]) flat(k, "rubble", [[e0[0], PIT, e0[1]], [x, PIT, z], [e1[0], PIT, e1[1]]], 0xd6d2c4); }
  patch(k, "rubble", [cx, bed, 0], inner, 0xbfc4b8, true);
  flat(k, "water", [[hx[0] + 0.05, PIT - 0.2, hz - 0.05], [hx[1] - 0.05, PIT - 0.2, hz - 0.05], [hx[1] - 0.05, PIT - 0.2, -hz + 0.05], [hx[0] + 0.05, PIT - 0.2, -hz + 0.05]], 0xffffff, false);
  // boards across the water, blocks left standing in it
  for (const x of [-6.4, -2.75, 0.9]) k.box("marble", x, bed, 0, 1.1, 0.55, 1.9, { tint: 0xe4e8ea });
  for (const e of [-0.62, 0, 0.62]) { const long = hx[1] - hx[0] + 0.6 - Math.abs(e) * 0.5, m = cx + e * 0.3, l = luck([m, PIT, e]); stop(k, "wood", m, PIT - 0.02, e, long, 0.09, 0.56); seen(k, (g) => { for (const q of [-0.187, 0, 0.187]) { const a = l(-0.18, 0.12), b = l(-0.12, 0.18), j = l(-0.3, 0.3) * long * 0.5; for (const [x0, x1] of [[-long / 2 + a, j], [j + 0.012, long / 2 + b]] as const) timber(g, l, [m + x0, PIT - 0.02 + l(-0.006, 0.004), e + q + l(-0.004, 0.004)], [m + x1, PIT - 0.02 + l(-0.006, 0.004), e + q + l(-0.004, 0.004)], 0.176, 0.09, l.pick([0xffffff, 0xe0d4c4, 0xc8bcac, 0xf4e8d8])); } }); }
  for (const [x, z, w, h, d, y] of [[-5.6, 4.9, 2.3, 1.75, 1.5, 0.2], [0.1, -4.9, 2.3, 1.75, 1.5, 0.2], [-0.4, 7.2, 1.6, 1.3, 1.6, -0.5], [-5.1, -7.2, 1.6, 1.3, 1.6, -0.5]] as const) { block(k, x, bed - 0.05, z, w, h, d, y, { bare: true }); guard(x, bed, z, w / 2 + 0.15, d / 2 + 0.1, x < MID ? 1 : -1, { crouch: h < 1.5 }); }
  k.prop("rubber_duck_toy", -3.9, PIT - 0.27, 3.4, 2.4, 1.3);
  maze(k);
}
/** A long flag lying from a ledge to the floor below; you can walk it. */
function slipped(k: Kit, a: V3, b: V3, w: number) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as V3, L = Math.hypot(...d), yaw = Math.atan2(d[0], d[2]), pitch = -Math.asin(d[1] / L), t = 0.42;
  // sink the box so its top face runs through a and b
  const n: V3 = [Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), Math.cos(yaw) * Math.sin(pitch)];
  const at: V3 = [(a[0] + b[0]) / 2 - (n[0] * t) / 2, (a[1] + b[1]) / 2 - (n[1] * t) / 2 - t / 2, (a[2] + b[2]) / 2 - (n[2] * t) / 2], tint = 0xf4f1ea; stop(k, "marble", ...at, w, t, L + 0.5, { yaw, pitch, tint }); hewn(k, "marble", luck(a, 6), ...at, w, t, L + 0.5, { yaw, pitch, tint, chip: 0.2 });
}
/** Haul road: crushed stone, wheel tracks, and the walls it is sunk between. */
function haul(k: Kit, s: number) {
  const [x0, x1] = span(flip(s, 0), flip(s, 6)), top = s * 42, foot = s * 26, [lo, hi] = span(foot, top), m = (x0 + x1) / 2, p = (x: number, z: number, h = 0): V3 => [x, PIT * ((top - z) / (top - foot)) + h, z];
  const strip = (a: number, b: number, h: number, tint: number, solid: boolean) => flat(k, "rubble", [p(a, hi, h), p(b, hi, h), p(b, lo, h), p(a, lo, h)], tint, solid);
  strip(x0, x1, 0, 0xf1ece2, true); for (const e of [-1.15, 1.15]) { strip(m + e - 0.34, m + e + 0.34, 0.009, 0xc9c1b2, false); strip(m + e - 0.12, m + e + 0.12, 0.013, 0xb3aa9b, false); }
  const [z0, z1] = span(s * 33, top);
  cut(k, "z", x0, 1, z0, z1, -4.4, 0); cut(k, "z", x1, -1, z0, z1, -4.4, 0);
  for (let i = 0; i < 5; i++) { const z = foot + s * (1.5 + i * 3); for (const e of [-1, 0, 1]) { chips(k, x0 + 0.4, z + e, p(0, z + e)[1], 0.3, 0.1, 2, 0.25); chips(k, x1 - 0.4, z + e, p(0, z + e)[1], 0.3, 0.1, 2, 0.25); } }
  // blocks half blocking the way down
  const q = s * 31.5, w: V3 = [x0 + 1.05, p(0, q)[1] - 0.5, q]; stop(k, "marble", ...w, 1.7, 1.85, 1.4, { yaw: 0.2, tint: 0xf3f5f7 }); hewn(k, "marble", luck(w), ...w, 1.7, 1.85, 1.4, { yaw: 0.2, tint: 0xf3f5f7, chip: 0.2 }); post([x0 + 1.1, p(0, q + s * 1.5)[1], q + s * 1.55], [x0 + 2.6, p(0, q + s * 1.1)[1], q + s * 1.1], { crouch: true });
}
/** Blocks stacked by the water, close enough together to lose somebody in. */
function maze(k: Kit) {
  for (const s of [1, -1]) {
    const X = (x: number) => flip(s, x), Z = (z: number) => s * z;
    const list: [number, number, number, number, number, number][] = [
      [-7.9, 13.9, 2.6, 1.7, 1.5, 0.05], [-3.4, 13.3, 1.5, 2.6, 2.4, -0.06], [0.9, 14.1, 2.8, 1.5, 1.4, 0.1], [-6.2, 17.9, 1.5, 2.7, 2.6, 0.04], [-2.2, 17.4, 2.9, 1.6, 1.5, -0.12],
      [-1.6, 21.4, 1.5, 2.3, 2.8, 0.05], [-9.2, 22.6, 2.4, 1.6, 1.6, 0.15], [1.7, 22.3, 1.6, 1.15, 2.2, -0.2],
    ];
    for (const [x, z, w, h, d, yaw] of list) { block(k, X(x), PIT, Z(z), w, h, d, yaw); guard(X(x), PIT, Z(z), w / 2, d / 2, k.rand() < 0.5 ? 1 : -1, { crouch: h < 1.3 }); chips(k, X(x), Z(z), PIT, w * 0.8, d * 0.9, 7, 0.2); }
    // second course, set back the way a loader leaves it
    block(k, X(-3.35), PIT + 2.6, Z(13.5), 1.4, 1.2, 2.0, 0.12); block(k, X(-6.1), PIT + 2.7, Z(17.7), 1.4, 1.1, 1.9, -0.1); block(k, X(-7.6), PIT + 1.7, Z(13.9), 1.5, 1.1, 1.3, 0.2);
    guard(X(-7.9), PIT, Z(13.9), 1.3, 0.75, -s as 1 | -1); guard(X(-2.2), PIT, Z(17.4), 1.45, 0.75, s as 1 | -1);
    for (const [x, z, a, b] of [[-5, 15.6, 2.6, 1.3], [-8.5, 19.6, 1.6, 2.4], [0.6, 18.6, 1.7, 2.2], [3.6, 12, 1.5, 3]] as const) dust(k, X(x), Z(z), PIT, a, b, 0xffffff);
    k.prop("Barrel_01", X(-10.6), PIT, Z(24.9), 1); k.prop("Barrel_01", X(-10.0), PIT, Z(25.2), 2); k.prop("old_tyre", X(-10.4), PIT + 0.4, Z(20.6), 0.4, 1.5);
  }
  k.prop("portable_generator", 4.9, PIT, 9.3, -1.4); lead(k, [4.6, PIT + 0.25, 8.9], [2.2, PIT + 0.02, 7.6], 0.05, 0.03); lead(k, [2.2, PIT + 0.02, 7.6], [0.6, PIT - 0.35, 6.4], 0.02, 0.03);
}

// ---------------------------------------------------------------- west: the rim, the gallery under it

const HALL = 4.4, BACK = -33, FRONT = -17.5, CLIFF = -27, SHAFT = { x0: -26.6, x1: -21.2, z: 4.8 };

function west(k: Kit) {
  const { x0, x1, z } = SHAFT;
  // gallery floor and the roof that is the rim, with the light shaft left out of it
  rock(k, BACK - 0.5, FRONT, ROCK, BENCH - 0.05, -34, 34); flags(k, BACK, FRONT, -34, 34, BENCH, 1.25);
  const roof = (a: number, b: number, c: number, d: number) => { rock(k, a, b, HALL, RIM - 0.05, c, d); };
  roof(BACK - 0.5, x0, -34, 34); roof(x1, FRONT, -34, 34); roof(x0, x1, -34, -z); roof(x0, x1, z, 34);
  flags(k, CLIFF, x0, -z, z, RIM); flags(k, x1, FRONT, -z, z, RIM); flags(k, CLIFF, FRONT, z, 42, RIM); flags(k, CLIFF, FRONT, -42, -z, RIM);
  cut(k, "z", x0, 1, -z, z, HALL, RIM, { deep: 0.04 }); cut(k, "z", x1, -1, -z, z, HALL, RIM, { deep: 0.04 }); cut(k, "x", -z, 1, x0, x1, HALL, RIM, { deep: 0.04 }); cut(k, "x", z, -1, x0, x1, HALL, RIM, { deep: 0.04 });
  // front wall: five tall doorways onto the bench
  const doors = [-27, -15, 0, 15, 27].map((at) => ({ at, w: 4.6, h: 4.5 }));
  cutWall(k, -34, 34, FRONT - 1.5, FRONT, BENCH, HALL, doors); cut(k, "z", FRONT, 1, -34, 34, HALL, RIM);
  for (const { at } of doors) { chips(k, FRONT + 0.7, at + 2.7, BENCH, 0.5, 0.6, 6, 0.3); }
  // gallery walls and the pillars left standing to hold the roof
  rock(k, -46, BACK, ROCK, RIM, -END, END); cut(k, "z", BACK, 1, -34, 34, BENCH, HALL, { row: 2.45, wide: 1.5, deep: 0.07, raw: 0.05 });
  for (const s of [1, -1]) {
    const f = -s as 1 | -1;
    // the mass at each end, with the tunnel up to the yard bored through it
    const [a, b] = span(s * 34, s * 42);
    rock(k, BACK, -24.5, ROCK, RIM - 0.05, a, b); rock(k, -20.5, FRONT, ROCK, RIM - 0.05, a, b); rock(k, -24.5, -20.5, 2.9, RIM - 0.05, a, b);
    cut(k, "x", s * 34, f, BACK, -24.5, BENCH, HALL, { row: 2.45, wide: 1.4, deep: 0.06 }); cut(k, "x", s * 34, f, -20.5, FRONT - 1.5, BENCH, HALL, { deep: 0.06 }); cut(k, "x", s * 34, f, -24.5, -20.5, 2.9, HALL, { deep: 0.05 });
    cut(k, "x", s * 42, s as 1 | -1, CLIFF, -24.5, 0, RIM); cut(k, "x", s * 42, s as 1 | -1, -20.5, FRONT, 0, RIM); cut(k, "x", s * 42, s as 1 | -1, -24.5, -20.5, 2.9, RIM);
    cut(k, "z", -24.5, 1, a, b, BENCH, 2.9, { deep: 0.05 }); cut(k, "z", -20.5, -1, a, b, BENCH, 2.9, { deep: 0.05 }); cut(k, "z", FRONT, 1, a, b, 0, RIM);
    const p = (x: number, z: number): V3 => [x, z === s * 42 ? 0 : BENCH, z]; flat(k, "rubble", [p(-24.5, b), p(-20.5, b), p(-20.5, a), p(-24.5, a)], 0xe4dfd4);
    for (const z of [36.5, 40]) { k.box("wood", -24.25, BENCH, s * z, 0.24, 2.9 - BENCH - 0.05, 0.24, { solid: false }); k.box("wood", -20.75, BENCH, s * z, 0.24, 2.9 - BENCH - 0.05, 0.24, { solid: false }); k.box("wood", -22.5, 2.58, s * z, 3.9, 0.28, 0.28, { solid: false }); }
    k.prop("hanging_industrial_lamp", -22.5, 2.6, s * 38, 0.4, 0.8); k.lamp([-22.5, 1.1, s * 38], 0xffe6c8, 16, 9);
    post([-23.8, -1.99, s * 36.6], [-22.4, -2.29, s * 35.8]);
    for (const [z, w] of [[11.5, 3], [23, 3.4]] as const) {
      const x = -26.2; rock(k, x - w / 2, x + w / 2, BENCH, HALL, s * z - w / 2, s * z + w / 2);
      for (const e of [1, -1] as const) { cut(k, "z", x + e * w / 2, e, s * z - w / 2, s * z + w / 2, BENCH, HALL, { row: 2.45, deep: 0.05 }); cut(k, "x", s * z + e * w / 2, e, x - w / 2, x + w / 2, BENCH, HALL, { row: 2.45, deep: 0.05 }); }
      post([x + 0.6, BENCH, s * (z + w / 2 + 0.8)], [x + w / 2 + 0.7, BENCH, s * (z + w / 2 + 0.3)]); post([x - 0.6, BENCH, s * (z + w / 2 + 0.8)], [x - w / 2 - 0.7, BENCH, s * (z + w / 2 + 0.3)]);
      for (const lx of [-30, -22.2]) { k.prop("hanging_industrial_lamp", lx, HALL, s * (z + 5.8), z, 1.25); k.lamp([lx, 2.1, s * (z + 5.8)], 0xffeedb, 34, 15); }
    }
    // doorways are the best seats in the house
    for (const at of [15, 27]) { post([FRONT - 2.4, BENCH, s * (at + 3.0)], [FRONT + 0.3, BENCH, s * (at + 1.5)]); post([FRONT - 2.2, BENCH, s * (at + 2.7)], [FRONT - 1.7, BENCH, s * (at + 1.2)], { crouch: true }); }
    post([FRONT - 2.3, BENCH, s * 3], [FRONT - 1.6, BENCH, s * 1.4]);
    block(k, -30.6, BENCH, s * 17, 2.4, 1.6, 1.6, 0.1); guard(-30.6, BENCH, s * 17, 1.2, 0.8, 1); block(k, -21.8, BENCH, s * 19.4, 1.5, 1.5, 2.4, -0.1); guard(-21.8, BENCH, s * 19.4, 0.75, 1.2, -1); block(k, -31.4, BENCH, s * 29, 1.7, 2.3, 2.6, 0.02); chips(k, -30, s * 29, BENCH, 2.4, 3, 18);
    dust(k, -22.4, s * 31.5, BENCH, 2.2, 2.3); dust(k, -30.2, s * 24, BENCH, 1.9, 3);
    ends(k, s);
  }
  k.prop("portable_generator", -31.8, BENCH, 9.5, 1.5); k.prop("tool_cart", -32, BENCH, 7.6, 1.5); k.prop("portable_welding_cart", -32.2, BENCH, -8.2, 1.6); k.prop("Barrel_01", -32.3, BENCH, -10, 0); k.prop("Barrel_01", -32.2, BENCH, -10.8, 2);
  shaft(k); rim(k);
}
/** The gallery's way up: a flight and a half left in the rock, under open sky. */
function shaft(k: Kit) {
  const y = BENCH + 4.45, z0 = -3.1, z1 = 2.9;
  steps(k, -25.6, BENCH, z0, "z+", 1.9, z1 - z0, y - BENCH);
  rock(k, SHAFT.x0, SHAFT.x1, BENCH, y - 0.05, z1, SHAFT.z); flags(k, SHAFT.x0, SHAFT.x1, z1, SHAFT.z, y); cut(k, "x", SHAFT.z, 1, SHAFT.x0, SHAFT.x1, BENCH, y, { deep: 0.05 }); cut(k, "z", SHAFT.x1, 1, z1, SHAFT.z, BENCH, y, { deep: 0.05 });
  rock(k, -23.15, SHAFT.x1, BENCH, y, z0, z1); cut(k, "z", SHAFT.x1, 1, z0, z1, BENCH, y, { deep: 0.05 }); cut(k, "z", -23.15, -1, z0, z1, BENCH, y, { deep: 0.05 }); cut(k, "x", z0, -1, -23.15, SHAFT.x1, BENCH, y, { deep: 0.05 });
  steps(k, -22.18, y, z1, "z-", 1.9, z1 - z0, RIM - y);
  k.slab("marble", -23.15, SHAFT.x1, RIM - 0.4, RIM, -SHAFT.z - 0.05, z0, { tint: 0xf3f5f7 });
  // the rail round the hole
  railing(k, [SHAFT.x0 - 0.12, RIM, -SHAFT.z], [SHAFT.x0 - 0.12, RIM, SHAFT.z + 0.12]); railing(k, [SHAFT.x1 + 0.12, RIM, -SHAFT.z], [SHAFT.x1 + 0.12, RIM, SHAFT.z + 0.12]); railing(k, [SHAFT.x0 - 0.12, RIM, SHAFT.z + 0.12], [SHAFT.x1 + 0.12, RIM, SHAFT.z + 0.12]); railing(k, [SHAFT.x0 - 0.12, RIM, -SHAFT.z - 0.12], [-23.4, RIM, -SHAFT.z - 0.12]);
  post([-25.6, y, 3.9], [-22.6, y, 3.8]); post([-24.6, BENCH, -5.8], [-26, BENCH, -4.4]);
}
/** Stone stairs from each yard to the rim. */
function ends(k: Kit, s: number) {
  steps(k, -19, 0, s * 50.1, s > 0 ? "z-" : "z+", 2.1, 8.1, RIM);
  post([-19, RIM, s * 40.6], [-18.3, RIM, s * 39.6], { marksman: true });
}
function rim(k: Kit) {
  // the cliff behind, three lifts of it, then the hill
  rock(k, -46, CLIFF, RIM, 14.75, -34, 34); for (const s of [1, -1]) { const [a, b] = span(s * 34, s * END); rock(k, -46, CLIFF, RIM, 14.75, a, b); const [c, d] = span(s * 42, s * END); rock(k, BACK, CLIFF, ROCK, RIM, c, d); cut(k, "z", CLIFF, 1, c, d, 0, RIM); }
  cut(k, "z", CLIFF, 1, -END, END, RIM, 14.75, { row: LIFT, wide: 1.35, deep: 0.22, raw: 0.22 });
  for (const s of [1, -1]) {
    // a broken kerb along the drop: gaps to shoot through, stone to sit behind
    for (const [z, w, h] of [[36.5, 2.4, 1.1], [30.4, 2.8, 0.95], [24, 2.2, 1.15], [18, 2.6, 1.0], [11.6, 2.4, 1.1], [6.2, 1.8, 0.95]] as const) {
      block(k, FRONT - 0.95, RIM, s * z, 1.05, h, w, k.rand(-0.05, 0.05));
      post([FRONT - 2.2, RIM, s * (z + 0.2)], [FRONT - 1.0, RIM, s * (z + w / 2 + 0.75)], { marksman: z !== 6.2 && z !== 18, crouch: z === 30.4 || z === 18 });
    }
    // stacks that break up the long run behind it
    for (const [x, z, w, h, d] of [[-22.6, 33.5, 2.6, 1.6, 1.5], [-25.2, 26.6, 1.6, 2.5, 2.6], [-21.9, 21.2, 2.5, 1.45, 1.4], [-24.6, 14.6, 2.8, 1.6, 1.6]] as const) { block(k, x, RIM, s * z, w, h, d, k.rand(-0.12, 0.12)); guard(x, RIM, s * z, w / 2, d / 2, x > -23.5 ? -1 : 1); chips(k, x, s * z, RIM, w, d, 9, 0.22); }
    dust(k, -21.5, s * 28, RIM, 2.6, 3.4); dust(k, -24.8, s * 20, RIM, 1.6, 2.6); dust(k, -20.4, s * 9.2, RIM, 1.7, 2.4);
  }
  // lunch, with the best view in the province
  k.prop("wooden_table_02", -25.9, RIM, 9.3, 0.2); k.prop("plastic_monobloc_chair_01", -25.6, RIM, 8.3, 0.4); k.prop("plastic_monobloc_chair_01", -26.1, RIM, 10.5, 3.3); k.prop("boombox", -25.8, RIM + 0.8, 9.2, 1.9); k.prop("jug_01", -26.1, RIM + 0.8, 9.55, 1);
  k.drape([-26.95, RIM + 3.1, 7.3], [-26.95, RIM + 3.1, 11.5], [-23.9, RIM + 2.5, 11.5], [-23.9, RIM + 2.5, 7.3], 0.2, [0xd9583a, 0xf5efe0], 9); for (const z of [7.35, 11.45]) tube(k, "enamel", [-23.95, RIM, z], [-23.95, RIM + 2.52, z], 0.03, 0xd8dde0);
  seen(k, (g) => lunch(g, RIM));
  // wire saw on its rails, still threaded into the rock
  const r = rig(k, -24.6, RIM, -24.2, Math.PI / 2); instead(k, () => { for (const e of [-0.45, 0.45]) r.bar("enamel", [e, 0.05, -2.2], [e, 0.05, 2.2], 0.07, 0.09, 0x9aa3a8); r.box("enamel", 0, 0.14, 0.4, 1.1, 0.75, 1.5, { tint: YELLOW }); r.box("enamel", 0, 0.89, 0.8, 0.8, 0.45, 0.6, { tint: DARK }); r.tube("enamel", [0.56, 0.95, -0.1], [0.7, 0.95, -0.1], 0.52, RUST, false, 24); r.tube("enamel", [0.7, 0.95, -0.1], [0.73, 0.95, -0.1], 0.16, 0xcfd6da, false, 12); }, (g) => drawWireSaw(g, [-24.6, RIM, -24.2], Math.PI / 2)); lead(k, r.at(0.63, 1.47, -0.1), [CLIFF + 0.05, RIM + 2.6, -26.6], 0.1); lead(k, r.at(0.63, 0.43, -0.1), [CLIFF + 0.05, RIM + 0.4, -26.6], 0.05);
  k.prop("tool_cart", -26.3, RIM, -10.4, 1.4); k.prop("hand_truck", -26.2, RIM, -9.0, 1.2);
}

// ---------------------------------------------------------------- the crane across the middle

function crane(k: Kit) {
  const y = RIM, a = FRONT - 1.1, b = 14.2, w = 1.05;
  k.slab("tread", FRONT, b, y - 0.09, y, -w, w, { bevel: 0, tint: STEEL });
  for (const e of [-1, 1]) {
    const z = e * (w + 0.12), top = y + 1.55, low = y - 0.42;
    girder(k, [a, low, z], [b, low, z], 0.2, 0.34, RUST, true); girder(k, [a, top, z], [12, top, z], 0.18, 0.18, RUST, true);
    for (let x = a, i = 0; x < 11.9; x += 1.91, i++) { girder(k, [x, low, z], [x, top, z], 0.1, 0.1, RUST); const x1 = Math.min(12, x + 1.91); i % 2 ? girder(k, [x, low, z], [x1, top, z], 0.08, 0.08, RUST) : girder(k, [x, top, z], [x1, low, z], 0.08, 0.08, RUST); }
    // sheets wired to the truss, the only cover up here
    for (const x of [-13.4, -6.6, 0.6, 7.2]) k.slab("corrugated", x, x + 2.3, y - 0.05, y + 1.12, z - e * 0.09, z - e * 0.055, { bevel: 0, tint: e > 0 ? 0xc3ccd2 : 0xd7c9b4 });
    seen(k, (g) => { for (const x of [-13.4, -6.6, 0.6, 7.2]) { const l = luck([x, y, z]); for (const a of [0.12, 2.18]) for (const h of [0.1, 1.04]) { const q: V3 = [x + a, y + h + l(-0.02, 0.02), z - e * 0.1]; pipe(g, [[q[0] - 0.03, q[1], q[2]], [q[0], q[1] + 0.012, q[2] - e * 0.012], [q[0] + 0.03, q[1], q[2]], [q[0] + 0.05, q[1] - 0.05, q[2] - e * 0.02]], 0.004, 3, STEEL); } } });
  }
  for (const x of [-12.2, -3, 6]) { girder(k, [x, y - 0.42, -w - 0.1], [x, y - 0.42, w + 0.1], 0.14, 0.2, RUST); }
  for (const [x, s] of [[-12.2, 1], [-5.4, -1], [1.8, 1], [8.4, -1]] as const) post([x, y, 0], [x + s * 1.6, y, 0], { crouch: true, team: s > 0 ? 0 : 1 });
  // where it lands on the rim
  for (const e of [-1, 1]) k.box("concrete", a + 0.3, y, e * 1.45, 1.3, 0.7, 0.5, { bevel: 0.04 });
  // east leg, standing on the lower bench
  for (const e of [-1, 1]) { for (const x of [8.2, 9.8]) { girder(k, [x, BENCH + 0.35, e * 2.7], [9, y - 0.6, e * 1.15], 0.24, 0.24, RUST, true); k.box("concrete", x, BENCH, e * 2.7, 0.7, 0.4, 0.7, { bevel: 0.04 }); } for (const h of [0.25, 0.5, 0.75]) { const z = 2.7 - 1.55 * h, yy = BENCH + 0.35 + (y - 0.95 - BENCH) * h, q = 0.8 * (1 - h); girder(k, [9 - q, yy, e * z], [9 + q, yy, e * z], 0.12, 0.12, RUST); } }
  girder(k, [9, 0.9, -1.9], [9, 0.9, 1.9], 0.14, 0.14, RUST); girder(k, [9, BENCH + 0.5, -2.6], [9, 0.9, 1.9], 0.09, 0.09, RUST); girder(k, [9, BENCH + 0.5, 2.6], [9, 0.9, -1.9], 0.09, 0.09, RUST);
  // what the long braces come down to, and the plates it all stands on
  seen(k, (g) => { for (const e of [-1, 1]) { beam(g, [8.1, BENCH + 0.52, e * 2.62], [9.9, BENCH + 0.52, e * 2.62], 0.1, 0.12, RUST); for (const x of [8.2, 9.8]) foot(g, [x, BENCH + 0.4, e * 2.7], 0.42, RUST); } });
  // stairs down to the shed
  k.slab("tread", 12, 14.2, y - 0.09, y, -1.35, 1.2, { bevel: 0, tint: STEEL }); for (const [x, z] of [[12.15, 1.05], [14.05, 1.05], [12.15, -1.2], [14.05, -1.2]] as const) upright(k, x, 0, z, 0.16, y - 0.09, 0.16, { tint: RUST }); railing(k, [14.15, y, -1.3], [14.15, y, 1.15]); railing(k, [12.05, y, 1.15], [14.15, y, 1.15]); for (const e of [-1, 1]) girder(k, [12.15, 0.2, e < 0 ? -1.2 : 1.05], [14.05, 4.6, e < 0 ? -1.2 : 1.05], 0.07, 0.07, RUST);
  gangway(k, [13.1, 0, -9.6], [13.1, y, -1.35], 1.6);
  // trolley, falls and the block nobody came back for
  const bx = -2.6; instead(k, () => {
    for (const e of [-1, 1]) k.box("enamel", bx, y - 0.62, e * (w + 0.12), 1.7, 0.16, 0.34, { solid: false, tint: YELLOW }); k.box("enamel", bx, y - 1.35, 0, 1.5, 0.6, 1.3, { tint: YELLOW }); k.box("enamel", bx, y - 0.78, 0, 1.2, 0.18, 2.3, { solid: false, tint: DARK }); tube(k, "enamel", [bx - 0.55, y - 1.35, 0], [bx + 0.55, y - 1.35, 0], 0.27, 0xb9c0c4, false, 16);
    for (const e of [-0.2, 0.2]) tube(k, "rubber", [bx + e, 1.25, 0], [bx + e, y - 1.4, 0], 0.018, 0x4a4a4a, false, 6); k.box("enamel", bx, 0.95, 0, 0.62, 0.42, 0.3, { tint: YELLOW, solid: false }); tube(k, "enamel", [bx, 0.6, 0], [bx, 1.0, 0], 0.07, DARK);
  }, (g) => { drawHoist(g, bx, y, w + 0.12); for (const e of [-0.19, 0.19]) tube(g, "tyre", [bx + e, 1.2, 0], [bx + e * 1.3, y - 1.2, 0], 0.018, 0x4a4a4a, false, 6); drawHook(g, [bx, 1.2, 0]); });
  const by = -1.95, bw = 3.1, bh = 1.7, bd = 1.8; const r = rig(k, bx, by, 0, 0.16), l = luck([bx, by, 0]); stop(k, "marble", bx, by, 0, bw, bh, bd, { yaw: 0.16, tint: 0xffffff }); stop(k, "marbleRaw", ...r.at(bw / 2 + 0.01, 0.06, 0), 0.07, bh - 0.12, bd - 0.12, { yaw: 0.16, tint: 0xf4f4f4 }); hewn(k, "marble", l, ...r.at(0.015, 0, 0), bw + 0.03, bh, bd, { yaw: 0.16, tint: 0xffffff, split: 1, skip: () => false });
  for (const e of [-0.85, 0.85]) { r.box("cloth", e, -0.012, 0, 0.16, 0.012, bd + 0.03, { solid: false, bevel: 0, tint: YELLOW }); for (const f of [-1, 1]) { r.box("cloth", e, 0, f * (bd / 2 + 0.008), 0.16, bh, 0.012, { solid: false, bevel: 0, tint: YELLOW }); r.bar("cloth", [e, bh, f * (bd / 2)], [0, bh + 0.9, 0], 0.12, 0.02, YELLOW); } }
  unseen(k, () => { r.bar("plaster", [-0.4, 1.2, bd / 2 + 0.002], [0.25, 1.2, bd / 2 + 0.002], 0.008, 0.07, 0xc4392b); r.bar("plaster", [0.25, 1.2, bd / 2 + 0.002], [-0.1, 0.45, bd / 2 + 0.002], 0.008, 0.07, 0xc4392b); }); brush(k, "plaster", l, "7", r.at(-0.4, 0.4, bd / 2 + 0.004), [Math.cos(0.16), 0, -Math.sin(0.16)], [0, 1, 0], [Math.sin(0.16), 0, Math.cos(0.16)], 0.85, 0xc4392b, 0.1);
}

// ---------------------------------------------------------------- east: bench, shed

const SX0 = 14.5, SX1 = 26.6, SZ = 23, BAY = 5.75, EAVE = 4.6, PEAK = 6.7;

function east(k: Kit) {
  const L = 12, cliff = 27;
  rock(k, L, cliff + 8, ROCK, -0.05, -END, END); cut(k, "z", L, -1, -33, 33, BENCH, 0, { raw: 0.14 });
  for (const s of [1, -1]) {
    // steps from the lower bench
    steps(k, 11.02, BENCH, s * 13.2, s > 0 ? "z-" : "z+", 1.9, 4.2, LIFT); const [a, b] = span(s * 7.2, s * 9); rock(k, 10.07, L, BENCH, -0.05, a, b); flags(k, 10.07, L, a, b, 0); cut(k, "z", 10.07, -1, a, b, BENCH, 0, { deep: 0.05 }); cut(k, "x", s * 7.2, -s as 1 | -1, 10.07, L, BENCH, 0, { deep: 0.05 });
    post([8.6, BENCH, s * 7.3], [9.3, BENCH, s * 6.2]);
    for (const [x, z, w, h, d] of [[7.2, 29.2, 1.6, 1.6, 2.4], [8.6, 19.6, 2.6, 1.35, 1.5], [7.4, 11, 1.5, 2.3, 2.6]] as const) for (const e of [1, -1]) { const X = e > 0 ? x : flip(-1, x), y = BENCH; block(k, X, y, s * z, w, h, d, k.rand(-0.12, 0.12)); guard(X, y, s * z, w / 2, d / 2, (k.rand() < 0.5 ? 1 : -1)); chips(k, X, s * z, y, w, d, 8, 0.22); }
    dust(k, 9, s * 24.5, BENCH, 1.9, 2.8); dust(k, flip(-1, 9.4), s * 22, BENCH, 1.7, 3.2); dust(k, 10.4, s * 16, BENCH, 1.2, 2);
  }
  k.slab("concrete", L + 0.4, cliff, -0.2, 0, -30.5, 30.5, { bevel: 0, tint: 0xf4f6fa }); k.slab("marble", L, L + 0.4, -0.2, 0.02, -33, 33, { tint: 0xf3f5f7 });
  // kerb rail along the drop, open where the steps come up
  for (const s of [1, -1]) { const p = (z: number): V3 => [L + 0.2, 0.02, s * z]; railing(k, p(9.4), p(17)); railing(k, p(19.5), p(30)); railing(k, p(1.6), p(6.8)); }
  shed(k);
}

function shed(k: Kit) {
  const m = (SX0 + SX1) / 2, W = SX1 - SX0, sheet = 0xc2ccd1, post0 = 0x5b7f86, z = (i: number) => -SZ + i * BAY;
  // columns, ties and the north-light roof: each bay climbs toward the sun and opens there
  for (let i = 0; i <= 8; i++) {
    for (const x of [SX0, SX1 - 0.1]) { upright(k, x, 0, z(i), 0.26, PEAK, 0.12, { tint: post0 }); for (const e of [-1, 1]) upright(k, x, 0, z(i) + e * 0.09, 0.26, PEAK, 0.03, { tint: post0, solid: false }); k.box("concrete", x, 0, z(i), 0.5, 0.35, 0.5, { bevel: 0.04 }); }
    girder(k, [SX0, EAVE - 0.12, z(i)], [SX1, EAVE - 0.12, z(i)], 0.14, 0.24, post0, true); girder(k, [SX0, PEAK - 0.1, z(i)], [SX1, PEAK - 0.1, z(i)], 0.12, 0.16, post0);
    for (let n = 0; n < 8; n++) { const x0 = SX0 + (W * n) / 8, x1 = SX0 + (W * (n + 1)) / 8; girder(k, [x0, n % 2 ? PEAK - 0.1 : EAVE, z(i)], [x1, n % 2 ? EAVE : PEAK - 0.1, z(i)], 0.07, 0.07, post0); if (i > 0 && i < 8) { girder(k, [x1, EAVE, z(i) + 0.1], [x1, PEAK - 0.1, z(i) + 0.1], 0.05, 0.05, 0xd9dfe1); if (k.rand() < 0.3) k.slab("corrugated", x0, x1, EAVE + 0.02, PEAK - 0.15, z(i) + 0.13, z(i) + 0.15, { bevel: 0, tint: 0xaebac0 }); } }
    if (i === 8) continue;
    const rise = PEAK - EAVE, len = Math.hypot(BAY, rise), mid = (z(i) + z(i + 1)) / 2;
    k.box("corrugated", m, (EAVE + PEAK) / 2 - 0.03, mid, W + 0.9, 0.06, len + 0.25, { pitch: -Math.atan(rise / BAY), bevel: 0, tint: k.pick([0xc9d1d4, 0xb9c4c9, 0xd6cdbd]) });
    for (const t of [0.2, 0.5, 0.8]) girder(k, [SX0, EAVE + rise * t - 0.12, z(i) + BAY * t], [SX1, EAVE + rise * t - 0.12, z(i) + BAY * t], 0.08, 0.1, post0);
    // end triangles of each saw-tooth
    for (const [x, o] of [[SX0 - 0.02, -1], [SX1 + 0.02, 1]] as const) { const a: V3 = [x, EAVE, z(i)], b: V3 = [x, EAVE, z(i + 1)], c: V3 = [x, PEAK, z(i + 1)]; flat(k, "corrugated", o < 0 ? [a, b, c] : [a, c, b], sheet, false); flat(k, "corrugated", o < 0 ? [a, c, b] : [a, b, c], sheet, false); }
    // west side: what each bay shows the pit
    const kind = "cho hohc"[i]; k.slab("corrugated", SX0 - 0.03, SX0 + 0.03, 3.3, EAVE, z(i) + 0.13, z(i + 1) - 0.13, { bevel: 0, tint: sheet }); girder(k, [SX0, 3.28, z(i)], [SX0, 3.28, z(i + 1)], 0.12, 0.1, post0);
    if (kind === "h" || kind === "c") { k.slab("concrete", SX0 - 0.13, SX0 + 0.13, 0, 1.05, z(i) + 0.2, z(i + 1) - 0.2, { bevel: 0.02 }); k.slab("enamel", SX0 - 0.17, SX0 + 0.17, 1.05, 1.1, z(i) + 0.2, z(i + 1) - 0.2, { bevel: 0.01, solid: false, tint: 0xb0b8bc }); }
    if (kind === "c") k.wall("corrugated", "z", SX0, z(i) + 0.13, z(i + 1) - 0.13, 1.1, 3.3, 0.06, [{ at: mid, w: 1.9, h: 1.0, sill: 0.1 }], { tint: sheet });
    if (kind !== "o" && kind !== " ") { const f = mid > 0 ? 1 : -1; post([SX0 + 1.3, 0, mid + f * 1.9], [SX0 + 0.75, 0, mid], { crouch: false }); }
  }
  k.wall("corrugated", "z", SX1, -SZ, SZ, 0, EAVE, 0.06, [], { tint: sheet }); k.slab("concrete", SX1 - 0.16, SX1 - 0.04, 0, 0.9, -SZ, SZ, { bevel: 0.02 });
  for (const s of [1, -1]) {
    const big = s > 0 ? 23 : 17.4, top = s > 0 ? PEAK : EAVE; k.wall("corrugated", "x", s * SZ, SX0, SX1, 0, top, 0.06, s > 0 ? [{ at: big, w: 4, h: 3.7 }, { at: 16.6, w: 1.5, h: 2.4 }] : [{ at: big, w: 4, h: 3.7 }], { tint: sheet });
    for (const e of [-1, 1]) k.box("enamel", big + e * 2.05, 0, s * SZ, 0.14, 3.8, 0.2, { tint: YELLOW }); k.box("enamel", big, 3.7, s * SZ, 4.3, 0.18, 0.2, { tint: YELLOW });
    // rails in from the yard, and the saw at the end of them
    for (const e of [-0.6, 0.6]) { stopSlab(k, "enamel", big + e - 0.035, big + e + 0.035, 0, 0.05, ...span(s * 9, s * 31), { solid: false, tint: 0xb4b9bd }); rail(k, [big + e, 0, s * 9], [big + e, 0, s * 31], 0xb4b9bd, 0.075); }
    saw(k, big, s * 9.6, s); trolley(k, big, s * 27.2);
    post([big - 3, 0, s * (SZ - 1.2)], [big - 1.2, 0, s * (SZ - 0.9)]); post([big + 0.4, 0, s * (SZ - 3)], [big + 0.4, 0, s * (SZ + 0.6)]);
    const other = s > 0 ? 17.4 : 23.4; for (const [z, tint] of [[4.2, [0xffffff, 0xf1f3f4]], [12.4, [0x8b949c, 0xa3abb1]]] as const) { rack(k, other, s * z, tint as unknown as number[]); guard(other, 0, s * z, 0.75, 1.6, s > 0 ? 1 : -1); guard(other, 0, s * z, 0.75, 1.6, s > 0 ? -1 : 1, { crouch: true }); }
  }
  rack(k, 20.5, 0, [0x3b4045, 0x4b5157]); post([20.5, 0, 2.6], [19.2, 0, 2.2]); post([20.5, 0, -2.6], [21.8, 0, -2.2]);
  for (const zz of [-15.6, -4.9, 4.9, 15.6]) for (const x of [17.6, 23.4]) { k.prop("hanging_industrial_lamp", x, EAVE + 0.4, zz, zz, 1.1); k.lamp([x, 3.1, zz], 0xfff0dc, 105, 14); }
  sculptor(k); office(k);
  seen(k, (g) => { shedWalls(g); for (const i of [0, 7]) frame(g, "z", SX0, (z(i) + z(i + 1)) / 2, 1.9, 1.2, 2.2, post0); frame(g, "x", SZ, 16.6, 1.5, 0, 2.4, post0, 0.13, false); });
  k.prop("portable_welding_cart", 25.7, 0, 2.6, -1.4); k.prop("tool_cart", 25.9, 0, 4.2, -1.5); k.prop("Barrel_01", 25.9, 0, -8.6, 0); k.prop("Barrel_01", 25.8, 0, -7.8, 1); k.prop("hand_truck", 25.8, 0, 14.4, -1.4); k.prop("tool_cart", 15.6, 0, -15.8, 0.2); k.prop("wooden_crate_02", 15.7, 0, -20.6, 0.4);
}
/** Frame saw: a rack of blades swung through a block by a flywheel. */
function saw(k: Kit, x: number, z: number, s: number) {
  const g = 0x4c7a6a, r = rig(k, x, 0, z, s > 0 ? 0 : Math.PI);
  for (const e of [-1, 1]) for (const d of [-1.55, 1.55]) { r.box("enamel", e * 1.55, 0, d, 0.36, 3.5, 0.36, { tint: g }); r.box("concrete", e * 1.55, 0, d, 0.7, 0.3, 0.7, { bevel: 0.04 }); }
  for (const d of [-1.55, 1.55]) r.box("enamel", 0, 3.3, d, 3.5, 0.34, 0.34, { tint: g }); for (const e of [-1, 1]) r.box("enamel", e * 1.55, 3.3, 0, 0.3, 0.3, 3.1, { tint: g });
  r.box("rubber", 0, 0, 0, 2.6, 0.12, 3.6, { tint: 0xa9b3b8, solid: false }); r.box("enamel", 0, 0.12, 0, 1.7, 0.3, 2.8, { tint: DARK });
  // the block, sawn halfway into slabs
  r.box("marble", 0, 0.42, 0, 1.7, 0.85, 2.6, { bevel: 0.02, tint: 0xf3f5f7 }); for (let i = 0; i < 11; i++) { const o = -0.775 + i * 0.155; r.box("marble", o, 1.27, 0, 0.12, 0.75, 2.6, { bevel: 0.006, tint: 0xffffff }); if (i) r.box("enamel", o - 0.078, 1.32, 0, 0.012, 0.16, 3.9, { solid: false, bevel: 0, tint: 0xd0d6da }); }
  for (const d of [-1.98, 1.98]) r.box("enamel", 0, 1.24, d, 2.2, 0.32, 0.16, { tint: YELLOW }); for (const e of [-1.02, 1.02]) r.box("enamel", e, 1.3, 0, 0.12, 0.2, 3.9, { tint: YELLOW });
  instead(k, () => { r.tube("enamel", [-1.95, 1.7, 0.4], [-2.12, 1.7, 0.4], 1.25, RUST, true, 26); r.tube("enamel", [-1.75, 1.7, 0.4], [-2.3, 1.7, 0.4], 0.17, DARK, false, 12); r.bar("enamel", [-2.2, 2.6, 0.4], [-1.2, 1.4, -1.9], 0.1, 0.14, 0xb9c0c4); }, (g) => placed(g, [x, 0, z], s > 0 ? 0 : Math.PI, () => drawFlywheel(g, [-2.035, 1.7, 0.4])));
  r.tube("enamel", [-1.4, 3.05, 0], [1.4, 3.05, 0], 0.05, 0x9fb0b6); for (let i = -4; i <= 4; i++) r.tube("enamel", [i * 0.3, 2.75, 0], [i * 0.3, 3.05, 0], 0.018, 0x9fb0b6, false, 6);
  guard(x, 0, z, 1.9, 1.9, s > 0 ? 1 : -1); guard(x, 0, z, 2.3, 1.9, s > 0 ? -1 : 1);
  dust(k, x, z + s * 2.9, 0, 1.6, 0.9, 0xdfe4e6);
}
/** Flat rail car with a block on it, waiting its turn. */
function trolley(k: Kit, x: number, z: number) {
  instead(k, () => { for (const e of [-0.6, 0.6]) for (const d of [-0.9, 0.9]) tube(k, "enamel", [x + e - 0.06, 0.24, z + d], [x + e + 0.06, 0.24, z + d], 0.2, 0x59605f, false, 14);
  k.box("enamel", x, 0.36, z, 1.9, 0.2, 2.9, { tint: YELLOW }); }, (g) => drawCar(g, luck([x, 0, z]), x, 0, z)); block(k, x, 0.56, z, 1.7, 1.45, 2.4, 0.03); guard(x, 0, z, 1, 1.5, x > 20 ? -1 : 1);
}
/** Finished slabs leaning on an A-frame, a different stone each. */
function rack(k: Kit, x: number, z: number, tints: number[]) {
  const L = 3.1; for (const d of [-1.2, 1.2]) { for (const e of [-1, 1]) girder(k, [x + e * 0.62, 0.1, z + d], [x, 2.0, z + d], 0.09, 0.09, DARK); k.box("enamel", x, 0.04, z + d, 1.55, 0.12, 0.14, { tint: DARK }); }
  for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { const h = k.rand(1.55, 1.85), l = L - k.rand(0, 0.5); k.box("marble", x + e * (0.33 + i * 0.062), 0.16, z + k.rand(-0.1, 0.1), 0.03, h, l, { roll: e * 0.2, tint: tints[i % tints.length], bevel: 0.004 }); }
  // the slabs lean in over the gap between them, so anyone who slid in under them couldn't stand up or get out again
  k.clip(x - 0.15, x + 0.15, 0, 1, z - 1.2, z + 1.2);
}
/** Someone here has been using the offcuts. */
function sculptor(k: Kit) {
  const x = 17.4, z = 18.6;
  stop(k, "marble", x, 0, z, 1.9, 0.75, 1.9, { tint: 0xffffff }); hewn(k, "marble", luck([x, 0, z]), x, 0, z, 1.9, 0.75, 1.9, { tint: 0xffffff, chip: 0.16, often: 1.6 }); chips(k, x, z, 0, 2.2, 2.2, 46, 0.18); dust(k, x, z, 0, 2.2, 1.9);
  // the duck, half out of its block
  instead(k, () => { k.dome("marble", x, 0.74, z, 0.8, 0.95, 0xffffff); k.dome("marble", x, 1.42, z - 0.32, 0.42, 1.2, 0xffffff); k.cyl("marble", x, 1.2, z - 0.32, 0.36, 0.42, 0.24, 20, { solid: false }); k.box("marble", x, 1.5, z - 0.8, 0.34, 0.11, 0.3, { bevel: 0.04, solid: false, tint: 0xf3f5f7 }); for (const e of [-1, 1]) k.box("granite", x + e * 0.27, 1.66, z - 0.6, 0.06, 0.07, 0.05, { solid: false, bevel: 0.02 }); k.box("marble", x, 1.05, z + 0.72, 0.5, 0.42, 0.3, { bevel: 0.08, solid: false, pitch: 0.5 }); }, (g) => marbleDuck(g, [x, 0.75, z]));
  for (const [a, b, h, id, sc, yaw] of [[15.6, 21.4, 1.05, "marble_bust_01", 1.5, 2.6], [19.6, 21.6, 0.95, "marble_bust_01", 1.3, 3.6], [15.5, 18.3, 0.8, "horse_statue_01", 5, 1.2]] as const) { const tint = k.pick(STONE); stop(k, "marble", a, 0, b, 0.62, h, 0.62, { tint }); hewn(k, "marble", luck([a, 0, b]), a, 0, b, 0.62, h, 0.62, { tint, bevel: 0.015, chip: 0.05 }); k.prop(id, a, h, b, yaw, sc); }
  k.prop("wooden_table_02", 20.3, 0, 19.6, 1.5); k.prop("Lantern_01", 20.35, 0.8, 19.2, 0, 1.2); k.lamp([18.2, 2.4, 19.4], 0xffd6a2, 9, 7);
  post([x + 0.2, 0, z + 1.9], [x - 1.7, 0, z + 1.4]);
}
function office(k: Kit) {
  const x0 = 21.6, x1 = 26.4, z0 = -22.9, z1 = -17.6, h = 2.75, o = { tint: 0xdfe6e4 };
  k.wall("panel", "z", x0, z0, z1, 0, h, 0.12, [{ at: -21.8, w: 1.3, h: 2.2 }, { at: -19.4, w: 2, h: 1.1, sill: 1.05 }], { tint: 0xffffff }); k.wall("enamel", "x", z1, x0, x1, 0, h, 0.12, [{ at: 24, w: 2.4, h: 1.1, sill: 1.05 }], o); k.slab("enamel", x0 - 0.12, x1, h, h + 0.12, z0, z1 + 0.12, o);
  k.box("enamel", x0, 1.02, -19.4, 0.2, 0.05, 2.1, { solid: false }); k.box("enamel", 24, 1.02, z1, 2.5, 0.05, 0.2, { solid: false });
  k.prop("metal_office_desk", 25, 0, -21.9, 0); k.prop("classic_laptop", 25, 0.79, -21.9, 0.3); k.prop("steel_frame_shelves_01", 26, 0, -19, Math.PI / 2); k.prop("plastic_monobloc_chair_01", 24.8, 0, -20.7, 2.8); k.box("lampCool", 24, h - 0.08, -20.2, 1.3, 0.05, 0.16, { solid: false }); k.lamp([24, 2.2, -20.2], 0xe4efff, 12, 7);
  seen(k, officeThings);
  post([23.2, 0, -20.4], [22.5, 0, -19.4]); post([25.4, 0, -19.4], [24, 0, -18.4]);
}

// ---------------------------------------------------------------- the yards

function yards(k: Kit) {
  for (const s of [1, -1]) {
    const X = (x: number) => flip(s, x), Z = (z: number) => s * z, [r0, r1] = span(X(0), X(6)), [a, b] = span(Z(33), Z(42)), [c, d] = span(Z(42), Z(END)), f = -s as 1 | -1, back = s as 1 | -1;
    // ground, with the haul road's cutting left out
    for (const [x0, x1] of [[FRONT, r0], [r1, 12]] as const) { rock(k, x0, x1, ROCK, -0.05, a, b); k.slab("rubble", x0 + 0.35, x1 - 0.35, -0.2, 0, ...span(Z(33.35), Z(42)), { bevel: 0, tint: 0xf4efe6 }); k.slab("marble", x0, x1, -0.2, 0.01, ...span(Z(33), Z(33.35)), { tint: 0xf3f5f7 }); cut(k, "x", Z(33), f, x0, x1, BENCH, 0); }
    for (const x of [r0, r1]) { const e = x === r0 ? -0.35 : 0; k.slab("marble", x + e, x + e + 0.35, -0.2, 0.01, a, b, { tint: 0xf3f5f7 }); }
    rock(k, BACK, 12, ROCK, -0.05, c, d); k.slab("rubble", CLIFF, 12, -0.2, 0, c, d, { bevel: 0, tint: 0xf4efe6 }); k.slab("rubble", 12, 27, -0.2, 0, ...span(Z(30.5), Z(END)), { bevel: 0, tint: 0xf4efe6 });
    // steps up from each side bench
    for (const x of [-16.2, 10.6]) steps(k, x, BENCH, Z(28.8), s > 0 ? "z+" : "z-", 2.5, 4.2, LIFT);
    // the wall nobody finished cutting: hides the spawn, and carries the lookout
    const [w0, w1] = span(X(-10), X(9)), [n0, n1] = span(Z(45.5), Z(48.6));
    rock(k, w0, w1, -0.1, LIFT - 0.05, n0, n1); flags(k, w0, w1, n0, n1, LIFT); cut(k, "x", Z(45.5), f, w0, w1, 0, LIFT, { deep: 0.16, raw: 0.3 }); cut(k, "x", Z(48.6), back, w0, w1, 0, LIFT, { deep: 0.08 }); cut(k, "z", w0, -1, n0, n1, 0, LIFT); cut(k, "z", w1, 1, n0, n1, 0, LIFT);
    const up = s > 0 ? "x+" : "x-"; steps(k, X(-6), 0, Z(49.65), up, 1.95, 4.2, LIFT); { const [q0, q1] = span(X(-1.8), X(0.4)), [e0, e1] = span(Z(48.6), Z(50.6)); rock(k, q0, q1, -0.1, LIFT - 0.05, e0, e1); flags(k, q0, q1, e0, e1, LIFT); cut(k, "x", Z(50.6), back, q0, q1, 0, LIFT, { deep: 0.05 }); cut(k, "z", X(0.4), s as 1 | -1, e0, e1, 0, LIFT, { deep: 0.05 }); }
    for (const [x, w, h] of [[-8.7, 2.2, 1.1], [-4.3, 2.6, 1.0], [0.4, 2.2, 1.15], [4.6, 2.8, 1.0], [8, 1.7, 1.1]] as const) { block(k, X(x), LIFT, Z(46.1), w, h, 0.95, k.rand(-0.05, 0.05)); if (x < 7) post([X(x), LIFT, Z(47.4)], [X(x + w / 2 + 0.75), LIFT, Z(46.6)], { marksman: x !== -4.3, crouch: x === 4.6 }); }
    // stock waiting for the shed, laid out in rows
    for (const [x, z, w, h, d, y] of [[14.6, 35.4, 2.6, 1.7, 1.6, 0.05], [20.2, 37.2, 1.7, 2.5, 2.7, 0], [25.2, 34.8, 1.6, 1.6, 2.6, 0.1], [12.2, 41.6, 1.7, 2.6, 2.8, 0.04], [17.1, 43.4, 2.9, 1.6, 1.5, -0.08], [23.2, 43.6, 2.7, 1.5, 1.6, 0.06]] as const) { block(k, x, 0, Z(z), w, h, d, y); guard(x, 0, Z(z), w / 2, d / 2, k.rand() < 0.5 ? 1 : -1, { crouch: h < 1.55 }); chips(k, x, Z(z), 0, w, d, 8, 0.2); }
    // two big ones side by side, so nobody shoots into the spawn along the shed
    for (const [x, w, y] of [[13.6, 5, 0.03], [19.6, 5.2, -0.04]] as const) { block(k, x, 0, Z(48.4), w, 2.9, 1.7, y); guard(x, 0, Z(48.4), w / 2, 0.85, x < 15 ? 1 : -1); chips(k, x, Z(48.4), 0, w * 0.6, 1.3, 7, 0.2); }
    block(k, 12.2, 2.6, Z(41.4), 1.5, 1.2, 2.1, 0.15); block(k, 20.2, 2.5, Z(37.4), 1.5, 1.1, 2.0, -0.1); block(k, 17, 1.6, Z(43.4), 1.9, 1.1, 1.3, 0.1);
    for (const [x, z, w, h, d, y] of [[-15.1, 37.4, 2.6, 2.4, 1.7, 0.06], [-15.4, 43.6, 2.6, 2.6, 1.8, -0.05], [-13, 47.8, 1.7, 1.6, 2.6, 0.1]] as const) { block(k, x, 0, Z(z), w, h, d, y); guard(x, 0, Z(z), w / 2, d / 2, s > 0 ? 1 : -1); }
    block(k, -25.6, 0, Z(46.2), 1.6, 1.6, 2.6, 0.1); guard(-25.6, 0, Z(46.2), 0.8, 1.3, 1);
    for (const [x, z, p, q] of [[-13.6, 40.4, 2.6, 2], [9, 38.6, 2, 3], [19, 40.4, 3.4, 1.6], [-23, 44, 2.8, 1.5], [15, 50, 3, 3], [-3, 53.4, 5, 1.8], [-12, 51.6, 2.6, 2.4]] as const) dust(k, x, Z(z), 0, p, q);
    for (const z of [35, 38.4]) for (const x of [-1.15, 7.1]) { block(k, X(x), 0, Z(z), 1, 0.95, 2.3, 0.04); post([X(x + (x < 0 ? -1.2 : 1.2)), 0, Z(z + 0.6)], [X(x), 0, Z(z + 1.85)], { crouch: true }); }
    for (const x of [-24, -9, 8, 21]) chips(k, x, Z(END - 0.6), 0, 3, 0.6, 14);
    k.prop("concrete_road_barrier", X(11.4), 0, Z(50.8), 0.2); k.prop("covered_car", 24.4, 0, Z(52.4), s > 0 ? 0.2 : 2.9); k.prop("Barrel_01", 25.9, 0, Z(49), 0); k.prop("Barrel_01", 26, 0, Z(48.2), 1);
  }
  loader(k, -7.4, 0, 39.2, 2.75); guard(-7.4, 0, 39.2, 1.5, 3.2, -1); truck(k, 0.6, 0, -39.6, 0.12); guard(0.6, 0, -39.6, 1.4, 3.8, 1); derrick(k, 8.6, -40.2);
}
/** Wheel loader with forks, parked mid-job. */
function loader(k: Kit, x: number, y: number, z: number, yaw: number) {
  const r = rig(k, x, y, z, yaw), Y = { tint: YELLOW };
  instead(k, () => {
    for (const e of [-1, 1]) for (const d of [-1.55, 1.45]) { r.tube("rubber", [e * 0.78, 0.82, d], [e * 1.38, 0.82, d], 0.82, 0x6a6a6a, true, 22); r.tube("enamel", [e * 1.36, 0.82, d], [e * 1.4, 0.82, d], 0.42, YELLOW, false, 16); r.tube("enamel", [e * 1.39, 0.82, d], [e * 1.45, 0.82, d], 0.14, DARK, false, 10); }
    r.box("enamel", 0, 0.75, -1.9, 1.5, 1.25, 2.5, { ...Y, bevel: 0.09 }); r.box("enamel", 0, 1.98, -2.1, 1.2, 0.16, 1.7, { ...Y, bevel: 0.05 }); for (let i = 0; i < 5; i++) r.box("enamel", 0, 1.0 + i * 0.16, -3.16, 1.1, 0.07, 0.03, { tint: DARK, solid: false }); r.box("enamel", 0, 0.62, -3.05, 1.9, 0.42, 0.3, { tint: DARK });
    r.box("enamel", 0, 0.7, 0.6, 1.0, 0.75, 2.4, { ...Y, bevel: 0.05 }); r.tube("enamel", [0.45, 2.1, -2.3], [0.45, 2.75, -2.3], 0.06, DARK);
    // cab: posts, roof, dark glass
    r.box("enamel", 0, 1.45, -0.35, 1.45, 0.45, 1.35, Y); r.box("granite", 0, 1.9, -0.35, 1.34, 0.95, 1.24, { tint: 0x55606a, bevel: 0.03 }); for (const e of [-1, 1]) for (const d of [-1, 1]) r.box("enamel", e * 0.69, 1.9, -0.35 + d * 0.64, 0.09, 0.98, 0.09, { tint: DARK, solid: false }); r.box("enamel", 0, 2.86, -0.35, 1.6, 0.14, 1.55, { ...Y, bevel: 0.05 }); r.box("lampAmber", 0.5, 3.0, -0.7, 0.14, 0.13, 0.14, { solid: false });
    for (const e of [-1, 1]) { r.bar("enamel", [e * 0.52, 1.75, 0.7], [e * 0.52, 1.2, 2.6], 0.18, 0.36, YELLOW, true); r.bar("enamel", [e * 0.52, 1.2, 2.6], [e * 0.52, 0.55, 3.0], 0.16, 0.3, YELLOW); r.tube("enamel", [e * 0.3, 1.1, 1.2], [e * 0.45, 1.35, 2.3], 0.05, 0xd5dade); r.box("enamel", e * 0.45, 0.28, 3.75, 0.16, 0.09, 1.5, { tint: DARK, solid: false }); }
    r.box("enamel", 0, 0.3, 3.02, 1.9, 1.1, 0.14, { tint: DARK });
  }, (g) => drawLoader(g, [x, y, z], yaw));
  const at = r.at(0, 0.36, 3.95); block(k, ...at, 2.1, 1.05, 1.5, yaw, { bare: true });
}
/** Old flatbed with two blocks on. */
function truck(k: Kit, x: number, y: number, z: number, yaw: number) {
  const r = rig(k, x, y, z, yaw), c = 0x3f8088;
  instead(k, () => {
    for (const e of [-1, 1]) for (const d of [-2.7, -1.6, 2.7]) { r.tube("rubber", [e * 0.85, 0.52, d], [e * 1.2, 0.52, d], 0.52, 0x6a6a6a, true, 20); r.tube("enamel", [e * 1.18, 0.52, d], [e * 1.22, 0.52, d], 0.26, 0xb9b2a2, false, 14); }
    for (const e of [-0.45, 0.45]) r.box("enamel", e, 0.6, -0.4, 0.16, 0.3, 7, { tint: DARK }); r.box("enamel", 0, 0.92, -1.2, 2.5, 0.2, 5.4, { tint: DARK }); r.box("wood", 0, 1.12, -1.2, 2.44, 0.06, 5.34); for (const e of [-1, 1]) for (let i = 0; i < 6; i++) r.box("enamel", e * 1.26, 0.95, -3.6 + i, 0.05, 0.24, 0.1, { tint: 0xb9b2a2, solid: false });
    r.box("enamel", 0, 0.7, 2.7, 2.3, 1.0, 1.9, { tint: c, bevel: 0.1 }); r.box("granite", 0, 1.68, 2.62, 2.12, 0.78, 1.6, { tint: 0x55606a, bevel: 0.06 }); for (const e of [-1, 1]) { for (const d of [1.84, 3.38]) r.box("enamel", e * 1.05, 1.68, d, 0.09, 0.8, 0.1, { tint: c, solid: false }); r.box("lampWarm", e * 0.85, 0.95, 3.66, 0.3, 0.2, 0.04, { solid: false, tint: 0x555555 }); r.box("enamel", e * 1.28, 1.75, 3.3, 0.06, 0.4, 0.22, { tint: DARK, solid: false }); }
    r.box("enamel", 0, 2.44, 2.62, 2.24, 0.14, 1.78, { tint: c, bevel: 0.06 }); r.box("enamel", 0, 0.45, 3.72, 2.4, 0.28, 0.16, { tint: 0xb9b2a2 }); for (let i = 0; i < 4; i++) r.box("enamel", 0, 0.95 + i * 0.13, 3.66, 1.1, 0.05, 0.03, { tint: DARK, solid: false }); r.box("enamel", 0, 1.15, 1.6, 2.4, 1.1, 0.1, { tint: DARK });
  }, (g) => drawTruck(g, [x, y, z], yaw));
  block(k, ...r.at(0, 1.18, 0.2), 1.9, 1.35, 2.0, yaw + 0.03); block(k, ...r.at(0, 1.18, -2.5), 1.8, 1.15, 1.7, yaw - 0.05);
}
/** Guyed derrick: the thing you steer by. */
function derrick(k: Kit, x: number, z: number) {
  const H = 15, lattice = (a: V3, b: V3, w: number, n: number) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as V3, L = Math.hypot(...d), u: V3 = [d[2] / (Math.hypot(d[0], d[2]) || 1), 0, -d[0] / (Math.hypot(d[0], d[2]) || 1)], uu = Math.hypot(...u) < 0.1 ? ([1, 0, 0] as V3) : u, dn = d.map((q) => q / L) as V3, v: V3 = [dn[1] * uu[2] - dn[2] * uu[1], dn[2] * uu[0] - dn[0] * uu[2], dn[0] * uu[1] - dn[1] * uu[0]];
    const p = (t: number, i: number): V3 => { const g = w * (0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, Math.max(0, t)))), e = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i & 3]!; return [0, 1, 2].map((q) => a[q]! + d[q]! * t + uu[q]! * e[0]! * g + v[q]! * e[1]! * g) as V3; };
    for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) { tube(k, "enamel", p(j / n, i), p((j + 1) / n, i), 0.05, RUST, false, 6); tube(k, "enamel", p(j / n, i), p((j + 1) / n, i + 1), 0.026, RUST, false, 5); }
  };
  k.box("concrete", x, 0, z, 2.2, 0.5, 2.2, { bevel: 0.05 }); instead(k, () => { k.cyl("enamel", x, 0.5, z, 0.7, 0.6, 0.35, 20, { tint: DARK }); k.box("enamel", x, 0.8, z, 0.8, 2.2, 0.8, { tint: RUST, solid: true }); }, (g) => derrickFoot(g, x, z));
  lattice([x, 1, z], [x + 0.01, H, z], 0.42, 14); const tip: V3 = [x - 6.4, 10.6, z + 9.5]; lattice([x - 0.5, 1.6, z + 0.7], tip, 0.36, 12);
  k.cyl("enamel", x, H, z, 0.35, 0.35, 0.3, 14, { tint: DARK, solid: false }); for (const e of [-0.12, 0.12]) lead(k, [x + e, H + 0.1, z], [tip[0] + e, tip[1], tip[2]], 0.15, 0.016);
  for (const p of [[27.2, 8.9, -52], [27.2, 8.9, -26], [-8, 8.9, -END - 0.2], [18, 8.9, -END - 0.2]] as V3[]) lead(k, [x, H + 0.15, z], p, 0.35, 0.016);
  for (const e of [-0.1, 0.1]) lead(k, [tip[0] + e, tip[1] - 0.1, tip[2]], [tip[0] + e, 6.2, tip[2]], 0, 0.014); k.box("enamel", tip[0], 5.8, tip[2], 0.4, 0.5, 0.24, { tint: YELLOW, solid: false }); tube(k, "enamel", [tip[0], 5.35, tip[2]], [tip[0], 5.85, tip[2]], 0.05, DARK);
  guard(x, 0, z, 1.1, 1.1, 1);
}

// ---------------------------------------------------------------- everything past the edge

function beyond(k: Kit) {
  const far = { far: true, row: LIFT, wide: 1.7, deep: 0.35, raw: 0.3 };
  // east and the two ends climb away in benches
  rock(k, 27, 46, -0.05, 8.85, -END, END); cut(k, "z", 27, -1, -END, END, 0, 8.85, { row: LIFT, wide: 1.3, deep: 0.2, raw: 0.2 });
  rock(k, 32, 60, 8.85, 13.3, -63, 63, false); cut(k, "z", 32, -1, -60, 60, 8.85, 13.3, far); rock(k, 38.5, 70, 13.3, 18, -70, 70, false); cut(k, "z", 38.5, -1, -66, 66, 13.3, 18, far);
  for (const s of [1, -1]) {
    const o = -s as 1 | -1, tier = (z: number, y0: number, y1: number, solid: boolean) => rock(k, -60, 72, y0, y1, ...span(s * z, s * 86), solid);
    tier(END, ROCK, 8.85, true); cut(k, "x", s * END, o, CLIFF, 27, 0, 8.85, { row: LIFT, wide: 1.3, deep: 0.2, raw: 0.2 });
    tier(63, 8.85, 14.75, false); cut(k, "x", s * 63, o, -46, 40, 8.85, 14.75, far); tier(70, 14.75, 22, false); cut(k, "x", s * 70, o, -46, 46, 14.75, 22, far);
  }
  rock(k, -64, -33, 14.75, 22.1, -72, 72, false); cut(k, "z", -33, 1, -71, 71, 14.75, 22.1, far); rock(k, -74, -40, 22.1, 28, -78, 78, false); cut(k, "z", -40, 1, -77, 77, 22.1, 28, far);
  // loose blocks and cypresses along the skyline
  const ledge = (x: number, y: number, z: number) => { k.rand() < 0.55 ? k.box(k.rand() < 0.4 ? "marbleRaw" : "marble", x, y - 0.05, z, k.rand(1.6, 3.6), k.rand(1.1, 2.8), k.rand(1.6, 3.6), { yaw: k.rand(-0.2, 0.2), solid: false, tint: k.pick(STONE), bevel: 0.07 }) : cypress(k, x, y - 0.2, z, k.rand(4.5, 8.5)); };
  for (let z = -54; z <= 54; z += k.rand(5, 10)) { ledge(29.6, 8.85, z); ledge(35 + k.rand(-1, 1.5), 13.3, z + 3); ledge(41 + k.rand(0, 3), 18, z); ledge(-30 + k.rand(-0.6, 0.6), 14.75, z); ledge(-36.6, 22.1, z * 0.95); ledge(-43, 28, z * 0.8); }
  for (const s of [1, -1]) for (let x = -24; x <= 26; x += k.rand(5, 10)) { ledge(x, 8.85, s * 60.6); ledge(x + 3, 14.75, s * 66.4); ledge(x, 22, s * 74); }
  peaks(k);
}
/** A dark flame of a tree, drawn as one lumpy skin with a few sprays standing off it. What the bake and the dice know is the core and 24 spindles it used to be made of. */
function cypress(k: Kit, x: number, y: number, z: number, h: number) {
  const greens = [0x2c4326, 0x3a5530, 0x243a24, 0x456238], fat = h * k.rand(0.075, 0.1);
  instead(k, () => {
    k.cyl("wood", x, y - 0.3, z, 0.13, 0.1, h * 0.16 + 0.3, 6, { solid: false });
    k.cyl("rubble", x, y + h * 0.07, z, fat * 0.7, fat * 0.8, h * 0.4, 7, { solid: false, tint: greens[2], caps: false }); k.cyl("rubble", x, y + h * 0.47, z, fat * 0.8, 0.02, h * 0.5, 7, { solid: false, tint: greens[2], caps: false });
    for (let i = 0; i < 24; i++) {
      const t = i / 24, a = i * 2.4 + k.rand(-0.4, 0.4), w = fat * Math.sin(Math.PI * Math.min(1, 0.2 + t * 0.85)) ** 0.7, q = w * 0.62, y0 = y + h * (0.05 + t * 0.68), l = h * k.rand(0.24, 0.36);
      stopFlat(k, "rubble", spindle([x + Math.cos(a) * q, y0, z + Math.sin(a) * q], [x + Math.cos(a) * q * 0.75, y0 + l, z + Math.sin(a) * q * 0.75], w * k.rand(0.36, 0.52)), k.pick(greens), false);
    }
  }, (g) => {
    const l = luck([x, y, z], 7), s = l(0, 50), lean = l(-0.03, 0.03), leaf = [rgb(0x31482a), rgb(0x3d5a32), rgb(0x54733e)], line: [number, number][] = [[0.4, 0.05], [0.86, 0.13], [1.08, 0.26], [1.12, 0.4], [0.98, 0.55], [0.76, 0.69], [0.5, 0.82], [0.25, 0.92], [0, 1.02]];
    lathe(g, "wood", [x, y - 0.3, z], [[0.13, 0], [0.1, h * 0.1 + 0.3]], { seg: 5 });
    // clumps wind up round it, light where they stick out and dark in between
    const clump = (u: number, j: number) => 0.5 + 0.5 * Math.sin(u * Math.PI * 2 * 3 + j * 2.1 + s) * Math.cos(u * Math.PI * 2 * 2 - j * 1.7 + s * 2);
    lathe(g, "rubble", [x, y, z], line.map(([r, t]) => [r * fat, t * h]), { seg: 10, yaw: s, roll: lean, dent: (u, j) => 0.68 + 0.4 * clump(u, j) + (hash(Math.round(u * 10) + s, j) - 0.5) * 0.5, tint: (u, j) => { const c = clump(u, j), a = leaf[c > 0.55 ? 1 : 0]!, b = leaf[c > 0.8 ? 2 : 1]!, m = Math.min(1, Math.max(0, c * (0.7 + j * 0.05) + (hash(Math.round(u * 10) + s, j) - 0.5) * 0.9)); const f = (1 - m) * 0.35, g = m * 1.15; return [a[0] * f + b[0] * g, a[1] * f + b[1] * g, a[2] * f + b[2] * g]; } });
    for (let i = 0; i < 4; i++) { const a = i * 2.4 + s, t = 0.1 + i * 0.17 + l(-0.03, 0.03), q = fat * Math.sin(Math.PI * Math.min(1, 0.25 + t * 0.85)) * 0.8, long = h * l(0.16, 0.26); lathe(g, "rubble", [x + Math.cos(a) * q, y + h * t, z + Math.sin(a) * q], [[0, 0], [fat * l(0.26, 0.42), long * 0.36], [0, long]], { seg: 5, yaw: a, tint: l.pick(greens) }); }
  });
}
/** Spindle: thickest a third of the way up, pointed at both ends. */
function spindle(a: V3, b: V3, r: number): V3[][] {
  const n = 5, m = a.map((v, i) => v + (b[i]! - v) * 0.36) as V3, ring = Array.from({ length: n }, (_, i): V3 => { const g = (i / n) * Math.PI * 2 + a[1]; return [m[0] + Math.cos(g) * r, m[1], m[2] - Math.sin(g) * r]; });
  return ring.flatMap((p, i) => { const q = ring[(i + 1) % n]!; return [[p, q, b], [q, p, a]]; });
}
/** The range behind: ridges that fork on the way down, with the same white scars higher up. */
function peaks(k: Kit) {
  const n = 210, m = 8, wave = (a: number, f: number, o: number) => 1 - Math.abs(Math.sin(a * f + o));
  const top = (a: number) => 44 + 52 * wave(a, 2.5, 0.7) ** 1.6 + 18 * wave(a, 6, 2.1) + 8 * wave(a, 14.5, 0.3);
  const grid = Array.from({ length: m + 1 }, (_, r) => Array.from({ length: n }, (_, i): V3 => {
    const t = r / m, a = (i / n) * Math.PI * 2, spur = wave(a + t * 0.05, 19, 1.3) * 0.6 + wave(a - t * 0.09, 37, 0.4) * 0.4, q = 92 + 110 * t + k.rand(-2.5, 2.5);
    const h = top(a) * (t ** 1.25 * 0.8 + 0.42 * spur * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 0.8 * (1 - t * 0.35)) + k.rand(-1.3, 1.3) * t;
    return [Math.cos(a) * q, r ? 7 + h : -8, -Math.sin(a) * q];
  }));
  for (let r = 0; r < m; r++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = grid[r]![i]!, b = grid[r]![j]!, c = grid[r + 1]![j]!, d = grid[r + 1]![i]!, scar = r > 1 && Math.sin(i * 0.41) + Math.sin(i * 0.17 + r) * 0.7 > 1.05, tint = scar ? 0xeef2f7 : [0x6d776b, 0x747f74, 0x7f8984, 0x8d959b, 0x9ca4ad, 0xa8afb8, 0xb3bac2, 0xb9c0c8][r]!;
    flat(k, "marbleRaw", [a, d, b], tint, false); flat(k, "marbleRaw", [b, d, c], tint, false);
  }
}

function build(k: Kit) {
  posts.length = 0; drift = 0;
  pit(k); west(k); crane(k); east(k); yards(k); beyond(k);
  k.clip(-34, 28, 14.8, 17, -60, 60); k.clip(-34, -26.95, 13.9, 17, -60, 60); k.clip(26.95, 35, 8.86, 17, -64, 64); k.clip(26.62, 27.1, 0, 8.9, -23.2, 23.2); for (const s of [1, -1]) k.clip(-34, 35, 8.86, 17, ...span(s * (END - 0.05), s * 64));
  // enamel is done in the scan of concrete, pits and all. Painted steel isn't pitted, and what's left of the rubber can share a draw with the tyres
  merge(k, "enamel", "paint"); merge(k, "rubber", "tyre"); merge(k, "panel", "paint");
}

const quarry: MapPlan = {
  id: "quarry",
  sound: { music: "quarry", bed: "quarry" },
  bounds: { min: [-33.5, -7.6, -56], max: [27.5, 9.2, 56] },
  sky: { hdr: "kloofendal_48d_partly_cloudy_puresky", sunAzimuth: 1.25, sunColor: [12, 11, 9.4], skyScale: 1.2 },
  look: { exposure: 0.6, fogDensity: 0.0035, fogHeight: 7, fogTint: [0.9, 0.97, 1.08], shafts: 0.8, lift: [0, 0.004, 0.012], gain: [1.0, 1.0, 1.0], saturation: 1.1, bloom: 0.06 },
  uniform: { enemy: 0x1d2129, friend: 0x6f8894 },
  lanes: [
    [[3, 0, 43.6], [3, -2.2, 36], [0, PIT, 20], [-4.6, PIT, 14.5], [-9.9, PIT, 0], [-0.9, PIT, -14.5], [-5.5, PIT, -20], [-8.5, -2.2, -36], [-8.5, 0, -43.6]],
    [[-22.5, 0, 44], [-22.5, BENCH, 32], [-29.6, BENCH, 14], [-29.6, BENCH, -14], [-22.5, BENCH, -32], [-22.5, 0, -44]],
    [[-19, 0, 51], [-20.4, RIM, 38], [-20.2, RIM, 16], [-20, RIM, 0], [-20.2, RIM, -16], [-20.4, RIM, -38], [-19, 0, -51]],
    [[23, 0, 40], [20.4, 0, 20], [20.2, 0, 7], [20.2, 0, -7], [19.6, 0, -20], [22.6, 0, -40]],
    [[10.6, 0, 34.5], [8.8, BENCH, 24], [8.6, BENCH, 5], [8.6, BENCH, -5], [8.8, BENCH, -24], [10.6, 0, -34.5]],
  ],
  spawns: [
    [[-10.5, 0, 53], [-7, 0, 53.4], [-1, 0, 54.2], [5, 0, 53], [12.6, 0, 53.6], [19, 0, 52.2]],
    [[-14, 0, -53], [-8, 0, -53.4], [-3, 0, -54.2], [2, 0, -53], [12.6, 0, -53.6], [19, 0, -52.2]],
  ],
  posts,
  menu: { pos: [2.2, 4.7, 44.6], look: [-4, -0.4, 0] },
  // a generator in the pit and one on the bench, wind across the west rim, the crane groaning in it
  ambience: [
    { cue: "generator", at: [4.9, PIT + 0.6, 9.3], radius: 20, gain: 0.9 },
    { cue: "generator", at: [-31.8, BENCH + 0.6, 9.5], radius: 16, gain: 0.7 },
    { cue: "wind", at: [-20, RIM + 3, 0], radius: 30, gain: 0.8 },
    { cue: "creak", at: [13, 8, 0], radius: 22, gain: 0.5 },
  ],
  build,
};
export default quarry;
