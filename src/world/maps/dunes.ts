import { instead } from "../parts/hand";
import type { Kit, MapPlan, Post } from "../kit";
import { block8, flat, rig, tube, unseen } from "../shapes";
import { flight, railing } from "../steelwork";
import type { SurfaceId } from "../surfaces";

type V2 = [number, number];
type V3 = [number, number, number];
type Side = 1 | -1;

/** The ground is mirrored about z = 0, so both teams climb the same dunes. What stands on it isn't. */
const EDGE = 104, END = 153;
/** How high the town lies, and how far the bunker's mound stands above that. */
const TOWN = 0.12, KNOLL = 1.5;
const TEAL = 0x3a7f84, CREAM = 0xd8d2c2, BURNT = 0x5b4a3e, OLIVE = 0x6f7052, RUST = 0x9a5a3a, TIN = 0x9b9a92;

const posts: Post[] = [], lanes: V3[][] = [], spawns: [V3[], V3[]] = [[], []];

// ---------------------------------------------------------------- the lie of the land

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const hash = (i: number, j: number) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };

const wadiX = (z: number) => -66 + 8 * Math.sin(z / 27 + 0.4), roadX = (z: number) => 27 + 6 * Math.sin(z / 41 - 0.5), pipeX = (z: number) => 58 + 2.5 * Math.sin(z / 31);
const roadY = (z: number) => 0.09 + Math.max(0, Math.abs(z) - 146) * 0.1;
const wadiDepth = (z: number) => 3.3 * smooth(108, 88, Math.abs(z));
/** The big dune in front of each camp: where its crest runs, and how high. The road and the wadi go through it. */
const ridge = (x: number) => 111 + 4 * Math.sin(x / 19 + 0.6) + 2.2 * Math.sin(x / 8.3);
const gap = (x: number, c: number, w: number) => smooth(w * 0.55, w * 1.9, Math.abs(x - c));
/** Dunes in the open: middle of the crest, half its length, height. */
const DUNES = [[-35, 66, 25, 4.6], [47, 82, 22, 4.8], [-92, 48, 17, 5], [84, 62, 19, 4.4], [5, 88, 15, 3.4], [-90, 12, 13, 3.6], [82, 12, 12, 2.6]] as const;
/** Ground levelled to stand something on: x, z, radius, how far it takes to fade out, height. Mirrored. */
const PADS = [[-40, 0, 17, 12, 0.3], [1, 61, 13, 9, 0.3], [84, 31, 10, 7, 0.4]] as const;

/** The ditch, as x, z and height of its floor along the middle: the long one, then the ramps out of it. DW is half its width. */
const DEEP = TOWN - 2.35, DW = 1.75, DITCH: V3[][] = [
  [[4.5, 48, TOWN], [1, 39, DEEP], [-5, 30, DEEP], [-8, 19, DEEP], [-8.5, 7, DEEP], [-6.5, -5, DEEP], [-1, -16, DEEP], [6, -25, DEEP], [11, -33, DEEP], [15.5, -42, TOWN]],
  [[-8.3, 13, DEEP], [-10.4, 13.3, DEEP], [-18.9, 14.6, TOWN]], [[-6.7, 24, DEEP], [-4.6, 23.8, DEEP], [3.8, 23, TOWN]], [[-3.6, -11, DEEP], [-1.6, -10.3, DEEP], [6.6, -7.5, TOWN]], [[1, -18.6, DEEP], [-1.1, -19, DEEP], [-9.4, -20.6, TOWN]],
];
/** How far a point is from the middle of the ditch, and the floor there. */
function ditch(x: number, z: number, ways = DITCH) {
  let d = 99, y = TOWN; for (const way of ways) for (let i = 0; i < way.length - 1; i++) { const [ax, az, ay] = way[i]!, [bx, bz, by] = way[i + 1]!, L = (bx - ax) ** 2 + (bz - az) ** 2, t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L), q = Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t), h = mix(ay, by, t), past = (t <= 0 && i === 0 || t >= 1 && i === way.length - 2) && Math.abs(h - TOWN) < 0.01, e = past ? q + DW : q; if (e < d) d = e; if (e < DW) y = Math.min(y, h); }
  return { d, y };
}
const ditchTo = (x: number, z: number, ways = DITCH) => ditch(x, z, ways).d;
/** 1 in town, falling to 0 outside it. */
const inTown = (x: number, z: number) => 1 - smooth(0, 14, Math.hypot(Math.max(Math.abs(x - 11) - 36, 0), Math.max(Math.abs(z) - 55, 0)));
/** 1 under a house and right next to it. */
const under = (x: number, z: number) => HOUSES.some((h) => { const c = Math.cos(h.yaw), s = Math.sin(h.yaw), u = x - h.x, v = z - h.z; return Math.abs(c * u - s * v) < h.w / 2 + 3 && Math.abs(s * u + c * v) < h.d / 2 + 2; });
const knoll = (x: number, z: number) => { const k = KNOLL * (1 - smooth(5.6, 11, Math.hypot(x - 4, z - 3))); return k > 0 ? k * smooth(3.5, 7, ditchTo(x, z)) : 0; };

/** Wind carries sand up the long side and drops it down the short one, which here always faces the middle of the map. */
const slope = (out: number, crest: number, H: number, back: number) => { const u = out - crest; return H <= 0 ? 0 : u > 0 ? H * Math.max(0, 1 - u / back) ** 1.4 : Math.max(0, H + u * 0.6); };
const over = (a: number, b: number) => { const k = 0.9, h = clamp(0.5 + (a - b) / (2 * k)); return mix(b, a, h) + k * h * (1 - h); };
/** Sand past the edge of the fight: rank after rank of it, taller the farther you look. */
function erg(x: number, z: number) {
  const far = Math.max(Math.abs(x) - 104, Math.abs(z) - 156, 0), w = noise(x / 70 + 3, z / 70) * 1.5 + noise(x / 26, z / 26 + 5) * 0.22, t = (x * 0.55 + z * 0.35) / 92 + w, f = t - Math.floor(t), h = f < 0.72 ? (f / 0.72) ** 1.5 : 1 - (f - 0.72) / 0.28;
  return smooth(0, 150, far) * (5 + 22 * h * (0.45 + 0.8 * noise(x / 120 + 11, z / 120)));
}
function base(x: number, z: number) {
  const a = Math.abs(z), w = Math.abs(x - wadiX(z));
  let y = (noise(x / 33, z / 33) - 0.5) * 1.7 + (noise(x / 12 + 9, z / 12) - 0.5) * 0.5;
  y += 15 * smooth(98, 122, -x) + 7 * smooth(99, 122, x) + 11 * smooth(149, 170, a);
  return y - wadiDepth(z) * (1 - smooth(3.6, 11.5, w));
}
function sandHeight(x: number, z: number) {
  const a = Math.abs(z), r = Math.abs(x - roadX(z)); let y = base(x, z), d = slope(a, ridge(x), 9.4 * (0.84 + 0.16 * Math.sin(x / 27 + 2)) * gap(x, roadX(108), 8) * gap(x, wadiX(108), 8.5), 31);
  for (const [cx, cz, half, h] of DUNES) { const v = (x - cx) / half; if (Math.abs(v) < 1) d = over(d, slope(a, cz + v * v * half * 0.35 + 1.4 * Math.sin(x / 6 + cx), h * (1 - v * v) ** 0.8, h * 4.4)); }
  y += d * Math.max(smooth(6, 13, Math.abs(x - wadiX(z))), smooth(90, 98, a));
  const t = inTown(x, z); if (t > 0) { const near = 1 - smooth(4, 7, ditchTo(x, z)); y = mix(y, TOWN + knoll(x, z) + (under(x, z) ? -0.12 : mix((noise(x / 7, z / 7) - 0.56) * 0.62, 0.02, near)), t); }
  y = mix(y, -0.07 + (noise(x / 5, z / 9) - 0.5) * 0.5, 1 - smooth(3.6, t > 0.5 ? 6 : 11, r));
  for (const [px, pz, rad, fade, h] of PADS) { const t = 1 - smooth(rad, rad + fade, Math.hypot(x - px, a - pz)); if (t > 0) y = mix(y, h + (noise(x / 6, z / 6) - 0.5) * 0.16, t); }
  y += erg(x, z);
  // Support the thin asphalt all the way to its edges. Leave room for the
  // 2 m sand grid to straddle the shoulder without opening up a lip.
  return y + Math.max(0, roadY(z) - 0.035 - y) * (1 - smooth(5.6, 8.5, r));
}
/** Hard gravelly ground. It shows wherever the sand lies thin. */
const hardHeight = (x: number, z: number) => { let y = base(x, z) + (noise(x / 19 + 40, z / 19) - 0.5) * 1.1 - 0.05; const t = inTown(x, z); if (t > 0) y = mix(y, TOWN + knoll(x, z) - 0.07 + (noise(x / 9 + 3, z / 9) - 0.5) * 0.1 - 0.6 * (1 - smooth(5, 10, ditchTo(x, z))), t); for (const [px, pz, rad, fade, h] of PADS) y = mix(y, h - 0.12 + (noise(x / 9 + 3, z / 9) - 0.45) * 0.3, 1 - smooth(rad, rad + fade, Math.hypot(x - px, Math.abs(z) - pz))); return y; };
const bedHeight = (x: number, z: number) => { const d = wadiDepth(z); return (noise(x / 33, z / 33) - 0.5) * 1.7 - d + 0.12 + (noise(x / 7, z / 7) - 0.5) * 0.5 - (1 - d / 3.3) * 0.9; };

