import type { Kit, MapPlan } from "../kit";
import { block8, flat } from "../shapes";
import { container as boxed } from "../steelwork";
import * as buildings from "../parts/buildings";
import { beam, IRON, paint, prism, type V2, type V3 } from "../parts/forms";
import { ground, horizon, stones as scattered } from "../parts/ground";
import { clump, deadTree } from "../parts/green";
import { signboard, tubeLight } from "../parts/inside";
import { placed } from "../parts/mesh";
import { lit } from "../parts/moods";
import { Plan } from "../parts/plan";
import { gantry, pipes, tank } from "../parts/steel";
import * as vehicles from "../parts/vehicles";
import * as ways from "../parts/ways";
import * as yard from "../parts/yard";
import { luck, pare, seen, sizes } from "../parts/hand";
import { plane, standing, turbofan, type Badge, type Plane } from "./boneyard/planes";
import { face } from "./boneyard/skin";
import { barrel, mouths, squared, swap } from "./boneyard/solid";
import { cab, canDoors, clubroom, crushed, cutting, dado, parquet, weathered } from "./boneyard/works";

/*
 * Where airliners go when nobody wants them. Teams start at the z ends and everything mirrors across z = 0, except the livery.
 * From west to east: the scrap lane with the cutting shed in the middle of it, a train of fuselages you run through or along the top of, the old taxiway,
 * seven airliners parked wing to wing (their wings are one route from end to end, a jump between each), the dry wash, and the strip with the control tower.
 * In the middle stands the stack: eight fuselages piled like logs, tails planted on top, stairs up the inside.
 */
const { rail, takeoff } = ways, { barrels, barriers, lampPost, poles } = yard, plan = new Plan("mirror"), X = 94, Z = 144;
/** The shared part, with its smallest edges square. */
const plainer = <F extends (...a: never[]) => unknown>(part: F) => ((...a: Parameters<F>) => { let made: unknown; square(a[0] as unknown as Kit, () => { made = part(...a); }); return made; }) as unknown as F;
const boxTruck = plainer(vehicles.boxTruck), cars = plainer(vehicles.car), car: typeof cars = (...a) => pare(a[0], () => cars(...a), (_x, y) => y < -0.75), dumpTruck = plainer(vehicles.dumpTruck), excavator = plainer(vehicles.excavator), smallPlane = plainer(vehicles.smallPlane), van = plainer(vehicles.van);
/** Stones and cars without their undersides, which lie on the ground or a hand above it. */
const stones: typeof scattered = (...a) => pare(a[0], () => scattered(...a), (_x, y) => y < -0.75);
const crates = plainer(yard.crates), pallet = plainer(yard.pallet), landing = plainer(ways.landing), ramp = plainer(ways.ramp), stairs = plainer(ways.stairs), bridge = plainer(ways.bridge), building = plainer(buildings.building);
/** A sign that still reads the right way round on the mirrored side. */
function sign(f: Parameters<typeof signboard>[0], text: string, u: number, y: number, size: number, o: Parameters<typeof signboard>[5] = {}) {
  const put = () => signboard(f, text, u, y, size, o), back = plan.by(false, true); if (!back) put(); else if (f.side[0] === "z") plan.at({ x: 2 * u, flip: true }, put); else plan.at({ z: 2 * u, yaw: Math.PI, flip: true }, put);
}
const WING = 34, STEP = 37, GEAR = 3.35, TIP = GEAR - 1.05 + 0.93, BACK = GEAR + 1.95; // the parked row: where its fuselages cross, how far apart, and the heights of a wing tip and a cabin roof
const TUBE = 1.07, LOG = 3.8; // floor of a cabin lying on its belly, and how high its roof is
const washX = (z: number) => 63 - 3 * Math.cos((z / 72) * Math.PI);
const land = ground({
  x: [-X, X], z: [-Z, Z], s: "grit", height: () => 0, step: 2, steep: null, beyond: 200, rim: { h: 7, w: 26 },
  ways: [{ pts: [[-6, -Z - 60], [-6, 0], [-6, Z + 60]], w: 19, s: "tarmac", tint: 0xe8dccb, shoulder: 3 }, { pts: [[-66, -88], [-40, -114], [-6, -118]], w: 7, track: true, s: "cracked" }, { pts: [[-66, 88], [-40, 114], [-6, 118]], w: 7, track: true, s: "cracked" }],
  rivers: [{ pts: Array.from({ length: 27 }, (_, i): V2 => { const z = -Z - 12 + i * 12; return [washX(z), z]; }), w: 4.4, depth: 2, bank: 3.6, level: -0.32, dry: true, bed: "gravel" }],
  patches: [{ s: "cracked", where: (x, z) => 0.75 * Math.max(0, Math.sin(x / 13 + 1) * Math.cos(Math.abs(z) / 17)) }, { s: "sand", where: (x, z) => Math.max(0, Math.min(1, (Math.abs(x) - 82) / 8 + 0.4 * Math.sin(Math.abs(z) / 9))) }],
});

