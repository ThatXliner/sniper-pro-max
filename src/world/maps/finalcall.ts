import type { Kit, MapPlan } from "../kit";
import { shade } from "../steelwork";
import { building, mass, STYLES, type Style } from "../parts/buildings";
import { around, beam, mix, paint, prism, solid, spot, type Face, type Rect, type V2, type V3 } from "../parts/forms";
import { horizon } from "../parts/ground";
import { bush } from "../parts/green";
import { pendant, seating, signboard, tubeLight } from "../parts/inside";
import { lit } from "../parts/moods";
import { hash } from "../parts/mesh";
import { Plan } from "../parts/plan";
import { instead as swap, luck, pare, seen, stain } from "../parts/hand";
import { cone } from "../parts/odds";
import { coat, roundMark, roundRail, roundStrip, within, type Drum } from "../parts/round";
import { unseen } from "../shapes";
import { conveyor, tank } from "../parts/steel";
import * as Ride from "../parts/vehicles";
import { landing, rail, runOf, stairs, takeoff } from "../parts/ways";
import { barriers as fences, level, lampPost } from "../parts/yard";
import { tubes } from "../parts/lamps";
import { crate, frame, lids, walls } from "./finalcall/crate";
import { away, inside, thin } from "./finalcall/shape";
import { console, drum } from "./finalcall/cab";
import { advert, balustrade, bar, brewer, ceiling, clock, counter, flights, lockers, notices, onWall, plans, radiator, routes, scanner, stock, stripe, track, tub } from "./finalcall/indoors";
import { pile, sliding } from "./finalcall/luggage";
import { blockade, bogie, cooler, fence, gear, parked, pavers, power, shelter, truck } from "./finalcall/plant";
import { belt as run, carousel, dock, island, rack, tin, trolley, tug } from "./finalcall/ramp";

/*
 * An airport on the morning everything was delayed. Teams start at the z ends, and the two halves mirror.
 * From west to east: the kerb with the drop-off road on stilts over it, the terminal (concourse on top, baggage hall below, a roof in folds), and the apron.
 * Two airliners stand nose in, each with a jet bridge down from its gate. Bridge roof, cabin roof, wing, loader, the tower's podium and back up the other plane is the way across for people who can jump.
 */
const plan = new Plan("mirror"), flatland = level(0), TAU = Math.PI * 2;
/** A sign that still reads the right way round on the mirrored side. */
function sign(f: Parameters<typeof signboard>[0], text: string, u: number, y: number, size: number, o: Parameters<typeof signboard>[5] = {}) {
  const n = f.side[1] === "+" ? 1 : -1, X = f.side[0] === "x", put = () => thin(f.k, () => signboard(f, text, u, y, size, o), (_x, _y, _z, nx, _ny, nz) => (X ? nx : nz) * n < -0.5), back = plan.by(false, true); if (!back) put(); else if (f.side[0] === "z") plan.at({ x: 2 * u, flip: true }, put); else plan.at({ z: 2 * u, yaw: Math.PI, flip: true }, put);
}
const W = -26, E = 2, L = 60, F = 5, R = 13, EDGE = 49, END = 80; // terminal walls, its half length, concourse floor, roof valleys, the map
const GATE = 34, NOSE = 27.25, GEAR = 3.35, SILL = GEAR - 0.78, DOOR = NOSE - 7.5, WALK = 37.7, TIP = GEAR - 0.12, POD = 3.2, TOP = 17, PORCH = 2.4;
const WHITE = 0xf4f2ec, STEEL = 0x6a7a84, ORANGE = 0xe08a34, BLUE = 0x2f6f9a;
const own = () => plan.by(ORANGE, BLUE);

// ---------------------------------------------------------------- the shared parts, without what nobody can see of them
/** Builds for feet, bullets and the bake alone: no letters, folds or bevels, which only eyes would know of. */
const bare = (k: Kit, make: () => void) => { const { poly, box } = k; k.poly = (...a) => { if (a[6] !== false) poly.apply(k, a); }; k.box = (s, x, y, z, w, h, d, o) => box.call(k, s, x, y, z, w, h, d, { ...o, bevel: 0 }); try { make(); } finally { k.poly = poly; k.box = box; } };
const instead = (k: Kit, was: () => void, now: (g: Kit) => void) => swap(k, () => bare(k, was), now);
/** Vehicles without their undersides or the halves of the wheels that are up inside them. */
const { airliner, smallPlane } = Ride, car = (k: Kit, p: V3, yaw: number, o: Parameters<typeof Ride.car>[3] & { kind: "hatch" | "saloon" | "estate" }) => { const L = o.kind === "hatch" ? 1.95 : 2.2; thin(k, () => Ride.car(k, p, yaw, o), inside(p, yaw, 0.87, 0.31, [-L + 0.72, L - 0.78])); };
const van = (k: Kit, p: V3, yaw: number, o: Parameters<typeof Ride.van>[3]) => thin(k, () => Ride.van(k, p, yaw, o), inside(p, yaw, 0.94, 0.36, [-1.6, 1.62])), bus = (k: Kit, p: V3, yaw: number, o: Parameters<typeof Ride.bus>[3]) => { const hid = inside(p, yaw, 1.24, 0.48, [-3.4, 3.05], 0.7); thin(k, () => Ride.bus(k, p, yaw, o), (x, y, z, nx, ny, nz, top, s) => (s === "cloth" && y < p[1] + 1.24 && ny < -0.2) || hid(x, y, z, nx, ny, nz, top, s)); }, boxTruck = (k: Kit, p: V3, yaw: number, o: Parameters<typeof Ride.boxTruck>[3]) => thin(k, () => Ride.boxTruck(k, p, yaw, o), inside(p, yaw, 1.04, 0.45, [2.6]));
/** The ribs are in the paint, not bent out of it: 3600 triangles each otherwise. Open ones keep the shared frame, floor and doors. */
function container(k: Kit, x: number, y: number, z: number, L: number, axis: "x" | "z", o: { tint: number; open?: boolean }) {
  const yaw = axis === "x" ? 0 : Math.PI / 2, was = () => frame(k, x, y, z, L, axis, o.tint, !!o.open);
  if (!o.open) return instead(k, was, (g) => crate(g, x, z, L, axis, o.tint)); thin(k, was, (_x, b, _z, _nx, ny) => b < y + 0.2 && ny < -0.5); seen(k, (g) => { lids(g, x, z, L, yaw, o.tint, true); walls(g, x, z, L, yaw, o.tint); });
}
/** Seats without the undersides, which are too low to see. */
const sat = (k: Kit, x: number, y: number, z: number, ...a: Parameters<typeof seating> extends [Kit, number, number, number, ...infer R] ? R : never) => thin(k, () => seating(k, x, y, z, ...a), (_x, h, _z, _nx, ny) => ny < -0.4 && h < y + 0.7);
/** What faces away from the airfield, or is behind the wall at its end: the sheds' backs, their feet, and the thin edges of their window bars. */
const behind = (x: number, y: number, z: number, nx: number, ny: number, nz: number, top: number, s: string) => top < 1.5 || (z > END + 11.5 && ny < 0.2) || (nz > -0.3 && (s === "enamel" || s === "pane")) || away(x, y, z, nx, ny, nz);
/** Airliners across the runway: their cabins only show at the doors. */
const far = (k: Kit, p: V3, yaw: number, stripe: number) => { const c = Math.cos(yaw), q = Math.sin(yaw); thin(k, () => airliner(k, p, yaw, { gear: true, stripe, lit: false, seats: false }), (x, y, z, nx, ny, nz, _t, s) => { const v = (x - p[0]) * q + (z - p[2]) * c; return (s === "panel" && Math.min(Math.abs(v - 7), Math.abs(v + 8)) > 2.2) || away(x, y, z, nx, ny, nz); }); };
const barriers = (k: Kit, ...a: Parameters<typeof fences> extends [Kit, ...infer R] ? R : never) => thin(k, () => fences(k, ...a), (_x, y, _z, _nx, ny) => ny < -0.7 && y % F < 0.85);
/** Lines on the ground: only their tops. */
const painted = (_x: number, ny: number) => ny < 0.9;
/** Boxes that stand with their ends against something. */
const caps = (_x: number, ny: number) => Math.abs(ny) > 0.9;