/** A height read off the same triangles that get drawn, so things sit on the ground and not near it. */
function sheet(x0: number, z0: number, step: number, nx: number, nz: number, f: (x: number, z: number) => number) {
  const memo = new Map<number, number>(), at = (i: number, j: number) => { const k = i * 4096 + j; let y = memo.get(k); if (y === undefined) memo.set(k, (y = f(x0 + i * step, z0 + j * step))); return y; };
  return { grid: { x0, z0, step, nx, nz }, height: (x: number, z: number) => {
    const u = (x - x0) / step, v = (z - z0) / step, i = Math.floor(u + 1e-9), j = Math.floor(v + 1e-9), p = u - i, q = v - j, a = at(i, j); if (Math.abs(p) < 1e-6 && Math.abs(q) < 1e-6) return a; const c = at(i + 1, j + 1);
    return q >= p ? a + (at(i, j + 1) - a) * q + (c - at(i, j + 1)) * p : a + (at(i + 1, j) - a) * p + (c - at(i + 1, j)) * q;
  } };
}
const FAR = 8, IN: [number, number] = [112, 160];
const outer = sheet(-352, -352, FAR, 88, 88, sandHeight);
/** Along the seam the fine grid borrows the coarse one's heights, or there would be cracks between them. */
const sand = sheet(-IN[0], -IN[1], 2, IN[0], IN[1], (x, z) => (Math.abs(x) >= IN[0] || Math.abs(z) >= IN[1] ? outer.height(x, z) : sandHeight(x, z)));
const hard = sheet(-IN[0], -IN[1], 4, IN[0] / 2, IN[1] / 2, hardHeight), bed = sheet(-88, -110, 2, 22, 110, bedHeight);
const cut = (x: number, z: number, half: number) => Math.abs(x) < 30 && Math.abs(z) < 60 && ditchTo(x, z) < DW + 0.3 + half * 1.415;
const ground = (x: number, z: number) => (Math.abs(x) < 24 && Math.abs(z) < 50 && ditchTo(x, z) < DW ? ditch(x, z).y : Math.max(sand.height(x, z), hard.height(x, z), Math.abs(x + 66) < 21 && Math.abs(z) < 109 ? bed.height(x, z) : -99, Math.abs(x - roadX(z)) < 3.1 ? roadY(z) : -99));
const on = (x: number, z: number, up = 0): V3 => [x, ground(x, z) + up, z];
/** Lowest ground under something, so no corner of it hangs in the air. */
const sit = (x: number, z: number, r: number) => Math.min(...[[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => ground(x + a! * r, z + b! * r)));

function land(k: Kit) {
  const pale: V3 = [1.04, 1.03, 1], deep: V3 = [0.86, 0.66, 0.5];
  // fresh sand on the slip faces is redder, crests are bleached
  const tint = (x: number, z: number, y: number, n: V3): V3 => { const t = clamp((0.985 - n[1]) * 5) * 0.75 + (noise(x / 21 + 2, z / 21) - 0.5) * 0.3 - clamp(y / 30) * 0.25, u = clamp(t); return [0, 1, 2].map((i) => mix(pale[i]!, deep[i]!, u)) as V3; };
  k.field("sand", sand.grid, sand.height, tint, { skip: (x, z) => cut(x + 1, z + 1, 1) });
  // round the ditch the same ground again in small squares, so the hole in it can follow the walls
  k.field("sand", { x0: -24, z0: -50, step: 0.5, nx: 96, nz: 204 }, sand.height, tint, { skip: (x, z) => !cut(Math.floor(x / 2) * 2 + 1, Math.floor(z / 2) * 2 + 1, 1) || cut(x + 0.25, z + 0.25, 0) });
  k.field("sand", outer.grid, outer.height, tint, { solid: false, skip: (x, z) => x >= -IN[0] && x < IN[0] && z >= -IN[1] && z < IN[1] });
  k.field("grit", hard.grid, hard.height, (x, z) => { const v = 0.82 + 0.3 * noise(x / 14, z / 14 + 8); return [v, v, v]; }, { skip: (x, z) => Math.abs(x) > 104 || Math.abs(z) > 156 || cut(x + 2, z + 2, 2) });
  k.field("cracked", bed.grid, bed.height, (x, z) => { const v = 0.85 + 0.3 * noise(x / 9, z / 9); return [v, v * 0.98, v * 0.95]; });
  for (let z = -170; z < 170; z += 4) {
    const a = roadX(z), b = roadX(z + 4);
    flat(k, "asphalt", [[a - 3.2, roadY(z), z], [b - 3.2, roadY(z + 4), z + 4], [b + 3.2, roadY(z + 4), z + 4], [a + 3.2, roadY(z), z]], 0xd9cbb8);
  }
  // the sand sea has no end you can see
  const ring = (r: number, y: number, i: number): V3 => { const a = (i / 48) * Math.PI * 2; return [Math.cos(a) * r, y, -Math.sin(a) * r]; };
  for (let i = 0; i < 48; i++) { flat(k, "sand", [ring(330, 2, i), ring(1400, 6, i), ring(330, 2, i + 1)], 0xffffff, false); flat(k, "sand", [ring(330, 2, i + 1), ring(1400, 6, i), ring(1400, 6, i + 1)], 0xffffff, false); }
}

// ---------------------------------------------------------------- places to fight from

/** Where cover already stands, so nothing gets built on top of it. */
const taken: [x: number, z: number, r: number][] = [];
const claim = (x: number, z: number, r: number) => { taken.push([x, z, r]); };
const free = (x: number, z: number, r: number) => taken.every(([a, b, c]) => Math.hypot(a - x, b - z) > c + r);
const post = (cover: V3, peek: V3, extra: Partial<Post> = {}) => posts.push({ cover, peek, team: peek[2] > 0 ? 0 : 1, ...extra });
/** Fight from behind something `hw` by `hd` (half sizes): hide on the side facing z `f`, lean out past `side`. */
function guard(x: number, z: number, hw: number, hd: number, f: Side, side: Side, extra: Partial<Post> = {}) {
  const cover = on(x, z + f * (hd + 1)), peek = on(x + side * (hw + 0.8), z + f * (hd + 0.7)); if (![cover, peek].some(([a, , b]) => steep(a, b, 1) > 0.7)) post(cover, peek, extra);
}
const steep = (x: number, z: number, d: number) => Math.hypot(ground(x + d, z) - ground(x - d, z), ground(x, z + d) - ground(x, z - d)) / (2 * d);
let turn = 0;
/** Cover in the open is good from either side. */
function both(x: number, z: number, hw: number, hd: number, extra: Partial<Post> = {}) { const s: Side = turn++ % 2 ? 1 : -1; guard(x, z, hw, hd, 1, s, extra); guard(x, z, hw, hd, -1, s === 1 ? -1 : 1, extra); claim(x, z, Math.max(hw, hd) + 1); }
/** Half sizes of a turned box. */
const spread = (hw: number, hd: number, yaw: number): [number, number] => { const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)); return [c * hw + s * hd, s * hw + c * hd]; };

// ---------------------------------------------------------------- stone, sandbags, mud brick

/** Wind-cut sandstone: a leaning block that splits along its beds, broad where it goes into the sand and worn round on top. */
function rock(k: Kit, x: number, z: number, r: number, h: number, o: { long?: number; yaw?: number; tone?: number } = {}) {
  const seg = Math.max(14, Math.round(r * 11)), beds = Math.max(1, Math.round(h / 1.05)), seed = k.rand(0, 99), y0 = sit(x, z, r * 0.8) - 0.5, H = h + 0.5, c = Math.cos(o.yaw ?? 0), s = Math.sin(o.yaw ?? 0), tone = o.tone ?? k.pick([0xffffff, 0xf3ebe2, 0xffefe0, 0xe8ddd2]), lean = k.rand(-0.22, 0.22) * h, slant = k.rand(-0.2, 0.2);
  // an angular outline that every bed shares, so it splits into faces and not into a ball
  const corners = Array.from({ length: 6 }, (_, i) => ({ a: (i / 6) * 6.28 + k.rand(-0.4, 0.4), d: k.rand(0.62, 1.05) })), plan = (a: number) => Math.min(1.3, ...corners.map((q) => { const t = Math.cos(a - q.a); return t > 0.12 ? q.d / t : 9; }));
  const rows: [y: number, q: number][] = [[0, 1.16], [0.1, 1.04]], shape = (t: number) => 1.02 - 0.2 * t - 0.3 * smooth(0.72, 1.02, t); let t0 = 0.1;
  for (let i = 0; i < beds; i++) { const t1 = i === beds - 1 ? 0.95 : 0.1 + (0.85 * (i + 1 + k.rand(-0.25, 0.25))) / beds, proud = k.rand(0.97, 1.05), n = Math.max(2, Math.round(((t1 - t0) * H) / 0.45)); for (let j = 0; j <= n; j++) { const t = mix(t0 + 0.012, t1 - 0.012, j / n); rows.push([t, shape(t) * (j && j < n ? proud : proud - 0.045)]); } t0 = t1; }
  rows.push([1, 0.42]);
  const at = (i: number, j: number): V3 => { const [t, q] = rows[j]!, a = ((i % seg) / seg) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), bulk = 0.8 + 0.42 * noise(ca * 1.5 + seed, sa * 1.5 + t * H * 0.45), chip = 0.95 + 0.11 * noise(ca * 5 + seed, sa * 5 + t * H * 1.7), d = r * plan(a) * q * bulk * chip, u = ca * d * (o.long ?? 1), v = -sa * d; return [x + c * u + s * v + lean * t * 0.4, y0 + H * t * (1 + (slant * u) / (r + H)) + (noise(ca * 2 + seed, sa * 2 + 9) - 0.5) * 0.3 * t, z - s * u + c * v]; };
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < seg; i++) { const e = at(i, j), f = at(i + 1, j), g = at(i + 1, j + 1), w = at(i, j + 1); flat(k, "cliff", [e, f, g], tone); flat(k, "cliff", [e, g, w], tone); }
  const top = rows.length - 1, mid: V3 = [x + lean * 0.4, y0 + H * 1.03, z]; for (let i = 0; i < seg; i++) flat(k, "cliff", [mid, at(i, top), at(i + 1, top)], tone);
}
/** Tableland on the skyline: a sheer cap over a skirt of its own rubble. */
function mesa(k: Kit, x: number, z: number, r: number, h: number, seed: number) {
  const seg = 72, prof: [number, number][] = [[0, 1.75], [0.12, 1.5], [0.28, 1.22], [0.42, 1.06], [0.45, 1], [0.6, 0.985], [0.62, 0.965], [0.78, 0.95], [0.8, 0.93], [0.985, 0.915], [1, 0.88]];
  const at = (i: number, j: number): V3 => { const [t, q] = prof[j]!, a = ((i % seg) / seg) * Math.PI * 2, wide = 0.72 + 0.56 * noise(Math.cos(a) * 1.4 + seed, Math.sin(a) * 1.4), flute = (noise(Math.cos(a) * 9 + seed, Math.sin(a) * 9) - 0.5) * (t < 0.44 ? 0.24 * t : 0.13), d = r * (q * wide + flute); return [x + Math.cos(a) * d * 1.25, -4 + h * t * (t > 0.9 ? 0.97 + 0.05 * noise(Math.cos(a) * 3 + seed, Math.sin(a) * 3) : 1), z - Math.sin(a) * d]; };
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < seg; i++) { const tint = j < 3 ? 0xffffff : j % 2 ? 0xf2e2d6 : 0xd8c0b0; flat(k, "butte", [at(i, j), at(i + 1, j), at(i + 1, j + 1)], tint, false); flat(k, "butte", [at(i, j), at(i + 1, j + 1), at(i, j + 1)], tint, false); }
  for (let i = 0; i < seg; i++) flat(k, "butte", [[x, h - 4, z], at(i, prof.length - 1), at(i + 1, prof.length - 1)], 0xffffff, false);
}
/** An outcrop with a couple of pieces that came off it. */
function crag(k: Kit, x: number, z: number, r: number, h: number) {
  rock(k, x, z, r, h, { long: k.rand(1, 1.35), yaw: k.rand(-0.35, 0.35) }); both(x, z, r * 1.3, r * 1.02);
  for (let i = 0; i < 2; i++) { const a = k.rand(0, 6.28), q = r * k.rand(1.5, 1.9); if (Math.abs(Math.sin(a)) < 0.6) rock(k, x + Math.cos(a) * q * 1.1, z + Math.sin(a) * q, k.rand(0.3, 0.55), k.rand(0.3, 0.6)); }
}
/** Sandbags laid like bricks. */
function bags(k: Kit, x: number, z: number, w: number, h: number, yaw = 0) {
  const y = ground(x, z) - 0.12, rows = Math.max(2, Math.round((h + 0.15) / 0.19)), r = rig(k, x, y, z, yaw);
  for (let j = 0; j < rows; j++) { const n = Math.max(1, Math.round((w - j * 0.12) / 0.56)), l = (w - j * 0.12) / n; for (let i = 0; i <= n; i++) { const u = -w / 2 + j * 0.06 + (i + (j % 2) * 0.5) * l; if (u > w / 2 - j * 0.06 + 0.05) continue; const e = r.at(u, 0, 0), p = r.at(u - 0.3, 0, 0), q = r.at(u + 0.3, 0, 0), dy = Math.min(ground(p[0], p[2]), ground(e[0], e[2]), ground(q[0], q[2])) - 0.1; k.sack("plaster", e[0] + k.rand(-0.02, 0.02), dy + j * 0.19, e[2] + k.rand(-0.03, 0.03), l * 1.2, 0.29, 0.5, yaw + k.rand(-0.09, 0.09), k.pick([0xb7a279, 0xa8946c, 0xc2ae86, 0x9c8a66])); } }
  // you only ever meet one smooth wall
  const drawn = k.batches; k.batches = new Map(); for (let u = -w / 2; u < w / 2 - 0.1; u += 1) { const l = Math.min(1, w / 2 - u), e = r.at(u + l / 2, 0, 0); r.box("grit", u + l / 2, ground(e[0], e[2]) - 0.3 - y, 0, l, h + 0.3, 0.42, { bevel: 0 }); } k.batches = drawn;
}
/** Mud brick wall between two points that has been falling down for a century. */
function ruin(k: Kit, x0: number, z0: number, x1: number, z1: number, h: number, doors: number[] = [], decay = 0.5) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(L / 0.5)), l = L / n; let hh = h * k.rand(0.6, 1);
  const top = Array.from({ length: n + 1 }, () => (hh = clamp(hh + k.rand(-1, 1) * decay * h * 0.36, h * (1 - decay * 0.75), h))), ux = (x1 - x0) / L, uz = (z1 - z0) / L;
  // every other stretch breaks off short, so the top is a run of slopes and drops and not a battlement
  for (let i = 0; i < n; i++) {
    const m = (i + 0.5) * l; if (doors.some((d) => Math.abs(d - m) < 1.15)) continue;
    const e = (t: number, side: number, y: number): V3 => [x0 + ux * t - uz * side, y, z0 + uz * t + ux * side], g = sit(x0 + ux * m, z0 + uz * m, 0.4), a = i * l, b = a + l, p = g + top[i]! + k.rand(-0.05, 0.05), q = g + top[i + 1]! - (hash(i + x0, z0) < 0.25 ? 0.3 : 0), w = 0.24;
    block8(k, "mud", [e(a, w, g - 0.4), e(a, -w, g - 0.4), e(b, -w, g - 0.4), e(b, w, g - 0.4), e(a, w * 0.8, p), e(a, -w * 0.8, p), e(b, -w * 0.8, q), e(b, w * 0.8, q)], 0xf6eee6);
  }
}
const barrels = (k: Kit, x: number, z: number, n: number) => { for (let i = 0; i < n; i++) { const a = i * 2.2 + x, q = i ? 0.68 : 0; k.prop("Barrel_01", ...on(x + Math.cos(a) * q, z + Math.sin(a) * q), a); } };
const crates = (k: Kit, x: number, z: number, yaw = 0) => { const r = rig(k, x, ground(x, z), z, yaw); for (const [u, y, d] of [[-0.95, 0, 0], [0.95, 0, 0.1], [-0.1, 0.62, 0]] as const) { r.box("wood", u, y, d, 1.8, 0.6, 0.98, { bevel: 0.02, tint: 0xa9a884 }); for (const e of [-0.6, 0.6]) r.box("wood", u + e, y + 0.02, d, 0.1, 0.56, 1.02, { solid: false, bevel: 0.01, tint: 0x8d8c6c }); } };