// ---------------------------------------------------------------- what planes come apart into
/** An upright tail fin with a flat foot, `h` high, in bands of colour, a disc on it if you like. It runs along local z. */
function fin(k: Kit, x: number, y: number, z: number, yaw: number, h: number, bands: number[], o: { disc?: number; lean?: number; /** only in the way, not in the picture */ unseen?: boolean } = {}) {
  swap(k, () => slab(k, x, y, z, yaw, h, bands, o), (g) => { if (!o.unseen) placed(g, [x, y, z], yaw, () => { const l = luck([0, 0, 0], 70), ink = bands[0]!; standing(g, h, bands, { ...o, badge: l.pick(BADGES), ink, name: l.pick(["AIR EGG", "LATE", "BUMP", "GUST", "NOPE"]) }); }); });
}
const BADGES: readonly Badge[] = ["sun", "bird", "star", "egg", "moon", "bolt"];
/** The same as feet and bullets know it. */
function slab(k: Kit, x: number, y: number, z: number, yaw: number, h: number, bands: number[], o: { disc?: number; lean?: number }) {
  const at = (u: number, v: number, w: number): V3 => { const c = Math.cos(yaw), s = Math.sin(yaw), lean = (o.lean ?? 0) * v; const a = w + lean; return [x + c * a + s * u, y + v, z - s * a + c * u]; }, n = bands.length, W = h * 0.028, u0 = (v: number) => -h * 0.42 + (v / h) * h * 0.12 - (v / h) * h * 0.2, u1 = (v: number) => h * 0.42 - (v / h) * h * 0.44;
  bands.forEach((tint, i) => { const a = (h * i) / n, b = (h * (i + 1)) / n, wa = W * (1 - (0.55 * a) / h), wb = W * (1 - (0.55 * b) / h); block8(k, "shipPaint", [at(u0(a), a, -wa), at(u0(a), a, wa), at(u1(a), a, wa), at(u1(a), a, -wa), at(u0(b), b, -wb), at(u0(b), b, wb), at(u1(b), b, wb), at(u1(b), b, -wb)], tint); });
  // the rudder's edge, and the badge
  for (const e of [-1, 1]) { const p = (v: number, t: number): V3 => at(u0(v) + h * t, v, e * (W * (1 - (0.55 * v) / h) + 0.012)), q = [p(h * 0.04, 0.13), p(h * 0.04, 0.142), p(h * 0.94, 0.092), p(h * 0.94, 0.08)]; flat(k, "tyre", e > 0 ? [q[3]!, q[2]!, q[1]!, q[0]!] : q, 0x303030, false); if (o.disc === undefined) continue; const c = h * 0.52, r = h * 0.13, ring = Array.from({ length: 18 }, (_, i): V3 => { const a = (i / 18) * 6.2832 * e; return at(h * 0.0 + Math.cos(a) * r, c + Math.sin(a) * r, e * (W * 0.86 + 0.02)); }); flat(k, "shipPaint", ring.reverse(), o.disc, false); }
}
/** A turbofan off its wing, on a cradle. Chest-high cover, 3 m long. */
function engine(k: Kit, x: number, z: number, yaw: number, tint = 0xc8ccd0) {
  plan.at({ x, z, yaw }, () => {
    const l = luck([0, 1, 0], 73); swap(k, () => {
    barrel(k, "shipPaint", mouths([[-1.7, 0.42], [-1.1, 0.62], [0.4, 0.86], [1.2, 0.9], [1.45, 0.8]], 0, 1.12, 0), tint);
    k.cyl("tyre", 0, 1.12, 1.455, 0.74, 0.74, 0.01, 16, { pitch: Math.PI / 2, solid: false, tint: 0x1c1c1c }); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; k.box("plating", Math.cos(a) * 0.38, 1.12 + Math.sin(a) * 0.38 - 0.05, 1.47, 0.66, 0.1, 0.02, { solid: false, bevel: 0, roll: a, tint: 0x9aa0a4 }); } k.cyl("plating", 0, 1.12, 1.47, 0.16, 0.03, 0.2, 10, { pitch: Math.PI / 2, solid: false, tint: 0xe8e8e0 });
    }, (g) => turbofan(g, [0, 1.12, -0.16], tint === 0xc8ccd0 ? l.pick([0xd4d8d8, 0xc0c8c8, 0xe0dccc]) : tint, l, { off: l.one(3), shut: l.one(5), short: 0.42 }));
    for (const u of [-0.8, 0.8]) { k.box("wood", 0, 0, u, 1.7, 0.16, 0.22, { tint: 0xb09878 }); for (const e of [-1, 1]) beam(k, paint("enamel", 0xc89a40), [e * 0.75, 0.14, u], [e * 0.5, 0.5, u], 0.1, 0.14); }
  });
}
/** Most of the triangles in small things are edges rounded by a centimetre or less, which nobody can make out. In here those come square. */
function square(k: Kit, make: () => void) { const own = k.box; k.box = function (s, x, y, z, w, h, d, o = {}) { if (Math.min(o.bevel ?? 1, w / 4, h / 4, d / 4) < 0.018) squared(this, s, x, y, z, w, h, d, o); else own.call(this, s, x, y, z, w, h, d, o); }; try { make(); } finally { k.box = own; } }
/** A shipping container. Its roof and ceiling are pressed 16 mm deep, which shows as well on the scan as folded, and costs hundreds of triangles less. */
function container(...a: Parameters<typeof boxed>) {
  const k = a[0], own = k.poly, lids = new Map<number, [V3, V3, number]>(); k.poly = function (s, pts, n, uv, tint, solid, soup) {
    const up = typeof n[1] === "number" ? n[1] : 0; if (soup !== false || Math.abs(up) < 0.2) { own.call(this, s, pts, n, uv, tint, solid, soup); return; }
    const l = lids.get(Math.sign(up)) ?? [[Infinity, -9, Infinity], [-Infinity, -9, -Infinity], tint ?? 0xffffff]; for (const p of pts) { l[0] = [Math.min(l[0][0], p[0]), Math.max(l[0][1], p[1]), Math.min(l[0][2], p[2])]; l[1] = [Math.max(l[1][0], p[0]), Math.max(l[1][1], p[1]), Math.max(l[1][2], p[2])]; } lids.set(Math.sign(up), l);
  }; try { square(k, () => boxed(...a)); } finally { k.poly = own; }
  seen(k, (g) => { for (const [up, [p, q, tint]] of lids) { const y = Math.max(p[1], q[1]), c: V3[] = [[p[0], y, q[2]], [q[0], y, q[2]], [q[0], y, p[2]], [p[0], y, p[2]]], along = q[0] - p[0] > q[2] - p[2]; if (up < 0) c.reverse(); face(g, "profile", c, tint, c.map((v) => (along ? [v[0], v[2]] : [v[2], v[0]]))); } });
}
/** A shipping container nobody sees up close: ribbed sheet, corner posts, doors. */
function can(k: Kit, x: number, y: number, z: number, axis: "x" | "z", tint: number, L = 12.19) {
  const X1 = axis === "x", w = X1 ? L : 2.44, d = X1 ? 2.44 : L; k.box("profile", x, y + 0.1, z, w - 0.08, 2.46, d - 0.08, { tint, bevel: 0 }); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box("shipPaint", x + a * (w / 2 - 0.08), y, z + b * (d / 2 - 0.08), 0.17, 2.6, 0.17, { tint, solid: false, bevel: 0 });
  for (const h of [0, 2.44]) for (const e of [-1, 1]) { k.box("shipPaint", x, y + h, z + e * (d / 2 - 0.05), w, 0.16, 0.1, { tint, solid: false, bevel: 0 }); k.box("shipPaint", x + e * (w / 2 - 0.05), y + h, z, 0.1, 0.16, d, { tint, solid: false, bevel: 0 }); } for (const e of [-0.7, -0.25, 0.25, 0.7]) k.box("plating", x + (X1 ? w / 2 + 0.02 : e), y + 0.1, z + (X1 ? e : d / 2 + 0.02), 0.05, 2.4, 0.05, { tint: 0xc0c8c8, solid: false, bevel: 0 });
  seen(k, (g) => canDoors(g, x, y, z, X1, tint, L));
}
/** Aircraft skin crushed into cubes and piled, `rows` high. */
function bales(k: Kit, x: number, z: number, yaw: number, n: number, rows = 2) {
  const S = 1.25; plan.at({ x, z, yaw }, () => { swap(k, () => { for (let r = 0; r < rows; r++) for (let i = 0; i < n - r; i++) { const u = (i - (n - r - 1) / 2) * S * 1.03; k.box(k.pick(["stained", "plating", "plating"] as const), u, r * 0.98, k.rand(-0.06, 0.06), S, 0.97, S * 0.96, { yaw: k.rand(-0.05, 0.05), bevel: 0.09, tint: k.pick([0xe8ecee, 0xc8d0d4, 0xd8b8a8, 0xa8c0d0, 0xe0d8c0]) }); for (const e of [-0.35, 0.35]) k.box("plating", u + e, r * 0.98 - 0.004, 0, 0.04, 0.985, S * 0.99, { solid: false, bevel: 0, tint: 0x6a6258 }); } }, (g) => { for (let r = 0; r < rows; r++) for (let i = 0; i < n - r; i++) { const u = (i - (n - r - 1) / 2) * S * 1.03, l = luck([u, r, 0], 75); placed(g, [u, r * 0.98, 0], l(-0.045, 0.045), () => crushed(g, 0, 0, S, 0.97, l, { lid: r === rows - 1 || i === 0 || i === n - r - 1, open: [...(i ? [] : [-1 as const]), ...(i < n - r - 1 ? [] : [1 as const])] })); } }); });
}
/** Part of an airliner on its own, its middle at x, z. */
function piece(k: Kit, part: "nose" | "cabin" | "tail" | "left" | "right", x: number, y: number, z: number, yaw: number, o: Plane = {}) {
  const [a, b] = { nose: [0, 11.4], cabin: [0, 0], tail: [0, -13], left: [-8, -1.4], right: [8, -1.4] }[part] as V2, c = Math.cos(yaw), s = Math.sin(yaw); plane(k, [x - c * a - s * b, y, z + s * a - c * b], yaw, { worn: 0.5, parts: [part], ...o });
}
/** Steps up one side: two flights with a landing between, climbing `rise` in all. The foot is at x, z and it climbs toward z+, then back. */
function switchback(k: Kit, x: number, y: number, z: number, rise: number, w = 1.3): V3 {
  const h = rise / 2, [, , top] = stairs(k, x, y, z, "z+", w, h, { kind: "iron", rails: [1, -1] }); landing(k, x - w / 2, x + w * 1.5 + 0.1, y + h, top, top + 1.4, { rails: ["x0", "x1", "z1"], legs: y }); return stairs(k, x + w + 0.1, y + h, top, "z-", w, h, { kind: "iron", rails: [1, -1] });
}

