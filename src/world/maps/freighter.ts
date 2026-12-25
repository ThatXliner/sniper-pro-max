import type { Kit, MapDef, Opening, Post } from "../kit";
import { SPACES } from "../../engine/space";
import type { PropId } from "../props";
import type { SurfaceId } from "../surfaces";
import { CAN_H, FT20, FT40, barrier, container, flight, lashing, letters, paint, railing, rod, shade, textWidth, unseen, type Can } from "../steelwork";

type V3 = [number, number, number];
const posts: Post[] = [];
const post = (cover: V3, peek: V3, extra: Partial<Post> = {}) => posts.push({ cover, peek, team: peek[2] > 0 ? 0 : 1, ...extra });

/** Floors, from the bottom up: the hold, the main deck, container tops, the bridge wings. */
const HOLD = -0.9, DECK = 2.3, TOP = DECK + CAN_H, WING = 5.95, SEA = -4.6;
/** Everything along the ship's side ends at EDGE, flush with one clip wall, so nobody is squeezed out past a corner. */
const BEAM = 15, RAIL = 14.86, EDGE = 14.83, S1 = 11.12, S2 = 6.2, MID = 1.25;
/** Half the outline of the bow, from the break of the foc'sle to the stem. */
const BOW: [number, number][] = [[15, -34], [14.4, -39.6], [12.7, -45.2], [9.6, -49.8], [5.2, -53.6], [0, -55.9]];

const TARN: Can = { tint: 0x2f7f86, brand: "TARN" }, VOLE: Can = { tint: 0x96382b, brand: "VOLE" }, GANNET: Can = { tint: 0x2b4468, brand: "GANNET" };
const ORSKA: Can = { tint: 0xc3c4b8, brand: "ORSKA", ink: 0x2b4468 }, FEN: Can = { tint: 0x4d6f4a, brand: "FEN" }, PLAIN: Can = { tint: 0x7d8488 }, OXBLOOD: Can = { tint: 0x6e2a2c };
const WHITE = 0xdfe1da, GREY = 0x79848a, HULL = 0x24384a, BUFF = 0xa9925e;

/** The cargo deck looks the same after half a turn, so each piece of it is laid once per side. */
interface Side { s: 1 | -1; slab(m: SurfaceId, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, o?: Parameters<Kit["slab"]>[7]): void; can(x: number, y: number, z: number, L: number, axis: "x" | "z", c: Can): void; rail(x0: number, z0: number, x1: number, z1: number, y: number): void; stair(x: number, w: number, za: number, ya: number, zb: number, yb: number, rails?: (1 | -1)[]): void; prop(id: PropId, x: number, y: number, z: number, yaw?: number, scale?: number): void; post(cover: V3, peek: V3, extra?: Partial<Post>): void; at(p: V3): V3 }
const side = (k: Kit, s: 1 | -1): Side => {
  const at = (p: V3): V3 => [s * p[0], p[1], s * p[2]];
  return {
    s, at,
    slab: (m, x0, x1, y0, y1, z0, z1, o) => k.slab(m, s * x0, s * x1, y0, y1, s * z0, s * z1, o),
    can: (x, y, z, L, axis, c) => container(k, s * x, y, s * z, L, axis, { ...c, doors: ((c.doors ?? 1) * s) as 1 | -1 }),
    rail: (x0, z0, x1, z1, y) => railing(k, s * x0, s * z0, s * x1, s * z1, y),
    stair: (x, w, za, ya, zb, yb, rails) => flight(k, s * x, w, s * za, ya, s * zb, yb, rails?.map((r) => (r * s) as 1 | -1)),
    prop: (id, x, y, z, yaw = 0, scale = 1) => k.prop(id, s * x, y, s * z, yaw + (s < 0 ? Math.PI : 0), scale),
    post: (c, p, extra) => post(at(c), at(p), extra),
  };
};

/** Gives a thin walkway the depth of its beams, so a jump from below stops at it. */
const under = (k: Kit, x0: number, x1: number, y: number, z0: number, z1: number) => unseen(k, () => k.slab("chequer", x0, x1, y - 0.32, y - 0.07, z0, z1, { bevel: 0 }));
/** Steel I-beam lying along x or z, hung from y. */
function beam(k: Kit, axis: "x" | "z", fixed: number, a: number, b: number, y: number, h: number, w: number, tint = GREY) {
  const put = (p: number, y0: number, y1: number) => (axis === "x" ? k.slab("shipPaint", a, b, y0, y1, fixed - p, fixed + p, { solid: false, bevel: 0, tint }) : k.slab("shipPaint", fixed - p, fixed + p, y0, y1, a, b, { solid: false, bevel: 0, tint }));
  put(0.012, y - h, y); put(w / 2, y - h, y - h + 0.025);
}
/** Floodlight head on a bracket, tipped toward (dx, dz). */
function flood(k: Kit, x: number, y: number, z: number, yaw: number, power: number, warm = true) {
  k.box("shipPaint", x, y, z, 0.62, 0.4, 0.2, { yaw, pitch: 0.55, solid: false, tint: 0x3a4146 });
  k.box(warm ? "lampWarm" : "lampCool", x + Math.sin(yaw) * 0.07, y + 0.045, z + Math.cos(yaw) * 0.07, 0.52, 0.29, 0.1, { yaw, pitch: 0.55, solid: false, bevel: 0.01 });
  k.lamp([x + Math.sin(yaw) * 1.8, y - 0.9, z + Math.cos(yaw) * 1.8], warm ? 0xffd3a0 : 0xd6e8ff, power, 20);
}
/** Caged bulkhead lamp. */
function bulkhead(k: Kit, x: number, y: number, z: number, nx: number, nz: number, power = 9, warm = true) {
  k.cyl("shipPaint", x, y, z, 0.11, 0.1, 0.07, 12, { yaw: Math.atan2(nx, nz), pitch: Math.PI / 2, solid: false, tint: 0x4a5156 });
  k.cyl(warm ? "lampWarm" : "lampCool", x + nx * 0.06, y, z + nz * 0.06, 0.075, 0.05, 0.08, 12, { yaw: Math.atan2(nx, nz), pitch: Math.PI / 2, solid: false });
  k.lamp([x + nx * 0.5, y, z + nz * 0.5], warm ? 0xffd09a : 0xd6e8ff, power, 8);
}
function vent(k: Kit, x: number, y: number, z: number, h = 1.1, r = 0.26) {
  k.cyl("shipPaint", x, y, z, r + 0.05, r + 0.05, 0.06, 16, { tint: GREY }); k.cyl("shipPaint", x, y, z, r, r, h, 16, { tint: WHITE });
  k.cyl("shipPaint", x, y + h - 0.12, z, r + 0.17, r + 0.17, 0.2, 18, { tint: WHITE }); k.cyl("shipPaint", x, y + h + 0.08, z, r + 0.17, r * 0.4, 0.14, 18, { solid: false, tint: WHITE });
}
function bollards(k: Kit, x: number, y: number, z: number, yaw = 0) {
  k.box("shipPaint", x, y, z, 0.5, 0.07, 1.25, { yaw, tint: 0x2c3236 });
  for (const e of [1, -1]) { const bx = x + Math.sin(yaw) * e * 0.38, bz = z + Math.cos(yaw) * e * 0.38; k.cyl("shipPaint", bx, y + 0.07, bz, 0.15, 0.15, 0.5, 14, { tint: 0x2c3236 }); k.cyl("shipPaint", bx, y + 0.55, bz, 0.2, 0.18, 0.09, 14, { tint: 0x2c3236 }); }
}

/** The ship's sides: navy above the waterline, red below it. */
function hull(k: Kit) {
  const top = (z: number) => (z < -34 ? TOP : DECK), low = SEA - 7;
  const face = (a: [number, number], b: [number, number], y0: number, y1: number, tint: number) => {
    for (const s of [1, -1]) { const [p, q] = s > 0 ? [b, a] : [a, b], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n: V3 = [((q[1] - p[1]) / L) * s * (s > 0 ? -1 : 1) * -s, 0, 0]; const dx = s * q[0] - s * p[0], dz = q[1] - p[1]; n[0] = -dz / L; n[2] = dx / L; if (n[0] * s < 0) { n[0] *= -1; n[2] *= -1; }
      const A: V3 = [s * p[0], y0, p[1]], B: V3 = [s * q[0], y0, q[1]], C: V3 = [s * q[0], y1, q[1]], D: V3 = [s * p[0], y1, p[1]], ccw = (B[2] - A[2]) * -n[0] + (B[0] - A[0]) * n[2] > 0;
      k.poly("shipPaint", ccw ? [A, B, C, D] : [B, A, D, C], n, ccw ? [[0, y0], [L, y0], [L, y1], [0, y1]] : [[L, y0], [0, y0], [0, y1], [L, y1]], tint, false); }
  };
  const line: [number, number][] = [[15, 55], [15, 12], [15, -12], ...BOW];
  for (let i = 0; i + 1 < line.length; i++) { const a = line[i]!, b = line[i + 1]!; face(a, b, SEA + 0.6, top(b[1]), HULL); face(a, b, low, SEA + 0.6, 0x7a3128); }
  k.poly("shipPaint", [[-15, low, 55], [15, low, 55], [15, DECK, 55], [-15, DECK, 55]], [0, 0, 1], [[-15, low], [15, low], [15, DECK], [-15, DECK]], HULL, false);
}

function decks(k: Kit) {
  const D: SurfaceId = "deckPaint", o = { bevel: 0, tint: 0xffffff }, y0 = DECK - 0.14;
  k.slab(D, -BEAM, BEAM, y0, DECK, 16, 55, o); k.slab(D, -BEAM, BEAM, y0, DECK, -36, -16, o); k.slab(D, -BEAM, BEAM, y0, DECK, -4, 4, o);
  for (const s of [1, -1]) for (const h of [10, -10]) k.slab(D, s * 7, s * BEAM, y0, DECK, h - 6, h + 6, o);
  unseen(k, () => { k.slab(D, -BEAM, BEAM, y0 - 1, y0, 22.2, 55, o); k.slab(D, -BEAM, BEAM, y0 - 1, y0, -36, -22.2, o); for (const s of [1, -1]) k.slab(D, s * 10.2, s * BEAM, y0 - 1, y0, -22.2, 22.2, o); });
  // gutter bar and rails along both sides; the wall past them runs up out of reach
  for (const s of [1, -1]) {
    k.slab("shipPaint", s * (RAIL - 0.02), s * BEAM, DECK, DECK + 0.14, -34, 55, { solid: false, tint: GREY });
    for (const [a, b] of [[-31.8, -20], [-16, -2], [2, 16], [20, 33], [40, 54.8]] as const) railing(k, s * RAIL, a, s * RAIL, b, DECK, { open: true });
    for (const [a, b] of [[-20, -16], [-2, 2], [16, 20], [33, 40], [-34, -31.8]] as const) { k.slab("shipPaint", s * (RAIL - 0.03), s * (RAIL + 0.03), DECK, DECK + 1.08, a, b, { tint: WHITE, bevel: 0 }); k.slab("shipPaint", s * (RAIL - 0.08), s * (RAIL + 0.06), DECK + 1.06, DECK + 1.12, a, b, { solid: false, tint: GREY }); for (let z = a + 0.5; z < b; z += 1) k.box("shipPaint", s * (RAIL - 0.1), DECK, z, 0.16, 1.05, 0.02, { solid: false, bevel: 0, tint: WHITE }); }
    k.clip(s * EDGE, s * 17, -20, 13, -34.2, 57);
  }
  // rails that meet the side run on into the wall, or their ends would push people out through it
  for (const [y, zs] of [[TOP, [16.16, 18.06, -16.16, -18.06]], [WING, [33.94, 39.76]]] as const) for (const z of zs) for (const s of [1, -1]) barrier(k, () => k.slab("shipPaint", s * 14.4, s * 17, y, y + 1.05, z - 0.025, z + 0.025, { bevel: 0 }));
  railing(k, -RAIL, 54.8, RAIL, 54.8, DECK, { open: true }); k.clip(-17, 17, -20, 13, 54.77, 57);
  k.clip(-17, 17, 12.2, 13, -58, 57);
}