// ---------------------------------------------------------------- the town

const WASH = [0xfaf0e2, 0xf0e2cc, 0xffeedb, 0xe9dcc8], MAROON = 0x8a4038, GREEN = 0x5a705c;
interface Hole { /** metres from the start of the wall to the middle of it */ at: number; w: number; h: number; sill: number }
/** Wall between two points of a rig, with holes in it. */
function panel(r: ReturnType<typeof rig>, s: SurfaceId, x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, holes: Hole[], tint: number, thick = 0.36) {
  const L = Math.hypot(x1 - x0, z1 - z0), along = Math.abs(x1 - x0) > Math.abs(z1 - z0), put = (a: number, b: number, lo: number, hi: number) => { if (b - a < 0.02 || hi - lo < 0.02) return; const m = (a + b) / 2 / L; r.box(s, x0 + (x1 - x0) * m, lo, z0 + (z1 - z0) * m, along ? b - a : thick, hi - lo, along ? thick : b - a, { tint, bevel: 0 }); };
  let u = 0; for (const o of [...holes].sort((p, q) => p.at - q.at)) { put(u, o.at - o.w / 2, y0, y1); put(o.at - o.w / 2, o.at + o.w / 2, y0, y0 + o.sill); put(o.at - o.w / 2, o.at + o.w / 2, y0 + o.sill + o.h, y1); u = o.at + o.w / 2; } put(u, L, y0, y1);
}
/** Steps against a wall, drawn as steps and walked as a ramp, with a landing at the top. */
function steps(k: Kit, r: ReturnType<typeof rig>, x: number, z: number, f: Side, y: number, rise: number, w: number, tint: number, s: SurfaceId = "mud") {
  const run = rise * 1.3, n = Math.round(rise / 0.2);
  for (let i = 0; i < n; i++) r.box(s, x, y - 0.1, z + (f * run * (i + 0.5)) / n, w, (rise * (i + 1)) / n + 0.1, run / n, { tint, solid: false, bevel: 0.015 });
  unseen(k, () => { const a = f > 0 ? z : z - run, b = a + run, h = w / 2, lo = f > 0 ? y : y + rise, hi = f > 0 ? y + rise : y; block8(k, s, [r.at(x - h, y - 0.3, a), r.at(x + h, y - 0.3, a), r.at(x + h, y - 0.3, b), r.at(x - h, y - 0.3, b), r.at(x - h, lo, a), r.at(x + h, lo, a), r.at(x + h, hi, b), r.at(x - h, hi, b)]); });
  r.box(s, x, y - 0.3, z + f * (run + 0.9), w, rise + 0.3, 1.8, { tint, bevel: 0 }); return z + f * (run + 0.9);
}
interface House { x: number; z: number; w: number; d: number; yaw: number; /** the side the steps are on, and which way they climb */ side: Side; up: Side; tall?: boolean; /** steps to the very top */ top?: boolean; band?: number; brick?: boolean }
/** Flat-roofed houses. You can run through every one of them and get onto every roof. */
const HOUSES: House[] = [
  { x: 14.5, z: 40, w: 12, d: 9.4, yaw: 0.1, side: 1, up: 1, tall: true, top: true, band: MAROON }, { x: 16, z: 22, w: 9, d: 8.6, yaw: -0.09, side: -1, up: -1 },
  { x: -20.5, z: 34, w: 11, d: 9.6, yaw: 0.19, side: 1, up: 1, tall: true, band: GREEN }, { x: -18, z: 52, w: 9.4, d: 8.4, yaw: -0.14, side: -1, up: 1, brick: true },
  { x: 42, z: 47, w: 11.4, d: 9.6, yaw: -0.11, side: 1, up: 1, tall: true, top: true }, { x: 42.5, z: 28, w: 11, d: 8.6, yaw: 0.1, side: 1, up: 1, band: MAROON, brick: true },
  { x: 12.8, z: -15.5, w: 7.6, d: 8.4, yaw: 0.08, side: -1, up: 1, band: GREEN }, { x: 1.5, z: -45, w: 11.6, d: 9.4, yaw: -0.09, side: -1, up: -1, tall: true, top: true },
  { x: -15.5, z: -32, w: 11, d: 9.6, yaw: 0.14, side: -1, up: -1, tall: true, band: MAROON }, { x: -19, z: -52, w: 9.4, d: 8.6, yaw: -0.18, side: 1, up: -1 },
  { x: 36.5, z: -27, w: 11.4, d: 9.6, yaw: 0.08, side: 1, up: -1, tall: true, top: true, brick: true }, { x: 38, z: -47, w: 10, d: 8.6, yaw: -0.1, side: 1, up: -1, band: GREEN }, { x: 41, z: -9, w: 9.4, d: 8.4, yaw: 0.03, side: 1, up: -1 },
];
const STOREY = 3.1, LIP = 0.72;
function house(k: Kit, o: House) {
  const { w, d, side: s, up: f } = o, F = TOWN + 0.12, H = F + STOREY, r = rig(k, o.x, 0, o.z, o.yaw), X = w / 2, Z = d / 2, m: SurfaceId = o.brick ? "plaster" : "mud", tint = o.brick ? k.pick([0xd9bf98, 0xcdb28c]) : k.pick(WASH), q = w * 0.24, door = (at: number): Hole => ({ at, w: 2.1, h: 2.35, sill: 0 }), window = (at: number): Hole => ({ at, w: 1.5, h: 1.15, sill: 1.02 });
  claim(o.x, o.z, Math.max(w, d) / 2 + 2);
  r.box(m, 0, F - 0.7, 0, w - 0.1, 0.7, d - 0.1, { tint: 0xcdbb9f, bevel: 0 });
  for (const g of [1, -1] as const) panel(r, m, -X - 0.18, g * Z, X + 0.18, g * Z, F - 0.6, H, [{ ...door(X + 0.18 - g * q), h: 2.95 }, { ...window(X + 0.18 + g * q), sill: 1.62 }], tint);
  for (const g of [1, -1] as const) panel(r, m, g * X, -Z + 0.18, g * X, Z - 0.18, F - 0.6, H, g === s ? [] : [{ ...window(Z - 0.18), sill: 1.62 }], tint);
  // lintels and sills, painted band
  for (const g of [1, -1] as const) { r.box("wood", -g * q, F + 2.342, g * Z, 2.6, 0.168, 0.44, { solid: false, tint: 0x9a8468 }); r.box("wood", g * q, F + 2.162, g * Z, 1.9, 0.138, 0.44, { solid: false, tint: 0x9a8468 }); if (o.band) for (const [a, b] of [[-X - 0.02, -g * q - 1.06], [-g * q + 1.06, X + 0.02]] as const) { const lo = Math.min(a, b), hi = Math.max(a, b); r.box("plaster", (lo + hi) / 2, F - 0.5, g * (Z + 0.19), hi - lo, 1.38, 0.03, { solid: false, bevel: 0, tint: o.band }); } }
  if (o.band) r.box("plaster", -s * (X + 0.19), F - 0.5, 0, 0.03, 1.38, d + 0.4, { solid: false, bevel: 0, tint: o.band });
  // the roof, its lip, and the way up
  r.box(m, 0, H - 0.24, 0, w + 0.34, 0.24, d + 0.34, { tint, bevel: 0, draw: { max: [0, 0.008, 0] } }); for (let i = 0; i < 5; i++) r.tube("wood", [-X + 1 + (i * (w - 2)) / 4, H - 0.36, -Z - 0.45], [-X + 1 + (i * (w - 2)) / 4, H - 0.36, Z + 0.45], 0.075, 0xa08a6c);
  const run = STOREY * 1.3, base = F - 0.12, land = steps(k, r, s * (X + 0.18 + 0.95), f * (Z - 1.8 - run - 0.05), f, base, H - base, 1.9, tint, m), gap: Hole = { at: Z + land, w: 1.9, h: LIP, sill: 0 };
  const ux = o.tall ? -s * (X - w * 0.24) : 0, uw = w * 0.48, edge = -s * X + s * uw;
  const lip = (x0: number, z0: number, x1: number, z1: number, y: number, holes: Hole[] = []) => { const e = z0 === z1 ? 0.15 : 0; panel(r, m, x0 - e, z0, x1 + e, z1, y, y + LIP, holes, tint, 0.3); };
  for (const g of [1, -1] as const) { if (o.tall) lip(Math.min(edge, s * X), g * Z, Math.max(edge, s * X), g * Z, H); else lip(-X, g * Z, X, g * Z, H); } lip(s * X, -Z, s * X, Z, H, [gap]); if (!o.tall) lip(-s * X, -Z, -s * X, Z, H);
  const team = (g: Side): 0 | 1 => { const [, , pz] = r.at(0, 0, g); return pz > o.z ? 0 : 1; }, at = (x: number, y: number, z: number): V3 => r.at(x, y, z);
  // indoors you shoot out of the windows and doors
  for (const g of [1, -1] as const) { post(at(g * q + g * 1.35, F, g * (Z - 1.1)), at(g * q, F, g * (Z - 0.95)), { team: team(g) === 0 ? 1 : 0 }); post(at(-g * q - g * 1.7, F, g * (Z - 1.1)), at(-g * q, F, g * (Z - 0.7)), { team: team(g) === 0 ? 1 : 0 }); }
  const free_ = o.tall ? s * (X - w * 0.13) : 0;
  for (const g of [1, -1] as const) if (!(o.tall && g === f)) post(at(free_ + (o.tall ? 0 : -g * w * 0.2), H, g * (Z - 2.4)), at(free_ + (o.tall ? 0 : -g * w * 0.2), H, g * (Z - 0.85)), { marksman: true, crouch: true, team: team(g) === 0 ? 1 : 0 });
  if (!o.tall) { const tx = -s * (X - 1.4), tz = -f * (Z - 1.4); r.tube("shipPaint", [tx, H + 0.35, tz], [tx, H + 1.45, tz], 0.55, TIN, true, 18); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) r.box("stained", tx + a * 0.35, H, tz + b * 0.35, 0.07, 0.4, 0.07, { solid: false }); r.box("wood", s * 0.6, H, -f * (Z - 0.9), 1.4, 0.5, 0.8, { tint: 0xa9a884, bevel: 0.02 }); return; }
  // a second storey on the half away from the steps
  const U = H + 2.85, ud = f * (Z - 1.5); for (const g of [1, -1] as const) panel(r, m, ux - uw / 2 - 0.18, g * Z, ux + uw / 2 + 0.18, g * Z, H, U, [window(uw / 2 + 0.18)], tint);
  panel(r, m, -s * X, -Z + 0.18, -s * X, Z - 0.18, H, U, [window(Z - 0.18)], tint); panel(r, m, edge, -Z + 0.18, edge, Z - 0.18, H, U, [{ at: Z + ud - 0.18, w: 2, h: 2.3, sill: 0 }], tint);
  r.box(m, ux, U - 0.22, 0, uw + 0.36, 0.22, d + 0.36, { tint, bevel: 0, draw: { min: [-0.008, 0, -0.008], max: [0.008, 0.008, 0.008] } }); for (const g of [1, -1] as const) { lip(ux - uw / 2, g * Z, ux + uw / 2, g * Z, U); post(at(ux + 1.3, H, g * (Z - 1.1)), at(ux, H, g * (Z - 0.9)), { marksman: true, team: team(g) === 0 ? 1 : 0 }); } lip(-s * X, -Z, -s * X, Z, U);
  if (!o.top) { lip(edge, -Z, edge, Z, U); r.box("shipPaint", ux, U, 0, 1.5, 0.9, 1.2, { tint: TIN, bevel: 0.05 }); return; }
  const l2 = steps(k, r, edge + s * 1.08, f * (Z - 2.8), f === 1 ? -1 : 1, H, U - H, 1.7, tint, m); lip(edge, -Z, edge, Z, U, [{ at: Z + l2, w: 1.8, h: LIP, sill: 0 }]);
  for (const g of [1, -1] as const) post(at(ux, U, g * (Z - 2.4)), at(ux, U, g * (Z - 0.85)), { marksman: true, crouch: true, team: team(g) === 0 ? 1 : 0 });
}
/** Concrete ditch through the middle of town: a way across that nobody on a roof can see into, unless they're standing over it. */
function trench(k: Kit) {
  const G = TOWN; for (const way of DITCH) for (let i = 0; i < way.length - 1; i++) {
    const [ax, az, ay] = way[i]!, [bx, bz, by] = way[i + 1]!, L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, nx = uz, nz = -ux, n = Math.max(1, Math.round(L / 0.5)), p = (t: number, o: number, y: number): V3 => [ax + ux * t + nx * o, y, az + uz * t + nz * o], fl = (t: number) => mix(ay, by, clamp(t / L));
    const miter = (a: V3 | undefined, b: V3 | undefined): V2 | undefined => {
      if (!a || !b) return;
      const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), dot = (dx * ux + dz * uz) / len;
      if (dot > 0.9995) return [(nx + dz / len) / (1 + dot), (nz - dx / len) / (1 + dot)];
    };
    const start = miter(way[i - 1], way[i]), end = miter(way[i + 1], way[i + 2]);
    flat(k, "concrete", [p(0, -DW - 0.1, ay), p(L, -DW - 0.1, by), p(L, DW + 0.1, by), p(0, DW + 0.1, ay)], 0xe8cfae);
    // a sill where it comes out, over the edge of the sand
    for (const [end, t, s] of [[ay, 0, -1], [by, L, 1]] as const) if (end === TOWN) { const [a, b] = [t - 0.25, t + s * 1.1].sort((g, h) => g - h) as [number, number]; flat(k, "concrete", [p(a, -DW - 0.6, TOWN + 0.05), p(b, -DW - 0.6, TOWN + 0.05), p(b, DW + 0.6, TOWN + 0.05), p(a, DW + 0.6, TOWN + 0.05)], 0xe8cfae); }
    if (i) flat(k, "concrete", Array.from({ length: 14 }, (_, j): V3 => [ax + Math.cos((j / 14) * 6.283) * (DW + 0.1), ay - 0.006, az - Math.sin((j / 14) * 6.283) * (DW + 0.1)]), 0xe8cfae);
    for (const s of [1, -1] as const) for (let j = 0; j < n; j++) {
      const t0 = (j * L) / n - (j ? 0 : 0.3), t1 = ((j + 1) * L) / n + (j === n - 1 ? 0.3 : 0), mid = p((t0 + t1) / 2, s * (DW + 0.2), 0); if (DITCH.some((w) => w !== way && ditchTo(mid[0], mid[2], [w]) < DW - 0.22)) continue;
      const head = j === 0 ? start : undefined, tail = j === n - 1 ? end : undefined;
      const slab = (g: Kit, o0: number, o1: number, lo0: number, lo1: number, hi: number, tint: number, draw = false, shift = 0) => {
        const [a, b] = s > 0 ? [o0, o1] : [-o1, -o0];
        const first = (o: number, y: number): V3 => draw && head ? [ax + head[0] * o, y, az + head[1] * o] : p(t0 + shift, o, y);
        const last = (o: number, y: number): V3 => draw && tail ? [bx + tail[0] * o, y, bz + tail[1] * o] : p(t1 + shift, o, y);
        block8(g, "concrete", [first(a, lo0), first(b, lo0), last(b, lo1), last(a, lo1), first(a, hi), first(b, hi), last(b, hi), last(a, hi)], tint);
      };
      const wall = (g: Kit, draw = false) => slab(g, DW, DW + 0.35, fl(t0) - 0.4, fl(t1) - 0.4, G + 0.3, j % 6 ? 0xe6cdaa : 0xd8bf9c, draw);
      if (head || tail) instead(k, () => wall(k), (g) => wall(g, true)); else wall(k);
      if (!DITCH.some((w) => w !== way && ditchTo(mid[0] + nx * s * 0.45, mid[2] + nz * s * 0.45, [w]) < DW + 0.6)) instead(k, () => slab(k, DW + 0.3, DW + 1, G - 0.5, G - 0.5, G + 0.13, 0xefd8b6), (g) => slab(g, DW + 0.35, DW + 1, G - 0.5, G - 0.5, G + 0.13, 0xefd8b6, true, 0.035));
    }
    if (i) { const s: Side = i % 2 ? 1 : -1; post([ax + nx * s * 1.05 + ux * 1.7, ay, az + nz * s * 1.05 + uz * 1.7], [ax - nx * s * 0.4, ay, az - nz * s * 0.4]); post([ax - nx * s * 1.05 - ux * 1.7, ay, az - nz * s * 1.05 - uz * 1.7], [ax + nx * s * 0.4, ay, az + nz * s * 0.4]); }
  }
  for (const [x, z, yaw] of [[-8.3, 7, 0], [2.4, -20.5, -0.72], [-6.6, 27, 0.4]] as const) { const r = rig(k, x, G, z, yaw); r.box("concrete", 0, 0.1, 0, 6, 0.22, 2.8, { tint: 0xe2caa8, bevel: 0.03 }); for (const e of [1, -1]) r.box("concrete", e * 3.4, -0.1, 0, 1, 0.3, 2.8, { tint: 0xe2caa8, bevel: 0.05 }); }
}
/** Tall blast walls with a foot, dropped in a row by a crane. */
function blast(k: Kit, x: number, z: number, n: number, yaw: number) {
  const r = rig(k, x, 0, z, yaw); for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 1.26, e = r.at(u, 0, 0), y = sit(e[0], e[2], 0.5) - 0.06, lean = (hash(i + x, z) - 0.5) * 0.05, t = k.pick([0xe6d4b8, 0xd8c6aa, 0xf0dfc4]); r.box("concrete", u, y, 0, 1.2, 3.1, 0.24, { tint: t, bevel: 0.03, pitch: lean }); r.box("concrete", u, y, 0, 1.2, 0.42, 0.78, { tint: t, bevel: 0.1 }); for (const c of [0.9, 2.3]) r.box("stained", u, y + c, 0, 0.1, 0.16, 0.27, { solid: false, bevel: 0, tint: 0x5f564c }); }
  const [hw, hd] = spread(n * 0.63, 0.4, yaw); both(x, z, hw, hd);
}
/** What was the tallest house in town: two storeys of wall, half of the upper floor, no roof. */
function shell(k: Kit, x: number, z: number) {
  const y = TOWN; ruin(k, x - 6, z - 5, x + 6, z - 5, 5.6, [3, 9], 0.45); ruin(k, x - 6, z + 5, x + 6, z + 5, 5.4, [3.4, 8.6], 0.5); ruin(k, x - 6, z - 5, x - 6, z + 5, 5.8, [6.6], 0.5); ruin(k, x + 6, z - 5, x + 6, z + 5, 4.6, [3], 0.6); claim(x, z, 8);
  k.slab("mud", x - 0.4, x + 5.8, y + 2.85, y + 3.1, z - 4.8, z + 0.6, { tint: 0xf6eee6, bevel: 0 }); for (const [a, b] of [[-0.1, 0.2], [5.4, 0.2], [-0.1, -4.4]] as const) k.box("mud", x + a, y - 0.3, z + b, 0.5, 3.2, 0.5, { tint: 0xf6eee6, bevel: 0 }); for (let i = 0; i < 5; i++) tube(k, "wood", [x - 1 - k.rand(0, 1), y + 2.75, z - 4.2 + i * 1.1], [x + 5.8, y + 2.75, z - 4.2 + i * 1.1], 0.08, 0xa08a6c);
  k.stairs("mud", x - 4.75, y, z - 3.9, "z+", 1.8, 3.9, 3.1, { tint: 0xf6eee6 }); k.slab("mud", x - 5.7, x - 0.3, y + 2.85, y + 3.1, z, z + 1.9, { tint: 0xf6eee6, bevel: 0 }); k.box("mud", x - 0.7, y - 0.3, z + 1.5, 0.5, 3.2, 0.5, { tint: 0xf6eee6, bevel: 0 });
  post([x + 3.4, y + 3.1, z - 2.4], [x + 3, y + 3.1, z - 4], { marksman: true, team: 0 }); post([x - 2.4, y + 3.1, z + 0.6], [x - 1.4, y + 3.1, z + 1.3], { marksman: true, team: 1 }); post([x + 4.4, y, z + 3.6], [x + 2.6, y, z + 4]); post([x - 1.2, y, z - 3.6], [x - 2.9, y, z - 4]);
  for (let i = 0; i < 16; i++) { const g = k.rand(0.2, 0.6), a = k.rand(0, 6.28), q = k.rand(5, 8.5), px = x + Math.cos(a) * q * 1.1, pz = z + Math.sin(a) * q; k.box("mud", px, ground(px, pz) - g * 0.3, pz, g * 1.3, g * 0.8, g, { yaw: k.rand(0, 6), roll: k.rand(-0.4, 0.4), solid: false, bevel: 0.05 }); }
}
function bunker(k: Kit, x: number, z: number) {
  const y = TOWN + KNOLL, r = rig(k, x, 0, z, 0.2), slot = (at: number): Hole => ({ at, w: 2.2, h: 0.5, sill: 1.75 }), t = 0xffdcb4; claim(x, z, 6);
  r.box("concrete", 0, y - 0.7, 0, 7.2, 0.76, 5.6, { tint: t, bevel: 0 }); for (const g of [1, -1] as const) { panel(r, "concrete", -3.6, g * 2.8, 3.6, g * 2.8, y - 0.6, y + 2.5, [{ at: 3.6 - g * 2.1, w: 2, h: 2.75, sill: 0 }, slot(3.6 + g * 1.3)], t, 0.5); panel(r, "concrete", g * 3.6, -2.8, g * 3.6, 2.8, y - 0.6, y + 2.5, [slot(2.8)], t, 0.5); }
  r.box("concrete", 0, y + 2.4, 0, 8.1, 0.36, 6.5, { tint: t, bevel: 0.07 }); r.box("plaster", 0, y + 2.45, 3.27, 8.05, 0.2, 0.02, { solid: false, tint: MAROON, bevel: 0 }); r.box("plaster", 0, y + 2.45, -3.27, 8.05, 0.2, 0.02, { solid: false, tint: MAROON, bevel: 0 });
  for (const g of [1, -1] as const) { post(r.at(g * 2.6, y + 0.06, g * 0.6), r.at(g * 1.3, y + 0.06, g * 1.75), { team: g > 0 ? 1 : 0 }); guard(x, z, 4, 3.2, g, g); }
}
function town(k: Kit) {
  for (const h of HOUSES) house(k, h); trench(k); bunker(k, 4, 3); shell(k, 42, 9);
  for (const [x, z, n, a] of [[-14, 21, 4, 0.1], [6.5, 31, 3, -0.2], [27.5, 36.8, 3, 1.5], [21.5, 9, 3, 1.35], [-13, -8, 4, 0.25], [6, -34.5, 3, 0.3], [26.5, -38, 3, 1.7], [33, -13.5, 3, 0.1], [34, 18.5, 3, -0.1], [-30, -44, 3, 0.2], [-31, 45, 3, -0.2], [50, -36, 3, 0.4], [51.5, 37.5, 2, 0.2]] as const) blast(k, x, z, n, a);
  for (const [x, z, a] of [[8.5, 14.5, 0.3], [-10.5, 41, 1], [31.5, 40, 0.2], [-1, -31, 0.4], [-25, -22, 1.2], [47, 18.4, 0.1], [29.5, -17.5, 1.5]] as const) if (free(x, z, 1.4)) { crates(k, x, z, a); both(x, z, 1.8, 1.2, { crouch: true }); }
  for (const [x, z, n] of [[9.6, 35, 3], [35.4, 33.4, 2], [-8, -26, 3], [18.5, -8, 2], [30.6, -34, 3], [-27.5, 28, 2]] as const) barrels(k, x, z, n);
  // shade over an alley, washing over another, and a tank that got this far and no further
  for (const [x, z, a, c] of [[23, 24, 0, 0xb8452f], [-10.2, 35.6, 0.2, 0x3a7f84], [32, -45, 0, 0xb8452f], [-7, -38, 0.1, 0xc79a3e]] as const) { const r = rig(k, x, TOWN, z, a); for (const [u, d] of [[-1.7, -1.6], [1.7, -1.6], [1.7, 1.6], [-1.7, 1.6]] as const) r.tube("wood", [u, -0.2, d], [u, 2.6, d], 0.05, 0xa08a6c); k.drape(r.at(-1.9, 2.65, -1.8), r.at(1.9, 2.55, -1.8), r.at(1.9, 2.4, 1.8), r.at(-1.9, 2.5, 1.8), 0.3, [c, 0xe6d8bd], 8); r.box("wood", 0, 0, 0, 2.6, 0.85, 1, { tint: 0xa08a6c, bevel: 0.03 }); both(x, z, 1.4, 0.7, { crouch: true }); }
  tank(k, -1.5, 13.5, 0.9, 0.5, 0x6d745c); tank(k, 17, -29.5, 2.2, -0.5);
  for (const [x, z] of [[-13, 27], [22.5, -53], [28, 55], [-27, -40]] as const) k.prop("quiver_tree_01", ...on(x, z, -0.06), x, 1.4);
}

