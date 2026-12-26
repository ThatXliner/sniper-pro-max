import type { Kit, Post } from "../../kit";
import { stairs, takeoff } from "../../parts/ways";
import { flight, letters, paint, railing, rod, shade, textWidth, unseen } from "../../steelwork";

type V3 = [number, number, number];
type AddPost = (cover: V3, peek: V3, extra?: Partial<Post>) => void;
type Flood = (k: Kit, x: number, y: number, z: number, yaw: number, power: number, warm?: boolean) => void;

const P = "shipPaint" as const, WHITE = 0xdfe1da, GREY = 0x79848a, HULL = 0x24384a, BUFF = 0xa9925e, SEA_GREEN = 0x466f74;
const show = { solid: false, bevel: 0 };
/** Everything above the cargo office, from the bottom up: its roof, the bridge deck, the roof of the wheelhouse. */
const OFFICE = 8.8, BRIDGE = 11.72, ROOF = 14.3, WING = 5.95, FOCSLE = 4.9;
/** Top of the stowed crane boom, how far aft it reaches, the lookout on the foremast, and the reach of the bridge wings. */
const BOOM = 12.96, BOOM_END = 31.6;
const LOOKOUT = 8.6, SPAN = 14.8;

/** Gives a thin walkway the depth of its beams, so a jump from below stops at it. */
const deep = (k: Kit, x0: number, x1: number, y: number, z0: number, z1: number) => unseen(k, () => k.slab("chequer", x0, x1, y - 0.3, y - 0.07, z0, z1, { bevel: 0 }));
/** Chequer plate on beams. */
function plate(k: Kit, x0: number, x1: number, y: number, z0: number, z1: number) {
  k.slab("chequer", x0, x1, y - 0.07, y, z0, z1, { bevel: 0.01 }); deep(k, x0, x1, y, z0, z1);
  for (const z of [z0 + 0.05, z1 - 0.05]) k.slab(P, x0, x1, y - 0.3, y - 0.06, z - 0.05, z + 0.05, { solid: false, tint: WHITE });
}