// ---------------------------------------------------------------- the row with its wings on
const LIVERY: [number, number, number][] = [[0xf0ece0, 0xd06a2c, 0xf0ece0], [0xe8f0f0, 0x2f7f8f, 0xe8d8a0], [0xf4f0e4, 0xb03a34, 0xf0c048], [0xe4e8f0, 0x3a4a8a, 0xf0ece0]];
function parked(k: Kit, i: number, z: number) {
  const [tint, stripe, disc] = LIVERY[i]!, yaw = -Math.PI / 2; const look: Plane = { gear: true, tint, stripe, second: disc, tall: true, airline: i, badge: BADGES[i]! }; if (i) plane(k, [WING, 0, z], yaw, { ...look, worn: 0.4, seats: i !== 2 }); else {
    // the one in the middle has been cut: the cabin is gone and its wings are held up on a trestle
    plane(k, [WING, 0, z], yaw, { ...look, worn: 0.6, parts: ["left", "right", "tail"] });
    for (const x of [WING - 1.6, WING + 2.6]) for (const e of [-1, 1]) { k.box("wood", x, 0, z + e * 1.1, 0.3, GEAR - 1.4, 0.3, { tint: 0xb09878 }); beam(k, paint("wood", 0xb09878), [x, 0.2, z - 1.1 * e], [x, GEAR - 1.5, z + 1.1 * e], 0.08, 0.16); } k.slab("plating", WING - 2.4, WING + 3.4, GEAR - 1.35, GEAR - 0.76, z - 1.6, z + 1.6, { tint: 0xd8dcd8 }); k.slab("woodLight", WING - 0.4, WING + 1.6, GEAR - 0.77, GEAR - 0.72, z - 1.7, z + 1.7, { bevel: 0, tint: 0xd8c4a8 });
  }
  fin(k, WING + 15.2, BACK - 1.1, z, -Math.PI / 2 + Math.PI / 2 * 2, 5.4, [stripe, stripe, tint, stripe], { disc, unseen: true });
  if (!i) return;
  // a gangway over its back, so the wings are one road
  const y0 = GEAR - 0.75, x = WING + 0.6, m = paint("woodLight", 0xd8c4a8); landing(k, x - 0.9, x + 0.9, BACK + 0.03, z - 1.1, z + 1.1, { kind: "wood" });
  for (const e of [-1, 1]) { ramp(k, [x, y0 + 0.2, z + e * 5.2], [x, BACK + 0.03, z + e * 1.1], 1.8, { m, rails: false }); for (const u of [-0.8, 0.8]) k.box("wood", x + u, y0, z + e * 2.7, 0.12, 1.5, 0.12, { tint: 0x9a7a5c, solid: false }); }
  // and a loading ramp up to the back edge of one
  ramp(k, [WING + 9, 0, z - 8.5], [WING + 4.2, GEAR - 0.36, z - 8.5], 2.4, { m, rails: false }); for (const u of [-1, 1]) k.box("wood", WING + 5.4, 0, z - 8.5 + u, 0.14, 2.1, 0.14, { tint: 0x9a7a5c });
}
/** Between two wing tips: a work stand you land on, with stairs from the ground. */
function stand(k: Kit, z: number) {
  const a = z - 1.65, b = z + 1.65, x0 = WING + 2.9, x1 = WING + 6.1; landing(k, x0, x1, TIP, a, b, { legs: 0, rails: ["x0"], tint: 0xc89a40 }); for (const e of [a, b]) takeoff(k, [x0 + 0.2, e], [x1 - 0.1, e], TIP);
  const run = TIP * 1.42; stairs(k, x1 + run, 0, z, "x-", 1.5, TIP, { kind: "iron", rails: [1, -1], tint: 0xc89a40 }); for (const e of [-1, 1]) rail(k, [x1 - 0.04, TIP, z + e * 1.6], [x1 - 0.04, TIP, z + e * 0.8], "iron", 0xc89a40);
}
function row(k: Kit) {
  for (const i of [1, 2, 3]) { parked(k, i, i * STEP); stand(k, (i - 0.5) * STEP); }
  // the last wing comes down to the ground by a boarding stair
  const end = 3 * STEP + 14.5; landing(k, WING + 3.4, WING + 5.6, TIP, end, end + 1.4, { rails: ["x1", "z1"], legs: 0 }); stairs(k, WING + 3.4 - TIP * 1.42, 0, end + 0.7, "x+", 1.4, TIP, { kind: "iron", rails: [1, -1] });
  // chocks, trolleys and what's been taken out, under the wings
  for (const [x, z, y] of [[28, 24, 0.3], [30.5, 50, 1.2], [38, 62, -0.6], [29, 88, 2.2], [41, 98, 0.2]] as const) engine(k, x, z, y, k.pick([0xc8ccd0, 0xd06a2c, 0x2f7f8f, 0xb03a34]));
  crates(k, [44, 0, 28], 0.4, 4); pallet(k, [28, 0, 65], 0.3, { n: 2, load: "boxes" }); barrels(k, [26, 0, 98], 4); crates(k, [27, 0, 38], 1.9, 5); bales(k, 43, 80, 0.1, 3); barrels(k, [46, 0, 44], 5); car(k, [52, 0, 56], 0.2, { kind: "pickup", tint: 0xd8c070, worn: 0.5 }); van(k, [53, 0, 92], 2.9, { tint: 0xe8e6e0, worn: 0.4 }); bales(k, 51, 20, 1.5, 4, 2); pipes(k, [[55, 0.2, 100], [55, 0.2, 112]], 0.18, { n: 3 });
}

// ---------------------------------------------------------------- the train of fuselages
/** Yellow paint where a jump starts. On a bare roof it follows the curve instead of lying flat over it. */
function footholds(k: Kit, curved: boolean, x: number, z: number, flatly: () => void) {
  if (!curved) { flatly(); return; } swap(k, flatly, (g) => { const l = luck([x, LOG, z], 74), R = 1.932, c = LOG - 1.95; for (let i = 0; i < 5; i++) { if (l.one(8)) continue; const a = -0.4 + i * 0.17, b = a + 0.12, P = (t: number, w: number): V3 => [x + Math.sin(t) * R, c + Math.cos(t) * R, z + w]; face(g, "limewash", [P(a, 0.07), P(b, 0.07), P(b, -0.07), P(a, -0.07)], 0xe8b43c); } });
}
const TRAIN: [x: number, z: number, stripe: number, seats: boolean][] = [[-37, 10.5, 0x2f7f8f, false], [-39, 31.5, 0xd06a2c, true], [-37, 52.5, 0x3a4a8a, false], [-39, 73.5, 0xb03a34, true], [-37, 94.5, 0x4a7a4a, false]];
function train(k: Kit) {
  TRAIN.forEach(([x, z, stripe, seats], i) => {
    piece(k, "cabin", x, 0, z, 0, { stripe, seats, lit: i % 2 === 0, tint: [0xf0ece0, 0xe4e8ec, 0xf4ecd8, 0xe8f0f0, 0xf0f0ec][i], worn: 0.5, airline: i + 3, inside: (["bare", undefined, "home", undefined, "masks"] as const)[i] }); for (const e of [-1, 1]) for (const u of [-6, 6]) k.box("wood", x + e * 1.5, 0, z + u, 0.5, 0.5, 0.9, { tint: 0xa89070, solid: false });
    if (!seats) { for (const [u, v, a] of [[-0.95, -4, 0.2], [1.0, 1, -0.1], [-0.95, 4.6, 0]] as const) { k.prop("old_military_crate", x + u, TUBE, z + v, a + Math.PI / 2); if (v > 0) k.prop("cardboard_box_01", x + u, TUBE + 0.31, z + v, a); } }
    for (const e of [-1, 1]) if (i || e > 0) footholds(k, e < 0, x, z - 8.9, () => takeoff(k, [x - 0.7, z + e * 8.9 + (e > 0 ? 1.3 : 0)], [x + 0.7, z + e * 8.9 + (e > 0 ? 1.3 : 0)], LOG + (e > 0 ? 0.06 : 0)));
    // a springboard on the end of each roof: without it the gap is too far for a plain sprint
    k.box("woodLight", x + Math.sign(-38 - x) * 0.3, LOG - 0.06, z + 8.8, 1.9, 0.12, 3, { tint: 0xd8c4a8, bevel: 0.02 }); seen(k, (g) => { for (const u of [-1, 1]) for (const v of [7.6, 8.8]) { const q = x + Math.sign(-38 - x) * 0.3 + u * 0.8, d = Math.min(1.9, Math.abs(q - x)); g.box("wood", q, LOG - 1.95 + Math.sqrt(3.72 - d * d) - 0.04, z + v, 0.14, 1.95 - Math.sqrt(3.72 - d * d) - 0.02, 0.5, { bevel: 0, tint: 0x9a7a5c }); } });
    // boards from one to the next, and a way down to the ground beside them
    if (i + 1 < TRAIN.length) { const s = i % 2 ? 1 : -1, g = z + 10.5; landing(k, -40.2, -35.8, TUBE, g - 1.52, g + 1.52, { kind: "wood", legs: 0 }); for (const e of [-1, 1]) ramp(k, [-38 + e * 4.3, 0, g], [-38 + e * 2.2, TUBE, g], 2, { m: paint("woodLight", 0xd8c4a8) }); if (s > 0) barrels(k, [-33, 0, g - 3], 3); }
  });
  ramp(k, [-37, 0, 106.2], [-37, TUBE, 103.5], 2.4, { m: paint("woodLight", 0xd8c4a8) });
  piece(k, "nose", -30, 0, 112, 2.5, { stripe: 0x4a7a4a }); piece(k, "tail", -45, 0, 62, 0.4, { stripe: 0x3a4a8a, tint: 0xf4ecd8 }); fin(k, -31, 0, 42, 0.25, 6.4, [0xd06a2c, 0xf0ece0, 0xd06a2c, 0xf0ece0], { lean: 0.05 }); fin(k, -30.6, 0, 84, -0.3, 6.8, [0xb03a34, 0xb03a34, 0xf0c048], { disc: 0xf4f0e4, lean: -0.05 });
  crates(k, [-32, 0, 63], 0.4, 4); engine(k, -44, 41, 0.1, 0xd06a2c); engine(k, -44.5, 85, 1.4); bales(k, -31.5, 22, 1.4, 4); barrels(k, [-44, 0, 25], 5);
}