// ---------------------------------------------------------------- the plane that didn't make it

const WALLS = 30;
/** One length of fuselage: skin with a hole for every window, ribs, floor. `size` gives its radius and centre height at z. */
function fuselage(k: Kit, r: ReturnType<typeof rig>, z0: number, z1: number, size: (z: number) => [number, number], open: (z: number, a: number, h: number) => boolean) {
  const rows = Math.round((z1 - z0) / 0.6), l = (z1 - z0) / rows, from = -0.62, sweep = Math.PI + 1.24, p = (z: number, i: number, inner: number): V3 => { const [R, y] = size(z), a = from + (i / WALLS) * sweep; return r.at(Math.cos(a) * (R - inner), y + Math.sin(a) * (R - inner), z); };
  for (let j = 0; j < rows; j++) for (let i = 0; i < WALLS; i++) {
    const a = z0 + j * l, b = a + l, [R, y] = size(a + l / 2), g = from + ((i + 0.5) / WALLS) * sweep, h = y + Math.sin(g) * R, ragged = (j < 2 || j >= rows - 2) && hash(i * 3.1, j + z0) < 0.4; if (ragged || open(a + l / 2, g, h)) continue;
    const lit = Math.sin(g), tint = lit > 0.42 ? CREAM : lit > 0.2 ? TEAL : lit > -0.05 ? CREAM : TIN;
    flat(k, "shipPaint", [p(a, i, 0), p(a, i + 1, 0), p(b, i + 1, 0), p(b, i, 0)], tint); flat(k, "stained", [p(a, i, 0.09), p(b, i, 0.09), p(b, i + 1, 0.09), p(a, i + 1, 0.09)], 0xc9cfc2);
  }
  for (let z = z0 + 0.6; z < z1; z += 1.2) for (let i = 1; i < WALLS; i++) { const a = p(z, i, 0.13), b = p(z, i + 1, 0.13); if (i < WALLS - 1 && !open(z, from + ((i + 0.5) / WALLS) * sweep, a[1] - r.at(0, 0, 0)[1])) tube(k, "enamel", a, b, 0.045, 0x8c917f, false, 5); }
}
function plane(k: Kit) {
  const y = 0.32, R = 2.7, H = 1.35; claim(-40, 0, 27);
  // tail, broken off behind the wing
  const t = rig(k, -46, y, -13.5, 0.42), cone = (z: number): [number, number] => { const s = smooth(-2, -11, z); return [mix(R, 0.75, s), mix(H, 3.1, s)]; };
  fuselage(k, t, -11, 7, cone, (z, a, h) => (z > 1.4 && z < 4.2 && h < 2.35) || (z > -1.5 && z < 6 && Math.sin(a) > 0.03 && Math.sin(a) < 0.2 && Math.abs(((z + 50) % 1.8) - 0.9) < 0.34));
  t.box("chequer", 0, -0.32, 2.2, 4.3, 0.42, 9.4, { tint: 0xb9bab0, bevel: 0 });
  const fin = (pts: [number, number][], x: number, w: number, tint: number, turned = false) => { const p = (s: number) => pts.map(([q, h]): V3 => (turned ? t.at(h, x + s * w, q) : t.at(x + s * w, h, q))), a = p(-1), b = p(1); flat(k, "shipPaint", turned ? a : a.slice().reverse(), tint); flat(k, "shipPaint", turned ? b.slice().reverse() : b, tint); pts.forEach((_, i) => { const j = (i + 1) % pts.length, q = [a[i]!, a[j]!, b[j]!, b[i]!]; flat(k, "shipPaint", turned ? q.reverse() : q, tint); }); };
  fin([[-4.6, 4.6], [-9.6, 10.6], [-11.8, 10.6], [-10.9, 3.6]].reverse() as [number, number][], 0, 0.13, CREAM); fin([[-8.55, 9], [-9.1, 9.7], [-11.55, 9.7], [-11.45, 9]].reverse() as [number, number][], 0, 0.15, TEAL);
  for (const s of [1, -1] as const) { const q: [number, number][] = [[-7.4, s * 0.8], [-10.2, s * 5.4], [-11.6, s * 5.4], [-11, s * 0.6]]; fin(s > 0 ? q : q.slice().reverse(), 3.5, 0.1, TIN, true); }
  // nose, swung round when it stopped
  const n = rig(k, -34.5, y, 10.5, -0.5), nose = (z: number): [number, number] => { const s = smooth(5, 11.6, z); return [mix(R, 0.55, s ** 1.6), mix(H, 0.75, s)]; };
  fuselage(k, n, -7, 11.5, nose, (z, a, h) => (z > -3.6 && z < -0.8 && h < 2.35) || (z > 1 && z < 6 && Math.sin(a) > 0.03 && Math.sin(a) < 0.2 && Math.abs(((z + 50) % 1.8) - 0.9) < 0.34) || (z > 8 && z < 9.6 && Math.sin(a) > 0.42 && Math.sin(a) < 0.92));
  n.box("chequer", 0, -0.32, -1.6, 4.3, 0.42, 10.4, { tint: 0xb9bab0, bevel: 0 }); n.box("chequer", 0, 0, 5.2, 3.6, 2.4, 0.14, { tint: 0xa9ac9c });
  // a wing dug in at the tip, and the engines that came off it
  const w = rig(k, -25, 0, -4, 0.25), skin = (x: number, yy: number, z: number): V3 => w.at(x, yy, z);
  block8(k, "shipPaint", [skin(-6, 2.0, -1.9), skin(9, -0.9, -0.9), skin(9, -0.9, 1.1), skin(-6, 2.0, 2.1), skin(-6, 2.7, -1.5), skin(9, -0.65, -0.7), skin(9, -0.65, 0.9), skin(-6, 2.7, 1.7)], CREAM); tube(k, "enamel", skin(-6.05, 2.35, 0.1), skin(-6.6, 2.3, 0.1), 0.28, 0x555a55, false, 10); w.box("shipPaint", -4.4, 0, 0.1, 0.5, 2.1, 0.9, { tint: BURNT });
  for (const [ex, ez, g] of [[-26.5, 5.2, 1.2], [-52, 7.2, 0.3]] as const) { const e = rig(k, ex, ground(ex, ez), ez, g); e.tube("shipPaint", [0, 0.72, -1.7], [0, 0.72, 1.5], 0.95, TIN, true, 20); e.tube("stained", [0, 0.72, 1.45], [0, 0.72, 1.62], 0.8, 0x6a6058, false, 20); e.tube("enamel", [0, 0.72, 1.6], [0, 0.72, 2.1], 0.2, 0x4a4d4a, false, 10); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.5; e.bar("enamel", [0, 0.72, 1.85], [Math.cos(a) * 1.9, Math.max(-0.2, 0.72 + Math.sin(a) * 1.9), 1.95 + (i % 2) * 0.3], 0.24, 0.06, 0x3a3d3a, false); } const [hw, hd] = spread(1, 1.8, g); both(ex, ez, hw, hd); }
  for (const [cx, cz, g] of [[-41.5, -2.5, 0.4], [-36, -9.5, 1.1]] as const) crates(k, cx, cz, g); both(-41.5, -2.5, 1.9, 1.1, { crouch: true }); both(-36, -9.5, 1.6, 1.8, { crouch: true });
  const inside = (r: ReturnType<typeof rig>, a: V3, b: V3, team: 0 | 1) => post(r.at(...a), r.at(...b), { team });
  inside(t, [-1.2, 0.1, 0.2], [0.4, 0.1, 5.4], 1); inside(t, [1.2, 0.1, -0.4], [-1.2, 0.1, 2.8], 1); inside(n, [1.1, 0.1, 2.6], [-0.4, 0.1, -3.4], 0); inside(n, [-1.1, 0.1, 1.6], [1.2, 0.1, -2.2], 0);
  for (let i = 0; i < 26; i++) { const a = k.rand(0, 6.28), q = k.rand(9, 25), x = -40 + Math.cos(a) * q, z = Math.sin(a) * q; k.box("shipPaint", x, ground(x, z) - 0.05, z, k.rand(0.3, 1.5), 0.05, k.rand(0.2, 0.9), { yaw: k.rand(0, 6), pitch: k.rand(-0.3, 0.3), roll: k.rand(-0.3, 0.3), solid: false, bevel: 0, tint: k.pick([CREAM, TIN, TEAL, BURNT]) }); }
}