/** The cabins, the bridge and its wings, and the stairs that zigzag up both sides to the roof. */
export function bridge(k: Kit, post: AddPost, flood: Flood) {
  // cabins, and a balcony round the back of them
  k.slab(P, -6.6, 6.6, OFFICE, 11.5, 37.4, 45, { bevel: 0, tint: WHITE });
  for (let i = 0; i < 7; i++) { const x = -5.7 + i * 1.9, lit = i !== 1 && i !== 5; k.cyl(P, x, 10.2, 37.41, 0.34, 0.34, 0.08, 18, { pitch: -Math.PI / 2, solid: false, tint: GREY }); k.cyl(lit ? "lampWarm" : "rubber", x, 10.2, 37.35, 0.26, 0.26, 0.03, 18, { pitch: -Math.PI / 2, solid: false, tint: lit ? 0x5a4f40 : 0x15191c }); }
  plate(k, -10.4, 10.4, OFFICE, 45.15, 46.4); k.slab(P, -6.6, 6.6, OFFICE, OFFICE + 0.3, 45, 45.015, { ...show, tint: SEA_GREEN });
  for (const e of [-3.2, 3.2]) { k.slab(P, e - 0.45, e + 0.45, OFFICE, OFFICE + 2, 45, 45.05, { ...show, tint: SEA_GREEN }); k.box(P, e + 0.3, OFFICE + 0.95, 45.08, 0.05, 0.2, 0.06, { solid: false, tint: 0x23282b }); }
  // bridge deck and wings
  k.slab(P, -6.65, 6.65, 11.5, BRIDGE, 36.6, 46.4, { bevel: 0, tint: WHITE }); k.slab("deckPaint", -6.65, 6.65, BRIDGE - 0.01, BRIDGE + 0.002, 44, 46.4, show);
  for (const s of [1, -1] as const) {
    const e = (a: number, b: number, y0: number, y1: number, z0: number, z1: number, tint = WHITE, solid = true) => k.slab(P, s * a, s * b, y0, y1, z0, z1, { bevel: 0, tint, solid });
    // up from the bridge-wing deck to the office roof, across the back, up to the bridge, and up again to its roof
    plate(k, Math.min(s * 8.15, s * 10.4), Math.max(s * 8.15, s * 10.4), OFFICE, 44.9, 45.15); flight(k, s * 9.75, 1.2, 40, WING, 44.9, OFFICE, [1, -1]); flight(k, s * 7.4, 1.3, 45, OFFICE, 39.4, BRIDGE, [s]);
    stairs(k, s * 6.2, BRIDGE, 45.7, s > 0 ? "x-" : "x+", 1.2, ROOF - BRIDGE, { kind: "iron", rails: [s], run: 4.1 });
    for (const z of [45.1, 46.3]) e(10.25, 10.37, WING, OFFICE - 0.07, z - 0.06, z + 0.06); e(6.4, 6.52, OFFICE, 11.5, 46.24, 46.36); e(1.95, 2.07, BRIDGE, ROOF - 0.07, 46.24, 46.36);
    railing(k, s * 10.37, 44.95, s * 10.37, 46.37, OFFICE); railing(k, s * 10.37, 46.37, s * 1.7, 46.37, OFFICE); railing(k, s * 8.12, 36.5, s * 8.12, 44.9, OFFICE);
    railing(k, s * 6.63, 44.1, s * 6.63, 46.37, BRIDGE); railing(k, s * 6.63, 46.37, s * 1.7, 46.37, BRIDGE); railing(k, s * 2.07, 44.45, s * 2.07, 45.05, ROOF);
    // the wing: plate to crouch behind at the front and the end, open at the back
    e(6.65, SPAN, 11.5, BRIDGE, 36.6, 39.4); k.slab("deckPaint", s * 6.4, s * SPAN, BRIDGE - 0.01, BRIDGE + 0.002, 36.6, 39.4, show); e(SPAN - 0.08, SPAN, BRIDGE, BRIDGE + 1.1, 36.6, 39.4); e(6.4, SPAN, BRIDGE, BRIDGE + 1.1, 36.6, 36.68); e(6.4, SPAN, BRIDGE + 1.08, BRIDGE + 1.13, 36.55, 36.75, GREY, false);
    for (let x = 7.6; x < SPAN; x += 1.2) e(x, x + 0.02, BRIDGE, BRIDGE + 1.05, 36.68, 36.84, WHITE, false); e(6.4, SPAN, BRIDGE, BRIDGE + 0.12, 36.68, 36.69, SEA_GREEN, false);
    railing(k, s * 8.15, 39.36, s * (SPAN - 0.05), 39.36, BRIDGE); rod(k, [s * 8, 9.2, 38], [s * 14.2, 11.5, 38], 0.09, WHITE, P, 10);
    k.box(P, s * 11.6, BRIDGE, 38.3, 1.3, 1.05, 0.7, { tint: SEA_GREEN, bevel: 0.05 }); k.box("lampTeal", s * 11.6, BRIDGE + 1.05, 38.3, 0.7, 0.03, 0.3, { solid: false, bevel: 0.01 }); k.cyl(P, s * 13.9, BRIDGE, 38.7, 0.16, 0.12, 1.15, 12, { tint: BUFF }); k.dome(P, s * 13.9, BRIDGE + 1.15, 38.7, 0.2, 1, BUFF, false);
    post([s * 11.6, BRIDGE, 38.95], [s * 10.4, BRIDGE, 37.6], { marksman: true });
    k.lamp([s * 11.5, 11, 41], 0xffd3a0, 40, 12); k.box("lampWarm", s * 11.5, 11.44, 39, 0.9, 0.06, 0.14, { solid: false, bevel: 0.01 });
    flood(k, s * 7.4, 11.1, 37.2, Math.PI + s * -0.25, 230); flood(k, s * 14, 11.2, 37, Math.PI, 200, false); flood(k, s * 4.4, 8.4, 46.5, s * 0.3, 60);
  }
  wheelhouse(k, post);
}