// ---------------------------------------------------------------- small things an airport is full of
function bag(k: Kit, x: number, y: number, z: number, yaw = k.rand(0, 3), flat = false) {
  const h = k.rand(0.5, 0.78), w = h * 0.68, d = k.rand(0.24, 0.32), t = k.pick([0x2a2e34, 0xa8402f, 0x2f5f7f, 0x6a7a3f, 0xc89a40, 0x7a4a6a, 0x44484c, 0xd8c8a8]); if (flat) k.box("shutter", x, y, z, h, d, w, { yaw, tint: t, bevel: 0.05, solid: false }); else { k.box("shutter", x, y + 0.05, z, w, h, d, { yaw, tint: t, bevel: 0.05, solid: false }); k.box("enamel", x, y + h, z, w * 0.4, 0.09, 0.04, { yaw, tint: 0x2a2a2a, solid: false, bevel: 0 }); }
}
/** A heap of luggage, chest high in the middle. */
function heap(k: Kit, x: number, y: number, z: number, r = 1.3) {
  instead(k, () => { k.box("cloth", x, y, z, r * 1.5, 0.8, r * 1.3, { tint: 0x4a4640, bevel: 0.2 }); for (let i = 0; i < 22; i++) { const a = i * 2.4, q = Math.sqrt(i / 22) * r; bag(k, x + Math.cos(a) * q, y + Math.max(0, 0.82 - q * 0.62) * (i % 3 ? 1 : 0.8), z + Math.sin(a) * q, a, i % 2 === 0); } }, (g) => pile(g, [x, y, z], [r * 1.5, 0.8, r * 1.3]));
}
/** Air cargo tin with one corner cut off. */
function uld(k: Kit, x: number, z: number, yaw = 0, y = 0, tint = k.pick([0xd8dce0, 0xc8d0d4, 0xe0d8c8])) {
  const ours = own(); plan.at({ x, y, z, yaw }, () => { instead(k, () => { prism(k, paint("panel", tint), "z", -0.76, 0.76, [[-0.78, 0.45], [-0.45, 0.04], [0.78, 0.04], [0.78, 1.62], [-0.78, 1.62]]); for (const e of [-1, 1]) { for (const h of [0.5, 1.55]) k.box("plating", 0, h, e * 0.765, 1.56, 0.07, 0.03, { solid: false, bevel: 0, tint: 0x9aa2a8 }); k.box("signs", 0.1, 0.85, e * 0.768, 0.8, 0.4, 0.012, { solid: false, bevel: 0, tint: ours }); } }, (g) => tin(g, tint, ours)); });
}
/** A tug and its train of trolleys, heading along +z. */
function train(k: Kit, x: number, z: number, yaw: number, n = 3) {
  const ours = own(); plan.at({ x, z, yaw }, () => instead(k, () => {
    k.box("shutter", 0, 0.3, 0, 1.4, 0.7, 2.4, { tint: 0xe8c040, bevel: 0.08 }); k.box("shutter", 0, 1.0, -0.7, 1.3, 0.12, 0.7, { tint: 0x3a3e44 }); k.box("shutter", 0, 1.0, -1.05, 1.3, 0.55, 0.12, { tint: 0x3a3e44 }); for (const a of [-0.62, 0.62]) for (const b of [-0.75, 0.75]) k.cyl("tyre", a - 0.11, 0.3, b, 0.3, 0.3, 0.22, 12, { roll: -Math.PI / 2, solid: false });
    for (let i = 0; i < n; i++) { const c = -3 - i * 3; k.box("plating", 0, 0.42, c, 1.5, 0.12, 2.4, { tint: 0x8a9298, bevel: 0.02 }); k.box("plating", 0, 0.42, c + 1.4, 0.08, 0.06, 0.7, { solid: false, bevel: 0 }); for (const a of [-0.6, 0.6]) for (const b of [-0.8, 0.8]) k.cyl("tyre", a - 0.07, 0.2, c + b, 0.2, 0.2, 0.14, 10, { roll: -Math.PI / 2, solid: false }); for (const b of [-1.14, 1.14]) k.box("plating", 0, 0.54, c + b, 1.5, 0.95, 0.06, { tint: 0x9aa2a8, bevel: 0 });
      if (i === n - 1) k.box("cloth", 0, 0.54, c, 1.3, 1.1, 2.1, { tint: 0x3a5a7a, bevel: 0.1 }); else { k.box("cloth", 0, 0.54, c, 1.1, 0.55, 1.9, { tint: 0x55504a, bevel: 0.1 }); for (let j = 0; j < 7; j++) bag(k, k.rand(-0.4, 0.4), 1.0 + (j % 2) * 0.12, c - 0.85 + j * 0.28, k.rand(0, 3), true); } }
  }, (g) => { tug(g); for (let i = 0; i < n; i++) trolley(g, -3 - i * 3, ours, i === n - 1); }));
}
/** A low belt with luggage on it. */
function belt(k: Kit, x0: number, x1: number, z0: number, z1: number, y: number, high = 0.5, now = (g: Kit) => run(g, [x0, x1, z0, z1], y, high)) {
  instead(k, () => { k.slab("shutter", x0, x1, y, y + high, z0, z1, { tint: 0xc0c8cc, bevel: 0.02 }); k.slab("rubber", x0 + 0.12, x1 - 0.12, y + high, y + high + 0.015, z0 + 0.12, z1 - 0.12, { tint: 0x606468, bevel: 0, solid: false }); const X = x1 - x0 > z1 - z0, n = Math.floor((X ? x1 - x0 : z1 - z0) / 1.5); for (let i = 0; i < n; i++) if (k.rand() < 0.75) { const u = (i + k.rand(0.2, 0.8)) * 1.5; bag(k, X ? x0 + u : (x0 + x1) / 2, y + high + 0.015, X ? (z0 + z1) / 2 : z0 + u, k.rand(-0.3, 0.3) + (X ? 0 : 1.57), true); } }, now);
}
/** Black board of flights. All of them late. */
function board(k: Kit, f: Face, u: number, y: number, rows: string[], then: string[]) {
  instead(k, () => { const w = 5.2, h = 0.5 + rows.length * 0.42, p = spot(f, u, y, 0.1); k.box("paint", p[0], y, p[2], f.side[0] === "x" ? 0.18 : w, h, f.side[0] === "x" ? w : 0.18, { tint: 0x20242a, bevel: 0.03 }); const out: Face = { ...f, at: f.at + (f.side[1] === "+" ? 0.19 : -0.19) }; rows.forEach((r, i) => signboard(out, r, u, y + h - 0.62 - i * 0.42, 0.22, { board: paint("paint", i % 2 ? 0x262a32 : 0x1c2026) })); }, (g) => flights(g, f.side, f.at, u, y, rows, then));
}
/** A shop you can walk round and stand on: counters, a roof, a name. */
function kiosk(k: Kit, x: number, z: number, y: number, w: number, d: number, name: string, tint: number) {
  const h = 2.7; for (const e of [-1, 1]) for (const g of [-1, 1]) k.box("woodLight", x + e * (w / 2 - 0.12), y, z + g * (d / 2 - 0.12), 0.24, h, 0.24, { tint: 0xd8c0a0 }); k.box("woodLight", x, y + h, z, w + 0.7, 0.24, d + 0.7, { tint, bevel: 0.03 }); k.box("woodLight", x, y, z - d / 2 + 0.3, w - 0.5, 1.0, 0.6, { tint: 0xe0c8a8, bevel: 0.02 }); k.box("woodLight", x, y, z + d / 2 - 0.3, w - 0.5, 1.0, 0.6, { tint: 0xe0c8a8, bevel: 0.02 }); k.box("granite", x, y + 1, z - d / 2 + 0.3, w - 0.4, 0.05, 0.7, { solid: false }); k.box("granite", x, y + 1, z + d / 2 - 0.3, w - 0.4, 0.05, 0.7, { solid: false });
  instead(k, () => { k.box("wood", x + w / 2 - 0.5, y, z, 0.5, 2.2, d - 1.6, { tint: 0xc0a080 }); for (let i = 0; i < 12; i++) k.box("cloth", x + w / 2 - 0.78, y + 0.4 + (i % 3) * 0.6, z - d / 2 + 1.1 + Math.floor(i / 3) * ((d - 2.2) / 3), 0.1, 0.32, 0.3, { solid: false, bevel: 0.02, tint: k.pick([0xc84a3a, 0xe8c050, 0x3f8a8a, 0xe0d8c8]) }); }, (g) => { stock(g, [x + w / 2 - 0.75, y, z], d - 1.6, name); for (const e of [-1, 1] as const) counter(g, [x, y + 1.05, z + e * (d / 2 - 0.3)], w - 0.5, e, name, tint, e > 0); if (name === "KELP COFFEE") brewer(g, [x + 0.3, y + 1.05, z - d / 2 + 0.3], 0); }); for (const s of ["z-", "z+"] as const) sign({ k, side: s, at: z + (s === "z+" ? 1 : -1) * (d / 2 + 0.34) }, name, x, y + h - 0.12, 0.34, { board: paint("wood", shade(tint, 0.6)) }); pendant(k, x - 0.6, y + h, z, 0.2, 12, tint);
}