// ---------------------------------------------------------------- the road, the pipeline, the oil field

function tank(k: Kit, x: number, z: number, yaw: number, aim: number, tint = 0x8a7a5e) {
  const y = sit(x, z, 2.3) - 0.16, r = rig(k, x, y, z, yaw), hex = (m: SurfaceId, lo: [number, number, number, number], hi: [number, number, number, number], y0: number, y1: number, c: number, q = r) => { const f = ([x0, x1, z0, z1]: [number, number, number, number], h: number): V3[] => [q.at(x0, h, z0), q.at(x1, h, z0), q.at(x1, h, z1), q.at(x0, h, z1)]; block8(k, m, [...f(lo, y0), ...f(hi, y1)], c); };
  hex("shipPaint", [-1.1, 1.1, -3.1, 2.9], [-1.1, 1.1, -3.3, 3.4], 0.4, 0.95, BURNT); hex("shipPaint", [-1.75, 1.75, -3.35, 3.5], [-1.6, 1.6, -3.2, 2.2], 0.95, 1.42, tint);
  for (const s of [-1, 1]) {
    hex("rubber", [s * 1.45 - 0.31, s * 1.45 + 0.31, -2.9, 2.7], [s * 1.45 - 0.31, s * 1.45 + 0.31, -3.5, 3.4], 0, 0.55, 0x5a4a3c); hex("rubber", [s * 1.45 - 0.31, s * 1.45 + 0.31, -3.5, 3.4], [s * 1.45 - 0.31, s * 1.45 + 0.31, -3.2, 3.1], 0.55, 0.95, 0x5a4a3c);
    for (let i = 0; i < 7; i++) r.tube("shipPaint", [s * 1.7, 0.42, -2.6 + i * 0.86], [s * 1.86, 0.42, -2.6 + i * 0.86], 0.36, i === 3 ? BURNT : tint, false, 14); r.box("shipPaint", s * 1.83, 0.62, 0.6, 0.05, 0.42, 3.6, { tint, solid: false });
  }
  const g = rig(k, ...r.at(0, 0, -0.25), yaw + aim); hex("shipPaint", [-1.25, 1.25, -1.7, 1.5], [-0.95, 0.95, -1.35, 0.8], 1.42, 2.12, tint, g); g.tube("shipPaint", [0, 1.72, 1.1], [0, 1.5, 5.6], 0.085, tint, true, 10); g.tube("shipPaint", [0, 1.62, 3], [0, 1.58, 3.8], 0.14, tint, false, 10); g.box("shipPaint", 0, 1.5, 1.25, 0.7, 0.45, 0.6, { tint: BURNT }); g.tube("shipPaint", [-0.45, 2.1, -0.4], [-0.45, 2.24, -0.4], 0.32, BURNT, false, 14); for (const s of [-1, 1]) g.box("shipPaint", s * 1.18, 1.5, -1.1, 0.22, 0.45, 1, { tint: BURNT, solid: false });
  const [hw, hd] = spread(1.9, 3.6, yaw); both(x, z, hw, hd);
}
/** Lorry burnt down to the steel. */
function wreck(k: Kit, x: number, z: number, yaw: number, tint: number) {
  const r = rig(k, x, sit(x, z, 1) - 0.12, z, yaw);
  for (const s of [-1, 1]) for (const d of [-2.4, -1.35, 2.3]) if (hash(d + x, s) > 0.2) r.tube("rubber", [s * 0.8, 0.45, d], [s * 1.15, 0.45, d], 0.5, 0x4a4038, true, 16);
  for (const s of [-0.42, 0.42]) r.box("stained", s, 0.55, -0.2, 0.16, 0.28, 6.6, { tint: 0x9a8a7c }); r.box("stained", 0, 0.85, -1.2, 2.4, 0.14, 4.6, { tint: 0xb09a86 });
  for (let i = 0; i < 4; i++) { const d = -3.4 + i * 1.45; for (const s of [-1, 1]) r.bar("stained", [s * 1.15, 0.9, d], [s * 1.1, 2.6, d], 0.07, 0.07, 0xa08a78); r.bar("stained", [-1.1, 2.6, d], [1.1, 2.6, d], 0.07, 0.07, 0xa08a78); } r.box("shipPaint", 1.17, 0.98, -1.2, 0.06, 0.62, 4.5, { tint }); r.box("shipPaint", -1.17, 0.98, -1.9, 0.06, 0.62, 3.1, { tint }); r.box("shipPaint", 0, 0.98, -3.48, 2.3, 0.62, 0.06, { tint });
  r.box("shipPaint", 0, 0.72, 2.3, 2.2, 0.85, 1.8, { tint, bevel: 0.08 }); for (const s of [-1, 1]) for (const d of [1.5, 2.9]) r.bar("shipPaint", [s * 1.02, 1.5, d], [s * 0.95, 2.35, d - 0.12], 0.1, 0.1, tint, true); r.box("shipPaint", 0, 2.32, 2.1, 2.05, 0.1, 1.55, { tint, bevel: 0.03 }); r.box("stained", 0, 0.95, 1.5, 2.1, 1.4, 0.06, { tint: 0xa08a78 }); r.box("stained", 0, 0.5, 3.28, 2.25, 0.24, 0.14, { tint: 0xb09a86 });
  const [hw, hd] = spread(1.3, 3.5, yaw); both(x, z, hw, hd);
}
/** Coach with the glass gone: a wall below, a row of windows to shoot through. */
function bus(k: Kit, x: number, z: number, yaw: number, tint: number) {
  const r = rig(k, x, sit(x, z, 1.4) - 0.35, z, yaw), L = 5; r.box("stained", 0, 0.3, 0, 2.5, 0.3, L * 2, { tint: 0x8d8074 });
  for (const s of [-1, 1]) { r.box("shipPaint", s * 1.24, 0.55, s > 0 ? 0 : 0.9, 0.07, 0.95, L * 2 - (s > 0 ? 0 : 1.8), { tint }); r.box("shipPaint", s * 1.24, 2.45, 0, 0.07, 0.35, L * 2, { tint: CREAM }); for (let i = 0; i <= 7; i++) r.box("shipPaint", s * 1.24, 1.5, -L + 0.06 + (i * (L * 2 - 0.12)) / 7, 0.07, 0.96, 0.12, { tint: CREAM }); for (const d of [-3.2, 3.1]) r.tube("rubber", [s * 0.95, 0.45, d], [s * 1.28, 0.45, d], 0.5, 0x4a4038, false, 16); for (let i = 0; i < 6; i++) if (hash(i, s + x) > 0.3) r.box("cloth", s * 0.72, 0.6, -3.6 + i * 1.3, 0.85, 0.9, 0.14, { tint: 0x5d3b36, solid: false, bevel: 0.05 }); }
  r.box("shipPaint", 0, 2.78, 0, 2.55, 0.09, L * 2, { tint: CREAM, bevel: 0.03 }); r.box("shipPaint", 0, 0.55, L, 2.5, 1.05, 0.08, { tint }); r.box("shipPaint", 0, 0.55, -L, 2.5, 1.95, 0.08, { tint }); const [hw, hd] = spread(1.4, 5.1, yaw); both(x, z, hw, hd);
}
function road(k: Kit) {
  const at = (z: number, off: number): [number, number] => [roadX(z) + off, z];
  tank(k, ...at(20, 0.6), 0.5, 2.4); wreck(k, ...at(-3, 1.6), 0.25, 0x7a6a52); bus(k, ...at(-22, 1), 1.15, 0x8c5a34); wreck(k, ...at(44, 1.2), 2.6, 0x6d7466); tank(k, ...at(-50, -0.8), 2.8, -0.7, 0x7d705a); wreck(k, ...at(-74, 0.8), 0.4, 0x7a6a52); bus(k, ...at(72, -0.6), 1.95, 0x5f7a74);
  for (const [z, off] of [[8, -2], [31, -2.2], [-36, -2.1], [58, 2.3], [-62, 2.4], [-88, -1.6], [88, 1.8]] as const) { const [x] = at(z, off); if (!free(x, z, 1)) continue; for (const e of [-0.78, 0.78]) k.prop("concrete_road_barrier", ...on(x + e, z), hash(z, e) * 0.2 - 0.1); both(x, z, 1.55, 0.35, { crouch: true }); }
  for (let z = -140; z <= 140; z += 20) { const x = roadX(z) + 5.4, y = ground(x, z), lean = (hash(z, 1) - 0.5) * 0.16; tube(k, "wood", [x, y - 0.5, z], [x + lean * 7, y + 7.2, z], 0.11, 0xb0a08c, true); tube(k, "wood", [x + lean * 6.6 - 0.9, y + 6.8, z], [x + lean * 6.6 + 0.9, y + 6.8, z], 0.05, 0xb0a08c); if (z < 140 && hash(z, 4) > 0.2) { const x2 = roadX(z + 20) + 5.4, y2 = ground(x2, z + 20); for (const s of [-0.8, 0.8]) k.cable([x + s + lean * 6.6, y + 6.85, z], [x2 + s + (hash(z + 20, 1) - 0.5) * 1.05, y2 + 6.85, z + 20], 0.9, 0.012); } }
}
function pipeline(k: Kit) {
  const up = 1.35, r = 0.5, over = [-78, -45, -12, 18, 50, 84], p = (z: number): V3 => on(pipeX(z), z, up);
  const run = (a: V3, b: V3) => { tube(k, "shipPaint", a, b, r, 0xb9ad98, true, 16); tube(k, "stained", a, a.map((v, i) => v + (b[i]! - v) * 0.03) as V3, r + 0.07, 0xc0a890, false, 16); };
  for (let i = 0; i <= over.length; i++) {
    const a = i ? over[i - 1]! + 2.6 : -96, b = i < over.length ? over[i]! - 2.6 : 98, n = Math.round((b - a) / 7);
    for (let j = 0; j < n; j++) { const z0 = a + ((b - a) * j) / n, z1 = a + ((b - a) * (j + 1)) / n, q = p(z0); run(q, p(z1)); if (j) { k.box("concrete", q[0], q[1] - up - 0.3, z0, 1.5, 0.75, 0.7, { bevel: 0.04 }); for (const s of [-1, 1]) k.box("stained", q[0] + s * 0.56, q[1] - up + 0.4, z0, 0.1, 1.5, 0.16, { solid: false, tint: RUST }); } }
    // it climbs over wherever something had to get through
    for (const [z, on_] of [[a, i > 0], [b, i < over.length]] as const) { const q = p(z); if (!on_) { k.box("concrete", q[0], q[1] - up - 0.4, z, 1.9, 2.4, 1.2, { bevel: 0.05 }); continue; } k.cyl("shipPaint", q[0], q[1] - 0.5, z, r, r, 2.7, 16, { tint: 0xb9ad98 }); k.dome("shipPaint", q[0], q[1] + 2.15, z, r, 1, 0xb9ad98); k.box("concrete", q[0], q[1] - up - 0.3, z, 1.4, 0.9, 1.4, { bevel: 0.04 }); }
    if (i < over.length) { const q = p(b), t = p(over[i]! + 2.6), h = Math.max(q[1], t[1]) + 1.95; run([q[0], h, b], [t[0], h, over[i]! + 2.6]); }
  }
  claim(58, 0, 3); for (let z = -96; z <= 96; z += 6) claim(pipeX(z), z, 1.8);
}
function pump(k: Kit, x: number, z: number, yaw: number, nod: number) {
  const r = rig(k, x, sit(x, z, 2) - 0.1, z, yaw); r.box("concrete", 0, -0.3, 0.4, 2.6, 0.65, 8.6, { bevel: 0.05 }); const top: V3 = [0, 4.9, 0.4], c = Math.cos(nod), s = Math.sin(nod), on_ = (l: number, h = 0): V3 => [0, 4.9 + l * s + h * c, 0.4 + l * c - h * s];
  for (const u of [-0.95, 0.95]) { r.bar("shipPaint", [u, 0.3, -0.7], top, 0.2, 0.22, RUST, true); r.bar("shipPaint", [u, 0.3, 1.6], top, 0.2, 0.22, RUST, true); r.bar("shipPaint", [u * 0.62, 1.95, -0.25], [u * 0.62, 1.95, 1.05], 0.1, 0.1, RUST); }
  r.bar("shipPaint", on_(-3.6, 0.35), on_(3.4, 0.35), 0.34, 0.6, 0xb5863a, true); for (let i = 0; i < 6; i++) { const a = -0.62 + i * 0.25, b = a + 0.26; r.bar("shipPaint", on_(3.3 + Math.cos(a) * 0.7, Math.sin(a) * 2.1), on_(3.3 + Math.cos(b) * 0.7, Math.sin(b) * 2.1), 0.36, 0.55, 0xb5863a, true); }
  const head = on_(4.05, -1.3); r.tube("stained", head, [0, 0.4, head[2]], 0.035, 0x9a8a7c); r.tube("shipPaint", [0, 0, head[2]], [0, 1.1, head[2]], 0.2, RUST, true, 12); for (const u of [-0.62, 0.62]) { r.bar("shipPaint", on_(-3.4), [u, 1.5, -2.5], 0.1, 0.12, RUST); r.tube("shipPaint", [u - 0.09, 1.5, -2.6], [u + 0.09, 1.5, -2.6], 0.85, 0x6b5a48, true, 18); }
  r.box("shipPaint", 0, 0.35, -2.6, 0.95, 1.5, 1.2, { tint: RUST }); r.box("shipPaint", 0, 0.35, -3.95, 1.3, 0.9, 1, { tint: 0x5e6b58 }); const [hw, hd] = spread(1.4, 4.2, yaw); both(x, z, hw, hd);
}
function oil(k: Kit) {
  pump(k, 74, 9, 0.3, 0.2); pump(k, 88, -8, 2.7, -0.18); pump(k, 72, -52, 1.5, 0.05);
  for (const f of [1, -1] as const) {
    const x = 84, z = f * 31, y = 0.3, h = 5.4, R = 6; k.cyl("shipPaint", x, y - 0.5, z, R, R, h + 0.5, 40, { tint: f > 0 ? 0xcfc6b2 : 0xbfb49c }); for (const q of [1.8, 3.6, h - 0.12]) k.cyl("stained", x, y + q, z, R + 0.05, R + 0.05, 0.1, 40, { solid: false, caps: false, tint: 0xb8a08a });
    k.box("cliff", x, y - 0.7, z, 14.4, 0.9, 14.4, { tint: 0xe8dccb, bevel: 0.1 });
    // stairs up the side facing home
    const sx = x - R - 1, land = z - f * 1.2; k.box("chequer", sx + 0.4, y + h - 0.1, land, 2.9, 0.115, 2.4, { bevel: 0 }); flight(k, sx, 1.7, land + f * 9.6, ground(sx, land + f * 9.6), land + f * 1.2, y + h, [1, -1], 0xc9a23a); railing(k, sx - 0.95, land - 1.15, sx - 0.95, land + 1.15, y + h, { tint: 0xc9a23a }); railing(k, sx - 0.95, land - f * 1.15, sx + 1.6, land - f * 1.15, y + h, { tint: 0xc9a23a });
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, b = ((i + 1) / 20) * Math.PI * 2, m = (a + b) / 2, px = Math.cos(m) * R, pz = Math.sin(m) * R; if (px < -5 && Math.abs(pz + f * 1.2) < 1.7) continue; railing(k, x + Math.cos(a) * (R - 0.1), z + Math.sin(a) * (R - 0.1), x + Math.cos(b) * (R - 0.1), z + Math.sin(b) * (R - 0.1), y + h, { tint: 0xc9a23a }); }
    k.box("shipPaint", x + 0.5, y + h - 0.02, z, 2.6, 1.15, 1.2, { tint: TIN, bevel: 0.05 }); k.cyl("shipPaint", x - 2, y + h - 0.02, z + f * 3, 0.5, 0.5, 0.7, 18, { tint: RUST });
    post([x + 0.5, y + h, z + f * 1.7], [x + 2.6, y + h, z + f * 0.6], { marksman: true, team: f > 0 ? 0 : 1 }); post([x - 0.2, y + h, z + f * 1.7], [x - 1.8, y + h, z + f * 0.2], { marksman: true, team: f > 0 ? 0 : 1 });
    both(x, z, 7.4, 7.4); claim(x - 7, z + f * 4, 5);
  }
  // the derrick, which you can see from anywhere
  const dx = 95, dz = 6, y = sit(dx, dz, 3) - 0.3, T = 27, leg = (h: number, i: number): V3 => { const w = mix(2.9, 0.75, h / T), e = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i & 3]!; return [dx + e[0]! * w, y + h, dz + e[1]! * w]; };
  for (let i = 0; i < 4; i++) for (let h = 0; h < T; h += 3) { tube(k, "shipPaint", leg(h, i), leg(h + 3, i), 0.13, RUST, true, 8); tube(k, "shipPaint", leg(h, i), leg(h, i + 1), 0.06, RUST, false, 6); tube(k, "shipPaint", leg(h, i), leg(h + 3, i + 1), 0.045, RUST, false, 5); tube(k, "shipPaint", leg(h + 3, i), leg(h, i + 1), 0.045, RUST, false, 5); }
  k.box("shipPaint", dx, y + T, dz, 2.6, 0.3, 2.6, { tint: RUST, solid: false }); k.box("shipPaint", dx, y + 17, dz + 1.6, 3.4, 0.12, 1.6, { tint: TIN, solid: false }); tube(k, "stained", [dx, y, dz], [dx, y + 21, dz], 0.1, 0x9a8a7c); k.box("shipPaint", dx, y + 0.2, dz, 1.6, 1.6, 1.6, { tint: 0x5e6b58 }); both(dx, dz, 1.4, 1.4); claim(dx, dz, 5);
}