// ---------------------------------------------------------------- the taxiway
function taxiway(k: Kit) {
  // one lies right across it, broken in two: through the doors, over the top or round the ends
  piece(k, "cabin", -8, 0, 46, Math.PI / 2 + 0.08, { stripe: 0xb03a34, tint: 0xf4f0e4 }); piece(k, "tail", 9.5, 0, 50, -Math.PI / 2 - 0.35, { stripe: 0xb03a34, tint: 0xf4f0e4 }); fin(k, 14.5, 1.6, 51.8, -Math.PI / 2 - 0.35, 6.4, [0xb03a34, 0xf4f0e4, 0xb03a34, 0xb03a34], { disc: 0xf0c048 });
  ramp(k, [1.4, 0, 45.2], [-0.9, TUBE, 45.4], 2.2, { m: paint("plating", 0xd0d4d4) }); ramp(k, [-17.3, 0, 46.8], [-15.0, TUBE, 46.6], 2.2, { m: paint("plating", 0xd0d4d4) });
  piece(k, "left", -4, -0.35, 26, 0.5, { stripe: 0x2f7f8f, tint: 0xe8f0f0 }); piece(k, "right", 2, -0.35, 82, 2.0, { stripe: 0x3a4a8a, tint: 0xe4e8f0 });
  fin(k, 8, 0, 27, 1.3, 7.2, [0x2f7f8f, 0x2f7f8f, 0xe8d8a0, 0x2f7f8f], { disc: 0xf4f0e4 }); fin(k, -15, 0, 68, 1.2, 7, [0x3a4a8a, 0xe4e8f0, 0x3a4a8a]); fin(k, 8.5, 0, 103, 1.75, 7.6, [0xf0c048, 0xf0c048, 0x4a7a4a, 0xf0c048], { disc: 0x4a7a4a });
  excavator(k, [-12, 0, 97], 2.6, { tint: 0xe0a020, worn: 0.4, reach: 0.8 }); dumpTruck(k, [4.6, 0, 66], 0.16, { tint: 0xe0a020, worn: 0.4 }); bales(k, -2.5, 97, 0.08, 5, 3); bales(k, -16, 82, 1.4, 4); bales(k, 11, 88, 1.2, 4); engine(k, -17.5, 32, 0.7, 0x2f7f8f); engine(k, 13, 38, 2.6); engine(k, -1, 60, 1.3, 0xb03a34); crates(k, [15.5, 0, 74], 0.2, 4); barriers(k, land, [[-14, 112], [-4, 112]]); barriers(k, land, [[2, 114.5], [12, 114.5]]); car(k, [14, 0, 118], 0.7, { kind: "saloon", worn: 0.8, tint: 0xb8a888, flat: true });
  for (const [x, z] of [[-21, 58], [-22, 104], [19.5, 60], [18, 100]] as const) lampPost(k, [x, 0, z], x < 0 ? Math.PI / 2 : -Math.PI / 2, { h: 8 });
}