// ---------------------------------------------------------------- the terminal
const CHUTE: Rect = [-24.4, -22.3, 17.4, 26], WELL: Rect = [-20, -4, -9, 9];
function terminal(k: Kit) {
  // two floors
  k.slab("slab", W, E, -0.4, 0.012, 0, L, { bevel: 0, tint: 0xd8d4cc }); for (const [a, b, c, d] of around([W, E, 0, L], [WELL, CHUTE])) { k.slab("floorTile", a, b, F - 0.08, F, c, d, { bevel: 0, tint: 0xe8e4dc }); k.slab("concrete", a, b, F - 0.4, F - 0.08, c, d, { bevel: 0, tint: 0xd8d8d4 }); }
  for (const z of [6, 18, 30, 42, 54]) for (const x of [-21, -3]) { pare(k, () => { k.cyl("limewash", x, 0, z, 0.42, 0.42, F - 0.4, 18, { tint: 0xe8e4da }); if (z !== 18 || x !== -21) k.cyl("limewash", x, F, z, 0.36, 0.36, R - F, 18, { tint: WHITE }); }, caps); for (const e of [-1, 1]) beam(k, paint("enamel", WHITE), [x, R - 1.8, z], [x + (x < -10 ? 1 : -1) * 4, R - 0.1, z + e * 2.4], 0.16, 0.2); }
  gateWall(k); kerbWall(k); ends(k); folds(k); hall(k); concourse(k);
  // what's on the walls and round the columns
  seen(k, (g) => {
    for (const z of [6, 18, 30, 42, 54]) for (const x of [-21, -3]) { stripe(g, x, 0, z, 0.42, own()); if (z !== 18 || x !== -21) stripe(g, x, F, z, 0.36, own()); }
    const l = W + 0.2, r = E - 0.2; advert(g, "x+", l, 12, 2.5, "sardine", 3); advert(g, "x+", l, 55.4, 2.4, "orbit", 2.8); advert(g, "x-", r, 13, 2.5, "soap", 3.2); advert(g, "x-", r, 25.2, 2.5, "moth", 3); advert(g, "z-", 35.9, -7.8, 2.2, "orbit", 2.6); advert(g, "z+", 36.1, -16, 2.3, "soap", 2.8);
    advert(g, "x-", W - 0.2, 11, 2.1, "orbit", 3.2); advert(g, "x-", W - 0.2, 35, 2.1, "sardine", 3.2); advert(g, "x-", W - 0.2, 44, 2.1, "moth", 3.2); advert(g, "x+", l, 14.6, F + 2.2, "moth", 3.6); advert(g, "x+", l, 24.5, F + 2.2, "soap", 3.6); advert(g, "z-", L - 0.2, -14.2, F + 2.3, "sardine", 2.4);
    const s = onWall(g, "z+", 36.1, 0); lockers(s, -1.4, 6, own()); notices(onWall(g, "z+", 36.1, -8.4), 0, 1.7, 1.8, 1.1); clock(onWall(g, "z-", 35.9, -11.75), 0, 3.25, 0.3); clock(onWall(g, "z-", L - 0.2, -8.9, F), 0, 3.4, 0.4);
  });
}
/** Toward the planes: waist-high sill, tall bays with no glass left above the frames, and a few low enough to shoot from. */
function gateWall(k: Kit) {
  const open: V2[] = [[6, 12], [24, 30], [48, 54]], frame = 0x4a5a64;
  k.wall("concrete", "z", E, 0, L, 0, F - 0.4, 0.4, [{ at: 18.25, w: 3.6, h: 3.4 }, { at: 32, w: 3.6, h: 3.4 }, { at: 54.25, w: 3.6, h: 3.4 }, { at: 8, w: 2.2, h: 1.2, sill: 0.95 }], { tint: 0xd8d4cc }); k.slab("concrete", E - 0.3, E + 0.5, F - 0.42, F + 0.02, 0, L, { bevel: 0.03, tint: WHITE });
  for (const z of [18.25, 32, 54.25]) instead(k, () => { k.slab("shutter", E + 0.2, E + 0.42, 3.4, 3.9, z - 2, z + 2, { solid: false }); for (const e of [-1, 1]) k.box("shutter", E + 0.3, 0, z + e * 1.95, 0.24, 3.4, 0.2, { solid: false }); }, (g) => dock(g, E, z, own()));
  for (let z = 0; z < L; z += 6) { const at = (a: number, b: number, y0: number, y1: number, s: "pane" | "panel" | "enamel" | "concrete", t = 0xffffff, thick = 0.16) => k.slab(s, E - thick / 2, E + thick / 2, F + y0, F + y1, z + a, z + b, { bevel: 0, tint: t });
    const gate = z === 36, low = open.some(([a]) => a === z); if (gate) { at(0, 0.45, 0, 2.7, "panel", own()); at(2.95, 6, 0, 2.7, "panel", own()); } else if (low) { at(0, 6, 0, 0.95, "panel", 0xd8dcdc); } else { at(0, 6, 0, 0.5, "panel", 0xd8dcdc); at(0, 6, 0.5, 2.6, "panel", 0xa9c6c8); for (const u of [1.5, 3, 4.5]) at(u - 0.04, u + 0.04, 0.5, 2.6, "enamel", frame, 0.22); }
    if (z || plan.side > 0) at(-0.14, 0.14, 0, R - F, "enamel", frame, 0.34);
    else unseen(k, () => at(-0.14, 0.14, 0, R - F, "enamel", frame, 0.34)); for (const y of [2.6, 5.2]) at(0, 6, y, y + 0.16, "enamel", frame, 0.26); if (!gate) for (const u of [2, 4]) at(u - 0.05, u + 0.05, low ? 2.7 : 2.7, R - F, "enamel", frame, 0.18); at(0, 6, R - F - 0.35, R - F, "enamel", frame, 0.3);
  }
  // you can see them from the far end: a number over each gate
  sign({ k, side: "x-", at: E - 0.1 }, plan.by("GATE 2", "GATE 1"), WALK, F + 2.95, 0.7, { board: paint("wood", own()) });
}
function kerbWall(k: Kit) {
  k.wall("concrete", "z", W, 0, L, 0, F - 0.4, 0.4, [{ at: 6.25, w: 3, h: 3 }, { at: 29.25, w: 3, h: 3 }, { at: 50.25, w: 3, h: 3 }], { tint: 0xd8d4cc }); k.wall("limewash", "z", W, 0, L, F - 0.4, R, 0.4, [{ at: 6.25, w: 3, h: 3.2, sill: 0.4 }, { at: 30.25, w: 3, h: 3.2, sill: 0.4 }, { at: 41, w: 3.4, h: 1.25, sill: 1.35 }], { tint: 0xf0ece4 });
  for (let z = 1.5; z < L; z += 4.5) { k.slab("pane", W - 0.23, W + 0.23, F + 4.2, F + 6.6, z, z + 3.2, { bevel: 0, solid: false }); k.slab("enamel", W - 0.26, W + 0.26, F + 5.35, F + 5.45, z, z + 3.2, { bevel: 0, solid: false, tint: 0x4a5a64 }); } for (const [z, y] of [[6.25, F], [30.25, F], [6.25, 0], [29.25, 0], [50.25, 0]] as const) for (const o of [-0.26, 0.26]) { k.slab("enamel", W + o - 0.06, W + o + 0.06, y + 3, y + 3.3, z - 1.7, z + 1.7, { bevel: 0, solid: false, tint: own() }); for (const e of [-1, 1]) k.slab("enamel", W + o - 0.06, W + o + 0.06, y, y + 3, z + e * 1.6 - 0.1, z + e * 1.6 + 0.1, { bevel: 0, solid: false, tint: 0x4a5a64 }); }
  sign({ k, side: "x-", at: W - 0.2 }, plan.by("DEPARTURES", "ARRIVALS MAYBE"), 19, F + 3.0, 0.8, { board: paint("wood", own()) });
}
/** The end wall, and the stair outside it that goes to the concourse and on to the roof. */
function ends(k: Kit) {
  k.wall("limewash", "x", L, W, E, 0, R + 0.2, 0.4, [{ at: -16.25, w: 3, h: 3 }, { at: -11.25, w: 2.4, h: 2.7, sill: F }, { at: -21, w: 2.6, h: 1.25, sill: F + 0.95 }], { tint: 0xf0ece4 }); k.slab("concrete", W, E, F - 0.4, F - 0.02, L - 0.1, L + 0.28, { bevel: 0.02, tint: WHITE, solid: false });
  const z = L + 1.25; stairs(k, -20, 0, z, "x+", 1.7, F, { kind: "iron", rails: [1, -1], run: 7.2 }); landing(k, -12.8, -9.6, F, z - 0.95, z + 0.85, { rails: ["z1"], legs: 0 }); stairs(k, -9.6, F, z, "x+", 1.5, R + 0.1 - F, { kind: "iron", rails: [1, -1], run: 11.6 }); landing(k, 2, 4.4, R + 0.1, z - 1.2, z + 0.85, { rails: ["z1", "x1"], legs: 0 }); k.slab("concrete", E - 0.2, 4.4, F - 0.4, R, L - 0.2, L + 0.1, { tint: 0xf0ece4, bevel: 0, draw: { min: [0, 0, 0.035] } });
  sign({ k, side: "z+", at: L + 0.2 }, "SALTMARSH FIELD", -12, R - 2.2, 1.3, { board: paint("wood", own()) });
}
/** A roof like folded paper: ridges to hide behind, and bays left open to the hall. */
function folds(k: Kit) {
  const m = paint("zinc", 0xe4e8ea), H = 1.5, T = 0.3; for (let v = 0; v < L; v += 12) for (const [a, b] of [[v, v + 6], [v + 12, v + 6]] as V2[]) { const y0 = R, y1 = R + H, slab = (x0: number, x1: number, s = 0, t = 1) => { const za = a + (b - a) * s, zb = a + (b - a) * t, ya = y0 + (y1 - y0) * s, yb = y0 + (y1 - y0) * t; prism(k, m, "x", x0, x1, [[za, ya], [zb, yb], [zb, yb - T], [za, ya - T]]); };
    if (a > b && v % 24 === 0) { slab(W - 1.6, -17); slab(-17, -7, 0, 0.18); slab(-17, -7, 0.86, 1); slab(-7, E + 2.4); for (const x of [-17, -13.7, -10.4, -7]) prism(k, paint("enamel", STEEL), "x", x - 0.06, x + 0.06, [[a - 1.08, R + 0.29], [b + 0.84, R + 1.32], [b + 0.84, R + 1.02], [a - 1.08, R - 0.01]], false); } else slab(W - 1.6, E + 2.4); }
  for (let z = 6; z < L; z += 12) { k.box("zinc", (W + E) / 2, R + H - 0.06, z, E - W + 4, 0.12, 0.5, { tint: 0xc8d0d4, bevel: 0.02 }); } for (let z = 0; z <= L; z += 6) {
    const joist = () => beam(k, paint("enamel", WHITE), [W, R - 0.5 + (z % 12 ? H : 0), z], [E + 2, R - 0.5 + (z % 12 ? H : 0), z], 0.24, 0.4);
    if (z || plan.side > 0) joist(); else unseen(k, joist);
  }
  for (const [x, z, w, h, d] of [[-21, 12.6, 3, 1.4, 2], [-3, 24, 2.4, 1.2, 2], [-20.5, 36, 2.4, 1.5, 2.6], [-4, 48, 3, 1.3, 2]] as const) instead(k, () => { k.box("shutter", x, R, z, w, h, d, { bevel: 0.03 }); k.cyl("rubber", x, R + h, z, 0.7, 0.7, 0.05, 16, { solid: false }); }, (g) => cooler(g, [x, R, z], [w, h, d]));
}
function hall(k: Kit) {
  // reclaim: an oval of bags nobody came for
  const none = () => {}; for (const e of [-1, 1]) belt(k, -12 + e * 3 - 0.9, -12 + e * 3 + 0.9, 19, 32, 0, 0.5, none); belt(k, -14.1, -9.9, 17.6, 19.2, 0, 0.5, none); belt(k, -14.1, -9.9, 31.8, 33.4, 0, 0.5, none); seen(k, (g) => carousel(g, [{ at: [-15.9, -14.1, 19, 32], way: 1 }, { at: [-14.1, -9.9, 31.8, 33.4], way: 1 }, { at: [-9.9, -8.1, 19, 32], way: -1 }, { at: [-14.1, -9.9, 17.6, 19.2], way: -1 }], 0.5, [-12, 0, 25.5], [2.6, 1.5, 8])); instead(k, () => k.box("shutter", -12, 0, 25.5, 2.6, 1.5, 8, { tint: 0x8a9298 }), (g) => island(g, [-12, 0, 25.5], [2.6, 1.5, 8])); for (const s of ["x-", "x+"] as const) sign({ k, side: s, at: -12 + (s === "x+" ? 1.3 : -1.3) }, "LOST", 25.5, 0.6, 0.5, { board: paint("wood", own()) });
  // sorting, behind the doors: belts at waist height and one that climbs
  belt(k, -8, -6.6, 38, 57, 0, 0.95); belt(k, -18, -16.6, 40, 54, 0, 0.95); belt(k, -14.6, -8, 46, 47.4, 0, 0.95); heap(k, -12, 0, 40.4, 1.6); heap(k, -22.4, 0, 57, 1.4); heap(k, -1.4, 0, 24.6, 1.2); for (const [x, z] of [[-12, 52], [-12.2, 55]] as const) uld(k, x, z, 0.1); uld(k, -23.6, 44.4, 1.5); uld(k, -23.4, 40, 1.6); uld(k, -1, 45.4, 1.6); k.prop("hand_truck", -19.8, 0, 57, 0.4); k.prop("metal_office_desk", -23.6, 0, 34.4, 1.57); k.prop("tool_cart", -1, 0, 37.6, 1.5);
  k.wall("limewash", "x", 36, W + 0.2, E - 0.2, 0, F - 0.4, 0.2, [{ at: -20.25, w: 3, h: 2.8 }, { at: -11.75, w: 3, h: 2.8 }, { at: -3.75, w: 3, h: 2.8 }], { tint: 0xf0e8dc }); sign({ k, side: "z-", at: 35.9 }, "STAFF ONLY", -16, 2.6, 0.4, { board: paint("wood", own()) });
  // the chute the bags come down
  const [x0, x1, z0, z1] = CHUTE, cx = (x0 + x1) / 2; conveyor(k, [cx, 0.05, 26.6], [cx, F, 18], 0, 1.7, { tint: 0xc0c8cc }); rail(k, [x0, F, z0], [x0, F, z1], "iron"); rail(k, [x1, F, z0], [x1, F, z1], "iron"); rail(k, [x0, F, z1], [x1, F, z1], "iron"); for (const [a, b] of [[23.6, 0.4], [21.4, -0.3]] as const) { const y = (F * (26.6 - a)) / 8.6 + 0.02; instead(k, () => bag(k, cx + b, y, a, b, true), (g) => sliding(g, [cx + b, y + 0.03, a], Math.atan(F / 8.6), b, (26.6 - a) / Math.cos(Math.atan(F / 8.6)))); }
  // the middle: help desk, green things, trolleys
  for (const e of [-1, 1]) { k.box("concrete", -12 + e * 6.6, 0, 3.4, 1.2, 0.6, 3.2, { tint: 0xe8e4dc, bevel: 0.03 }); k.box("mud", -12 + e * 6.6, 0.58, 3.4, 1, 0.05, 3, { solid: false, bevel: 0, tint: 0x6a5648 }); for (let i = 0; i < 3; i++) bush(k, [-12 + e * 6.6, 0.55, 2.4 + i], { r: 0.55, h: 0.9 }); }
  for (const [x, z] of [[-24.6, 14], [-1, 12.6], [-24.4, 9.8]] as const) instead(k, () => { k.box("shutter", x, 0, z, 0.7, 1.05, 2.6, { bevel: 0.04 }); for (let i = 0; i < 5; i++) k.box("enamel", x, 1.0, z - 1.1 + i * 0.55, 0.72, 0.05, 0.05, { solid: false, bevel: 0 }); }, (g) => rack(g, [x, 0, z], 2.6, own()));
  for (const z of [14, 24, 33, 42, 50, 57]) for (const x of [-17, -7]) tubeLight(k, x, F - 0.4, z, 2.4, "z", 0xf4f0e4, 46); for (const x of [-23, -1]) for (const z of [12, 22, 40, 53]) tubeLight(k, x < -20 && z === 22 ? CHUTE[1] + 0.7 : x, F - 0.4, z, 1.6, "z", 0xf4f0e4, 34);
}
function concourse(k: Kit) {
  // two flights up from the hall, side by side, their feet in the middle
  for (const x of [-15.75, -8.25]) thin(k, () => stairs(k, x, 0, 1.75, "z+", 1.9, F, { kind: "open", rails: [1, -1], run: 7.2, m: paint("tread", 0xe8ecf0) }), (_x, _y, _z, _nx, ny, nz, _t, s) => s === "tread" && (nz > 0.6 || (ny < -0.6 && ny > -0.8))); const [a, b, , d] = WELL;
  for (const [p, q] of [[a, -16.8], [-14.7, -9.3], [-7.2, b]] as V2[]) rail(k, [p, F, d], [q, F, d], "bars", 0x5a6a74); for (const x of [a, b]) rail(k, [x, F, 0], [x, F, d], "bars", 0x5a6a74);
  kiosk(k, -12, 24, F, 6, 4.4, "KELP COFFEE", own()); kiosk(k, -11.4, 50, F, 5, 4, plan.by("LAST SOCKS", "SMALL WHALES"), plan.by(0x3f7a5a, 0xb84a3a));
  // seats at the gates, in banks of two rows back to back
  for (const [x, z] of [[-3.8, 15], [-3.8, 27], [-4.6, 51]] as const) for (const e of [-1, 1]) sat(k, x, F, z + e * 0.5, e > 0 ? 0 : Math.PI, 1, 4, { tint: plan.by(0xb0632c, 0x2f5f7f) }); for (const z of [21, 45]) sat(k, -18, F, z, Math.PI / 2, 2, 4, { tint: plan.by(0xb0632c, 0x2f5f7f) });
  // moving walkway: something to get low behind, with a long view down it
  instead(k, () => { for (const e of [-1, 1]) { k.slab("panel", -7.4 + e * 1.0 - 0.08, -7.4 + e * 1.0 + 0.08, F, F + 0.92, 30, 44, { bevel: 0.02 }); k.slab("rubber", -7.4 + e * 1.0 - 0.13, -7.4 + e * 1.0 + 0.13, F + 0.92, F + 0.98, 29.7, 44.3, { bevel: 0.02, solid: false }); } }, (g) => { for (const e of [-1, 1]) balustrade(g, -7.4 + e, F, 30, 44); track(g, -7.4, F, 29.4, 44.6, 1.8); }); k.slab("tread", -8.3, -6.5, F + 0.002, F + 0.03, 29.4, 44.6, { bevel: 0, tint: 0xb8c0c8 });
  // the lounge, for people with the right card
  const w = { tint: 0xe0c8a4 }; k.wall("woodLight", "z", -19.4, 33, 57, F, F + 3, 0.18, [{ at: 36.25, w: 1.8, h: 2.4 }, { at: 47, w: 2.6, h: 1.2, sill: 0.95 }, { at: 54.25, w: 1.8, h: 2.4 }], w); for (const z of [33, 57]) k.wall("woodLight", "x", z, W + 0.2, -19.3, F, F + 3, 0.18, z === 33 ? [{ at: -22.75, w: 1.8, h: 2.4 }] : [], w); k.slab("woodLight", W + 0.2, -19.2, F + 3, F + 3.2, 32.8, 57.2, { bevel: 0, tint: 0xd8bc94 }); sign({ k, side: "x+", at: -19.3 }, "NICE LOUNGE", 42, F + 3.15, 0.42, { board: paint("wood", own()) });
  for (const [x, z, y] of [[-24.9, 39, Math.PI / 2], [-24.9, 45, Math.PI / 2], [-21.6, 50, Math.PI]] as const) k.prop("sofa_02", x, F, z, y); k.prop("potted_plant_02", -20.2, F, 34, 0, 2); k.prop("wooden_table_02", -23, F, 42, 0.2); pendant(k, -22.6, F + 3, 38, 0.3, 18, own()); pendant(k, -22.6, F + 3, 48, 0.3, 18, own()); instead(k, () => k.box("wood", -23.6, F, 56.2, 3.4, 1.05, 0.7), (g) => bar(g, [-23.6, F, 56.2], 3.4, 0.7, 0.71));
  board(k, { k, side: "z-", at: L - 0.2 }, -4.4, F + 2.4, ["OSLO         LATE", "LIMA         LATE", "HOME         LATE", "THE MOON  ON TIME"], ["ATLANTIS  WET", "THE SHOPS  SHUT", "HERE  ON TIME", "THE SEA  TWICE"]);
  for (const z of [33.4, 40]) instead(k, () => k.box("panel", -14.9, F, z, 1.2, 1.1, 1.8), (g) => scanner(g, [-14.9, F, z], [1.2, 1.1, 1.8])); heap(k, -12.4, F, 36.8, 1.1); for (const [x, z] of [[-21, 12], [-3, 12.4], [-13.4, 43.6], [-17.6, 58], [-1, 45.6]] as const) { instead(k, () => k.cyl("limewash", x, F, z, 0.5, 0.38, 0.75, 14), (g) => tub(g, [x, F, z])); bush(k, [x, F + 0.7, z], { r: 0.7, h: 1.3 }); } for (const z of [9.8, 39, 58.6]) k.prop("metal_trash_can", -0.8, F, z, 1);
  for (const z of [16, 32, 46, 57]) for (const x of [-15, -6]) { k.box("enamel", x, R - 2.4, z, 0.5, 0.12, 3, { solid: false, tint: 0x4a5a64, bevel: 0.02 }); tubes(k, x, R - 2.44, z, 0.36, 0.05, 2.8, "cool"); for (const e of [-1, 1]) k.box("enamel", x, R - 2.3, z + e * 1.2, 0.03, 2.4, 0.03, { solid: false, bevel: 0, tint: 0x4a5a64 }); k.lamp([x, R - 4, z], 0xfff0d8, 20, 11); }
}