function wheelhouse(k: Kit, post: AddPost) {
  const X = 6.4, F = 36.9, B = 44, top = 14, wins = [-5, -2.5, 0, 2.5, 5].map((at) => ({ at, w: 2.1, h: 1.4, sill: 0.75 }));
  k.wall(P, "x", F, -X, X, BRIDGE, top, 0.2, wins, { tint: WHITE }); k.wall(P, "x", B - 0.1, -X, X, BRIDGE, top, 0.2, [{ at: 0, w: 1.7, h: 2 }], { tint: WHITE });
  for (const s of [1, -1]) { k.wall(P, "z", s * (X - 0.1), F, B, BRIDGE, top, 0.2, [{ at: 38.1, w: 1.5, h: 2.1 }], { tint: WHITE }); k.slab("enamel", s * (X - 0.215), s * (X - 0.2), BRIDGE, BRIDGE + 1, 38.9, B - 0.2, { ...show, tint: SEA_GREEN }); }
  k.slab("enamel", -X + 0.2, X - 0.2, BRIDGE, BRIDGE + 0.012, F + 0.1, B - 0.2, { ...show, tint: 0x55656a }); k.slab("enamel", -X + 0.2, X - 0.2, top - 0.02, top, F + 0.1, B - 0.2, { ...show, tint: 0xc4d2da });
  k.wall("enamel", "x", F + 0.108, -X + 0.2, X - 0.2, BRIDGE, BRIDGE + 0.75, 0.016, [], { ...show, tint: SEA_GREEN }); k.wall("enamel", "x", F + 0.108, -X + 0.2, X - 0.2, BRIDGE + 0.75, top, 0.016, wins.map((g) => ({ ...g, sill: 0 })), { ...show, tint: 0xbccbd0 });
  // the front leans out at the top, as they do, to keep the rain off the glass
  for (let i = 0; i <= 5; i++) k.box(P, -6.25 + i * 2.5, BRIDGE + 0.72, 36.62, 0.12, 1.55, 0.12, { pitch: -0.3, solid: false, tint: WHITE });
  plate(k, -2.1, 2.1, ROOF, 44.4, 46.4);
  k.slab(P, -6.75, 6.75, top, ROOF, 35.7, 44.4, { bevel: 0.02, tint: WHITE }); k.slab("deckPaint", -6.6, 6.6, ROOF - 0.01, ROOF + 0.004, 35.85, 44.25, show);
  paint(k, { o: [textWidth("TIN PETREL", 0.56) / 2, 11.86, 36.8], u: [-1, 0, 0], v: [0, 1, 0], n: [0, 0, -1] }, { tint: HULL, shapes: letters("TIN PETREL", 0, 0, 0.56, 0.17) }, 0.01);
  // wheel, desks and a chair somebody is fond of
  k.box("enamel", 0, BRIDGE, 39.4, 1.3, 1.02, 0.6, { tint: SEA_GREEN, bevel: 0.03 }); k.cyl(P, 0, BRIDGE + 0.72, 39.7, 0.05, 0.05, 0.12, 10, { pitch: Math.PI / 2, solid: false, tint: GREY }); k.cyl(P, 0, BRIDGE + 0.72, 39.8, 0.25, 0.25, 0.04, 20, { pitch: Math.PI / 2, solid: false, tint: BUFF }); k.cyl(P, 0, BRIDGE + 0.72, 39.835, 0.19, 0.19, 0.012, 20, { pitch: Math.PI / 2, solid: false, tint: 0x23282b });
  for (const s of [1, -1]) { k.box("enamel", s * 3.4, BRIDGE, 39.4, 2.2, 1.05, 0.7, { tint: SEA_GREEN, bevel: 0.03 }); for (let i = 0; i < 6; i++) k.box(i % 3 ? "lampTeal" : "lampAmber", s * 3.4 - 0.85 + i * 0.34, BRIDGE + 1.05, 39.45, 0.2, 0.02, 0.22, { solid: false, bevel: 0 }); }
  k.box("woodLight", -4.6, BRIDGE, 43.1, 2.6, 0.95, 1, { tint: 0xc8ae8c }); k.prop("potted_plant_02", 5.6, BRIDGE, 43.3, 0); k.prop("rubber_duck_toy", -4, BRIDGE + 0.95, 43, 2.4); k.prop("korean_fire_extinguisher_01", 1.3, BRIDGE, 43.6, 0);
  for (const x of [-3.4, 3.4]) { k.box("lampWarm", x, top - 0.08, 41.4, 1.3, 0.05, 0.14, { solid: false, bevel: 0.01 }); k.lamp([x, top - 0.5, 41.4], 0xffd9a8, 16, 8); }
  for (const x of [-2.5, 2.5]) post([x * 0.55, BRIDGE, 40.2], [x, BRIDGE, 37.6], { marksman: true });
  // roof: the mast, the dome, and lockers to lie up behind
  k.cyl(P, 0, ROOF, 41, 0.3, 0.18, 6, 12, { tint: WHITE }); k.box(P, 0, 17.4, 41, 3.6, 0.14, 0.14, { solid: false, tint: WHITE }); k.box(P, 0, 18.6, 40.8, 2.6, 0.2, 0.26, { yaw: 0.5, solid: false, tint: WHITE }); for (const [x, y] of [[-1.7, 17.6], [1.7, 17.6], [0, 20.4]] as const) k.box(x < 0 ? "lampAmber" : "lampCool", x, y, 41, 0.14, 0.2, 0.14, { solid: false });
  k.cyl(P, 3.8, ROOF, 42, 0.5, 0.5, 0.5, 16, { tint: GREY }); k.dome(P, 3.8, ROOF + 0.5, 42, 0.8, 1, WHITE); for (const x of [-3, -2.2]) k.cyl(P, x, ROOF, 43.6, 0.03, 0.01, 5, 6, { solid: false, tint: GREY });
  for (const s of [1, -1]) {
    k.box(P, s * 3.7, ROOF, 38.2, 2, 1.05, 0.75, { tint: s > 0 ? 0xb8452a : WHITE, bevel: 0.04 }); k.box(P, s * 3.7, ROOF + 0.98, 38.2, 2.1, 0.08, 0.85, { solid: false, tint: shade(WHITE, 0.8), bevel: 0.02 }); railing(k, s * 1.7, 35.76, s * 6.7, 35.76, ROOF); railing(k, s * 6.7, 35.76, s * 6.7, 44.35, ROOF); railing(k, s * 2.07, 44.35, s * 6.7, 44.35, ROOF);
    post([s * 3.7, ROOF, 38.95], [s * 2.1, ROOF, 37.6], { marksman: true });
  }
  k.box(P, -3.8, ROOF, 42, 1.5, 1.1, 0.8, { tint: SEA_GREEN, bevel: 0.04 }); takeoff(k, [-1.3, 35.78], [1.3, 35.78], ROOF);
}