function hold(k: Kit) {
  const wall = 0x9aa39b, X = 10, Z = 22, up = DECK - 0.14;
  k.slab("plating", -X, X, HOLD - 0.2, HOLD, -Z, Z, { bevel: 0, tint: 0x8d9698 });
  for (const s of [1, -1]) {
    k.slab("stained", s * X, s * (X + 0.2), HOLD, up, -Z, Z, { bevel: 0, tint: wall }); k.slab("stained", -X, X, HOLD, up, s * Z, s * (Z + 0.2), { bevel: 0, tint: wall });
    for (let z = -20; z <= 20; z += 2.5) if (Math.abs(z) > 1) { k.slab("shipPaint", s * (X - 0.3), s * X, HOLD, up, z - 0.015, z + 0.015, { solid: false, bevel: 0, tint: wall }); k.slab("shipPaint", s * (X - 0.32), s * (X - 0.29), HOLD, up, z - 0.08, z + 0.08, { solid: false, bevel: 0, tint: wall }); }
    for (const [y, r, t] of [[1.5, 0.08, 0x3f6f52], [1.28, 0.05, 0x9a4a35]] as const) rod(k, [s * (X - 0.45), y, -Z], [s * (X - 0.45), y, Z], r, t, "shipPaint", 10);
    k.slab("shipPaint", s * (X - 0.05), s * X, HOLD, HOLD + 0.5, -Z, Z, { solid: false, bevel: 0, tint: 0x3b4246 });
  }
  const doors: Opening[] = [-6.5, 0, 6.5].map((at) => ({ at, w: 2, h: 2.35 }));
  k.wall("stained", "x", 0, -X, X, HOLD, up, 0.24, doors, { tint: wall });
  for (const { at } of doors) { for (const e of [1, -1]) k.box("shipPaint", at + e * 1.04, HOLD, 0, 0.09, 2.4, 0.36, { tint: BUFF }); k.box("shipPaint", at, HOLD + 2.33, 0, 2.17, 0.09, 0.36, { tint: BUFF }); }
  for (const s of [1, -1]) for (const [t, x] of [["HOLD 1", -4.8], ["HOLD 2", 1.9]] as const) paint(k, { o: [s * x, HOLD, s * 0.121], u: [s, 0, 0], v: [0, 1, 0], n: [0, 0, s] }, { tint: s > 0 === (t === "HOLD 1") ? 0x2a3338 : wall, shapes: s > 0 === (t === "HOLD 1") ? letters(t, 0, 1.4, 0.6, 0.16) : [] });
  for (let z = -20; z <= 20; z += 2.5) for (const s of [1, -1]) { if (Math.abs(z) > 4 && Math.abs(z) < 16.2) beam(k, "x", z, s > 0 ? 7 : -X, s > 0 ? X : -7, up, 0.24, 0.14); else if (s > 0 && Math.abs(z) > 1) beam(k, "x", z, -X, X, up, 0.24, 0.14); }

  for (const s of [1, -1] as const) {
    const S = side(k, s);
    S.stair(6.1, 1.5, 16, DECK, 11, HOLD, [-1, 1]); S.stair(-6.1, 1.5, 16, DECK, 11, HOLD, [-1, 1]);
    S.can(2.6, HOLD, 10.4, FT20, "z", s > 0 ? ORSKA : FEN); S.can(-2.4, HOLD, 5.6, FT20, "x", s > 0 ? VOLE : GANNET);
    S.can(8.35, HOLD, 5.6, FT20, "z", s > 0 ? { ...TARN, open: true } : { ...OXBLOOD, open: true });
    S.can(-1.6, HOLD, 19.6, FT20, "x", s > 0 ? GANNET : VOLE);
    { const p = S.at([8.35, HOLD + 2.38, 5.6]); k.box("lampWarm", p[0], p[1], p[2], 0.08, 0.05, 1.6, { solid: false }); k.lamp([p[0], p[1] - 0.4, p[2]], 0xffc888, 9, 7); }
    for (const [x, z] of [[-9.1, 9], [9.1, 13.4], [5.2, 20.6], [-6.4, 18.8]] as const) { const p = S.at([x, HOLD, z]); S.prop("wooden_crate_02", x, HOLD, z, x); k.box("wood", p[0], HOLD, p[2] + s * 0.95, 1.1, 0.14, 0.9, { tint: 0xb39c80 }); }
    // work lamps under the deck
    for (const [x, z, w] of [[-8.6, 8, 1], [8.6, 14, 0], [0, 18, 1], [0, 2, 0], [7.8, 19.4, 1], [-7.8, 19.4, 0]] as const) { const p = S.at([x, up - 0.3, z]); k.box("shipPaint", p[0], p[1], p[2], 1.3, 0.07, 0.2, { solid: false, tint: 0x3a4146 }); k.box(w ? "lampWarm" : "lampCool", p[0], p[1] - 0.05, p[2], 1.18, 0.06, 0.12, { solid: false, bevel: 0.01 }); k.lamp([p[0], p[1] - 0.45, p[2]], w ? 0xffc888 : 0xd6e8ff, 26, 11); }
    S.post([1, HOLD, 12.6], [0.6, HOLD, 14.2]); S.post([4.4, HOLD, 8.4], [4.5, HOLD, 6.6]); S.post([-4.6, HOLD, 7.4], [-6.2, HOLD, 7]); S.post([-9.2, HOLD, 11], [-8.2, HOLD, 8.6], { crouch: true });
    S.post([8.3, HOLD + 0.12, 7.2], [8.3, HOLD + 0.12, 3.4]); S.post([8.4, HOLD, 1.2], [6.6, HOLD, 1.1]); S.post([-1.6, HOLD, 1.4], [-0.3, HOLD, 1.3]); S.post([-8.4, HOLD, 1.3], [-6.8, HOLD, 1.3]);
    S.post([-5.4, HOLD, 20.4], [-5.2, HOLD, 17.9]); S.post([2.4, HOLD, 20.4], [2.6, HOLD, 17.8]); S.post([5.2, HOLD, 21.4], [6.6, HOLD, 19], { crouch: true });
  }
  // aft end: a car nobody declared, strapped down. Forward end: somebody was welding.
  k.prop("covered_car", 7, HOLD, 18.6, 0.06, 0.92); for (const e of [1, -1]) rod(k, [5.4, HOLD + 0.02, 18.6 + e * 1.4], [8.6, HOLD + 0.02, 18.6 + e * 1.4], 0.02, 0xb8643a);
  k.prop("portable_welding_cart", -7.6, HOLD, -19.4, 0.8); k.prop("metal_tool_chest", -8.8, HOLD, -18.2, 1.4); k.prop("korean_fire_extinguisher_01", -9.4, HOLD, -17.2, 1.5); k.prop("tool_cart", -5.4, HOLD, -21, 0.1);
  k.box("lampCool", -9.62, 0.35, -19.3, 0.03, 0.05, 0.5, { solid: false, bevel: 0 }); k.lamp([-9.2, 0.4, -19.3], 0x9fd0ff, 22, 7);
  k.prop("plastic_monobloc_chair_01", 9, HOLD, -20.6, -2.2); k.prop("boombox", 8.4, HOLD, -21.4, 0.5); k.prop("hand_truck", 9.4, HOLD, 11.2, -1.4);
}