// ---------------------------------------------------------------- the apron
/** Down from the gate to the front door of the plane, with a cab at the end and a stair to the ground. */
function jetBridge(k: Kit) {
  const x0 = E + 0.1, x1 = DOOR - 1.5, zc = WALK, w = 1.3, run = x1 - x0, drop = SILL - F, wall = paint("panel", 0xe8ecec), at = (x: number, up: number): V2 => [x, F + (drop * (x - x0)) / run + up], strip = (m: ReturnType<typeof paint>, z0: number, z1: number, u0: number, u1: number, a = x0, b = x1, hard = true) => prism(k, m, "z", z0, z1, [at(a, u0), at(b, u0), at(b, u1), at(a, u1)], hard);
  strip(paint("rubber", 0x8a9096), zc - w, zc + w, -0.12, 0); strip(paint("enamel", STEEL), zc - w - 0.15, zc + w + 0.15, -0.5, -0.12); strip(wall, zc - w - 0.12, zc - w, 0, 2.55); strip(wall, zc + w, zc + w + 0.12, 0, 0.95); strip(wall, zc + w, zc + w + 0.12, 2.0, 2.55); strip(paint("zinc", 0xd8dce0), zc - w - 0.2, zc + w + 0.2, 2.55, 2.7);
  const n = 6; for (let i = 0; i <= n; i++) { const x = x0 + (run * i) / n, q = i % 2; strip(wall, zc + w, zc + w + 0.12, 0.95, 2, Math.max(x0, x - (q ? 1.1 : 0.12)), Math.min(x1, x + (q ? 1.1 : 0.12))); } strip(paint("shutter", own()), zc - w - 0.135, zc - w - 0.12, 1.0, 1.5, x0, x1, false); strip(paint("shutter", own()), zc + w + 0.12, zc + w + 0.135, 0.3, 0.7, x0, x1, false);
  // the cab
  const a = x1, b = DOOR + 1.35, c = GATE + 1.9, d = zc + 1.5, y = SILL; k.slab("rubber", a, b, y - 0.2, y - 0.01, c, d, { bevel: 0, tint: 0x8a9096 }); k.slab("panel", b - 0.12, b, y, y + 2.55, c + 0.1, d, { bevel: 0, tint: 0xe8ecec }); k.wall("panel", "x", d, a, b, y, y + 2.55, 0.12, [{ at: DOOR, w: 1.5, h: 2.2 }], { tint: 0xe8ecec }); k.slab("panel", a, a + 0.12, y, y + 2.55, c, zc - w, { bevel: 0, tint: 0xe8ecec }); k.slab("zinc", a - 0.1, b + 0.15, y + 2.55, y + 2.7, c, d + 0.15, { bevel: 0, tint: 0xd8dce0 }); k.slab("cloth", DOOR - 1.1, DOOR + 1.1, y + 2.2, y + 2.6, c - 0.25, c + 0.1, { tint: 0x3a3e44, solid: false });
  stairs(k, DOOR, 0, d + SILL * 1.42 + 0.06, "z-", 1.5, SILL, { kind: "iron", rails: [1, -1] }); for (const e of [-1, 1]) k.box("enamel", 14.5, 0.5, zc + e * 1.0, 0.3, 2.3, 0.3, { tint: STEEL }); instead(k, () => { k.box("enamel", 14.5, 0.3, zc, 1.2, 0.5, 2.8, { bevel: 0.05 }); for (const e of [-1, 1]) k.cyl("tyre", 14.5 - 0.45, 0.42, zc + e * 1.6, 0.42, 0.42, 0.3, 14, { roll: -Math.PI / 2 }); }, (g) => bogie(g, 14.5, zc, own())); k.box("enamel", 5, 0, zc, 0.5, 4, 0.5, { tint: STEEL }); k.lamp([10, F - 0.1, zc], 0xffe8c8, 22, 9); k.lamp([DOOR, SILL + 1.9, zc], 0xffe8c8, 14, 7);
}
/** Cargo loader: a long deck level with a wing tip, on scissor legs. */
function loader(k: Kit) {
  const x0 = 29.6, x1 = 33, z0 = 11.6, z1 = 17, y = 3.1; k.slab("tread", x0, x1, y - 0.12, y, z0, z1, { bevel: 0 }); k.slab("enamel", x0, x1, y - 0.4, y - 0.12, z0, z1, { tint: 0xe8c040, bevel: 0.02 }); for (const z of [z0, z1]) takeoff(k, [x0 + 0.2, z + (z > 14 ? -0.08 : 0.08)], [x1 - 0.2, z + (z > 14 ? -0.08 : 0.08)], y); for (const x of [x0 + 0.3, x1 - 0.3]) { beam(k, paint("enamel", 0x5a646a), [x, 0.6, z0 + 0.5], [x, y - 0.4, z1 - 0.5], 0.16, 0.24, true); beam(k, paint("enamel", 0x5a646a), [x, 0.6, z1 - 0.5], [x, y - 0.4, z0 + 0.5], 0.16, 0.24, true); }
  k.slab("enamel", x0 + 0.1, x1 - 0.1, 0.3, 0.75, z0 + 0.2, z1 - 0.2, { tint: 0xe8c040, bevel: 0.05 }); instead(k, () => { for (const x of [x0 + 0.1, x1 - 0.1]) for (const z of [z0 + 0.8, z1 - 0.8]) k.cyl("tyre", x - 0.15, 0.4, z, 0.4, 0.4, 0.3, 14, { roll: -Math.PI / 2, solid: false }); }, (g) => gear(g, x0, x1, z0, z1, y)); k.box("enamel", x0 + 0.05, y, 14.3, 0.06, 0.95, 5.2, { solid: false, bevel: 0, tint: 0xe8c040 }); stairs(k, x1 + y * 1.42, 0, 14.25, "x-", 1.4, y, { kind: "iron", rails: [1, -1], tint: 0xe8c040 }); uld(k, 30.8, 14.4, 0, y);
}
function apron(k: Kit) {
  k.slab("concrete", E, 52, -0.4, 0, 0, L + 24, { bevel: 0, tint: 0xd4d0c8 }); for (let z = 7.5; z < END; z += 7.5) k.slab("rubber", E + 0.3, 52, 0, 0.004, z - 0.03, z + 0.03, { solid: false, bevel: 0, tint: 0x9a968e }); for (let x = 9.5; x < 52; x += 7.5) k.slab("rubber", x - 0.03, x + 0.03, 0, 0.004, 0, END, { solid: false, bevel: 0, tint: 0x9a968e });
  const yellow = { solid: false, bevel: 0, tint: 0xe8b43c }; k.slab("limewash", 12, 52, 0.006, 0.014, GATE - 0.1, GATE + 0.1, yellow); k.slab("limewash", 11.8, 12.1, 0.006, 0.014, GATE - 2, GATE + 2, yellow); k.slab("limewash", 7.4, 7.6, 0.006, 0.014, 0, L + 10, { ...yellow, tint: 0xf0ece4 }); for (let z = 1; z < L + 10; z += 3) k.slab("limewash", 4.9, 5.05, 0.006, 0.014, z, z + 1.6, { ...yellow, tint: 0xf0ece4 }); for (const e of [-1, 1]) k.slab("limewash", 18, 46, 0.006, 0.014, GATE + e * 16.4 - 0.08, GATE + e * 16.4 + 0.08, { ...yellow, tint: 0xc84a3a });
  airliner(k, [NOSE, 0, GATE], -Math.PI / 2, { gear: true, stripe: own(), tint: WHITE, lit: true }); jetBridge(k); loader(k); stairs(k, 34.75, 0, GATE - 1.98 - SILL * 1.42, "z+", 1.5, SILL, { kind: "iron", rails: [1, -1] }); instead(k, () => k.box("shutter", 34.75, 0.35, GATE - 6.6, 1.9, 0.9, 1.6, { bevel: 0.06 }), (g) => power(g, [34.75, 0, GATE - 6.6], 1.9, 1.6));
  // everything that goes to and fro
  train(k, 9.6, 22, 0.2, 3); train(k, 14, 52, 2.6, 3); train(k, 24.5, 6, 1.4, 2); for (const [x, z, a, y] of [[10, 9, 0.1, 0], [11.7, 9.1, 0, 0], [10.9, 9, 0.05, 1.62], [23, 47, 0.2, 0], [23.1, 49, 0.1, 0], [40, 46, 1, 0], [17, 13, 0.6, 0], [18.8, 13.5, 0.5, 0], [22, 60, 0, 0], [23.7, 60.1, 0, 0], [22.8, 60, 0, 1.62]] as const) uld(k, x, z, a, y); heap(k, 21.4, 0, 24.4, 1.3); heap(k, 6, 0, 46.4, 1.2);
  boxTruck(k, [40, 0, 24], 0.2, { tint: own(), box: 0xf0ece4, open: true }); van(k, [16.4, 0, 28.4], 2.4, { tint: 0xe8c040 }); bus(k, [29, 0, 57], Math.PI / 2, { tint: 0xe8e8e4 }); conveyor(k, [38, 0.7, 40.6], [38, 2.2, 36.3], 0, 0.9, { tint: 0xe8c040 }); instead(k, () => k.box("shutter", 38, 0, 39.4, 1.3, 0.7, 3, { bevel: 0.05 }), (g) => truck(g, [38, 0, 39.4], 1.3, 3)); fuel(k, 44, 56, 0.1); barriers(k, flatland, [[14, 66], [22, 66]], "plastic"); barriers(k, flatland, [[34, 64.5], [44, 64.5]], "plastic"); barriers(k, flatland, [[12.4, 38 + 9], [12.4, 38 + 13]], "striped"); lampPost(k, [8.6, 0, 60], Math.PI / 2, { h: 11, kind: "twin", on: true, power: 30 }); lampPost(k, [46, 0, 13], -Math.PI / 2, { h: 11, kind: "twin" }); for (const [x, z] of [[24.6, 30.6], [24.6, 37.4], [31, 32], [31, 36], [42, 19], [44, 49], [11, 29.5]] as const) instead(k, () => { k.cyl("shutter", x, 0, z, 0.17, 0.03, 0.62, 10, { solid: false }); k.box("shutter", x, 0, z, 0.4, 0.04, 0.4, { solid: false }); }, (g) => { const l = luck([x, 0, z]), over = l.one(4); cone(g, [x, over ? 0.13 : 0, z], l(0, 6), { s: l(1.1, 1.3), pitch: over ? 1.42 : 0 }); });
}
function fuel(k: Kit, x: number, z: number, yaw: number) { plan.at({ x, z, yaw }, () => { boxTruck(k, [0, 0, 0], 0, { tint: 0xc84a3a, box: 0xe8ece8 }); }); tank(k, x - 4, 0, z + 5, { r: 1.2, high: 2, legs: 0, steel: true }); }