// ---------------------------------------------------------------- west: scrap. East: the wash and the light aircraft
function scrap(k: Kit) {
  const RED = 0xa8503c, TEAL = 0x3f7f86, SAND = 0xc8b48c; container(k, -58, 0, 50, 12.19, "z", { tint: RED, brand: "KELP", open: true }); can(k, -58, 2.6, 47, "z", SAND, 6.06); container(k, -71, 0, 63, 12.19, "x", { tint: TEAL, open: true }); container(k, -83, 0, 87, 12.19, "z", { tint: SAND, open: true }); can(k, -62, 0, 101, "x", RED); can(k, -59, 2.6, 101, "x", TEAL, 6.06);
  for (const [x, z, a, n, r] of [[-80, 34, 0.1, 5, 3], [-66, 38, 1.5, 4, 2], [-85, 52, 0.2, 5, 4], [-68, 82, 0.4, 5, 3], [-54, 74, 1.4, 4, 2], [-78, 107, 0.1, 6, 3], [-52, 90, 0.2, 3, 2]] as const) bales(k, x, z, a, n, r);
  // the mountain of wings nobody has got to yet
  piece(k, "right", -80, -0.3, 70, 0.3, { stripe: 0xf0c048, tint: 0xf0ece0 }); piece(k, "left", -79, 0.55, 72, 2.7, { stripe: 0x3a4a8a, roll: 0.05 }); piece(k, "nose", -63, 0, 116, 1.0, { stripe: 0xd06a2c }); fin(k, -88, 0, 98, 0.3, 7.4, [0x4a7a4a, 0xf0ece0, 0x4a7a4a, 0x4a7a4a], { disc: 0xf0ece0 }); fin(k, -64, 0, 27.5, 1.35, 6.6, [0xd06a2c, 0xd06a2c, 0xf0ece0]);
  engine(k, -74, 48, 0.3); engine(k, -70, 48.6, 0.24, 0xb03a34); engine(k, -66, 49, 0.2); engine(k, -74, 94, 1.2, 0x2f7f8f); boxTruck(k, [-52, 0, 112], 0.3, { tint: 0x4a6a4a, box: 0xe0dccc, open: true, worn: 0.5 }); crates(k, [-56, 0, 62], 0.3, 4); barrels(k, [-88, 0, 62], 6); barrels(k, [-54, 0, 34], 4); pallet(k, [-60, 0, 88], 0.2, { load: "boxes" }); tank(k, -88, 0, 113, { r: 1.5, high: 2.2, legs: 2.2, steel: true, tint: 0xd8d0c0 }); smallPlane(k, [-72, 0, 119], 2.2, { stripe: 0xb43a32, worn: 0.5 });
}
function strip(k: Kit) {
  for (const [x, z, a, s] of [[83, 26, -1.75, 0xb43a32], [82, 42, -1.5, 0x2f5f8f], [84, 58, -1.65, 0xd98a2a], [81.5, 92, -1.2, 0x4a7a4a]] as const) smallPlane(k, [x, 0, z], a, { stripe: s, worn: 0.35 }); smallPlane(k, [84, 0.2, 108], 0.8, { stripe: 0x2f5f8f, worn: 0.8, roll: 0.2 });
  // the flying club that went first
  building(k, { x0: 75, x1: 87.4, z0: 68, z1: 78, floors: 1, style: { ...buildings.STYLES.shed, roof: { kind: "flat", m: paint("tarRoof") }, storey: 3.6 }, doors: [["x-", 73], ["z-", 81], ["z+", 78]], windows: [["x-", 70.4], ["z-", 77.4]], stairs: [{ side: "x+", from: 69.4, toward: "+" }], dress: ["office"] }); sign({ k, side: "x-", at: 75 }, "FLYING CLUB", 73, 2.75, 0.42, { board: paint("wood", 0xb43a32) }); seen(k, clubroom);
  tank(k, 77, 0, 51, { r: 1.5, high: 2.6, legs: 0, steel: true }); tank(k, 77, 0, 55, { r: 1.5, high: 2.6, legs: 0, steel: true, tint: 0xd8c8a0 }); pallet(k, [73, 0, 35], 0.2, { load: "sacks" }); crates(k, [73, 0, 86], 0.6, 4); barrels(k, [73, 0, 19], 5); bales(k, 74, 101, 0.3, 4); bales(k, 58, 122, 0.1, 5); car(k, [74, 0, 63], 0.1, { kind: "estate", worn: 0.6, tint: 0x8aa4a0 }); boxTruck(k, [75, 0, 118], 2.6, { tint: 0xb43a32, box: 0xd8dcd8, open: true, worn: 0.5 }); container(k, 88, 0, 122, 12.19, "z", { tint: 0x3f7f86, open: true });
  // ways over the wash, and things that rolled into it
  for (const z of [30, 84]) { const x = washX(z); bridge(k, [x - 6.4, 0.03, z], [x + 6.4, 0.03, z], { kind: "plank", w: 2.6, bed: -2.4 }); }
  piece(k, "cabin", washX(57), -2.15, 57, 0.06, { stripe: 0x4a7a4a, seats: false, lit: true, worn: 0.9 }); for (const e of [-1, 1]) ramp(k, [washX(57) + e * 0.67, -2.36, 57 + e * 11.6], [washX(57) + e * 0.54, TUBE - 2.15, 57 + e * 9], 2.2, { m: paint("plating", 0xd0d4d4) }); engine(k, washX(110) + 0.5, 110, 0.3); bales(k, washX(18) - 0.6, 18, 0.2, 2, 1); barrels(k, [washX(98) + 1, -2.3, 98], 3); stones(k, land, washX(40), 40, 4, 16); stones(k, land, washX(72), 72, 5, 16); stones(k, land, washX(124), 124, 5, 16);
}
/** Post and wire round the edge, some of the posts leaning. */
function wires(k: Kit, a: V2, b: V2) {
  const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5), at = (i: number, up: number): V3 => { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n; return [x, land.y(x, z) + up, z]; };
  for (let i = 0; i <= n; i++) { const [x, y, z] = at(i, -0.2); k.box("wood", x, y, z, 0.13, 2.1, 0.13, { solid: false, bevel: 0, tint: 0xb8a48c, roll: k.rand(-0.07, 0.07) }); if (i < n) for (const h of [0.5, 1.05, 1.6]) swap(k, () => beam(k, paint("rubber", 0xb0a8a0), at(i, h), at(i + 1, h - 0.04), 0.022), (g) => { const a = at(i, h), b = at(i + 1, h - 0.04), [dx, dz] = [b[0] - a[0], b[2] - a[2]], m = Math.hypot(dx, dz), P = (p: V3, u: number, v: number): V3 => [p[0] - (dz / m) * u, p[1] + v, p[2] + (dx / m) * u], c: V2[] = [[-0.013, -0.008], [0.013, -0.008], [0, 0.013]]; c.forEach(([u, v], j) => { const [u2, v2] = c[(j + 1) % 3]!; face(g, "rubber", [P(a, u, v), P(b, u, v), P(b, u2, v2), P(a, u2, v2)].reverse(), 0xb0a8a0); }); }); }
}
/** Where each side gets up: huts and containers between it and the field. */
function camp(k: Kit) {
  const own = plan.by(0xc8503c, 0x2f7f90), pale = plan.by(0xe8d8b8, 0xc8dce0); can(k, -20, 0, 126, "x", own); can(k, -7, 0, 126.6, "x", pale); can(k, 6, 0, 126, "x", own); container(k, -13, 2.6, 126.2, 12.19, "x", { tint: pale, brand: plan.by("RUST", "TIDE") }); container(k, 25, 0, 131, 12.19, "x", { tint: own, open: true }); container(k, -39, 0, 128, 12.19, "x", { tint: pale, open: true }); can(k, 42, 0, 128, "x", pale);
  building(k, { x0: -4, x1: 8, z0: 134, z1: 142, floors: 1, style: { ...buildings.STYLES.shed, wall: paint("profile", pale), roof: { kind: "gable", m: paint("corrugated", own), pitch: 0.35, over: 0.4 } }, doors: [["z-", 2], ["x-", 138.4]], dress: ["barracks"], ridge: "x" });
  fin(k, -27, 0, 131, 0.2, 8, plan.by([0xc8503c, 0xf0ece0, 0xc8503c, 0xc8503c], [0x2f7f90, 0xf0ece0, 0x2f7f90, 0x2f7f90]), { disc: 0xf0ece0 }); fin(k, 16, 0, 130, -0.2, 8, plan.by([0xc8503c, 0xc8503c, 0xf0ece0], [0x2f7f90, 0x2f7f90, 0xf0ece0]));
  van(k, [-15, 0, 138], 1.2, { tint: pale, worn: 0.3 }); car(k, [21, 0, 139], 1.8, { kind: "pickup", tint: own, worn: 0.4 }); crates(k, [-22, 0, 139], 0.2, 5); barrels(k, [13, 0, 141], 5); pallet(k, [12, 0, 135.4], 0.3, { load: "sacks" }); lampPost(k, [-9, 0, 131], 0, { on: true }); k.prop("portable_generator", 9.4, 0, 137, 0.4); tank(k, -31, 0, 139, { r: 1.5, legs: 3.4, high: 2.4 });
  sign({ k, side: "z+", at: 127.9 }, plan.by("NO REFUNDS", "NO RETURNS"), -13, 3.3, 0.6, { board: paint("wood", own) });
  wires(k, [-X + 0.6, 143.4], [X - 0.6, 143.4]); for (const s of [-1, 1]) wires(k, [s * (X - 0.6), 1.5], [s * (X - 0.6), 143.4]); poles(k, land, [[-91, 140], [-91, 96], [-91, 52], [-91, 8]]);
}
function dress(k: Kit) {
  for (let i = 0; i < 90; i++) { const x = k.rand(-X + 3, X - 3), z = k.rand(3, Z - 3); if (Math.abs(x + 6) < 11 && k.rand() > 0.15) continue; if (k.rand() < 0.5) k.prop("wild_rooibos_bush", x, land.y(x, z) - 0.03, z, k.rand(0, 6), k.rand(0.3, 0.75)); else { const grow = () => clump(k, land.at(x, z), "straw", k.rand(0.8, 1.6)); if (x > -90 && x < -56 && z < 22) swap(k, grow, () => {}); else grow(); } }
  for (const [x, z] of [[-24, 74], [21, 112], [57, 48], [-50, 120], [70, 112], [-48, 50], [20, 20], [-20, 118]] as const) stones(k, land, x, z, 3, 9); deadTree(k, land.at(71, 45), { h: 5 }); deadTree(k, land.at(-49, 103), { h: 4.4 });
}