/** Hatch rims, what is left of the covers, and everything that spans the open holes. */
function midships(k: Kit) {
  const C = 0x8a9599;
  for (const s of [1, -1] as const) {
    const S = side(k, s), H = DECK + 0.9;
    for (const e of [1, -1]) {
      S.slab("shipPaint", e * 7, e * 7.2, DECK - 0.4, H, 3.8, 16.2, { tint: C }); S.slab("shipPaint", e * 6.94, e * 7.3, H - 0.05, H + 0.02, 3.76, 16.24, { solid: false, tint: shade(C, 0.8) });
      for (let z = 4.6; z < 16; z += 1.42) { S.slab("shipPaint", e * 7.2, e * 7.36, DECK, H - 0.05, z, z + 0.02, { solid: false, bevel: 0, tint: C }); }
      rod(k, S.at([e * 7.27, DECK + 0.42, 3.9]), S.at([e * 7.27, DECK + 0.42, 16.1]), 0.03, shade(C, 0.7));
    }
    S.slab("shipPaint", -7.2, 7.2, DECK - 0.4, H, 3.8, 4, { tint: C }); S.slab("shipPaint", -7.24, 7.24, H - 0.05, H + 0.02, 3.72, 4.06, { solid: false, tint: shade(C, 0.8) });
    for (const [a, b] of [[-7.2, -6.92], [-5.28, 5.28], [6.92, 7.2]] as const) { S.slab("shipPaint", a, b, DECK - 0.4, H, 16, 16.2, { tint: C }); S.slab("shipPaint", a, b, H - 0.05, H + 0.02, 15.94, 16.28, { solid: false, tint: shade(C, 0.8) }); }
    // one cover panel still on
    S.slab("shipPaint", -7.3, 7.3, H + 0.02, H + 0.3, 3.7, 7.6, { tint: 0x5c6d68, bevel: 0.05 }); for (const x of [-5.4, -1.8, 1.8, 5.4]) S.slab("shipPaint", x - 0.05, x + 0.05, H + 0.3, H + 0.34, 3.9, 7.4, { solid: false, tint: 0x5c6d68 }); beam(k, "x", s * 7.45, -6.95, 6.95, H + 0.02, 0.34, 0.16, 0x5c6d68);
    // paint on the deck: walkway edges, and a word of warning by the hole
    for (const e of [1, -1]) for (let z = 4.2; z < 16; z += 1.2) S.slab("shipPaint", e * 7.55, e * 7.65, DECK, DECK + 0.004, z, z + 0.75, { solid: false, bevel: 0, tint: 0xb9a24a });
    for (const [x, z] of [[-3.4, 16.9], [3.4, 16.9]] as const) { const p = S.at([x + textWidth("OPEN HATCH", 0.42) / 2, DECK, z]); paint(k, { o: p, u: [-s, 0, 0], v: [0, 0, s], n: [0, 1, 0] }, { tint: 0xb9a24a, shapes: letters("OPEN HATCH", 0, 0, 0.42, 0.17) }, 0.004); }
    for (const e of [1, -1]) { const p = S.at([e * 7.21, DECK + 0.14, 10 + (e > 0 ? 0.3 : -0.3)]); paint(k, { o: [p[0], p[1], p[2]], u: [0, 0, -e * s], v: [0, 1, 0], n: [e * s, 0, 0] }, { tint: WHITE, shapes: letters(s > 0 ? "2" : "1", 0, 0.02, 0.26, 0.18) }, 0.006); }
    for (const x of [-6.6, -3.6, 0, 3.6, 6.6]) S.slab("lampAmber", x - 0.1, x + 0.1, H + 0.12, H + 0.16, 7.6, 7.61, { solid: false, bevel: 0, tint: 0x553322 });

    S.stair(-4.7, 1.3, 1.75, DECK, 3.72, H + 0.3, [1, -1]);
    // close the finger-wide cracks between a container and the walkway beside it
    for (const e of [1, -1]) S.slab("chequer", e * 9.9, e * 12.34, TOP - 0.06, TOP - 0.004, 15.95, 16.2, { bevel: 0 });
    under(k, s * 2, s * 3.5, TOP, s * 2.44, s * 16.12);
    // athwart containers at the centre, and the walk out to them
    S.can(4.93, DECK, 1.22, FT20, "x", s > 0 ? ORSKA : TARN);
    S.slab("chequer", 2, 3.5, TOP - 0.07, TOP, 2.44, 16.12, { bevel: 0.01 }); for (const x of [2.05, 3.45]) S.slab("shipPaint", x - 0.04, x + 0.04, TOP - 0.3, TOP - 0.06, 2.46, 16.1, { solid: false, tint: GREY });
    for (let z = 3.6; z < 16; z += 2) S.slab("shipPaint", 2.05, 3.45, TOP - 0.16, TOP - 0.08, z - 0.04, z + 0.04, { solid: false, bevel: 0, tint: GREY });
    S.rail(1.98, 2.5, 1.98, 16.1, TOP); S.rail(3.52, 2.5, 3.52, 16.1, TOP); S.rail(3.6, 2.4, 7.9, 2.4, TOP); S.rail(7.93, 0.05, 7.93, 2.4, TOP);
    S.post([4.6, TOP, 1.9], [4.4, TOP, 0.7], { crouch: true }); S.post([7, TOP, 1.8], [7.2, TOP, 0.6], { crouch: true });
    S.post([8.7, DECK, 2.6], [8.7, DECK, 0.4]); S.post([5, DECK, 3.2], [1.2, DECK, 3.1]); S.post([2.75, TOP, 10], [2.75, TOP, 7], { crouch: true });

    // the rows outboard of the hatches
    S.can(S1, DECK, 13, FT20, "z", s > 0 ? VOLE : ORSKA); S.can(S1, DECK, 5.2, FT20, "z", s > 0 ? GANNET : FEN); S.can(-S1, DECK, 13, FT20, "z", s > 0 ? FEN : VOLE); S.can(-S1, DECK, 4.6, FT20, "z", s > 0 ? TARN : GANNET); S.can(-S1, TOP, 4.6, FT20, "z", s > 0 ? OXBLOOD : ORSKA);
    lashing(k, s * S1, DECK, s * (13 + FT20 / 2 + 0.05), 2.5); lashing(k, -s * S1, DECK, s * (13 + FT20 / 2 + 0.05), 2.5); lashing(k, -s * S1, DECK, s * (4.6 + FT20 / 2 + 0.06), 2.5);
    // planks thrown across the gaps on top
    S.slab("wood", 10.4, 11.3, TOP, TOP + 0.06, 7.9, 10.3, { tint: 0xc2ab8c }); S.slab("wood", 10.5, 11.4, TOP, TOP + 0.06, -1.9, 2.5, { tint: 0xb59c7c });
    S.post([8.5, DECK, 7.4], [8.6, DECK, 9.2]); S.post([10.9, DECK, 9.1], [8.6, DECK, 9.1]); S.post([-8.5, DECK, 11.4], [-8.5, DECK, 8.8]); S.post([-11, DECK, 8.8], [-8.6, DECK, 8.8]); S.post([-11.2, DECK, 8.8], [-13.4, DECK, 8.8], { marksman: true }); S.post([11.2, DECK, 9.1], [13.4, DECK, 9.1], { marksman: true });
    S.post([11.2, DECK, 1.2], [13.3, DECK, 0.8]); S.post([11.1, TOP, 14.6], [11.1, TOP, 12.4], { crouch: true }); S.post([11.2, TOP, 6.4], [11, TOP, 4.2], { crouch: true }); S.post([0, DECK + 1.2, 6.8], [0, DECK + 1.2, 4.6], { crouch: true });
  }
  // crane: pedestal, cab, stowed boom
  under(k, -1.95, 1.95, TOP, -2.05, 2.05);
  k.cyl("shipPaint", 0, DECK, 0, 1.0, 1.0, 0.2, 24, { tint: BUFF }); k.cyl("shipPaint", 0, DECK, 0, 0.85, 0.8, 8.6, 24, { tint: BUFF }); k.cyl("shipPaint", 0, DECK + 8.5, 0, 1.15, 1.15, 0.3, 24, { solid: false, tint: GREY });
  k.slab("chequer", -1.95, 1.95, TOP - 0.07, TOP, -2.05, -0.75, { bevel: 0.01 }); k.slab("chequer", -1.95, 1.95, TOP - 0.07, TOP, 0.75, 2.05, { bevel: 0.01 }); for (const s of [1, -1]) k.slab("chequer", s * 0.75, s * 1.95, TOP - 0.07, TOP, -0.75, 0.75, { bevel: 0.01 });
  for (const s of [1, -1] as const) { const S = side(k, s); S.rail(-1.93, 2.03, 1.93, 2.03, TOP); S.rail(-1.93, 0.72, -1.93, 2.03, TOP); S.slab("chequer", -2.75, -1.94, TOP - 0.07, TOP, 0, 0.75, { bevel: 0.01 }); S.rail(-2.72, 0.72, -1.93, 0.72, TOP); S.rail(-2.72, 0.05, -2.72, 0.72, TOP); for (const x of [-1.85, 1.85]) S.slab("shipPaint", x - 0.06, x + 0.06, DECK, TOP - 0.07, 1.86, 1.98, { tint: GREY }); }
  k.slab("shipPaint", -1.5, 1.5, 11.2, 13.4, -1.5, 1.9, { solid: false, tint: WHITE, bevel: 0.08 }); k.slab("lampWarm", -1.2, 1.2, 12.1, 13, 1.9, 1.92, { solid: false, bevel: 0, tint: 0x2c2620 }); paint(k, { o: [1.505, 11.4, 1.2], u: [0, 0, -1], v: [0, 1, 0], n: [1, 0, 0] }, { tint: 0x2a3338, shapes: letters("SWL 40T", 0, 0.9, 0.42, 0.16) });
  for (const x of [-0.8, 0.8]) { k.slab("shipPaint", x - 0.16, x + 0.16, 12.2, 12.9, 1.9, 27, { solid: false, tint: BUFF }); } for (let z = 4; z < 27; z += 2.6) { k.slab("shipPaint", -0.8, 0.8, 12.45, 12.65, z, z + 0.14, { solid: false, tint: BUFF }); if (z < 24) rod(k, [-0.7, 12.55, z], [0.7, 12.55, z + 2.6], 0.05, BUFF); }
  for (const x of [-0.8, 0.8]) rod(k, [x * 0.6, 15.6, -0.6], [x, 12.9, 26], 0.025, 0x23282b); for (const x of [-0.5, 0.5]) rod(k, [x, 13.4, -0.8], [x, 15.7, -0.6], 0.08, BUFF);
  flood(k, 1.3, 11, 1.7, 0.7, 120); flood(k, -1.3, 11, -1.4, Math.PI + 0.7, 120);
}