/** The crane's cab, and its boom stowed aft: a plank of a walk over the middle of the ship, pointing at the bridge. */
export function boom(k: Kit) {
  k.slab(P, -1.5, 1.5, 11.2, 13.4, -1.5, 1.9, { tint: WHITE, bevel: 0.05 }); k.slab("lampWarm", -1.2, 1.2, 12.1, 13, 1.9, 1.92, { ...show, tint: 0x2c2620 }); paint(k, { o: [1.505, 11.4, 1.2], u: [0, 0, -1], v: [0, 1, 0], n: [1, 0, 0] }, { tint: 0x2a3338, shapes: letters("SWL 40T", 0, 0.9, 0.42, 0.16) });
  k.box(P, 0, 13.4, -0.4, 1.5, 1.05, 0.7, { tint: BUFF, bevel: 0.05 });
  for (const x of [-0.8, 0.8]) k.slab(P, x - 0.16, x + 0.16, 12.2, 12.9, 1.9, BOOM_END, { bevel: 0.01, tint: BUFF }); for (let z = 4; z < BOOM_END; z += 2.6) { k.slab(P, -0.8, 0.8, 12.45, 12.65, z, z + 0.14, { solid: false, tint: BUFF }); if (z < BOOM_END - 3) rod(k, [-0.7, 12.55, z], [0.7, 12.55, z + 2.6], 0.05, BUFF); }
  k.slab("chequer", -0.96, 0.96, 12.88, BOOM, 1.9, BOOM_END, { bevel: 0.01 }); for (let z = 2.6; z < BOOM_END - 1; z += 1.1) for (const s of [1, -1]) k.slab("limewash", s * 0.9, s * 0.96, BOOM, BOOM + 0.004, z, z + 0.6, { ...show, tint: 0xe8b43c });
  for (const s of [1, -1]) { rod(k, [s * 0.5, 13.4, -0.8], [s * 0.6, 15.7, -0.9], 0.08, BUFF); rod(k, [s * 0.6, 15.6, -0.9], [s * 1.02, 12.9, BOOM_END - 0.4], 0.025, 0x23282b); }
  // the crutch it rests in, stood on the centre stack
  for (const s of [1, -1]) k.slab(P, s * 0.98, s * 1.14, FOCSLE, 12.6, 30.1, 30.26, { bevel: 0, tint: GREY }); k.slab(P, -1.14, 1.14, 12.02, 12.2, 30.08, 30.28, { bevel: 0, tint: GREY }); rod(k, [-1.06, 8.2, 30.18], [1.06, 12, 30.18], 0.04, GREY); rod(k, [1.06, 8.2, 30.18], [-1.06, 12, 30.18], 0.04, GREY);
  k.box("lampAmber", 0, BOOM - 0.3, BOOM_END + 0.02, 0.5, 0.12, 0.05, { solid: false, bevel: 0 });
}