// ---------------------------------------------------------------- everything else

/** Two rock piers and what's left of the roof between them. The wadi runs underneath. */
function archway(k: Kit) {
  const x = wadiX(0), n = 34, seed = 31, R = (t: number) => 1.55 + 1.5 * Math.abs(t * 2 - 1) ** 2, mid = (t: number): V3 => { const a = Math.PI * t; return [x - Math.cos(a) * 11.4, -3.4 + Math.sin(a) ** 0.72 * 9.6, Math.sin(t * 7) * 0.7]; }, m = 22;
  const at = (i: number, j: number): V3 => { const t = i / n, c = mid(t), a = (j / m) * Math.PI * 2, e = 0.01, p = mid(Math.max(0, t - e)), q = mid(Math.min(1, t + e)), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, tx = (q[0] - p[0]) / l, ty = (q[1] - p[1]) / l, r = R(t) * (0.72 + 0.5 * noise(Math.cos(a) * 1.5 + seed, Math.sin(a) * 1.5 + t * 7) + 0.16 * noise(Math.cos(a) * 4 + seed, Math.sin(a) * 4 + t * 26) + 0.05 * Math.sin(c[1] * 4.4)); return [c[0] - ty * Math.cos(a) * r, c[1] + tx * Math.cos(a) * r, c[2] + Math.sin(a) * r * 1.25]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); flat(k, "cliff", [a, c, b], 0xffefe0); flat(k, "cliff", [a, d, c], 0xffefe0); }
  for (const s of [1, -1] as const) for (const f of [1, -1] as const) post(on(x + s * 9.6, f * 5.2), on(x + s * 7.2, f * 4.6), { team: f > 0 ? 0 : 1 }); claim(x, 0, 15);
}
/** Dug-in positions along a crest, looking down the long slope at the other one. */
function nests(k: Kit, f: Side) {
  for (const x of [-87, -40, -22, -4, 9, 46, 64, 84]) {
    let z = 0, best = -99; for (let q = ridge(x) - 3; q < ridge(x) + 4; q += 0.5) if (ground(x, f * q) > best) { best = ground(x, f * q); z = q; } z = f * (z + 0.3);
    bags(k, x, z, 3, 0.95, k.rand(-0.06, 0.06)); bags(k, x - 1.7, z + f * 0.75, 1.6, 0.75, Math.PI / 2); claim(x, z, 4);
    post(on(x, z + f * 3), on(x + 2.3, z + f * 0.9), { marksman: true }); post(on(x - 2.6, z + f * 3.2), on(x - 3, z + f * 1.1), { marksman: true });
    if (hash(x, f) > 0.4) { k.prop("old_military_crate", ...on(x + 0.4, z + f * 1.5), k.rand(-0.4, 0.4)); if (hash(x, f + 5) > 0.5) k.prop("metal_jerrycan", ...on(x - 0.9, z + f * 1.3), k.rand(0, 6)); }
  }
}
function hamlet(k: Kit, f: Side) {
  const z = f * 61, wall = (x0: number, d0: number, x1: number, d1: number, h: number, doors: number[] = [], decay = 0.5) => ruin(k, x0, z + f * d0, x1, z + f * d1, h, doors, decay); claim(1, z, 15);
  wall(-10, -4, -10, 4, 2.9); wall(-1.5, -4, -1.5, 4, 2.7, [5]); wall(-10, -4, -1.5, -4, 2.8, [2.6]); wall(-10, 4, -1.5, 4, 2.9, [6]);
  wall(4, -7, 12, -7, 2.8, [2.2]); wall(4, -7, 4, 1.5, 2.9, [6.4]); wall(12, -7, 12, 1.5, 2.6, [], 0.7); wall(4, 1.5, 12, 1.5, 2.9, [5.8]); wall(3, 7.5, 10, 9, 1.5, [], 0.8); wall(-6, -9.5, 0.5, -8.6, 1.4, [], 0.7);
  for (let i = 0; i < 5; i++) tube(k, "wood", [-10.3, ground(-10, z) + 2.55 - i * 0.16, z - 3 + i * 1.5], [-1.2 - (i % 2) * 1.4, ground(-2, z) + 2.4 - (i % 2) * 1.5, z - 3 + i * 1.5 + k.rand(-0.3, 0.3)], 0.09, 0xb39a7c);
  for (const [cx, cd, px, pd] of [[-8.9, -2.6, -7.5, -3], [-3, -2.8, -4.2, -5.2], [6.6, -5.7, 6.3, -8], [10.6, -5.6, 13.2, -5], [-4, -7.3, 1.6, -8.4], [6.5, 8.6, 2, 7.6]] as const) post(on(cx, z + f * cd), on(px, z + f * pd));
  for (const [cx, cd, px, pd] of [[-8.6, 5.4, -3.8, 5.2], [10.5, 2.8, 13.2, 1.4]] as const) post(on(cx, z + f * cd), on(px, z + f * pd));
  barrels(k, 14.2, z + f * 6, 2); k.prop("quiver_tree_01", ...on(-13, z + f * 5, -0.05), f, 1.35); crates(k, 0.8, z + f * 3.4, 0.5); both(0.8, z + f * 3.4, 1.7, 1.2, { crouch: true });
}
function container(k: Kit, x: number, z: number, yaw: number, tint: number, y = ground(x, z)) {
  const r = rig(k, x, y - 0.06, z, yaw); r.box("shipPaint", 0, 0.05, 0, 2.38, 2.5, 6, { tint, bevel: 0.02 }); for (let i = 0; i < 20; i++) for (const s of [-1, 1]) r.box("shipPaint", s * 1.2, 0.2, -2.8 + i * 0.295, 0.05, 2.2, 0.14, { tint, solid: false, bevel: 0.015 }); for (const s of [-1, 1]) { for (const d of [-3, 3]) r.box("shipPaint", s * 1.16, 0, d, 0.14, 2.62, 0.14, { tint, solid: false }); r.box("shipPaint", s * 1.16, 2.5, 0, 0.12, 0.13, 6.1, { tint, solid: false }); }
}
function hesco(k: Kit, x: number, z: number, n: number, along: "x" | "z") {
  for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 1.16, px = along === "x" ? x + u : x, pz = along === "z" ? z + u : z, y = sit(px, pz, 0.5) - 0.1; k.box("grit", px, y, pz, 1.12, 1.45, 1.12, { bevel: 0.07, tint: k.pick([0xd8c8a8, 0xcfbf9e, 0xe0d1b2]) }); for (const s of [-1, 1]) for (const t of [-0.28, 0.28]) { k.box("enamel", px + t, y, pz + s * 0.565, 0.018, 1.42, 0.012, { solid: false, bevel: 0, tint: 0x77756a }); k.box("enamel", px + s * 0.565, y, pz + t, 0.012, 1.42, 0.018, { solid: false, bevel: 0, tint: 0x77756a }); } }
}
/** Ridge tent, open at both ends. */
function tent(k: Kit, x: number, z: number, yaw: number, tint: number) {
  const r = rig(k, x, ground(x, z), z, yaw), w = 2.6, l = 3.4, h = 2.9, e = 1.5; for (const s of [-1, 1]) { k.drape(r.at(0, h, -l), r.at(0, h, l), r.at(s * w, e, l), r.at(s * w, e, -l), 0.12, [tint]); k.drape(r.at(s * w, e, -l), r.at(s * w, e, l), r.at(s * (w + 0.1), 0, l), r.at(s * (w + 0.1), 0, -l), 0.04, [tint]); }
  for (const d of [-l, l]) { r.tube("wood", [0, 0, d], [0, h, d], 0.05, 0xa08a6a); for (const s of [-1, 1]) { r.tube("wood", [s * w, 0, d], [s * w, e, d], 0.04, 0xa08a6a); k.cable(r.at(s * w, e, d), r.at(s * (w + 1.5), 0, d * 1.15), 0, 0.01); } } r.box("wood", -1.5, 0, 0, 0.8, 0.42, 2, { tint: OLIVE, bevel: 0.05 }); r.box("wood", 1.5, 0, -1, 0.8, 0.42, 2, { tint: OLIVE, bevel: 0.05 }); claim(x, z, 4);
}
function camp(k: Kit, f: Side) {
  const z = (d: number) => f * d, paint = f > 0 ? 0x6e7a5a : 0x8a5a40, cloth = f > 0 ? 0x8b8a66 : 0xb59a72;
  for (const [x, d, a] of [[-14, 148.5, 1.57], [15, 149, 1.45], [-42, 148, 0.2], [48, 149, -0.15]] as const) tent(k, x, z(d), a, cloth);
  container(k, -26, z(147.5), 0.12, paint); container(k, -29.2, z(147.2), 0.08, TEAL); container(k, 36.5, z(149), 1.5, RUST); container(k, 36.7, z(149), 1.62, paint, ground(36.5, z(149)) + 2.55); for (const x of [-27.5, 36.5]) claim(x, z(148), 5);
  for (const [x, d, n, a] of [[-6, 137, 4, "x"], [8, 137.5, 4, "x"], [-52, 139, 3, "x"], [58, 138.5, 4, "x"], [24, 141, 2, "z"], [-33, 138, 4, "x"]] as const) { hesco(k, x, z(d), n, a); claim(x, z(d), n); }
  // water tower one end, radio mast the other
  const wx = f * -60, wz = z(147), y = sit(wx, wz, 2); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { tube(k, "shipPaint", [wx + a * 1.9, y - 0.3, wz + b * 1.9], [wx + a * 1.4, y + 7, wz + b * 1.4], 0.1, RUST, true); tube(k, "shipPaint", [wx + a * 1.8, y + 1, wz + b * 1.8], [wx + (b === a ? -a : a) * 1.5, y + 5.5, wz + (b === a ? b : -b) * 1.5], 0.04, RUST); } k.box("wood", wx, y + 7, wz, 3.7, 0.16, 3.7, { tint: 0xb0a08c }); k.cyl("shipPaint", wx, y + 7.16, wz, 1.75, 1.75, 2.7, 24, { tint: CREAM }); k.cyl("shipPaint", wx, y + 9.86, wz, 1.85, 0.1, 0.7, 24, { tint: RUST }); claim(wx, wz, 4);
  const mx = f * 66, mz = z(146), my = ground(mx, mz); tube(k, "enamel", [mx, my, mz], [mx, my + 15, mz], 0.09, 0xc7c7bd, true); for (let i = 1; i < 5; i++) tube(k, "enamel", [mx - 0.7, my + 10 + i, mz], [mx + 0.7, my + 10 + i, mz], 0.025, 0xc7c7bd); for (let i = 0; i < 3; i++) k.cable([mx, my + 12, mz], on(mx + Math.cos(i * 2.1) * 7, mz + Math.sin(i * 2.1) * 6), 0.1, 0.012); k.prop("portable_generator", ...on(mx + 1.3, mz), 0.4); claim(mx, mz, 3);
  const fx = 5, fz = z(141), fy = ground(fx, fz); tube(k, "enamel", [fx, fy, fz], [fx, fy + 7, fz], 0.05, 0xd8d8d0, true); k.drape([fx, fy + 6.9, fz], [fx, fy + 5.2, fz], [fx + 2.7, fy + 5, fz - f * 0.6], [fx + 2.7, fy + 6.6, fz - f * 0.6], 0.1, f > 0 ? [0x2b6f8a, 0xe9e2cf, 0x2b6f8a] : [0xa8352a, 0xe9e2cf, 0xa8352a], 9);
  for (const [x, d] of [[-9, 142], [20, 144], [-37, 143], [45, 143]] as const) { if (k.rand() < 0.5) crates(k, x, z(d), k.rand(0, 3)); else barrels(k, x, z(d), 3); claim(x, z(d), 2.5); }
  // people can hold the camp too
  for (const [x, d, hw] of [[-6, 137, 2.4], [8, 137.5, 2.4], [58, 138.5, 2.4], [-33, 138, 2.4], [-52, 139, 1.8]] as const) { guard(x, z(d), hw, 0.65, f, 1); guard(x, z(d), hw, 0.65, f, -1); }
}
/** Fills the gaps: nobody should have to cross more than a dozen metres without something to get behind. */
function scatter(k: Kit) {
  for (let tries = 0, z = 0; tries < 2600; tries++) {
    const x = k.rand(-97, 97); z = k.rand(12, 104); const s: Side = tries % 2 ? 1 : -1, w = Math.abs(x - wadiX(z * s)), rd = Math.abs(x - roadX(z * s)); if (rd < 5.5 || (w > 3.4 && w < 10)) continue;
    const kind = k.rand(), wide = kind < 0.5 ? 3 : 2.2; if (!free(x, z * s, wide + 4.2)) continue; if (steep(x, z * s, 1.5) > 0.5) continue;
    const zz = z * s;
    if (kind < 0.55) crag(k, x, zz, k.rand(1.2, 2.5), k.rand(1.5, 3.8)); else if (kind < 0.7) { bags(k, x, zz, k.rand(2.6, 4), 1.05, k.rand(-0.25, 0.25)); both(x, zz, 2, 0.5, { crouch: true }); }
    else if (kind < 0.84) { const a = k.rand(-0.35, 0.35), l = k.rand(2.2, 3.4); ruin(k, x - Math.cos(a) * l, zz - Math.sin(a) * l, x + Math.cos(a) * l, zz + Math.sin(a) * l, k.rand(1.6, 2.6), [], 0.55); both(x, zz, l + 0.2, 0.4 + Math.abs(Math.sin(a)) * l); }
    else if (kind < 0.92) { crates(k, x, zz, k.rand(-0.3, 0.3)); both(x, zz, 2.1, 0.9, { crouch: true }); } else { hesco(k, x, zz, 3, "x"); both(x, zz, 1.9, 0.65, { crouch: true }); }
  }
  for (let i = 0; i < 130; i++) { const x = k.rand(-100, 100), z = k.rand(-140, 140); if (Math.abs(x - roadX(z)) < 4 || !free(x, z, 0.6)) continue; const thin = hard.height(x, z) > sand.height(x, z) - 0.1; if (thin || k.rand() < 0.2) k.prop("wild_rooibos_bush", ...on(x, z, -0.04), k.rand(0, 6.28), k.rand(0.5, 0.95)); }
  for (const [x, z] of [[-58, 30], [-75, -36], [-54, -70], [40, 12], [70, 74], [-78, 78], [66, -80], [38, -96]] as const) if (free(x, z, 1.2)) { k.prop("quiver_tree_01", ...on(x, z, -0.08), x, k.rand(1.3, 2)); claim(x, z, 1); }
  for (let i = 0; i < 260; i++) { const x = k.rand(-102, 102), z = k.rand(-150, 150), g = hard.height(x, z) > sand.height(x, z) || Math.abs(x - wadiX(z)) < 6; if (!g) continue; const s = 0.08 + 0.3 * k.rand() ** 3; k.box("cliff", x, ground(x, z) - s * 0.35, z, s * k.rand(0.9, 1.7), s, s * k.rand(0.8, 1.4), { yaw: k.rand(0, 6), pitch: k.rand(-0.4, 0.4), roll: k.rand(-0.4, 0.4), bevel: s * 0.24, solid: false }); }
}
/** The skyline, so you always know which way you're facing. */
function mesas(k: Kit) { [[0.35, 620, 80, 75], [0.8, 820, 50, 120], [1.45, 720, 110, 66], [1.78, 680, 34, 104], [2.45, 560, 50, 82], [2.72, 660, 26, 118], [3.3, 860, 140, 90], [4.05, 600, 60, 72], [4.62, 720, 96, 92], [4.95, 640, 30, 108], [5.7, 900, 130, 88]].forEach(([a, d, r, h], i) => mesa(k, Math.cos(a!) * d!, Math.sin(a!) * d!, r!, h!, i * 7.3)); }