function bays(k: Kit) {
  for (const s of [1, -1] as const) {
    const S = side(k, s), A = s > 0;
    // lashing bridge from rail to rail
    under(k, -14.9, 14.9, TOP, s * 16.12, s * 18.1);
    S.slab("chequer", -14.9, 14.9, TOP - 0.07, TOP, 16.12, 18.1, { bevel: 0.01 }); for (const z of [16.2, 18.02]) S.slab("shipPaint", -14.8, 14.8, TOP - 0.32, TOP - 0.06, z - 0.05, z + 0.05, { solid: false, tint: GREY });
    for (const x of [-14.6, -12.5, -7.27, -4.4, 0, 4.4, 7.27, 12.5, 14.6]) for (const z of [16.32, 17.94]) { S.slab("shipPaint", x - 0.08, x + 0.08, DECK, TOP - 0.07, z - 0.08, z + 0.08, { tint: GREY }); S.slab("shipPaint", x - 0.16, x + 0.16, DECK, DECK + 0.03, z - 0.16, z + 0.16, { solid: false, tint: GREY }); }
    for (const x of [-9.6, -1.9, 5.9]) { const p = S.at([x, TOP - 0.2, 17.1]); k.box("shipPaint", p[0], p[1], p[2], 0.2, 0.13, 0.62, { solid: false, tint: 0x3a4146 }); k.box("lampWarm", p[0], p[1] - 0.04, p[2], 0.12, 0.05, 0.52, { solid: false, bevel: 0.01 }); k.lamp([p[0], p[1] - 0.5, p[2]], 0xffd9a8, 11, 7); }
    for (const x of [-13.55, 13.55]) { const e = Math.sign(x); rod(k, S.at([x - e, DECK + 0.1, 17.94]), S.at([x + e, TOP - 0.3, 17.94]), 0.03, GREY); }
    S.stair(9.225, 1.35, 11.3, DECK, 15.3, TOP, [-1]); S.rail(9.97, 10.1, 9.97, 15.3, TOP); S.stair(-9.225, 1.35, 22.9, DECK, 18.9, TOP, [1]);
    // landings wide enough to turn on
    for (const [e, a, b] of [[1, 15.3, 16.14], [-1, 18.9, 18.08]] as const) { S.slab("chequer", e * 7.9, e * 9.95, TOP - 0.07, TOP, Math.min(a, b), Math.max(a, b), { bevel: 0.01 }); S.slab("shipPaint", e * 7.9, e * 9.9, TOP - 0.24, TOP - 0.06, a - 0.04, a + 0.04, { solid: false, tint: GREY }); S.rail(e * 7.93, a, e * 7.93, b, TOP); S.rail(e * 7.93, a, e * 8.55, a, TOP); }
    for (const [a, b] of [[-14.85, -12.3], [-9.9, 1.98], [3.52, 7.93], [12.35, 14.85]] as const) S.rail(a, 16.16, b, 16.16, TOP);
    for (const [a, b] of [[-14.85, -9.9], [-7.93, -7.0], [-5.4, 0.55], [1.95, 5.2], [7.3, 14.85]] as const) S.rail(a, 18.06, b, 18.06, TOP);
    for (const e of [1, -1]) { const p = S.at([e * RAIL, TOP, 16.16]), q = S.at([e * RAIL, TOP, 18.06]); railing(k, p[0], p[2], q[0], q[2], TOP, { open: true }); }
    for (const x of [-12.3, 12.3]) { const p = S.at([x, TOP, 18.0]); k.cyl("shipPaint", p[0], TOP, p[2], 0.07, 0.05, 4.4, 10, { tint: GREY }); for (const f of [0, Math.PI]) flood(k, p[0], TOP + 4.1, p[2] + (f ? -0.2 : 0.2), f + (x * s > 0 ? -0.35 : 0.35) * (f ? -1 : 1), 170, x * s > 0); }
    S.post([13.6, TOP, 17.5], [13.8, TOP, 16.7], { marksman: true, crouch: true }); S.post([-13.6, TOP, 17.5], [-13.8, TOP, 16.7], { marksman: true, crouch: true }); S.post([5.6, TOP, 17.6], [5.8, TOP, 16.7], { crouch: true }); S.post([-4, TOP, 17.6], [-4.2, TOP, 16.7], { crouch: true });

    // three rows a side, two high where nobody needs to walk
    S.can(S1, DECK, 25.6, FT40, "z", A ? TARN : GANNET); S.can(S1, TOP, 25.6, FT40, "z", A ? VOLE : ORSKA); lashing(k, s * S1, DECK, s * (25.6 - FT40 / 2 - 0.05), 2.5);
    S.can(-S1, DECK, 21.7, FT20, "z", A ? ORSKA : TARN); S.can(-S1, TOP, 21.7, FT20, "z", A ? GANNET : VOLE); S.can(-S1, DECK, 30, FT20, "z", A ? FEN : OXBLOOD);
    S.can(S2, DECK, 21.7, FT20, "z", A ? PLAIN : VOLE); S.can(S2, TOP, 21.7, FT20, "z", A ? TARN : FEN); S.can(S2, DECK, 29.7, FT20, "z", { ...(A ? GANNET : TARN), open: true });
    S.can(-S2, DECK, 26.2, FT40, "z", A ? VOLE : ORSKA);
    S.can(MID, DECK, 26.5, FT40, "z", A ? TARN : FEN); S.can(-MID, DECK, 26.5, FT40, "z", A ? ORSKA : GANNET); S.can(-MID, TOP, 26.5, FT40, "z", A ? GANNET : PLAIN);
    S.slab("chequer", 0.55, 1.95, TOP, TOP + 0.04, 17.9, 20.6, { bevel: 0.008 }); S.slab("chequer", -7, -5.4, TOP, TOP + 0.04, 17.9, 20.4, { bevel: 0.008 }); for (const x of [0.55, 1.95, -7, -5.4]) S.rail(x, 18.1, x, 20.4, TOP + 0.03);
    S.slab("wood", 2.3, 5.2, TOP, TOP + 0.06, 28.1, 29.9, { tint: 0xbda586 });
    const q = S.at([S2, DECK + CAN_H - 0.16, 29.7]); k.box("lampCool", q[0], q[1], q[2], 0.08, 0.05, 2.4, { solid: false }); k.lamp([q[0], q[1] - 0.4, q[2]], 0xd6e8ff, 12, 7);

    S.post([3.7, DECK, 27.2], [3.7, DECK, 25]); S.post([5.9, DECK, 25.7], [8.6, DECK, 25.6]); S.post([6.2, DECK + 0.12, 31], [6.2, DECK + 0.12, 27.4]); S.post([8.6, DECK, 20.6], [8.6, DECK, 18.4]);
    S.post([-3.7, DECK, 22], [-3.7, DECK, 19]); S.post([-11.2, DECK, 25.8], [-8.7, DECK, 25.8]); S.post([-11.2, DECK, 25.8], [-13.4, DECK, 25.8], { marksman: true }); S.post([-8.2, DECK, 31.4], [-8.2, DECK, 28]);
    S.post([1.3, TOP, 31], [1.3, TOP, 28.4], { crouch: true }); S.post([1.3, TOP, 24.6], [1.3, TOP, 22], { crouch: true }); S.post([-6.2, TOP, 29], [-6.4, TOP, 26], { crouch: true }); S.post([6.2, TOP, 31.6], [6.2, TOP, 29], { crouch: true });
    S.post([-1.2, DECK, 18.8], [-2.8, DECK, 17.2]); S.post([12.6, DECK, 18.8], [13.6, DECK, 17.6], { marksman: true });
  }
  // a door that gave way: the cargo was ducks
  const duck = (x: number, z: number, y = DECK) => k.prop("rubber_duck_toy", x, y, z, k.rand(0, 6.28), k.rand(0.9, 1.25));
  for (let i = 0; i < 26; i++) duck(8.7 + k.rand(-1, 1) * (0.3 + i * 0.03), 26.4 - i * 0.26 + k.rand(-0.3, 0.3)); for (const [x, z] of [[3.1, 3.4], [-8.2, -3], [12.9, -9], [-4, -22.4]] as const) duck(x, z); duck(1.7, 30.2, TOP);
}

/** Things along both rails: cover on one side, a clear line down the other. */
function railLanes(k: Kit) {
  for (const s of [1, -1] as const) {
    const S = side(k, s), v = (x: number, z: number, h?: number, r?: number) => { const p = S.at([x, DECK, z]); vent(k, p[0], DECK, p[2], h, r); };
    for (const [x, z] of [[12.85, 29], [12.85, 11.6], [12.85, -5.4], [12.85, -24]] as const) { v(x, z); S.post([x - 0.05, DECK, z + (z > 0 ? 0.85 : -0.85)], [x + 0.95, DECK, z + (z > 0 ? 0.55 : -0.55)], { crouch: true, marksman: Math.abs(z) > 20 }); }
    for (const z of [33.6, 21, 3.4, -13, -29.4]) { const p = S.at([14.35, DECK, z]); bollards(k, p[0], DECK, p[2]); }
    for (const z of [24, 6.4, -9.6, -20.6]) { const p = S.at([14.7, DECK + 0.62, z]); k.prop("lifebuoy", p[0], p[1], p[2], (s * Math.PI) / 2); }
    // fire main and its hydrant
    const a = S.at([12.48, DECK + 0.16, -15]), b = S.at([12.48, DECK + 0.16, 15.6]); rod(k, a, b, 0.055, 0xa33a2c, "shipPaint", 10); for (let z = -14; z < 16; z += 3) S.slab("shipPaint", 12.4, 12.56, DECK, DECK + 0.12, z, z + 0.05, { solid: false, bevel: 0, tint: GREY });
    const h = S.at([12.62, DECK, 2]); k.cyl("shipPaint", h[0], h[1], h[2], 0.06, 0.06, 0.8, 10, { solid: false, tint: 0xa33a2c }); k.cyl("shipPaint", h[0], h[1] + 0.8, h[2], 0.14, 0.14, 0.03, 14, { solid: false, tint: 0xa33a2c });
    S.slab("shipPaint", 12.36, 12.6, DECK + 0.9, DECK + 1.5, 6, 6.6, { solid: false, tint: 0xa33a2c });
  }
  k.prop("WetFloorSign_01", 13.7, DECK, 15, 0.4); k.prop("Barrel_01", -13, DECK, 20, 1); k.prop("Barrel_01", -12.9, DECK, 20.7, 2.4); k.prop("wooden_crate_01", 13, DECK, -19.4, 0.3);
}