// ---------------------------------------------------------------- the middle
/** Eight fuselages piled like logs, a stair up the hollow, five tails on the roof. */
function stack(k: Kit) {
  const cx = -6, S = 7, H = LOG, C = [0xd06a2c, 0x2f7f8f, 0xb03a34, 0x3a4a8a, 0xf0c048, 0x4a7a4a, 0x2f7f8f, 0xd06a2c];
  for (let t = 0; t < 4; t++) for (const e of [-1, 1]) { const i = t * 2 + (e > 0 ? 1 : 0), o = { stripe: C[i], tint: [0xf0ece0, 0xe4e8ec, 0xf4ecd8, 0xe8f0f0][(i * 3) % 4], seats: false, lit: t % 2 === 0, worn: 0.5 }; if (t % 2) piece(k, "cabin", cx, H * t, e * S, Math.PI / 2, o); else piece(k, "cabin", cx + e * S, H * t, 0, 0, o); }
  for (const e of [-1, 1]) for (const g of [-1, 1]) ramp(k, [cx + e * S, 0, g * 11.4], [cx + e * S, TUBE, g * 9], 2.4, { m: paint("plating", 0xd0d4d4) });
  // the stair: up one side, back the other, four times
  const run = H * 1.42, a = -run / 2, b = run / 2, D = 1.5;
  for (let t = 0; t < 4; t++) { const up = t % 2 === 0; stairs(k, cx + (up ? -0.8 : 0.8), H * t, up ? a : b, up ? "z+" : "z-", 1.4, H, { kind: "iron", rails: [1, -1], tint: 0xc89a40 }); }
  for (const t of [0, 2]) { const y = H * (t + 1); landing(k, cx - 6.7, cx + 6.7, y + 0.02, b, b + D, { tint: 0xc89a40 }); landing(k, cx - 6.7, cx - 2.2, y + 0.02, -4.2, b, { tint: 0xc89a40 }); landing(k, cx + 2.2, cx + 6.7, y + 0.02, -4.2, b, { tint: 0xc89a40 }); for (const e of [-1, 1]) rail(k, [cx + e * 2.24, y, -4.1], [cx + e * 2.24, y, b - 0.1], "iron", 0xc89a40); }
  { const y = H * 2; landing(k, cx - 2, cx + 2, y + 0.02, a - 4, a, { tint: 0xc89a40 }); landing(k, cx + 2, cx + 3.6, y + 0.02, a - D, 6.7, { tint: 0xc89a40 }); landing(k, cx - 3.6, cx - 2, y + 0.02, a - D, 6.7, { tint: 0xc89a40 }); landing(k, cx - 2, cx + 2, y + 0.02, b + 0.1, 6.7, { tint: 0xc89a40 }); for (const e of [-1, 1]) rail(k, [cx + e * 2.04, y, a], [cx + e * 2.04, y, b + 0.1], "iron", 0xc89a40); rail(k, [cx - 2, y, b + 0.14], [cx + 2, y, b + 0.14], "iron", 0xc89a40); }
  // the roof
  const y = H * 4, w = { kind: "steel" as const, tint: 0xc89a40 }; landing(k, cx - 6.4, cx, y + 0.02, -6.7, 6.7, w); landing(k, cx + 1.6, cx + 6.4, y + 0.02, -6.7, 6.7, w); landing(k, cx, cx + 1.6, y + 0.02, -6.7, a, w); landing(k, cx, cx + 1.6, y + 0.02, b - 0.8, 6.7, w); rail(k, [cx + 0.02, y, a + 0.1], [cx + 0.02, y, b - 0.8], "iron", 0xc89a40); rail(k, [cx + 1.6, y, a + 0.1], [cx + 1.6, y, b - 0.8], "iron", 0xc89a40); rail(k, [cx, y, b - 0.8], [cx + 1.6, y, b - 0.8], "iron", 0xc89a40);
  for (const t of [1, 3]) for (const [px, pz] of [[-6.4, -4.2], [6.4, -4.2], [-6.4, 4.2], [6.4, 4.2]] as const) swap(k, () => k.box("enamel", cx + px, H * t - 0.6, pz, 0.2, H * 0.98, 0.2, { tint: 0xc89a40 }), (g) => g.slab("enamel", cx + px - 0.1, cx + px + 0.1, H * t - 0.12, H * t - 0.6 + H * 0.98, pz - 0.1, pz + 0.1, { tint: 0xc89a40 }));
  fin(k, cx, y - 0.3, -5.6, Math.PI / 2, 9.6, [0xd06a2c, 0xd06a2c, 0xf0ece0, 0xd06a2c, 0xd06a2c], { disc: 0xf0ece0 }); fin(k, cx - 5.4, y - 0.3, 1.6, 0.12, 7.6, [0x2f7f8f, 0x2f7f8f, 0xe8d8a0, 0x2f7f8f], { disc: 0xe8d8a0 }); fin(k, cx + 5.4, y - 0.3, 1.2, -0.1, 8.4, [0xb03a34, 0xf4f0e4, 0xb03a34, 0xb03a34], { disc: 0xf0c048 }); fin(k, cx - 1.6, y - 0.3, 5.7, Math.PI / 2 + 0.06, 7, [0x3a4a8a, 0x3a4a8a, 0xf0c048], { disc: 0xf0c048 });
  for (const [x, z] of [[-3.4, -3], [3.6, -2.6], [3.5, 4.2], [-3.2, 3.6]] as const) k.prop("old_military_crate", cx + x, y + 0.02, z, 0.2 + x);
  for (const e of [-1, 1]) { plan.post([cx + 3.4, y, e * 2.2], [cx + 4, y, e * 4.6], { marksman: true }); plan.post([cx - 3.4, y, e * 2.2], [cx - 3.8, y, e * 4.6], { marksman: true }); plan.post([cx + 5.4, H, e * 1.6], [cx + 5.8, H, e * 3.2]); plan.post([cx - 7, TUBE, e * 5], [cx - 7, TUBE, e * 8]); }
}
function tower(k: Kit) {
  const cx = 80, y = 10.8, W = 4.5, G = 6.1, st: buildings.Style = { ...buildings.STYLES.modern, wall: paint("concrete", 0xf0e6d8), upper: paint("concrete", 0xf0e6d8), storey: 3.6, window: { ...buildings.STYLES.modern.window, w: 1.1, h: 1.5, every: 4.4 } };
  const walls = building(k, { x0: cx - W, x1: cx + W, z0: -W, z1: W, floors: 3, style: st, doors: [["x-", 0], ["z-", cx - 2], ["z+", cx - 2]], windows: [["z-", cx - 1, 1], ["z+", cx - 1, 1], ["x-", 0, 2]], stairs: [{ side: "x+", from: -3.4, toward: "+" }], head: "open", bare: ["x-", "x+", "z-", "z+"], dress: ["office", "store", "office"] }); seen(k, (g) => { weathered(g, walls, { grime: 1, streaks: 1, cracks: 0.7, fade: 0.8 }); dado(g, [["x-", cx - W, -W, W, 0], ["z-", -W, cx - W, cx + W, cx - 2], ["z+", W, cx - W, cx + W, cx - 2], ["x+", cx + W, -W, W, null]], 0xb8583a); cab(g, cx, y); parquet(g, cx); });
  for (const [a, b, c, d] of [[-G, G, -G, -W], [-G, G, W, G], [-G, -W, -W, W], [W, G, -W, W]] as const) k.slab("concrete", cx + a, cx + b, y - 0.3, y, c, d, { bevel: 0, tint: 0xe8dccc }); for (const [a, b] of [[[-G, -G], [G, -G]], [[-G, G], [G, G]], [[-G, -G], [-G, G]], [[G, -G], [G, G]]] as [V2, V2][]) rail(k, [cx + a[0] * 0.99, y, a[1] * 0.99], [cx + b[0] * 0.99, y, b[1] * 0.99], "iron", 0xf0ece0);
  // the cab: waist-high wall, posts, no glass left in it
  const C = 4.3; for (const e of [-1, 1]) { k.wall("concrete", "x", e * C, cx - C, cx + C, y, y + 0.95, 0.2, [], { tint: 0xd06a2c }); k.wall("concrete", "z", cx + e * C, -C, C, y, y + 0.95, 0.2, e < 0 ? [{ at: 0, w: 1.5, h: 2 }] : [], { tint: 0xd06a2c }); for (const u of [-C, -C / 3, C / 3, C]) { k.box("enamel", cx + u, y + 0.95, e * C, 0.16, 2, 0.16, { tint: 0x3a4044 }); if (Math.abs(u) < C) k.box("enamel", cx + e * C, y + 0.95, u, 0.16, 2, 0.16, { tint: 0x3a4044 }); } }
  k.slab("concrete", cx - 5, cx + 5, y + 2.95, y + 3.2, -5, 5, { tint: 0xf4ece0, bevel: 0.05 }); k.box("enamel", cx, y + 3.2, 0, 2.4, 0.8, 2.4, { tint: 0xe8e0d0 }); k.box("enamel", cx + 3.6, y + 3.2, 2.4, 1.2, 0.95, 1.4, { tint: 0xc8ccc8 }); k.box("enamel", cx - 3.4, y + 3.2, -2.6, 1.4, 0.95, 1.2, { tint: 0xc8ccc8 }); k.cyl("enamel", cx, y + 4.3, 0, 0.09, 0.05, 6, 8, { tint: 0xd84a34 }); for (let i = 0; i < 4; i++) k.box("enamel", cx, y + 6 + i, 0, 1.6 - i * 0.25, 0.05, 0.05, { solid: false, bevel: 0, tint: 0xf0f0e8 });
  k.slab("parquet", cx - C + 0.1, cx + C - 0.1, y, y + 0.02, -C + 0.1, C - 0.1, { bevel: 0, solid: false, tint: 0xb8b0a0 }); k.slab("limewash", cx - C, cx + C, y + 2.92, y + 2.95, -C, C, { bevel: 0, solid: false, tint: 0xf0ece4 });
  k.box("enamel", cx + 1.4, y, 0, 0.9, 0.85, 2.2, { tint: 0x5a6a6a }); for (const z of [-0.7, 0, 0.7]) k.box("pane", cx + 1.0, y + 0.5, z, 0.12, 0.3, 0.5, { solid: false, bevel: 0 }); sign({ k, side: "x-", at: cx - W }, "TOWER", 0, 8.4, 0.9, { board: paint("wood", 0x3a4a8a) });
  for (const e of [-1, 1]) { plan.post([cx + 2, y, e * 1.8], [cx + 2, y, e * 3.7], { marksman: true }); plan.post([cx - 2, y, e * 0.6], [cx - 3.4, y, e * 2.6], { marksman: true }); plan.post([cx - 5, 0, e * 6.2], [cx - 5.6, 0, e * 5.2]); }
}
function shed(k: Kit) {
  const x0 = -90, x1 = -56, L = 22, H = 8.4, cx = (x0 + x1) / 2, P = 0.28, top = H + 17 * P, skin = paint("corrugated", 0xd8dcd4), steel = paint("enamel", 0x6a7a78);
  k.slab("concrete", x0, x1, -0.4, 0.03, -L, L, { bevel: 0, tint: 0xd8d0c4 });
  for (const e of [-1, 1]) { k.wall("corrugated", "x", e * L, x0, x1, 0, H, 0.2, [{ at: cx, w: 15, h: 7 }, { at: x1 - 4, w: 1.8, h: 2.4 }], { tint: 0xd8dcd4 }); prism(k, skin, "z", e * L - 0.1, e * L + 0.1, [[x0, H], [x1, H], [cx, top]]); k.slab("shutter", e < 0 ? cx - 14.6 : cx + 7.6, e < 0 ? cx - 7.6 : cx + 14.6, 0.1, 7.1, e * (L + 0.14) - 0.06, e * (L + 0.14) + 0.06, { bevel: 0, tint: 0xe0a848 }); k.slab("enamel", cx - 15, cx + 15, 7.1, 7.35, e * (L + 0.2) - 0.14, e * (L + 0.2) + 0.14, { solid: false, bevel: 0, tint: IRON }); }
  k.wall("corrugated", "z", x0, -L, L, 0, H, 0.2, [], { tint: 0xd8dcd4 }); k.wall("corrugated", "z", x1, -L, L, 0, H, 0.2, [{ at: 0, w: 8, h: 5 }, { at: -14.5, w: 2.2, h: 1.3, sill: 0.95 }, { at: 14.5, w: 2.2, h: 1.3, sill: 0.95 }], { tint: 0xd8dcd4 });
  // roof in two slopes, each with two bays of sheets gone
  const y = (x: number) => top - Math.abs(x - cx) * P, sheet = (a: number, b: number, z0: number, z1: number) => prism(k, skin, "z", z0, z1, [[a, y(a)], [b, y(b)], [b, y(b) + 0.14], [a, y(a) + 0.14]]);
  for (const e of [-1, 1]) { const at = (u: number) => cx + e * u, lo = (a: number, b: number, z0: number, z1: number) => sheet(Math.min(at(a), at(b)), Math.max(at(a), at(b)), z0, z1); lo(0, 5, -L - 0.5, L + 0.5); lo(10.5, 17.5, -L - 0.5, L + 0.5); for (const [a, b] of [[-L - 0.5, -13], [-8, 8], [13, L + 0.5]] as const) lo(5, 10.5, a, b); for (const z of [-13, 13]) for (const u of [6.4, 7.8, 9.2]) beam(k, steel, [at(u), y(at(u)) + 0.06, z > 0 ? 8 : -13], [at(u), y(at(u)) + 0.06, z > 0 ? 13 : -8], 0.07); }
  k.box("zinc", cx, top + 0.06, 0, 0.7, 0.14, L * 2 + 1, { tint: 0xc8d0d0, bevel: 0.03 }); for (const z of [-16, 0, 16]) { k.box("enamel", cx, top + 0.1, z, 1.5, 1.05, 2.2, { tint: 0xc0c8c4 }); k.box("zinc", cx, top + 1.15, z, 1.9, 0.08, 2.5, { tint: 0xd8dcd8 }); }
  for (const z of [-L + 0.5, -14.6, -7.4, 0, 7.4, 14.6, L - 0.5]) { for (const x of [x0 + 0.35, x1 - 0.35]) k.box("enamel", x, 0, z, 0.3, H, 0.3, { tint: steel.tint }); beam(k, steel, [x0 + 0.3, H - 0.15, z], [x1 - 0.3, H - 0.15, z], 0.16, 0.24); for (const e of [-1, 1]) { beam(k, steel, [cx + e * 16.8, H, z], [cx, top - 0.2, z], 0.14, 0.2); for (const u of [4, 8, 12]) { beam(k, steel, [cx + e * u, H - 0.1, z], [cx + e * u, y(cx + e * u) - 0.1, z], 0.08); beam(k, steel, [cx + e * u, y(cx + e * u) - 0.1, z], [cx + e * (u + 4), H - 0.1, z], 0.08); } } }
  // what's being cut up today
  plane(k, [cx, 0, -2], 0, { gear: true, airline: 2, worn: 0.5, parts: ["cabin", "left"], stripe: 0xf0c048, tint: 0xf4f0e4, seats: false }); piece(k, "nose", cx + 9, 0, 11.5, -0.7, { stripe: 0xf0c048, tint: 0xf4f0e4 }); stairs(k, cx + 5.6, 0, 5.02, "x-", 1.6, GEAR - 0.78, { kind: "iron", rails: [1, -1] }); ramp(k, [cx, 0, -15.4], [cx, GEAR - 0.78, -11], 2, { m: paint("plating", 0xd0d4d4) }); ramp(k, [cx, 0, 11.4], [cx, GEAR - 0.78, 7], 2, { m: paint("plating", 0xd0d4d4) });
  gantry(k, [x0 + 1, 16.4], [x1 - 1, 16.4], 0, 6.4, { hoist: 0.4 }); gantry(k, [x0 + 1, -16.4], [x1 - 1, -16.4], 0, 6.4, { hoist: 0.6 }); for (const e of [-1, 1]) { bales(k, cx - 12, e * 8, 1.5, 4, 2); engine(k, cx + 12, e * -8, 0.4 * e, 0xf0c048); k.prop("tool_cart", cx + 7, 0.03, e * 3.4, 1); k.prop("portable_welding_cart", cx - 5, 0.03, e * 6, 0); crates(k, [cx - 13, 0.03, e * 18], 0, 5); barrels(k, [cx + 14.6, 0.03, e * 19], 4); for (const x of [cx - 8, cx + 8]) for (const z of [e * 4, e * 18.4]) tubeLight(k, x, H - 0.3, z, 2.4, "z"); }
  for (const x of [cx - 9, cx + 9]) for (const z of [-14, 0, 14]) k.lamp([x, H - 1.2, z], 0xfff0d8, 70, 17);
  seen(k, (g) => cutting(g, { x0, x1, L, H, top }));
  // up to the roof from outside, one stair for each side
  for (const e of [-1, 1]) plan.at(e < 0 ? { yaw: Math.PI, flip: true } : {}, () => { const [sx, sy, sz] = switchback(k, x1 + 1.1, 0, 7.4, H + 0.1); landing(k, x1 + 0.1, sx + 0.7, sy, sz - 1.5, sz, { rails: ["x1", "z0"], legs: 0 }); plan.post([x1 - 5, H + 1.5, 6.6], [x1 - 3, H + 0.85, 9.6]); });
  sign({ k, side: "x+", at: x1 + 0.1 }, "PLANES BOUGHT", 0, 6.0, 0.9, { board: paint("wood", 0xb03a34) }); sign({ k, side: "x+", at: x1 + 0.1 }, "NONE SOLD", 17.4, 6.2, 0.9, { board: paint("wood", 0xb03a34) });
  for (const e of [-1, 1]) { plan.post([cx - 9, 0.03, e * 18], [cx - 6.6, 0.03, e * 19]); plan.post([cx + 9.6, 0.03, e * 19.6], [cx + 6.8, 0.03, e * 20.2]); plan.post([x1 - 1.6, 0.03, e * 6], [x1 - 1.4, 0.03, e * 3.2]); plan.post([cx, GEAR - 0.78, e * 3], [cx, GEAR - 0.78, e * 6.4]); }
}
/** The desert, without what lies under the floor of the shed. Feet and the bake keep that. */
function bareGround(k: Kit) {
  const was = sizes(k); land.build(k); for (const s of ["grit", "sand", "cracked"] as const) { const b = k.batches.get(s), i0 = was.get(s)?.[1] ?? 0; if (!b) continue; const { idx, pos } = b, under = (i: number) => { const x = pos[i * 3]!, z = pos[i * 3 + 2]!; return x >= -90 && x <= -56 && z >= -22 && z <= 22; }; let w = i0; for (let i = i0; i < idx.length; i += 3) { const [a, c, d] = [idx[i]!, idx[i + 1]!, idx[i + 2]!]; if (under(a) && under(c) && under(d)) continue; idx[w++] = a; idx[w++] = c; idx[w++] = d; } idx.length = w; }
}
function middle(k: Kit) {
  parked(k, 0, 0); stack(k); tower(k); shed(k); bareGround(k);
  bridge(k, [washX(0) - 6.4, 0.03, 0], [washX(0) + 6.4, 0.03, 0], { kind: "steel", w: 3, bed: -2.4 });
  engine(k, 12, 0, 0.1, 0xf0c048); for (const e of [-1, 1]) { bales(k, 21, e * 7, 1.57, 4); bales(k, -23.5, e * 3.4, 1.57, 3); crates(k, [-28, 0, e * 9], 0.3 * e, 5); bales(k, -51, e * 9, 1.5, 3); barrels(k, [52, 0, e * 6], 4); car(k, [70.5, 0, e * 9], 0.3 * e, { worn: 0.5 }); }
  horizon(k, "mountains", { r: 330, tint: 0xf0c49a, high: 0.5 });
  for (const s of [-1, 1]) { k.clip(Math.min(s * X, s * (X + 3)), Math.max(s * X, s * (X + 3)), -5, 46, -Z - 3, Z + 3); k.clip(-X - 3, X + 3, -5, 46, Math.min(s * Z, s * (Z + 3)), Math.max(s * Z, s * (Z + 3))); }
  k.clip(-X - 3, X + 3, 46, 47, -Z - 3, Z + 3);
}
/** Behind something at x, z that is `w` either side and `d` deep, looking out past each end. */
function behind(...spots: [x: number, z: number, w: number, d: number][]) { spots.forEach(([x, z, w, d], i) => { const e = i % 2 ? 1 : -1, y = land.y(x, z); plan.post([x + e * w * 0.4, y, z + d], [x + e * (w + 0.35), y, z + d * 0.8]); }); }
function half(k: Kit) {
  row(k); train(k); taxiway(k); scrap(k); strip(k); camp(k); dress(k);
  behind([28, 24, 1, 2.2], [30.5, 50, 1.7, 1.6], [43, 80, 2, 1.3], [44, 28, 1.6, 1.8], [8, 27, 3.2, 1.4], [-17.5, 32, 1.6, 1.8], [-2.5, 97, 3.4, 1.3], [11, 88, 1.4, 2.6], [-15, 68, 3.1, 1.6], [4.6, 66, 1.6, 4.4], [-8, 46, 9.4, 3], [-80, 34, 3.4, 1.3], [-66, 38, 1.2, 2.8], [-68, 82, 3.4, 1.8], [-78, 107, 4, 1.4], [-85, 52, 3.5, 1.5], [73, 86, 1.8, 2], [77, 55, 1.8, 2.2], [74, 101, 2.8, 1.8], [53, 92, 1.4, 3], [-32, 63, 1.8, 2]);
  plan.row(TIP, { marksman: true }, [38.6, 19.2, 38.2, 18], [38.6, 56.2, 38.2, 55], [38.6, 93.2, 38.2, 92]); plan.row(BACK, { marksman: true }, [34.6, 37.6, 34.4, 36.6]); plan.row(TUBE, {}, [-39, 22, -38, 20.4], [-37, 43, -37.4, 41.4], [-39, 64, -38.4, 62.4]); plan.row(-2.4, {}, [washX(24), 26, washX(24), 23], [washX(90), 92, washX(90), 89]); plan.row(3.6, { marksman: true }, [78, 71.4, 78, 69.2]);
}
const g = (...pts: V2[]): V3[] => pts.map(([x, z]) => [x, land.y(x, z), z]), over = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()];
const boneyard: MapPlan = {
  ...lit("desertHaze", 1.35, { fogDensity: 0.002, haze: 0.0011, gusts: 0.45 }), id: "boneyard", sound: { music: "dunes", bed: "dunes" },
  bounds: { min: [-X - 1, -4.4, -Z - 1], max: [X + 1, 18.4, Z + 1] }, wide: { cell: 1, roof: 17, reach: 2.2, snipers: 4 }, uniform: { enemy: 0x33261f, friend: 0x7f927a },
  lanes: [
    over(g([0, 131], [-1, 122], [3, 108], [6, 94], [-2, 76], [13, 58], [11, 44], [3, 32], [9, 14], [10, 4])),
    over([...g([-26, 135], [-31, 122], [-37, 108]), [-37, TUBE, 102], [-37, TUBE, 88], [-38, TUBE, 84], [-39, TUBE, 80], [-39, TUBE, 66], [-38, TUBE, 63], [-37, TUBE, 58], [-37, TUBE, 46], [-38, TUBE, 42], [-39, TUBE, 38], [-39, TUBE, 24], [-38, TUBE, 21], [-37, TUBE, 16], [-37, TUBE, 4]] as V3[]),
    over(g([22, 137], [34, 128], [47, 104], [48, 84], [47, 62], [48, 38], [50, 14], [54, 0])),
    over([...g([14, 137], [34, 134], [washX(118), 118], [washX(98), 98], [washX(76), 76], [washX(57) + 0.7, 69]), [washX(57), TUBE - 2.15, 57], ...g([washX(57) - 0.7, 45], [washX(20), 20], [washX(4), 4])]),
    over(g([-30, 135], [-48, 122], [-57, 108], [-66, 92], [-62, 76], [-63, 58], [-72, 42], [-73, 26], [-78, 14], [-80, 2])),
    over(g([18, 141], [60, 138], [78, 124], [78, 104], [76, 82], [72, 66], [74, 44], [76, 22], [72, 4])),
  ],
  spawns: plan.spawns([[-12, 0, 132], [-4, 0, 131], [4, 0, 131.4], [11, 0, 138], [-18, 0, 135], [-24, 0, 141], [18, 0, 141.4], [26, 0, 136]]),
  posts: plan.posts, menu: { pos: [26, 9.4, 58], look: [-6, 9, -4] },
  ambience: [{ cue: "creak", at: [-6, 9, 0], radius: 34, gain: 0.8 }, { cue: "wind", at: [80, 16, 0], radius: 44, gain: 0.8 }, { cue: "generator", at: [-73, 1, 0], radius: 24, gain: 0.5 }, { cue: "wind", at: [-30, 5, 60], radius: 44, gain: 0.6 }],
  // on a field this long, bots with posts at the back sit there and never meet anybody
  build: (k) => { plan.build(k, half, middle); const near = plan.posts.filter((p) => Math.abs(p.peek[2]) < 90); plan.posts.splice(0, Infinity, ...near); },
};
export default boneyard;