function build(k: Kit) {
  posts.length = lanes.length = taken.length = turn = 0; spawns[0].length = spawns[1].length = 0;
  land(k); town(k); plane(k); road(k); pipeline(k); oil(k); archway(k);
  for (const f of [1, -1] as const) { hamlet(k, f); nests(k, f); camp(k, f); }
  crag(k, -80, 26, 2.8, 4.2); crag(k, -82, -28, 2.6, 4); scatter(k); mesas(k);
  const path = (xs: ((z: number) => number)): V3[] => [132, 112, 90, 66, 44, 22, 0, -22, -44, -66, -90, -112, -132].map((z) => on(xs(z), z));
  lanes.push(path(wadiX), path((z) => roadX(z) - 4.4), path((z) => 66 + 2 * Math.sin(z / 30)), [[-6, 131], [-20, 97], [-17, 76], [-12.6, 62], [4.5, 48.5]].map(([x, z]) => on(x!, z!)).concat(DITCH[0]!.slice(1, -1).map(([x, z, y]): V3 => [x, y, z]), [[15.5, -42.5], [14, -57], [-17, -76], [-20, -97], [-6, -131]].map(([x, z]) => on(x!, z!))), [[-48, 131], [-50, 106], [-52, 84], [-50, 54], [-50, 26], [-46, 4], [-52, -30], [-50, -54], [-52, -84], [-50, -106], [-48, -131]].map(([x, z]) => on(x!, z!)));
  for (const f of [1, -1] as const) for (const [x, z] of [[-3, 143], [10, 144], [-20, 142], [28, 145], [-46, 142.5], [54, 143]] as const) spawns[f > 0 ? 0 : 1].push(on(x, f * z));
  k.clip(-EDGE - 3, -EDGE, -6, 30, -170, 170); k.clip(EDGE, EDGE + 3, -6, 30, -170, 170); for (const f of [1, -1]) k.clip(-EDGE, EDGE, -6, 30, f > 0 ? END : -END - 3, f > 0 ? END + 3 : -END);
}