/** Everything aft: mess and control room, bridge wings, cargo office, and the storeys nobody can reach. */
function tower(k: Kit) {
  const P = "shipPaint" as const, X = 10.5, F = 36, B = 46, up = WING - 0.2, IN = 0xb9c4b4;
  const door = (at: number, w = 1.6): Opening => ({ at, w, h: 2.3 }), port = (at: number): Opening => ({ at, w: 1.1, h: 0.95, sill: 1.12 });
  const frame = (axis: "x" | "z", fixed: number, g: Opening, y: number, tint: number) => { const s0 = g.sill ?? 0; for (const e of [1, -1]) { const p = g.at + e * (g.w / 2 + 0.03); if (axis === "x") k.box(P, p, y + s0, fixed, 0.08, g.h, 0.34, { solid: false, tint }); else k.box(P, fixed, y + s0, p, 0.34, g.h, 0.08, { solid: false, tint }); } for (const h of g.sill ? [s0 - 0.05, s0 + g.h] : [g.h]) if (axis === "x") k.box(P, g.at, y + h, fixed, g.w + 0.14, 0.07, 0.34, { solid: false, tint }); else k.box(P, fixed, y + h, g.at, 0.34, 0.07, g.w + 0.14, { solid: false, tint }); };
  const run = (m: SurfaceId, axis: "x" | "z", fixed: number, a: number, b: number, y0: number, y1: number, t: number, gs: Opening[], tint: number, trim = 0x4a6a6c) => { k.wall(m, axis, fixed, a, b, y0, y1, t, gs, { tint }); for (const g of gs) frame(axis, fixed, g, y0, trim); };
  run(P, "x", F + 0.1, -X, X, DECK, up, 0.2, [door(-6.4), port(-3.6), door(0), port(3.6), door(6.4), port(9.2), port(-9.2)], WHITE); run(P, "x", B - 0.1, -X, X, DECK, up, 0.2, [door(-7.6), door(0), door(7.6)], WHITE);
  for (const s of [1, -1]) { k.wall(P, "z", s * (X - 0.1), F, B, DECK, up, 0.2, [], { tint: WHITE }); run("enamel", "z", s * 1.6, F + 0.2, B - 0.2, DECK, up, 0.12, [door(s > 0 ? 38.4 : 43.4, 1.7)], IN); k.slab(P, s * X, s * (X + 0.02), DECK, DECK + 0.3, F, B, { solid: false, bevel: 0, tint: 0x4a6a6c }); }
  k.slab("enamel", -X + 0.2, X - 0.2, DECK, DECK + 0.02, F + 0.2, B - 0.2, { bevel: 0, tint: 0x55656a });
  k.slab(P, -X, X, up, WING, F, B, { bevel: 0, tint: IN }); k.slab("deckPaint", -X, X, WING - 0.01, WING + 0.002, F, B, { bevel: 0, solid: false });
  /** painted lining on the inside of a wall: dark below, pale above */
  const lining = (axis: "x" | "z", fixed: number, a: number, b: number, y0: number, y1: number, gs: Opening[]) => {
    const o = { solid: false, bevel: 0 }, D = 1.08; k.wall("enamel", axis, fixed, a, b, y0, y0 + D, 0.024, gs.map((g) => ({ ...g, sill: Math.min(D, g.sill ?? 0) })), { ...o, tint: 0x466f74 }); k.wall("enamel", axis, fixed, a, b, y0 + D + 0.05, y1, 0.024, gs.map((g) => ({ at: g.at, w: g.w, sill: Math.max(0, (g.sill ?? 0) - D - 0.05), h: (g.sill ?? 0) + g.h - D - 0.05 - Math.max(0, (g.sill ?? 0) - D - 0.05) })), { ...o, tint: 0xbccbd0 }); k.wall("enamel", axis, fixed, a, b, y0 + D, y0 + D + 0.05, 0.03, gs.filter((g) => !g.sill).map((g) => ({ ...g, h: 9 })), { ...o, tint: 0x22302e });
  };
  const front = [door(-6.4), port(-3.6), door(0), port(3.6), door(6.4), port(9.2), port(-9.2)], back = [door(-7.6), door(0), door(7.6)];
  for (const [a, b] of [[-X + 0.2, -1.66], [-1.54, 1.54], [1.66, X - 0.2]] as const) { lining("x", F + 0.212, a, b, DECK, up, front.filter((g) => g.at > a && g.at < b)); lining("x", B - 0.212, a, b, DECK, up, back.filter((g) => g.at > a && g.at < b)); }
  for (const s of [1, -1]) { const d = [door(s > 0 ? 38.4 : 43.4, 1.7)]; lining("z", s * (X - 0.212), F + 0.2, B - 0.2, DECK, up, []); lining("z", s * 1.672, F + 0.2, B - 0.2, DECK, up, d); lining("z", s * 1.528, F + 0.2, B - 0.2, DECK, up, d); }
  k.slab("enamel", -X + 0.2, X - 0.2, up - 0.02, up, F + 0.2, B - 0.2, { solid: false, bevel: 0, tint: 0xc4d2da }); for (let z = F + 1.2; z < B; z += 1.6) k.slab("enamel", -X + 0.2, X - 0.2, up - 0.14, up - 0.02, z, z + 0.07, { solid: false, bevel: 0, tint: 0xa9b8be });
  for (const [x, r, t] of [[-1.2, 0.07, 0x3f6f52], [-0.98, 0.05, 0xa33a2c], [1.2, 0.09, 0xb9bfb2]] as const) rod(k, [x, up - 0.24, F + 0.2], [x, up - 0.24, B - 0.2], r, t, "enamel", 10);
  const tube = (x: number, y: number, z: number, along: "x" | "z", pw: number, warm: boolean) => { const w = along === "x" ? 1.5 : 0.14, d = along === "x" ? 0.14 : 1.5; k.box("panel", x, y - 0.05, z, w + 0.1, 0.05, d + 0.1, { solid: false, tint: 0x70767c }); k.box(warm ? "lampWarm" : "lampCool", x, y - 0.1, z, w, 0.05, d, { solid: false, bevel: 0.01 }); k.lamp([x, y - 0.4, z], warm ? 0xffe4c4 : 0xd6e8ff, pw, 9); };
  tube(0, up - 0.12, 38.6, "z", 11, true); tube(0, up - 0.12, 43.4, "z", 11, true); for (const z of [38.6, 43.4]) { tube(6, up - 0.12, z, "x", 18, true); tube(-6, up - 0.12, z, "x", 15, false); }
  // mess, starboard
  for (const z of [38.8, 42.6]) { k.box("woodLight", 6, DECK + 0.7, z, 2.4, 0.05, 0.85, { tint: 0xd6c2a4 }); k.box(P, 6, DECK, z, 0.9, 0.7, 0.14, { tint: GREY }); for (const e of [1, -1]) k.box("cloth", 6, DECK, z + e * 0.78, 2.4, 0.44, 0.36, { tint: 0x7a2f2a }); }
  k.box("enamel", 9.9, DECK, 40.6, 0.8, 0.92, 4.6, { tint: 0xc9cec8 }); k.prop("boombox", 9.9, DECK + 0.92, 42.2, -1.5); k.prop("jug_01", 5.6, DECK + 0.75, 38.8, 0); k.prop("rubber_duck_toy", 6.5, DECK + 0.75, 42.6, 2); k.prop("korean_fire_extinguisher_01", 2.1, DECK, 36.6, 0); for (const z of [44.2, 44.7, 45.2]) k.prop("life_jacket", 10.18, DECK + 1.5, z, -Math.PI / 2);
  // control room, port
  for (const [z, y] of [[38.4, 0], [42, 0]] as const) { k.box("enamel", -8, DECK + y, z, 2.6, 0.95, 0.75, { tint: 0x5f8f92 }); k.box("enamel", -8, DECK + 0.95, z - 0.24, 2.6, 0.62, 0.26, { tint: 0x5f8f92 }); for (let i = 0; i < 9; i++) k.box(i % 4 ? "lampTeal" : "lampAmber", -9.1 + i * 0.27, DECK + 1.1 + (i % 2) * 0.2, z - 0.1, 0.12, 0.06, 0.02, { solid: false, bevel: 0 }); }
  for (let i = 0; i < 3; i++) k.box("enamel", -3.2 - i * 0.92, DECK, 45.4, 0.88, 2.05, 0.6, { tint: 0x9aa6a0 }); k.prop("metal_office_desk", -3.2, DECK, 38, Math.PI / 2); k.prop("classic_laptop", -3.2, DECK + 0.79, 38, 1.8); k.prop("utility_box_02", -10, DECK, 44.4, Math.PI / 2);
  post([2.4, DECK, 40], [1.9, DECK, 38.4]); post([-2.4, DECK, 41.8], [-1.9, DECK, 43.4]); post([5, DECK, 37.4], [6.4, DECK, 36.8]); post([-5, DECK, 37.4], [-6.4, DECK, 36.8]); post([2.4, DECK, 36.8], [3.6, DECK, 36.85]); post([-2.4, DECK, 36.8], [-3.6, DECK, 36.85]); post([8.4, DECK, 40.4], [7.2, DECK, 40.6]); post([-6.2, DECK, 40.2], [-5, DECK, 40.2]); post([1, DECK, 37], [0, DECK, 36.6]);

  // wings and the walk round the front
  under(k, -14.9, 14.9, WING, 33.9, F); for (const s of [1, -1]) under(k, s * X, s * 14.9, WING, F, 39.8);
  k.slab("chequer", -14.9, 14.9, WING - 0.07, WING, 33.9, F, { bevel: 0.01 }); for (const z of [34.05, 35.9]) k.slab(P, -14.8, 14.8, WING - 0.32, WING - 0.06, z - 0.05, z + 0.05, { solid: false, tint: WHITE }); for (let x = -14; x <= 14; x += 2) k.slab(P, x - 0.04, x + 0.04, WING - 0.2, WING - 0.07, 34, 36, { solid: false, bevel: 0, tint: WHITE });
  for (const s of [1, -1]) {
    k.slab("chequer", s * X, s * 14.9, WING - 0.07, WING, F, 39.8, { bevel: 0.01 }); k.slab(P, s * X, s * 14.8, WING - 0.32, WING - 0.06, 39.7, 39.8, { solid: false, tint: WHITE });
    for (const z of [34.1, 39.7]) k.box(P, s * 14.6, DECK, z, 0.16, WING - DECK - 0.07, 0.16, { tint: WHITE }); k.box(P, s * 7.4, DECK, 34.1, 0.14, WING - DECK - 0.07, 0.14, { tint: WHITE });
    flight(k, s * 11.4, 1.8, 45.3, DECK, 39.8, WING, [s as 1 | -1]);
    railing(k, s * RAIL, 33.94, s * RAIL, 39.76, WING, { open: true }); railing(k, s * 12.35, 39.76, s * 14.85, 39.76, WING); railing(k, s * (X - 0.05), 39.9, s * (X - 0.05), 45.95, WING); railing(k, s * 2.05, 33.94, s * 14.85, 33.94, WING);
    k.slab(P, s * 14.2, s * 14.82, WING, WING + 1.12, 33.98, 34.06, { solid: true, tint: WHITE });
    post([s * 14, WING, 35.2], [s * 13.6, WING, 34.5], { marksman: true, crouch: true }); post([s * 12.6, WING, 37.6], [s * 12.8, WING, 35], { marksman: true }); post([s * 9.4, WING, 41], [s * 9.3, WING, 38.4]); post([s * 13.6, DECK, 41], [s * 13.6, DECK, 38.6], { marksman: true });
    bulkhead(k, s * 9.9, DECK + 2.6, F - 0.02, 0, -1, 10); bulkhead(k, s * 4.9, DECK + 2.6, F - 0.02, 0, -1, 10); bulkhead(k, s * (X + 0.02), DECK + 2.5, 43, s, 0, 12); bulkhead(k, s * 4, DECK + 2.6, B + 0.02, 0, 1, 14); k.prop("lifebuoy", s * 5.0, DECK + 1.5, F - 0.08, 0); k.prop("lifebuoy", s * 11.6, WING + 0.62, 34.06, 0);
  }
  railing(k, -2.05, 33.94, 0.5, 33.94, WING); k.slab(P, -X, X, WING, WING + 0.12, B - 0.05, B, { solid: false, tint: WHITE }); railing(k, -X, B - 0.1, X, B - 0.1, WING);
  // steps from the centre stack
  flight(k, MID, 1.5, 32.3, TOP, 33.95, WING, [1, -1]);
  const sign = (t: string, x: number, y: number, size: number, tint: number) => paint(k, { o: [x + textWidth(t, size) / 2, y, 36.0], u: [-1, 0, 0], v: [0, 1, 0], n: [0, 0, -1] }, { tint, shapes: letters(t, 0, 0, size, 0.17) }, 0.008);
  sign("MIND YOUR HEAD", 0, DECK + 2.62, 0.2, 0xa8322a); sign("NO SMOKING", 6.4, DECK + 2.62, 0.3, 0xa8322a); sign("NO SMOKING", -6.4, DECK + 2.62, 0.3, 0xa8322a);
  // welded seams, pipes, ladders and lockers on the outside
  const seam = shade(WHITE, 0.88), out = { solid: false, bevel: 0, tint: seam };
  for (const [z, e] of [[F, -1], [B, 1]] as const) { for (const x of [-9.95, -8.45, -4.7, -2.2, 2.2, 4.7, 8.45, 9.95]) k.slab(P, x - 0.015, x + 0.015, DECK, up, z, z + e * 0.012, out); k.slab(P, -X, X, DECK + 2.48, DECK + 2.52, z, z + e * 0.014, out); k.slab(P, -X, X, DECK, DECK + 0.3, z, z + e * 0.016, { ...out, tint: 0x4a6a6c }); }
  for (const x of [-5.5, -2.7, 0.2, 2.9, 5.6]) k.slab(P, x - 0.015, x + 0.015, 8.8, 11.5, 45, 45.012, out); for (const x of [-7.7, -4.35, -1.45, 1.45, 4.35, 7.7]) k.slab(P, x - 0.02, x + 0.02, WING, 8.6, F + 0.488, F + 0.5, out);
  for (const [x, r, t] of [[-2.9, 0.09, WHITE], [-3.2, 0.05, 0xa33a2c], [5.4, 0.12, WHITE]] as const) { rod(k, [x, DECK, B + 0.2], [x, up, B + 0.2], r, t, P, 10); for (const y of [0.6, 1.9, 3]) k.box(P, x, DECK + y, B + 0.12, r * 2 + 0.12, 0.06, 0.26, { solid: false, tint: GREY }); }
  for (const e of [-0.22, 0.22]) rod(k, [-4.6 + e, WING, B - 0.82], [-4.6 + e, 11.6, B - 0.82], 0.022, 0xc9b13a); for (let y = WING + 0.3; y < 11.5; y += 0.3) rod(k, [-4.82, y, B - 0.82], [-4.38, y, B - 0.82], 0.013, 0xc9b13a);
  for (const [x, w, h, t] of [[-5.6, 0.8, 1.7, 0xa33a2c], [4, 1.1, 1.25, GREY], [9.6, 0.9, 1.6, 0x4a6a6c]] as const) { k.box(P, x, DECK + 0.12, B + 0.24, w, h, 0.46, { tint: t }); k.box(P, x + w * 0.32, DECK + 0.12 + h * 0.5, B + 0.49, 0.05, 0.16, 0.04, { solid: false, tint: 0x23282b }); }
  for (let i = 0; i < 6; i++) k.slab(P, 7, 8.6, WING + 0.7 + i * 0.16, WING + 0.78 + i * 0.16, B - 0.99, B - 0.93, { solid: false, bevel: 0, tint: GREY });

  // cargo office
  const O = 8, wins = [-5.8, -2.9, 0, 2.9, 5.8].map((at): Opening => ({ at, w: 2.1, h: 1.05, sill: 0.98 }));
  run(P, "x", F + 0.6, -O, O, WING, 8.6, 0.2, wins, WHITE); run(P, "x", B - 1, -O, O, WING, 8.6, 0.2, [], WHITE); for (const s of [1, -1]) run(P, "z", s * (O - 0.1), F + 0.7, B - 1.1, WING, 8.6, 0.2, [door(38.6)], WHITE);
  lining("x", F + 0.712, -O + 0.2, O - 0.2, WING, 8.6, wins); lining("x", B - 1.112, -O + 0.2, O - 0.2, WING, 8.6, []); for (const s of [1, -1]) lining("z", s * (O - 0.212), F + 0.7, B - 1.1, WING, 8.6, [door(38.6)]);
  k.slab("enamel", -O + 0.2, O - 0.2, WING, WING + 0.02, F + 0.7, B - 1.1, { solid: false, bevel: 0, tint: 0x6a4a44 }); k.slab("enamel", -O + 0.2, O - 0.2, 8.58, 8.6, F + 0.7, B - 1.1, { solid: false, bevel: 0, tint: 0xc4d2da }); for (let z = F + 1.6; z < B - 1.2; z += 1.6) k.slab("enamel", -O + 0.2, O - 0.2, 8.46, 8.58, z, z + 0.07, { solid: false, bevel: 0, tint: 0xa9b8be });
  k.slab(P, -O - 0.15, O + 0.15, 8.6, 8.8, F + 0.35, B - 0.8, { tint: WHITE }); for (const x of [-4.5, 0, 4.5]) tube(x, 8.48, 41, "x", 16, x !== 0);
  k.prop("metal_office_desk", -4.4, WING, 41.6, 0); k.prop("metal_office_desk", 4.4, WING, 41.6, Math.PI); k.prop("classic_laptop", -4.4, WING + 0.79, 41.6, 0.3); k.prop("steel_frame_shelves_01", 0, WING, 44.4, 0); k.prop("cardboard_box_01", 2.2, WING, 44.2, 0.4); k.prop("plastic_monobloc_chair_01", -4.2, WING, 42.9, 3); k.prop("potted_plant_02", 7.3, WING, 44.2, 0, 1.1);
  for (const x of [-4.4, 1.5, 4.4]) post([x - 1.4, WING, 38.2], [x, WING, 37.3], { marksman: true }); post([0, WING, 40.4], [0, WING, 37.4], { marksman: true });

  // out of reach from here up
  k.slab(P, -8, 8, 8.8, 11.5, 37.4, 45, { solid: false, bevel: 0, tint: WHITE }); for (let i = 0; i < 7; i++) { const x = -6.6 + i * 2.2, lit = i !== 1 && i !== 5; k.cyl(P, x, 10.2, 37.41, 0.34, 0.34, 0.08, 18, { pitch: -Math.PI / 2, solid: false, tint: GREY }); k.cyl(lit ? "lampWarm" : "rubber", x, 10.2, 37.35, 0.26, 0.26, 0.03, 18, { pitch: -Math.PI / 2, solid: false, tint: lit ? 0x5a4f40 : 0x15191c }); }
  k.slab(P, -8.2, 8.2, 11.5, 11.72, 36.6, 45.4, { solid: false, tint: WHITE }); k.slab(P, -15, 15, 11.5, 11.72, 36.6, 39.4, { solid: false, tint: WHITE });
  for (const s of [1, -1]) { k.slab(P, s * 14.92, s * 15, 11.7, 12.8, 36.6, 39.4, { solid: false, bevel: 0, tint: WHITE }); k.slab(P, s * 7, s * 15, 11.7, 12.8, 36.6, 36.68, { solid: false, bevel: 0, tint: WHITE }); rod(k, [s * 8, 9.2, 38], [s * 14.4, 11.5, 38], 0.09, WHITE, P, 10); }
  k.slab(P, -7, 7, 11.7, 12.75, 36.7, 44, { solid: false, bevel: 0, tint: WHITE }); k.slab(P, -7.3, 7.3, 14, 14.3, 35.7, 44.4, { solid: false, tint: WHITE }); for (const s of [1, -1]) k.slab(P, s * 6.9, s * 7, 12.7, 14, 39, 44, { solid: false, bevel: 0, tint: WHITE });
  for (let i = 0; i < 9; i++) { const x = -6.1 + i * 1.525; k.box("lampWarm", x, 12.76, 36.42, 1.36, 1.26, 0.03, { pitch: -0.32, solid: false, bevel: 0, tint: i % 3 === 1 ? 0x3c4a48 : 0x4f4332 }); } for (let i = 0; i <= 9; i++) k.box(P, -6.86 + i * 1.525, 12.7, 36.4, 0.14, 1.36, 0.12, { pitch: -0.32, solid: false, tint: WHITE });
  k.cyl(P, 0, 14.3, 41, 0.3, 0.18, 6, 12, { solid: false, tint: WHITE }); k.box(P, 0, 17.4, 41, 3.6, 0.14, 0.14, { solid: false, tint: WHITE }); k.box(P, 0, 18.6, 40.8, 2.6, 0.2, 0.26, { yaw: 0.5, solid: false, tint: WHITE }); for (const [x, y] of [[-1.7, 17.6], [1.7, 17.6], [0, 20.4]] as const) k.box(x < 0 ? "lampAmber" : "lampCool", x, y, 41, 0.14, 0.2, 0.14, { solid: false }); k.dome(P, 3.6, 14.3, 42, 0.8, 1, WHITE, false); for (const x of [-3, -2.2]) k.cyl(P, x, 14.3, 43, 0.03, 0.01, 5, 6, { solid: false, tint: GREY });
  paint(k, { o: [textWidth("TIN PETREL", 0.7) / 2, 11.92, 36.7], u: [-1, 0, 0], v: [0, 1, 0], n: [0, 0, -1] }, { tint: HULL, shapes: letters("TIN PETREL", 0, 0, 0.7, 0.17) }, 0.01);
  for (const s of [1, -1]) { flood(k, s * 7.4, 11.1, 37.2, Math.PI + s * -0.25, 230); flood(k, s * 14, 11.2, 37, Math.PI, 200, false); flood(k, s * 4.4, 8.9, 45.4, s * 0.3, 60); }
  barrier(k, () => { k.slab(P, -8.3, 8.3, 8.8, 12.4, F, B - 0.6, { bevel: 0 }); k.slab(P, -15, 15, 10.6, 12.4, 36.4, 39.6, { bevel: 0 }); });
}