// ---------------------------------------------------------------- the tower
function tower(k: Kit) {
  const st: Style = { ...STYLES.modern, storey: POD, wall: paint("limewash", WHITE), trim: paint("concrete", 0xd8d4cc) }; let pod!: ReturnType<typeof building>; stain(k, () => { pod = building(k, { x0: 29.4, x1: 47, z0: -9, z1: 9, floors: 1, style: st, doors: [["x-", 0], ["z-", 36.75], ["z+", 36.75]], windows: [["x-", -5], ["x-", 5], ["z-", 43], ["z+", 43]], stairs: [{ side: "x+", from: -2.6, toward: "+" }], head: "open", walls: [["z", 38.6, [-5.25, 5.25]]], dress: ["office"], gaps: [["z-", 31.4, 3], ["z+", 31.4, 3], ["x-", -PORCH, 1.7], ["x-", PORCH, 1.7]] }); }, (p, n) => (n[1] > 0.9 && Math.abs(p[1] - POD) < 0.06 ? [0.4, 0.6, 0.88] : 1)); seen(k, (g) => pavers(g, POD, [...[-1, 1].flatMap((e) => [0, 1, 2].map((i): V2 => [30.1 + i * 0.86, e * PORCH])), ...[-2, -1, 0, 1, 2].map((i): V2 => [32.3, i * 0.9 - 0.5]), [33.1, -3.2], [33.9, -3.3], [34.75, -3.3]])); plan.guard(pod.windows[0]!);
  for (const e of [-1, 1]) takeoff(k, [30, e * 8.9], [32.8, e * 8.9], POD);
  // the plain way up: a stair off the apron on each side of the door, facing the terminal, onto the podium roof where the flights start
  for (const e of [-1, 1]) stairs(k, 29.4 - runOf(POD), 0, e * PORCH, "x+", 1.6, POD, { kind: "iron", rails: [1, -1], tint: 0xe8b43c }); signboard({ k, side: "x-", at: 29.4 }, "TOWER", 0, 2.62, 0.42, { board: paint("paint", 0xe8b43c), ink: 0x2a3036 });
  const cx = 40, y = TOP, shaft = paint("limewash", 0xf4f0e8); unseen(k, () => { k.cyl(shaft.surf, cx, POD, 0, 2.3, 1.9, y - POD, 28, { tint: shaft.tint }); for (const h of [6, 10, 14]) k.cyl("shutter", cx, h, 0, 2.3 - (h - POD) * 0.029 + 0.03, 2.3 - (h - POD) * 0.029 + 0.02, 0.5, 28, { solid: false, caps: false, tint: 0xe06a34 }); k.cyl("limewash", cx, y - 2.2, 0, 2, 5.4, 2.0, 28, { tint: WHITE }); k.cyl("concrete", cx, y - 0.22, 0, 5.7, 5.7, 0.22, 28, { tint: 0xe0dcd4 }); }); weathered(k, cx, y); k.cyl("floorTile", cx, y, 0, 4.24, 4.24, 0.014, 28, { solid: false, tint: 0xb8c4c4 });
  // the cab: a ring of waist-high wall, posts, and nothing in the frames
  const N = 14, ring = (r: number, f: (a: number, x: number, z: number, len: number, i: number) => void) => { for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; f(a, cx + Math.cos(a) * r, Math.sin(a) * r, 2 * r * Math.tan(Math.PI / N) + 0.04, i); } };
  unseen(k, () => { ring(4.3, (a, x, z, len, i) => { if (i !== N / 2) k.box("shutter", x, y, z, 0.16, 0.95, len, { yaw: -a, tint: 0xe06a34, bevel: 0 }); }); for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * Math.PI * 2; beam(k, paint("enamel", 0x3a444c), [cx + Math.cos(a) * 4.4, y, Math.sin(a) * 4.4], [cx + Math.cos(a) * 4.8, y + 2.7, Math.sin(a) * 4.8], 0.13, 0.13, true); } }); drum(k, cx, y, N);
  unseen(k, () => ring(5.55, (a, x, z, len, i) => { if (i !== N / 2 + 1) { const c = Math.cos(a), s = Math.sin(a), h = len / 2; rail(k, [x - s * h, y, z + c * h], [x + s * h, y, z - c * h], "iron", 0xe8ecec); } })); unseen(k, () => k.cyl("limewash", cx, y + 2.7, 0, 5.2, 5.2, 0.35, 28, { tint: WHITE })); k.cyl("limewash", cx + 1, y + 3.05, 0, 0.9, 0.8, 0.95, 16, { tint: 0xe06a34 }); k.cyl("enamel", cx + 1, y + 4, 0, 0.1, 0.04, 6.5, 8, { tint: 0xd84a34 }); for (let i = 0; i < 3; i++) k.box("enamel", cx + 1, y + 5.5 + i * 1.1, 0, 0.05, 0.05, 1.8 - i * 0.4, { solid: false, bevel: 0 }); unseen(k, () => k.box("wood", cx + 1.6, y, 0, 0.9, 0.9, 3, { tint: 0x5a6a74 })); console(k, cx + 1.6, y, 0); k.prop("classic_laptop", cx + 1.6, y + 0.9, 0.5, -1.4); k.prop("CoffeeCart_01", cx - 0.6, y, 0, 1.5);
  seen(k, (g) => {
    ceiling(g, POD - 0.268, [[29.42, 46.98, -8.98, -1.92], [29.42, 46.98, 1.95, 8.98], [29.42, 45.28, -1.92, 1.95]]); const a = onWall(g, "x-", 38.53, 0), b = onWall(g, "x+", 38.67, 0); plans(a, 0, 1.65); notices(a, -2.6, 1.65, 1.5, 1.1); lockers(a, 1.7, 5, 0x5f7a80); clock(a, 0, 2.62, 0.2); routes(b, 1.2, 1.65); notices(b, -2.4, 1.6, 1.7, 1.1); radiator(b, 3.4, 1.3); clock(b, -0.7, 2.4, 0.22);
  });
  // four flights up the outside. The last is in the lane away from the shaft: in the other one the deck is in the way of your head
  const x0 = 33.25, x1 = 34.75, h = (y - POD) / 4, run = h * 1.42, a = -run / 2, b = run / 2; for (let i = 0; i < 4; i++) { const up = i % 2 === 0; stairs(k, up ? x1 : x0, POD + h * i, up ? a : b, up ? "z+" : "z-", 1.4, h, { kind: "iron", rails: [1, -1], tint: 0x8a9aa4 }); const Y = POD + h * (i + 1); if (i < 3) landing(k, x0 - 0.75, x1 + 0.75, Y, up ? b : a - 1.5, up ? b + 1.5 : a, { rails: ["x0", up ? "z1" : "z0", "x1"], tint: 0x8a9aa4 }); }
  landing(k, x0 - 0.75, x1 + 0.75, y, a - 1.5, a, { rails: ["x0", "z0"], tint: 0x8a9aa4 }); landing(k, x1 + 0.72, x1 + 1.3, y - 0.01, a - 1.5, a, { tint: 0x8a9aa4 }); rail(k, [x1 - 0.76, y, a - 0.04], [x1 + 0.05, y, a - 0.04], "iron"); rail(k, [x1 + 0.05, y, a - 0.04], [34.45, y, -1.27], "iron", 0xe8ecec); for (const z of [a - 1.4, b + 1.4]) for (const x of [x0 - 0.7, x1 + 0.7]) k.box("enamel", x, POD, z, 0.14, z < 0 ? y - POD : h * 3, 0.14, { tint: 0x8a9aa4 }); for (const Y of [POD + h, POD + h * 3]) beam(k, paint("enamel", 0x8a9aa4), [x1 + 0.7, Y - 0.1, b + 0.8], [cx - 1, Y - 0.1, 1], 0.14, 0.2); beam(k, paint("enamel", 0x8a9aa4), [x1 + 0.7, POD + h * 2 - 0.1, a - 0.8], [cx - 1, POD + h * 2 - 0.1, -1], 0.14, 0.2);
  for (const e of [-1, 1]) { plan.post([cx, y, e * 2.4], [cx, y, e * 3.7], { marksman: true }); plan.post([cx + 2.4, y, e * 2], [cx + 2.7, y, e * 2.9], { marksman: true }); plan.post([43, POD, e * 5], [42.6, POD, e * 8], { marksman: true }); }
}