const dunes: MapPlan = {
  id: "dunes",
  sound: { music: "dunes", bed: "dunes" },
  bounds: { min: [-105, -5, -154], max: [105, 17, 154] },
  sky: { hdr: "syferfontein_18d_clear_puresky", sunAzimuth: 1.3, sunColor: [13.5, 10.2, 6.6], skyScale: 1.05 },
  look: { exposure: 0.64, fogDensity: 0.002, fogHeight: 5, fogTint: [1.1, 0.98, 0.84], shafts: 0.7, lift: [0, 0.002, 0.008], gain: [1.02, 1, 0.98], saturation: 1.08, bloom: 0.06, haze: 0.0011, gusts: 0.7 },
  wide: { cell: 1, roof: 14, reach: 2.2, snipers: 4 },
  uniform: { enemy: 0x33261f, friend: 0x8f8a6a },
  lanes,
  spawns,
  posts,
  menu: { pos: [-17, 13.5, 70], look: [6, 0, 0] },
  // wind over two crests, the wrecked plane and the derrick groaning in it
  ambience: [
    { cue: "wind", at: [-35, 6, 66], radius: 42, gain: 0.9 },
    { cue: "wind", at: [47, 6, -82], radius: 42, gain: 0.9 },
    { cue: "creak", at: [-40, 2.5, 0], radius: 24, gain: 0.8 },
    { cue: "creak", at: [95, 13, 6], radius: 28, gain: 0.5 },
  ],
  build,
};
export default dunes;