function poop(k: Kit) {
  const P = "shipPaint" as const;
  k.slab(P, -2.6, 2.6, DECK, 9.4, 48.6, 51.2, { tint: WHITE, bevel: 0.08 }); k.slab(P, -1.9, 1.9, 9.4, 15.5, 48.8, 51, { solid: false, tint: HULL, bevel: 0.3 }); k.slab(P, -1.93, 1.93, 12, 13.6, 48.77, 51.03, { solid: false, tint: 0xc3c4b8, bevel: 0.3 }); for (const x of [-0.9, 0, 0.9]) k.cyl(P, x, 15.4, 50, 0.24, 0.24, 1, 12, { solid: false, tint: 0x22272a });
  for (const s of [1, -1]) { for (let i = 0; i < 7; i++) k.slab(P, s * 2.6, s * 2.66, DECK + 2.6 + i * 0.2, DECK + 2.7 + i * 0.2, 49, 50.8, { solid: false, bevel: 0, tint: GREY }); k.box(P, s * 2.62, DECK, 49.9, 0.08, 2, 0.9, { solid: false, tint: 0x4a6a6c }); bulkhead(k, s * 2.66, DECK + 2.3, 49, s, 0, 14); }
  // free-fall lifeboat on its ramp
  const lb = (w: number, h: number, L: number, y: number, z: number, tint: number, bevel: number) => k.box(P, 8.6, y, z - 1, w, h, L, { pitch: 0.42, tint, bevel, solid: false });
  lb(2.3, 1.3, 6.2, 5.0, 52.4, 0xb8452a, 0.5); lb(1.9, 0.9, 4.2, 6.1, 51.9, 0xb8452a, 0.42); lb(1.94, 0.3, 1.4, 6.95, 51.3, 0x1d2529, 0.1); for (const e of [1, -1]) { k.box(P, 8.6 + e * 0.8, 4.55, 51.4, 0.16, 0.24, 8.4, { pitch: 0.42, solid: false, tint: GREY }); for (const [z, h] of [[48.4, 3.55], [51.4, 2.3], [54, 1.15]] as const) k.box(P, 8.6 + e * 0.95, DECK, z, 0.16, h, 0.16, { tint: GREY }); }
  unseen(k, () => k.box(P, 8.6, 4.75, 51.4, 2.2, 1.7, 6.4, { pitch: 0.42, bevel: 0 }));
  // mooring gear, and the best seat on the ship
  for (const x of [-9.4, -5.6]) { k.box(P, x, DECK, 52, 1.9, 0.18, 1.2, { tint: GREY }); k.cyl(P, x - 0.75, DECK + 0.72, 52, 0.32, 0.32, 1.5, 16, { roll: -Math.PI / 2, tint: 0x8d8063 }); for (const e of [-0.78, 0.78]) k.cyl(P, x + e - 0.04, DECK + 0.72, 52, 0.6, 0.6, 0.07, 20, { roll: -Math.PI / 2, tint: 0x3f5b52 }); }
  for (const s of [1, -1]) { bollards(k, s * 13.6, DECK, 53.4); vent(k, s * 12.9, DECK, 47.6, 1.4, 0.32); } k.prop("plastic_monobloc_chair_01", -2.4, DECK, 53.7, 0.2); k.prop("planter_pot_clay", -1.7, DECK, 53.9, 0, 0.8); rod(k, [-2.1, DECK + 0.6, 53.9], [-1.4, DECK + 2.4, 56.4], 0.012, 0x6b5a3a); k.prop("Barrel_01", 4.2, DECK, 47.2, 0); k.prop("Barrel_01", 4.9, DECK, 47, 2); k.prop("wooden_crate_02", -4.6, DECK, 47.4, 0.4); k.prop("tool_cart", -12.4, DECK, 50.8, 1.4);
}