/**
 * What you see of the shaft, the bowl and the deck: true curves just inside the flat sides you stand on and shoot.
 * Poured in lifts against steel shutters, with ribs bolted under the bowl later, when somebody worried. The bolts have run ever since.
 */
function weathered(k: Kit, x: number, y: number) {
  const S = 28, foot = y - 2.2, brim = y - 0.2, edge = within(5.7, S), shaft = (h: number) => within(2.3 - ((h - POD) * 0.4) / (y - POD), S), bowl = (h: number) => within(2 + ((h - foot) * 3.4) / 2, S), lap = foot + (shaft(foot) - within(2, S) + 0.02) / 1.7, ribs = 14, turn = Math.PI / ribs;
  // the shaft, a groove at every lift of the shutters, and its three bands of orange
  const bands = [6, 10, 14].flatMap((h) => [h, h + 0.5]), lifts = [4.6, 7.4, 8.9, 11.7, 13.1], line: V2[] = [[shaft(POD), POD]]; for (const h of lifts) line.push([shaft(h - 0.03), h - 0.03], [shaft(h) - 0.022, h - 0.012], [shaft(h) - 0.022, h + 0.012], [shaft(h + 0.03), h + 0.03]); line.push([shaft(lap + 0.12), lap + 0.12]);
  coat(k, "limewash", x, 0, line, { tint: (h) => (bands.some((b, i) => !(i % 2) && h > b && h < b + 0.5) ? 0xd8602c : 0xf4f0e8), bands, sides: 72, step: 0.45, foot: POD, ledges: [[lap, 3.4], [6, 0.8, 0.4], [10, 1, 0.4], [14, 1, 0.4]], seed: 3 });
  // the bowl: two seams round it, then the lip of the deck with a drip groove under it
  const seam = (h: number): V2[] => [[bowl(h - 0.02), h - 0.02], [bowl(h) - 0.02, h + 0.012], [bowl(h + 0.03), h + 0.03]];
  coat(k, "concrete", x, 0, [[bowl(lap), lap], ...seam(y - 1.62), ...seam(y - 0.98), [bowl(brim), brim]], { tint: 0xf0e6d6, sides: 104, step: 0.32, wear: 0.7, ledges: [[brim, 0.9, 0.8], [y - 0.98, 0.4, 0.5]], run: [0.2, 0.1, 0.05], seed: 11 });
  coat(k, "concrete", x, 0, [[bowl(brim) - 0.05, y - 0.215], [edge - 0.14, y - 0.215], [edge - 0.12, y - 0.19], [edge - 0.08, y - 0.19], [edge - 0.06, y - 0.215], [edge - 0.02, y - 0.215], [edge, y - 0.195], [edge, y - 0.02], [edge - 0.02, y], [4, y]], { tint: 0xe0dcd4, sides: 104, step: 0.6, ledges: [[y - 0.01, 0.3]], seed: 17, crease: 0.6 });
  // ribs under the bowl, thin plates on a flange, and a bolt either side of each
  const at = (a: number, q: number, h: number): V3 => [x + Math.cos(a) * q, h, Math.sin(a) * q], IRONWORK = 0x7a6a5c;
  seen(k, (k) => {
    for (let i = 0; i < ribs; i++) {
      const a = (i + 0.5) * 2 * turn, h0 = lap + 0.12, h1 = brim - 0.1, t = 0.022, side = (e: number, q: number, h: number): V3 => { const [px, , pz] = at(a, q, h); return [px - Math.sin(a) * e, h, pz + Math.cos(a) * e]; }, plate = (e: number, d0: number, d1: number) => { const l = [side(-e, bowl(h0) + d0, h0), side(e, bowl(h0) + d0, h0), side(e, bowl(h1) + d0, h1), side(-e, bowl(h1) + d0, h1)], o = l.map(([px, h, pz]): V3 => [px + Math.cos(a) * (d1 - d0) * 0.5, h - (d1 - d0) * 0.86, pz + Math.sin(a) * (d1 - d0) * 0.5]); return [l, o, ...l.map((_, j) => [l[j]!, l[(j + 1) % 4]!, o[(j + 1) % 4]!, o[j]!])]; };
      solid(k, paint("rust", IRONWORK), plate(0.085, -0.01, 0.014), false); solid(k, paint("enamel", 0x8a8a80), plate(t / 2, 0, 0.085), false);
      for (const u of [0.08, 0.34, 0.62, 0.92]) for (const e of [-0.06, 0.06]) { const h = h0 + (h1 - h0) * u, p = side(e, bowl(h) + 0.016, h); k.box("rust", p[0], p[1] - 0.02, p[2], 0.03, 0.03, 0.03, { yaw: -a, bevel: 0, solid: false, tint: 0xa87860 }); }
    }
    // heads of the bolts that hold the rail on, all round the lip
    for (let i = 0; i < 28; i++) { const p = at((i + 0.25) * (TAU / 28), edge + 0.004, y - 0.13); k.box("rust", p[0], p[1], p[2], 0.022, 0.05, 0.05, { yaw: -(i + 0.25) * (TAU / 28), bevel: 0, solid: false, tint: 0x9a6a50 }); }
  });
  // what has run out of all that iron, and patches where the concrete let go
  const under: Drum = { k, x, z: 0, r: bowl }, wall: Drum = { k, x, z: 0, r: shaft }, rim: Drum = { k, x, z: 0, r: () => edge };
  for (let i = 0; i < ribs; i++) for (const e of [-1, 1]) { const high = 0.5 + hash(i, 40 + e) * 0.8, a = (i + 0.5) * 2 * turn + e * (0.03 + hash(i, 43 + e) * 0.02); roundMark(under, (["streakA", "streakB", "streakC"] as const)[(i + e + 3) % 3]!, a, brim - 0.05 - high / 2, { wide: 0.3 + hash(i, 45 + e) * 0.35, high, tint: 0x6a3214, strength: 0.55 + hash(i, 47) * 0.4 }); }
  for (let i = 0; i < 17; i++) { const wide = 0.4 + hash(i, 51) * 0.8, h = mix(lap + 0.5, brim - 0.5, hash(i, 52)); roundMark(under, (["blotch", "crackA", "blotch", "crackC"] as const)[i % 4]!, hash(i, 53) * TAU, h, { wide: wide * (i % 2 ? 1 : 2), high: wide * 0.6, tint: i % 2 ? 0x3a322c : i % 4 ? 0x8a6a50 : 0x6a5e50, strength: i % 2 ? 0.9 : 0.45 }); }
  for (let i = 0; i < 28; i++) if (hash(i, 61) > 0.35) roundMark(rim, "streakB", (i + 0.25) * (TAU / 28), y - 0.155, { wide: 0.16 + hash(i, 62) * 0.14, high: 0.09, tint: 0x6a3214, strength: 0.8 });
  roundStrip(wall, "runoff", lap - 1.5, 1.45, { tint: 0x5a4030, strength: 0.75 }); roundStrip(wall, "grime", POD, 0.9, { tint: 0x4a4030, strength: 0.8 });
  for (let i = 0; i < 16; i++) { const h = mix(POD + 0.8, foot - 1, hash(i, 71)), wide = 0.4 + hash(i, 72) * 0.7; if (!bands.some((b) => Math.abs(b - h) < wide * 0.6)) roundMark(wall, (["blotch", "crackB", "blotch", "crackA"] as const)[i % 4]!, hash(i, 73) * TAU, h, { wide, tint: i % 2 ? 0x4a4038 : i % 4 ? 0x7a6654 : 0xfaf6ec, strength: i % 2 ? 0.85 : 0.5 }); }
  for (let i = 0; i < 15; i++) { const h = [6, 10, 14][i % 3]!, high = 0.8 + hash(i, 81) * 1.4; roundMark(wall, (["streakA", "streakC"] as const)[i % 2]!, hash(i, 82) * TAU, h - high / 2 + 0.05, { wide: 0.3 + hash(i, 83) * 0.4, high, tint: 0x9a4a24, strength: 0.6 }); }
  // the handrail, bent to the deck, open where the stair comes in
  roundRail(k, x, y, 0, 5.6, (8.5 / 14) * TAU, (7.5 / 14) * TAU + TAU, 0xe8ecec);
  // the lid of the cab: a soft edge, a groove where the soffit panels meet, and rain down its face
  const lid = within(5.2, S), lo = y + 2.7, hi = lo + 0.35; coat(k, "limewash", x, 0, [[2.5, lo], [2.52, lo + 0.02], [2.56, lo + 0.02], [2.58, lo], [lid - 0.16, lo], [lid - 0.14, lo + 0.025], [lid - 0.09, lo + 0.025], [lid - 0.07, lo], [lid - 0.03, lo], [lid, lo + 0.03], [lid, hi - 0.04], [lid - 0.04, hi], [0.01, hi]], { tint: 0xf4f0e6, sides: 112, step: 0.45, ledges: [[hi - 0.02, 0.5, 0.8]], run: [0.2, 0.13, 0.08], seed: 23, crease: 0.6 });
  const disc = Array.from({ length: 48 }, (_, i): V3 => [x + Math.cos((i / 48) * TAU) * 2.51, lo, Math.sin((i / 48) * TAU) * 2.51]); k.poly("limewash", disc, [0, -1, 0], disc.map((p): V2 => [p[0], p[2]]), 0xd8d2c6, false, false);
  roundStrip({ k, x, z: 0, r: () => lid }, "runoff", lo + 0.04, 0.26, { tint: 0x5a4434, strength: 0.8 });
}