/** Stack and casing: a step off the back of the bridge. */
export function funnel(k: Kit) {
  k.slab(P, -1.9, 1.9, 9.4, 12.6, 48.8, 51, { tint: HULL, bevel: 0.04 }); k.slab(P, -1.93, 1.93, 10.7, 11.9, 48.77, 51.03, { solid: false, tint: 0xc3c4b8, bevel: 0.03 }); for (const x of [-1, 0, 1]) k.cyl(P, x, 12.6, 50.3, 0.26, 0.26, 1.15, 12, { tint: 0x22272a });
}

/** A lookout half way up the foremast, for whoever has the bow to look back at whoever has the bridge. */
export function lookout(k: Kit, post: AddPost) {
  plate(k, -2.1, 2.1, LOOKOUT, -50.6, -46.9); flight(k, 0, 1.3, -41, FOCSLE, -46.9, LOOKOUT, [1, -1]);
  for (const s of [1, -1]) {
    for (const z of [-50.45, -47.05]) k.slab(P, s * 1.94, s * 2.08, FOCSLE, LOOKOUT - 0.07, z - 0.07, z + 0.07, { bevel: 0, tint: BUFF });
    k.slab(P, s * 0.75, s * 2.1, LOOKOUT, LOOKOUT + 1.1, -46.98, -46.9, { bevel: 0, tint: WHITE }); k.slab(P, s * 0.75, s * 2.1, LOOKOUT + 1.08, LOOKOUT + 1.13, -47.02, -46.84, { solid: false, bevel: 0, tint: GREY }); railing(k, s * 2.07, -46.95, s * 2.07, -50.57, LOOKOUT);
    post([s * 1.45, LOOKOUT, -47.45], [s * 1.5, LOOKOUT, -47.9], { marksman: true, crouch: true });
  }
  railing(k, -2.07, -50.57, 2.07, -50.57, LOOKOUT);
}