function bow(k: Kit) {
  const P = "shipPaint" as const, D: SurfaceId = "deckPaint", F = -36;
  const half = (z: number) => { for (let i = 0; i + 1 < BOW.length; i++) { const [a, b] = [BOW[i]!, BOW[i + 1]!]; if (z <= a[1] && z >= b[1]) return a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]); } return 0; };
  // foc'sle deck in strips, with a hole for the inside stair
  const cuts = [F, -39.6, -40, -43.3, -45.2, -49.8, -53.6, -55.9];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [a, b] = [cuts[i]!, cuts[i + 1]!];
    const put = (x0: number, x1: number, x2: number, x3: number) => { for (const [y, n] of [[TOP, 1], [TOP - 0.14, -1]] as const) { const q: V3[] = [[x0, y, a], [x1, y, a], [x2, y, b], [x3, y, b]]; if (n < 0) q.reverse(); const r = q.filter((p, j) => j === 0 || Math.hypot(p[0] - q[j - 1]![0], p[2] - q[j - 1]![2]) > 1e-3); k.poly(n > 0 ? D : P, r, [0, n, 0], r.map((p) => [p[0], p[2]]), n > 0 ? 0xffffff : GREY); } };
    if (a === -40) { put(-half(a), -4.7, -4.7, -half(b)); put(-3.1, half(a), half(b), -3.1); } else put(-half(a), half(a), half(b), -half(b));
  }
  for (const [x0, x1, z0, z1] of [[-4.72, -4.68, -43.3, -40], [-3.12, -3.08, -43.3, -40], [-4.7, -3.1, -40.02, -39.98]] as const) k.slab(P, x0, x1, TOP - 0.14, TOP + 0.02, z0, z1, { solid: false, bevel: 0, tint: GREY });
  // break of the foc'sle, with the store behind it
  const wins: Opening[] = [{ at: -5, w: 1.6, h: 2.2 }, { at: 0, w: 1.8, h: 2.2 }, { at: 5, w: 1.6, h: 2.2 }]; k.wall(P, "x", F - 0.1, -12.3, 12.3, DECK, TOP - 0.14, 0.2, wins, { tint: WHITE }); for (const g of wins) for (const e of [1, -1]) k.box(P, g.at + e * (g.w / 2 + 0.03), DECK, F - 0.1, 0.09, 2.24, 0.32, { solid: false, tint: 0x4a6a6c });
  for (const s of [1, -1]) k.slab(P, s * 12.3, s * 14.9, DECK, TOP - 0.14, F - 0.7, F - 0.5, { tint: WHITE, bevel: 0 });
  k.slab(P, -12.3, 12.3, TOP - 0.2, TOP + 0.02, F - 0.02, F + 0.06, { solid: false, tint: GREY });
  k.slab("plating", -7.2, 7.2, DECK - 0.14, DECK, -45.2, F, { bevel: 0, tint: 0x8d9698 }); for (const s of [1, -1]) k.wall("stained", "z", s * 7.1, -45, F - 0.2, DECK, TOP - 0.14, 0.2, [], { tint: 0xa9b0a4 }); k.wall("stained", "x", -45.1, -7.2, 7.2, DECK, TOP - 0.14, 0.2, [], { tint: 0xa9b0a4 });
  for (let z = -44; z < F - 1; z += 1.8) if (z < -43.4 || z > -39.9) beam(k, "x", z, -7, 7, TOP - 0.14, 0.18, 0.12); else beam(k, "x", z, -3, 7, TOP - 0.14, 0.18, 0.12);
  flight(k, -3.9, 1.5, -38.4, DECK, -43.2, TOP, [1]); railing(k, -4.74, -43.3, -4.74, -40, TOP); railing(k, -3.06, -43.3, -3.06, -40, TOP); railing(k, -4.74, -39.95, -3.06, -39.95, TOP);
  k.prop("steel_frame_shelves_01", 6.4, DECK, -41, -Math.PI / 2); k.prop("wooden_crate_02", 2.4, DECK, -43.8, 0.3); k.prop("Barrel_01", 0.6, DECK, -44.2, 0); k.prop("Barrel_01", -0.1, DECK, -44.4, 1); k.prop("metal_tool_chest", 6.6, DECK, -38, -1.5); k.prop("cardboard_box_01", 4.6, DECK, -44.2, 0.2); for (const x of [-1.4, -0.7]) k.prop("life_jacket", x, DECK + 1.4, -44.9, 0);
  for (const [x, z] of [[2.4, -38.6], [2.4, -42.4]] as const) { k.box("lampWarm", x, TOP - 0.42, z, 1.2, 0.06, 0.12, { solid: false, bevel: 0.01 }); k.lamp([x, TOP - 0.8, z], 0xffe0bc, 19, 9); } for (const x of [-7.6, -2.4, 2.4, 7.6]) bulkhead(k, x, DECK + 2.2, F + 0.02, 0, 1, 10);
  post([1.6, DECK, -37.4], [0.2, DECK, -36.7]); post([3.4, DECK, -37.6], [4.8, DECK, -36.8]); post([-6.4, DECK, -37.4], [-5.2, DECK, -36.8]); post([2.4, DECK, -42.8], [1, DECK, -41.4]);

  // stairs up from the rails, bulwarks, and the plate in from the stacks
  for (const s of [1, -1] as const) {
    flight(k, s * 13.72, 2.2, -31.8, DECK, -36, TOP, [-s as 1 | -1]); k.slab(D, s * 12.3, s * 14.9, TOP - 0.14, TOP, -36.6, -36, { bevel: 0, solid: false });
    railing(k, s * 12.6, F + 0.02, s * 2.05, F + 0.02, TOP);
    const line: [number, number][] = [[14.9, -33.9], ...BOW.slice(1).map(([x, z]): [number, number] => [x - 0.08, z + 0.05])];
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i]!, line[i + 1]!], L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(s * (b[0] - a[0]), b[1] - a[1]), mx = (s * (a[0] + b[0])) / 2, mz = (a[1] + b[1]) / 2, nx = Math.cos(yaw) * s, nz = -Math.sin(yaw) * s, y = i ? TOP : DECK, h = TOP + 1.15 - y;
      k.box(P, mx, y - 0.1, mz, 0.05, h + 0.1, L + 0.03, { yaw, bevel: 0, tint: WHITE }); k.box(P, mx - nx * 0.03, y + h - 0.02, mz - nz * 0.03, 0.2, 0.06, L + 0.08, { yaw, solid: false, tint: GREY });
      for (let t = 0.6; t < L; t += 1.2) { const q = t / L - 0.5; k.box(P, mx + s * (b[0] - a[0]) * q - nx * 0.13, TOP, mz + (b[1] - a[1]) * q - nz * 0.13, 0.22, 1.1, 0.02, { yaw, solid: false, bevel: 0, tint: WHITE }); }
      barrier(k, () => k.box(P, mx + nx * 0.62, -20, mz + nz * 0.62, 1.2, 33, L + 1, { yaw, bevel: 0 }));
    }
    // anchor gear
    k.box(P, s * 3.4, TOP, -46.4, 1.5, 0.2, 1.9, { tint: GREY }); k.cyl(P, s * 3.4 - 0.55, TOP + 0.75, -46.4, 0.62, 0.62, 1.1, 20, { roll: -Math.PI / 2, tint: 0x3f5b52 }); for (const e of [-0.62, 0.62]) k.cyl(P, s * 3.4 + e - 0.05, TOP + 0.75, -46.4, 0.78, 0.78, 0.1, 22, { roll: -Math.PI / 2, solid: false, tint: 0x3f5b52 });
    for (let i = 0; i < 18; i++) { const y = TOP + 0.07 + Math.max(0, 0.62 - i * 0.16), z = -47.05 - i * 0.245, f = i % 2 ? 0 : 1, c = (a: number, b: number): V3 => [s * 3.4 + a * 0.085 * f, y + a * 0.085 * (1 - f), z + b * 0.14]; for (const e of [1, -1]) { rod(k, c(e, 1), c(e, -1), 0.032, 0x5a5552, "plating", 7); rod(k, c(-1, e), c(1, e), 0.032, 0x5a5552, "plating", 7); } } k.cyl(P, s * 3.4, TOP, -51.4, 0.36, 0.3, 0.24, 16, { tint: GREY });
    k.box(P, s * 4.75, TOP + 0.2, -46.4, 0.8, 0.95, 1.3, { tint: 0x3f5b52 }); k.box(P, s * 4.75, TOP + 0.4, -45.72, 0.5, 0.5, 0.1, { solid: false, tint: GREY }); k.cyl(P, s * 5.1, TOP + 1.15, -46.8, 0.06, 0.06, 0.45, 8, { solid: false, tint: 0xa33a2c });
    for (const [x, z] of [[8.2, -48.4], [11.2, -43.4], [6.9, -40.2]] as const) for (let i = 0; i < 4; i++) k.cyl("cloth", s * x + k.rand(-0.03, 0.03), TOP + i * 0.075, z + k.rand(-0.03, 0.03), 0.47, 0.47, 0.07, 18, { solid: false, tint: i % 2 ? 0xb8a988 : 0xa89876 });
    for (let z = -37; z > -42.5; z -= 1.2) k.slab(P, s * 9.9, s * 10, TOP, TOP + 0.004, z, z - 0.75, { solid: false, bevel: 0, tint: 0xb9a24a });
    bollards(k, s * 9.6, TOP, -47.6, s * 0.4); bollards(k, s * 5.2, TOP, -51.4, s * 0.7); vent(k, s * 10.6, TOP, -39.4, 1, 0.24); vent(k, s * 6.6, TOP, -50.2, 1.2, 0.28);
    // breakwater, swept back from the centre line
    const yaw = s * 0.32; k.box(P, s * 4.9, TOP, -45.0 + 0.28, 7.6, 1.2, 0.08, { yaw, tint: WHITE, bevel: 0.01 }); for (let i = 0; i < 6; i++) { const t = -3.3 + i * 1.3; k.box(P, s * 4.9 + Math.cos(yaw) * t - Math.sin(yaw) * 0.2, TOP, -44.72 - Math.sin(yaw) * t - Math.cos(yaw) * 0.2, 0.03, 1.1, 0.4, { yaw, solid: false, bevel: 0, tint: WHITE }); }
    post([s * 3, TOP, -45.6], [s * 1, TOP, -43.6]); post([s * 7, TOP, -46.8], [s * 9.3, TOP, -45.2]); post([s * 10.4, TOP, -40.6], [s * 11.6, TOP, -38.4], { marksman: true }); post([s * 13.3, TOP, -39], [s * 13.6, TOP, -37], { marksman: true, crouch: true }); post([s * 7, TOP, -38.4], [s * 7, TOP, -36.8], { marksman: true, crouch: true });
  }
  k.box(P, 4.6, TOP, -41.4, 1.9, 0.5, 1.9, { tint: GREY }); k.box(P, 4.6, TOP + 0.5, -41.4, 2.05, 0.1, 2.05, { tint: 0x5c6d68, bevel: 0.03 }); for (const e of [1, -1]) k.cyl(P, 4.6 + e * 0.6, TOP + 0.6, -40.6, 0.08, 0.08, 0.05, 10, { solid: false, tint: 0x23282b });
  railing(k, 0.55, F + 0.02, 2.05, F + 0.02, TOP); k.slab("chequer", -2, -0.5, TOP, TOP + 0.05, -36.3, -32.3, { bevel: 0.01 }); for (const x of [-2, -0.5]) railing(k, x, -36, x, -32.7, TOP + 0.04); railing(k, -0.5, F + 0.02, 0.55, F + 0.02, TOP);
  // foremast with the riding light
  k.cyl(P, 0, TOP, -48.6, 0.34, 0.2, 10, 16, { tint: BUFF }); k.box(P, 0, 12, -48.6, 3.4, 0.14, 0.14, { solid: false, tint: BUFF }); k.box("lampCool", 0, 14.6, -48.4, 0.2, 0.26, 0.2, { solid: false }); for (const s of [1, -1]) { flood(k, s * 1.5, 11.7, -48.4, s * 0.3, 210, s > 0); rod(k, [0, 14, -48.6], [s * 7.2, TOP + 1.1, -51.8], 0.016, 0x2a2f32); }
}