// ---------------------------------------------------------------- the kerb, and the road over it
function kerb(k: Kit) {
  k.slab("asphalt", -52, W, -0.4, 0, 0, END + 4, { bevel: 0, tint: 0xd0ccc8 }); k.slab("slab", -30, W, 0, 0.14, 0, 58, { tint: 0xd8d4cc, bevel: 0.02 }); pare(k, () => { for (const x of [-43.6, -34.4]) for (let z = 1; z < END; z += 4) k.slab("limewash", x - 0.07, x + 0.07, 0.002, 0.012, z, z + 2, { solid: false, bevel: 0, tint: 0xe8e4dc }); }, painted);
  const x0 = -40, x1 = W - 0.18, z1 = 36, z2 = 62, T = 0.55, m = paint("concrete", 0xd8d4cc); k.slab("asphalt", x0, x1, F - 0.1, F, 0, z1, { bevel: 0, tint: 0xc8c4c0 }); k.slab("concrete", x0, x1, F - T, F - 0.1, 0, z1, { bevel: 0, tint: 0xd8d4cc }); prism(k, paint("asphalt", 0xc8c4c0), "x", x0, x1 - 4, [[z1, F], [z2, 0], [z2, -0.1], [z1, F - 0.1]]); prism(k, m, "x", x0, x1 - 4, [[z1, F - 0.1], [z2, -0.1], [z2, -0.3], [z1, F - T]]);
  k.slab("limewash", -33.1, -32.9, F, F + 0.01, 1, z1, { solid: false, bevel: 0, tint: 0xe8e4dc }); k.slab("slab", -28.6, x1, F, F + 0.12, 0, z1 - 0.4, { tint: 0xe0dcd4, bevel: 0.02 }); k.slab("concrete", x1 - 4, x1, F, F + 0.95, z1 - 0.3, z1, { bevel: 0.03, tint: WHITE });
  // parapets, and a gap in one where a coach went through
  for (const [a, b] of [[0, 17], [20.5, z1]] as const) k.slab("concrete", x0, x0 + 0.3, F, F + 0.95, a, b, { bevel: 0.03, tint: WHITE }); barriers(k, level(F), [[x0 + 1.2, 16.6], [x0 + 1.2, 20.8]], "striped"); for (const x of [x0 + 0.15, x1 - 4.15]) { prism(k, paint("concrete", WHITE), "x", x - 0.15, x + 0.15, [[z1, F], [z2, 0], [z2, 0.9], [z1, F + 0.95]]); }
  for (const z of [4, 14, 24, 34]) for (const x of [-38, -32]) { pare(k, () => k.cyl("concrete", x, 0, z, 0.5, 0.5, F - T - 0.5, 16, { tint: 0xd0ccc4 }), caps); if (x === -38) k.box("concrete", -34.5, F - T - 0.6, z, 9.4, 0.6, 1.1, { tint: 0xc8c4bc, bevel: 0.04 }); }
  // taxis up top, buses below
  const TAXI = 0xe8b830; car(k, [-31, F, 13], 0.03, { tint: TAXI, kind: "saloon" }); car(k, [-31, F, 23], -0.02, { tint: TAXI, kind: "saloon" }); car(k, [-36.4, F, 7], 3.1, { tint: 0x7a2f3a, kind: "estate" }); van(k, [-36.6, F, 28], 3.2, { tint: own() }); car(k, [-35.4, (F * (62 - 47)) / 26, 47], 3.1, { tint: 0x4a6a4a, kind: "hatch" }); bus(k, [-45.4, 0, 14], 0.02, { tint: own() }); bus(k, [-45.6, 0, 47], 3.13, { tint: 0xe8e4d8 }); car(k, [-34.6, 0, 9], 0.05, { tint: TAXI, kind: "saloon" }); car(k, [-34.8, 0, 17.4], -0.03, { tint: 0x3a3f46, kind: "estate" }); boxTruck(k, [-35, 0, 29], 0, { tint: 0x4a6a4a, box: 0xe8e6de, open: true });
  for (const [x, z, y] of [[-27.2, 12, F + 0.12], [-27.3, 23, F + 0.12], [-28.4, 40, 0.14], [-28.4, 14, 0.14]] as const) heap(k, x, y, z, 0.95); barriers(k, flatland, [[-42, 58], [-42, 66]]); barriers(k, flatland, [[-32, 65.6], [-24, 65.6]]); barriers(k, flatland, [[-47, 30.6], [-41, 30.6]], "striped"); for (const z of [21, 52]) { instead(k, () => { k.box("panel", -28.2, 0.14, z, 1.6, 2.3, 0.2); k.box("zinc", -28.8, 2.44, z + 1.6, 3.2, 0.12, 4); }, (g) => shelter(g, -28.2, 0.14, z, own(), 1)); for (const u of [0.2, 3]) k.box("enamel", -30, 0.14, z + u, 0.1, 2.3, 0.1, { tint: STEEL }); }
  for (const z of [4, 14, 24, 34]) for (const x of [-30, -37]) { k.lamp([x, F - 1.5, z], 0xffd8a0, 40, 12); tubes(k, x, F - T - 0.06, z, 0.3, 0.06, 1.6); } for (const z of [6, 27]) lampPost(k, [-39.2, F, z], Math.PI / 2, { h: 6 }); lampPost(k, [-47.6, 0, 62], Math.PI / 2, { h: 8, on: true });
  sign({ k, side: "z+", at: z1 + 0.2 }, "SET DOWN ONLY", -34, F + 2.6, 0.7, { board: paint("wood", BLUE) }); for (const x of [-39.6, -30.4]) k.box("enamel", x, F - 0.4, z1 + 0.1, 0.2, 4.4, 0.2, { tint: STEEL });
  // the car park across the road
  for (const y of [0, 3, 6, 9]) { k.slab("concrete", -66, -50.4, y - 0.3, y, 0, 72, { bevel: 0, tint: 0xd0ccc4, draw: y ? undefined : { max: [-1.6, 0, 0] } }); k.slab("concrete", -50.6, -50.3, y, y + 1, 0, 72, { bevel: 0, tint: [0xe0dcd4, ORANGE, 0xe0dcd4, BLUE][y / 3]! }); if (y < 9) for (let z = 3; z < 72; z += 7) { k.box("concrete", -51, y, z, 0.5, 2.7, 0.5, { tint: 0xc8c4bc, bevel: 0 }); if (k.rand() < 0.7) { const tint = k.pick([0xb43a32, 0x2f5f8f, 0xe8e4da, 0x3a3f46, 0x8a9aa4]); instead(k, () => k.box("shutter", -52.8, y, z + 3.4, 3.8, 1.35, 1.7, { bevel: 0.35 }), (g) => parked(g, [-52.8, y, z + 3.4], 0, tint)); } } }
}
/** The service yard at each end, where people start. */
function yard(k: Kit) {
  k.slab("asphalt", W, E, -0.4, 0, L, END + 4, { bevel: 0, tint: 0xd8d4d0 }); const pale = plan.by(0xf0dcc0, 0xc8dce8); container(k, -23, 0, 70, 12.19, "z", { tint: own(), open: true }); container(k, 5.4, 0, 71, 6.06, "z", { tint: pale }); van(k, [-14.6, 0, 66.4], 1.3, { tint: pale }); boxTruck(k, [0, 0, 67.4], 1.7, { tint: own(), box: 0xf0ece4 }); uld(k, -7, 66.4, 0.2); uld(k, -7.1, 66.5, 0.1, 1.62); uld(k, -18.6, 66, 0); k.prop("portable_generator", -19.4, 0, 72, 0.4); heap(k, 9.6, 0, 74, 1.2); container(k, 27, 0, 72.4, 12.19, "x", { tint: own() }); container(k, 40, 0, 74, 12.19, "x", { tint: pale, open: true }); container(k, -38, 0, 74, 12.19, "x", { tint: pale });
  for (const [x0, x1, s, n] of [[-48, -28, "factory", 2], [-26, -4, "shed", 2], [-2, 24, "factory", 2], [26, 52, "shed", 2]] as const) thin(k, () => mass(k, { x0, x1, z0: END + 3, z1: END + 14, style: s, floors: n, faces: ["z-"], doors: [["z-", (x0 + x1) / 2, 0, { shut: true }]] }), behind); k.slab("oldBrick", -52, 52, -0.3, 2.8, END + 0.5, END + 0.9, { bevel: 0, tint: 0xe0d4cc }); k.slab("limewash", -52, 52, 2.8, 2.95, END + 0.4, END + 1, { bevel: 0.02, tint: WHITE });
  for (let z = 1; z < END; z += 3.2) { instead(k, () => k.slab("shutter", EDGE + 1.2, EDGE + 1.35, 0, 1.9, z, z + 3, { bevel: 0 }), (g) => fence(g, EDGE + 1.2, z, 3, 0.2, Math.floor(z / 3.2) % 2 ? 0xe06a34 : WHITE)); beam(k, paint("enamel", STEEL), [EDGE + 1.3, 1.5, z + 1.5], [EDGE + 2.6, 0, z + 1.5], 0.1); }
}
function middle(k: Kit) {
  tower(k); const c = paint("enamel", 0x44505a);
  // the first plane that ever flew from here, hung over the stairs
  smallPlane(k, [-12, F + 2.6, 0.8], -2.2, { tint: 0xe8b830, stripe: 0xb43a32, pitch: 0.1, roll: 0.22 }); for (const [x, z] of [[-14.6, -1.8], [-9.6, 3.6], [-9.8, -1], [-14, 3]] as const) k.cable([x, R - 0.4, z], [x * 0.85 - 1.8, F + 4.9, z * 0.7 + 0.2], 0, 0.02);
  k.cyl("woodLight", -12, 0, 0, 2.3, 2.3, 1.02, 24, { tint: 0xd8c0a0 }); k.cyl("granite", -12, 1.02, 0, 2.4, 2.4, 0.06, 24, { solid: false }); k.cyl("shutter", -12, 1.05, 0, 0.12, 0.12, 1.9, 10, { solid: false, tint: STEEL }); k.box("shutter", -12, 2.5, 0, 2.2, 0.6, 0.3, { tint: BLUE, solid: false }); for (const s of ["z+", "z-"] as const) sign({ k, side: s, at: s === "z+" ? 0.15 : -0.15 }, "HELP", -12, 2.45, 0.38, { board: paint("wood", BLUE) }); k.lamp([-12, 3.6, 0], 0xffe8c8, 22, 10);
  board(k, { k, side: "x+", at: W + 0.2 }, 0, F + 3.6, ["LISBON      LATE", "MALTA         LATE", "TOKYO         LATE", "YOUR HAT    LOST"], ["NAPLES  EATEN", "ON HOLD  STILL", "TOAST  READY", "YOUR HAT  FOUND"]); beam(k, c, [-20, R - 0.6, 0], [-4, R - 0.6, 0], 0.3, 0.5);
  heap(k, 13.6, 0, 0, 1.6); for (const e of [-1, 1]) { uld(k, 20, e * 3, 0.2 * e); uld(k, 6, e * 2.6, 1.5); van(k, [48 - 0.6 - 0.4, 0, e * 14], 0.05, { tint: 0xe8c040 }); } car(k, [-46, 0, 0], 0, { tint: 0xe8b830, kind: "saloon" }); heap(k, -36, F, 0, 1.2); k.box("concrete", -31, 0, 0, 2.6, 1, 1.2, { tint: WHITE }); seen(k, (g) => blockade(g, [-31, 0, 0], [2.6, 1, 1.2]));
  // beyond the fence: grass, a runway, planes going nowhere, hills
  k.slab("meadow", 52, 260, -0.5, -0.06, -260, 260, { bevel: 0, solid: false, tint: 0xf0f4d8 }); k.slab("asphalt", 92, 122, -0.4, -0.02, -260, 260, { bevel: 0, solid: false, tint: 0xc8c8cc }); pare(k, () => { for (let z = -240; z < 240; z += 14) k.slab("limewash", 106.4, 107.6, -0.02, 0, z, z + 7, { bevel: 0, solid: false }); }, painted); far(k, [84, 0, -44], 0.3, 0x4a7a4a); far(k, [106, 0, 60], 3.14, 0xb03a34);
  for (const s of [-1, 1]) { k.slab("asphalt", -260, 52, -0.5, -0.06, s * (END + 1), s * 260, { bevel: 0, solid: false, tint: 0xc8c8c4 }); } k.slab("meadow", -260, -52, -0.5, -0.07, -END - 1, END + 1, { bevel: 0, solid: false, tint: 0xe0e8c8 }); thin(k, () => horizon(k, "hills", { r: 280, tint: 0xf0f4e8, high: 0.7 }), away);
  for (const s of [-1, 1]) { k.clip(Math.min(s * EDGE, s * (EDGE + 3)), Math.max(s * EDGE, s * (EDGE + 3)), -1, 40, -END - 3, END + 3); k.clip(-EDGE - 3, EDGE + 3, -1, 40, Math.min(s * END, s * (END + 3)), Math.max(s * END, s * (END + 3))); } k.clip(-EDGE - 3, EDGE + 3, 40, 41, -END - 3, END + 3);
}
function half(k: Kit) {
  terminal(k); apron(k); kerb(k); yard(k);
  plan.row(F, {}, [-9.6, 24, -8.2, 22.4], [-15.6, 24.4, -15.7, 22.4], [-14.4, 50, -14.6, 47.6], [-18, 13, -14, 10.2], [-20.6, 48.5, -20.1, 47], [-22.8, 35, -22.8, 33.6], [-1.6, 27, -0.6, 27], [-1.6, 51, -0.6, 51], [-1.6, 9, -0.6, 9]); plan.row(F, { marksman: true }, [-5.2, 45.4, -7.4, 45.6], [-36, 31.4, -34.8, 28.4], [-31, 26.4, -32.6, 25]);
  plan.row(0, {}, [-1.6, 20.8, -0.8, 18.8], [-12, 35.2, -9.4, 34], [-15, 37, -13, 36.6], [-22.8, 37, -21.2, 36.6], [-20, 58.2, -18.8, 57], [-6, 12.4, -8, 11.4], [10.9, 11, 8.8, 10.6], [17.8, 15.2, 16, 14.8], [23, 50.6, 21.6, 50], [40, 28.6, 41.6, 28.4], [14, 48, 16, 47.6], [-34.6, 12, -32.8, 11.4], [-35, 34, -33.2, 33.6], [-45.4, 20.4, -43.6, 20], [27, 60, 23.2, 58]); plan.row(R, { marksman: true }, [-20.6, 49.6, -20.6, 48.2], [-8, 24.6, -8, 23.6], [-20, 1.6, -20, 0.8]); for (const [z, out] of [[12.4, 9.4], [36.4, 33.4], [49.8, 51.8]] as const) plan.post([-1, R + 0.1 + Math.abs(z - (z > 40 ? 48 : z > 20 ? 36 : 12)) * 0.25, z], [2.6, R + 0.1 + Math.abs(out - (z > 40 ? 48 : z > 20 ? 36 : 12)) * 0.25, out], { marksman: true }); plan.row(TIP - 0.1, { marksman: true }, [31.9, 13.2, 32.3, 12]); plan.row(SILL, {}, [DOOR, 37.4, DOOR, 38.6]);
}
const over = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()];
const finalcall: MapPlan = {
  ...lit("morning", 1.35, { fogDensity: 0.003 }), id: "finalcall", sound: { music: "annex", bed: "annex" },
  bounds: { min: [-EDGE - 2, -1.4, -END - 1], max: [EDGE + 2, 21.5, END + 1] }, wide: { cell: 0.5, roof: 18, reach: 1.5 }, uniform: { enemy: 0x3f4a5a, friend: 0xc8a06a },
  lanes: [
    over([[-20, 0, 70], [-20.5, 0, 61.3], [-14, 4.2, 61.3], [-11.25, F, 61], [-11.25, F, 57], [-15.5, F, 50], [-15.5, F, 44], [-11, F, 41], [-11, F, 32], [-7, F, 24], [-8, F, 14], [-2, F, 8], [-2, F, 1]]),
    over([[-16, 0, 70], [-16.25, 0, 60], [-12, 0, 57], [-10, 0, 49], [-10, 0, 43], [-11.75, 0, 36], [-5.6, 0, 30], [-5.6, 0, 18], [-12, 0, 10], [-12, 0, 4]]),
    over([[8, 0, 77], [10, 0, 62], [17, 0, 56], [18, 0, 46], [16, 0, 41], [10, 0, 32], [14, 0, 20], [14, 0, 6], [10, 0, 0]]),
    over([[33, 0, 78], [34, 0, 68], [36, 0, 54], [45.5, 0, 44], [44, 0, 30], [36.75, 0, 18], [36.75, 0, 9], [34, 0, 4]]),
    over([[-28, 0, 77], [-36, 0, 68], [-37, 0, 62], [-33, 3.8, 42], [-33.6, F, 32], [-33.6, F, 18], [-33.6, F, 2]]),
    over([[-28, 0, 77], [-44, 0, 70], [-42.6, 0, 56], [-42, 0, 36], [-42, 0, 20], [-41, 0, 4]]),
  ],
  spawns: plan.spawns([[-18, 0, 75], [-13, 0, 76], [-8, 0, 75], [-3, 0, 76.4], [2, 0, 75.6], [-9, 0, 71], [-28, 0, 77], [12, 0, 77]]),
  posts: plan.posts, menu: { pos: [16, 11.5, -16], look: [16, 2.5, 30] },
  ambience: [{ cue: "aircon", at: [-12, 9, 0], radius: 40, gain: 0.6 }, { cue: "engine", at: [27, 2, 34], radius: 34, gain: 0.5 }, { cue: "traffic", at: [-44, 2, 0], radius: 44, gain: 0.7 }, { cue: "wind", at: [40, 17, 0], radius: 36, gain: 0.6 }],
  build: (k) => plan.build(k, half, middle),
};
export default finalcall;