/** Swell out to the horizon. The rings widen with distance, and foam is painted where the ship cuts through. */
function sea(k: Kit) {
  const RINGS = 74, SEG = 168, r = (i: number) => 9 + 391 * ((Math.exp((i / RINGS) * 3.2) - 1) / (Math.exp(3.2) - 1));
  const P = (i: number, j: number): V3 => { const a = (j / SEG) * Math.PI * 2; return [Math.sin(a) * r(i), SEA, Math.cos(a) * r(i)]; };
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SEG; j++) { const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; k.poly("water", q, [0, 1, 0], q.map((p) => [p[0], p[2]]), 0xffffff, false, false); }
  const b = k.batches.get("water")!;
  for (let i = 0; i < b.pos.length; i += 3) {
    const x = Math.abs(b.pos[i]!), z = b.pos[i + 2]!, edge = z > -34 ? BEAM : Math.max(0, BEAM * (1 - ((-34 - z) / 21.9) ** 2)), side = z < 55 && z > -58 ? Math.max(0, 1 - Math.max(0, x - edge) / (3 + (z + 58) * 0.07)) : 0, wake = z >= 55 ? Math.max(0, 1 - x / (17 + (z - 55) * 0.06)) * Math.exp(-(z - 55) / 110) : 0;
    b.col[i] = 1 - Math.min(1, side * 0.85 + wake);
  }
  // a rig on the horizon, for something to look at
  const G = 1.7, haze = 0x66757c, q = { solid: false, bevel: 0, tint: haze }, at = (a: number, y: number, c: number): V3 => [318 + a * G, y * G - 10, -96 + c * G], blk = (m: SurfaceId, a: number, b: number, y0: number, y1: number, c: number, d: number) => { const p = at(a, y0, c), r = at(b, y1, d); k.slab(m, p[0], r[0], p[1], r[1], p[2], r[2], q); };
  for (const a of [-13, 13]) for (const c of [-13, 13]) { rod(k, at(a, -4, c), at(a, 13, c), 2.9, haze, "shipPaint", 10); rod(k, at(a, 2, c), at(-a, 12, c), 0.7, haze); } blk("shipPaint", -18, 18, 13, 17, -18, 18); blk("shipPaint", -15, 4, 17, 25, -15, 2); blk("shipPaint", -26, -18, 21, 22, -5, 5); blk("shipPaint", -14, -6, 17, 22, 6, 15);
  for (const a of [1, -1]) for (const c of [1, -1]) { rod(k, at(9 + a * 5, 17, 8 + c * 5), at(9 + a, 52, 8 + c), 0.7, haze); for (let i = 0; i < 5; i++) rod(k, at(9 + a * (5 - i * 0.8), 17 + i * 7, 8 + c * (5 - i * 0.8)), at(9 - a * (4.2 - i * 0.8), 24 + i * 7, 8 + c * (4.2 - i * 0.8)), 0.36, haze); }
  for (const [a, y, c] of [[-18.3, 15, -8], [-18.3, 15, 6], [-15.3, 22, -6], [-15.3, 19, -10], [-14.3, 20, 9], [9, 53, 8]] as const) blk(y > 50 ? "lampAmber" : "lampWarm", a, a + 0.5, y, y + 0.7, c, c + 0.8);
  unseen(k, () => k.slab("water", -200, 200, SEA - 0.2, SEA, -200, 200, { solid: false, bevel: 0 }));
}

function build(k: Kit) {
  posts.length = 0;
  hull(k); decks(k); hold(k); midships(k); bays(k); railLanes(k); tower(k); poop(k); bow(k); sea(k);
}

export const freighter: MapDef = {
  id: "freighter",
  reverb: SPACES.freighter!,
  name: "Dirty Weather",
  blurb: "Container canyons, an open hold, and a sea that wants you.",
  bounds: { min: [-17, -1.6, -57], max: [17, 11.5, 57] },
  sky: { hdr: "kloofendal_overcast_puresky", sunAzimuth: -2.3, sunColor: [0.5, 0.62, 0.72], skyScale: 0.3 },
  look: { exposure: 1.4, fogDensity: 0.0065, fogHeight: 12, fogTint: [0.8, 0.95, 1.02], shafts: 0.5, lift: [0.0, 0.006, 0.01], gain: [1.02, 1.0, 0.98], saturation: 1.1, bloom: 0.1 },
  uniform: { enemy: 0xe0a800, friend: 0x5f7f96 },
  water: "rough",
  weather: { rain: 1, wind: [2.2, 3] },
  hanging: [
    { pivot: [0, 12.2, 24.5], length: 5, swing: 0.09, build: (k) => { for (const x of [-0.12, 0.12]) rod(k, [x, 0, 0], [x, -4.2, 0], 0.014, 0x23282b); k.box("shipPaint", 0, -4.95, 0, 0.5, 0.8, 0.26, { tint: 0xb8643a, bevel: 0.08 }); k.cyl("plating", 0, -5.5, 0, 0.05, 0.05, 0.6, 10); k.box("plating", 0.12, -5.62, 0, 0.34, 0.12, 0.09, { bevel: 0.03 }); } },
    ...([[-3.6, 9.6], [3.6, -9.6]] as const).map(([x, z]) => ({ pivot: [x, DECK + 1.0, z < 0 ? -7.5 : 7.5] as V3, length: 1.6, swing: 0.16, build: (k: Kit) => { rod(k, [0, 0, 0], [0, -1.3, 0], 0.01, 0x23282b); k.cyl("shipPaint", 0, -1.45, 0, 0.17, 0.05, 0.17, 14, { tint: 0x3f5b52 }); k.cyl("lampWarm", 0, -1.55, 0, 0.05, 0.07, 0.1, 10); } })),
    ...([[13.6, TOP - 0.33, 17.0], [-13.6, TOP - 0.33, -17.0], [8.6, WING - 0.33, 35], [-8.6, WING - 0.33, 35]] as V3[]).map((pivot) => ({ pivot, length: 0.8, swing: 0.2, build: (k: Kit) => { for (let i = 0; i < 9; i++) k.box("plating", 0, -0.09 - i * 0.085, 0, i % 2 ? 0.015 : 0.05, 0.1, i % 2 ? 0.05 : 0.015, { tint: 0x8a7a70, bevel: 0.004 }); } })),
  ],
  lanes: [
    [[0, DECK, 47], [0, DECK, 41], [3.7, DECK, 34.8], [3.7, DECK, 27], [3.7, DECK, 19.4], [6.1, DECK, 17.2], [6.1, HOLD, 10.4], [5.2, HOLD, 3.2], [0, HOLD, 0], [-5.2, HOLD, -3.2], [-6.1, HOLD, -10.4], [-6.1, DECK, -17.2], [-3.7, DECK, -24], [-3.7, DECK, -34], [-5, DECK, -37], [-2, DECK, -38.2]],
    [[12.9, DECK, 49], [13.5, DECK, 38], [13.6, DECK, 24], [13.6, DECK, 8], [13.6, DECK, -8], [13.6, DECK, -24], [13.5, DECK, -31.6], [13.5, TOP, -38]],
    [[-12.9, DECK, 49], [-13.5, DECK, 38], [-13.6, DECK, 24], [-13.6, DECK, 8], [-13.6, DECK, -8], [-13.6, DECK, -24], [-13.5, DECK, -31.6], [-13.5, TOP, -38]],
    [[7.6, DECK, 47], [6.4, DECK, 41], [8.6, DECK, 34], [8.6, DECK, 24], [7.8, DECK, 13], [8.7, DECK, 3], [8.7, DECK, -8], [8.6, DECK, -24], [8.6, DECK, -34.6]],
    [[13.4, DECK, 46], [13, WING, 38], [1.25, WING, 35], [1.3, TOP, 26], [2.75, TOP, 17], [2.75, TOP, 8], [-2.75, TOP, -8], [-1.3, TOP, -26], [-1.25, TOP, -35], [0, TOP, -42]],
  ],
  spawns: [
    [[-5.4, DECK, 49.6], [4.9, DECK, 49], [-9.6, DECK, 48.6], [-12.4, DECK, 52.6], [12.6, DECK, 50.4], [1.4, DECK, 52.8]],
    [[-5.6, TOP, -48.2], [5.6, TOP, -48.4], [0, TOP, -50.4], [-1.6, TOP, -52], [0.8, TOP, -46.6], [8, TOP, -45.6]],
  ],
  posts,
  menu: { pos: [13.4, 4.1, 35.4], look: [6, 3.4, 0] },
  // the engine under the accommodation block, the sea slapping the hull from each side, containers shifting over the hold
  ambience: [
    { cue: "engine", at: [0, 1, 40], radius: 34, gain: 0.9 },
    { cue: "waves", at: [14.9, SEA + 2, -12], radius: 22, gain: 0.9 },
    { cue: "waves", at: [-14.9, SEA + 2, 14], radius: 22, gain: 0.9 },
    { cue: "creak", at: [0, HOLD + 1, -5], radius: 24, gain: 0.7 },
  ],
  build,
};
