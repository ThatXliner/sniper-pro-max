import type { Kit } from "../../kit";
import { building, gableRoof, STYLES, type Style } from "../../parts/buildings";
import { around, beam, paint, pole, solid, type Dir, type Face, type Gap, type Rect, type V3 } from "../../parts/forms";
import { weather, weatherHouse } from "../../parts/wear";
import { broadleaf } from "../../parts/green";
import { signboard, tubeLight } from "../../parts/inside";
import { tank } from "../../parts/steel";
import { car, van } from "./parked";
import { seen, pare } from "../../parts/hand";
import { bridge, landing, rail, ramp, stairs, takeoff, wallLamp } from "../../parts/ways";
import { crates, fence, level } from "../../parts/yard";
import { rod } from "../../steelwork";
import { bay, church, dressing, falseFront, fireEscape, halfBuilt, rotunda } from "./fronts";
import { BANK, bankRooms, churchRoom, OFFICE, officeRooms, SHED, shedRoom } from "./halls";
import { hotelRooms, walkupRooms } from "./lodgings";
import { ALL, balloons, KERB as G, name, panes, plan, tower, rope } from "./kit";
import { boards, both, drain, picnic, pool, roofed } from "./roofs";
import { without } from "./layers";

const flat = { solid: false, bevel: 0 } as const;
/** The two blocks between the cross street and the back street. */
export function south(k: Kit) { hotel(k); offices(k); carpark(k); tall(k); walkup(k); yards(k); bridges(k); }

const HOTEL: Style = { ...STYLES.tenement, inner: paint("paint", 0xf4ecdc), floor: paint("parquet", 0xdcd6d0), window: { kind: "modern", w: 1.5, h: 1.7, sill: 0.85, every: 3.4 }, chimney: undefined, crown: undefined };
function hotel(k: Kit) {
  const st: Style = { ...HOTEL, wall: plan.by(paint("oldBrick"), paint("tanBrick")), trim: paint("limewash", 0xe8dccb) }, b = roofed(k, () => building(k, { x0: -32, x1: -14, z0: 56, z1: 74, y: G, floors: 4, style: st, blank: ALL,
    doors: [["x+", 61, 0, { w: 2.4 }], ["z-", -20], ["x-", 64], ["z-", -24, 2, { w: 2, h: 2.5 }], ["x+", 65, 3, { w: 2, h: 2.5 }], ["x-", 62, 3, { w: 2, h: 2.5 }]], windows: [["x+", 71, 1], ["z-", -17.4, 1], ["x+", 59.6, 2], ["z-", -28.6, 3], ["x+", 71, 3]],
    stairs: [{ side: "x-", from: 72.8, toward: "-", w: 1.8 }], walls: [["z", -22.6, [60, 70]], ["x", 66.4, [-27, -18], 1], ["x", 66.4, [-27, -18], 2], ["z", -21, [59.4, 70], 3]], dress: [null, null, null, null], gaps: [["z+", -22, 5]] }), (b) => b.y.at(-1)!, { say: "NOT A POOL", at: [-22, 71.4, 0.8], things: both(pool(-22.6, 67.2, 6, 3.6), boards(-16.6, 61.6, 4)) });
  const glass = { storey: 3.3, w: 1.4, h: 1.7, sill: 0.85, every: 2.9, trim: st.trim, y: G }; const shut = panes(k, { ...glass, x0: -32, x1: -14, z0: 56, z1: 74, floors: 4, sides: ["x-", "x+", "z-"], keep: [["x+", 61, 0, 3], ["z-", -20, 0, 2], ["x-", 64, 0, 2], ["z-", -24, 2, 2.6], ["x+", 65, 3, 3.6], ["x-", 62, 3, 2.6], ["x+", 71, 1, 1.8], ["z-", -17.4, 1, 1.8], ["x+", 59.6, 2, 1.8], ["z-", -28.6, 3, 1.8], ["x+", 71, 3, 1.8]] });
  for (const w of b.windows) plan.guard(w); plan.guard(b.doors[0]!.slice(0, 1)); const y = b.y.at(-1)!; takeoff(k, [-24.2, 73.9], [-19.8, 73.9], y);
  fireEscape({ k, side: "x+", at: -14 }, 71.2, [G + 3.3, G + 6.6, G + 9.9]); fireEscape({ k, side: "x-", at: -32 }, 68, [G + 3.3, G + 6.6, G + 9.9]); fireEscape({ k, side: "z-", at: 56 }, -28.6, [G + 9.9]);
  for (const z of [59, 72.8]) wallLamp({ k, side: "x-", at: -32 }, z, G + 2.9, 40); wallLamp({ k, side: "x-", at: 54 }, 88, G + 2.9, 30); wallLamp({ k, side: "x-", at: 54 }, 70, G + 3.4, 40);
  const iron = (side: Dir, at: number, w = 3.6): Gap & { side: Dir } => ({ side, at, w, lo: G + 2, hi: y }); weatherHouse(b, { sides: ["x+", "z-"], keep: [...shut, iron("x+", 71.2), iron("z-", -28.6), { side: "x+", at: 62.6, w: 7, lo: G, hi: G + 3.4 }, { side: "x+", at: 65, w: 5, lo: G + 9, hi: y }, { side: "z-", at: -24, w: 3.4, lo: G + 6, hi: G + 9.6 }], clutter: 0.1, tags: 0.15, pipes: 0.4 }); weatherHouse(b, { sides: ["x-"], keep: [...shut, iron("x-", 68), { side: "x-", at: 62, w: 3.4, lo: G + 9, hi: y }], clutter: 0.4, tags: 1, pipes: 1, cracks: 0.9 });
  dressing(k, { x0: -32, x1: -14, z0: 56, z1: 74 }, y, st.trim); hotelRooms(k);
  // the sign on the roof, with its back to the hotel
  const f: Face = { k, side: "z-", at: 57.6 }; for (const x of [-30, -26, -22, -18]) { k.box("enamel", x, y, 57.8, 0.14, 4.4, 0.14, { tint: 0x3a3430 }); beam(k, paint("enamel", 0x3a3430), [x, y + 3.6, 57.9], [x, y, 59.8], 0.08); } for (const h of [2.2, 4.3]) k.box("enamel", -24, y + h, 57.75, 14, 0.12, 0.12, { solid: false, bevel: 0, tint: 0x3a3430 }); name(f, plan.by("HOTEL", "ROOMS"), -24, y + 2.4, 1.8, 0xf0483a, 0.02);
  k.box("panel", -17, y, 69, 1.8, 1.2, 2.6, { tint: 0xd0d4d0 }); tank(k, -18.4, y, 61.6, { r: 1.5, high: 2.2, legs: 1.7 }); falseFront({ k, side: "x+", at: -14 }, 63.6, 73.4, y, "gable", st.wall, st.trim, 2.6); k.slab("limewash", -14.6, -12.6, G + 2.95, G + 3.2, 59, 63, { tint: 0xe8dccb }); k.slab("paint", -12.62, -12.56, G + 2.9, G + 3.3, 59, 63, { ...flat, tint: 0xc83a2e });
}
function offices(k: Kit) {
  const w = plan.by([paint("limewash", 0xf0e4d0), paint("tanBrick", 0xf8e8dc), paint("oldBrick", 0xf0dcd4)], [paint("concrete", 0xe8e8e4), paint("limewash", 0xc8d8dc), paint("tanBrick")]);
  tower(k, { x0: -32, x1: -10.6, z0: 76.8, z1: 98, high: 9.22, skin: "bands", wall: w[0]!, blind: ["z-"], plain: [], gaps: [["z-", -22, 5]], y0: 4.2, up: { say: plan.by("NO LANDING", "BACK AT NINE"), at: [-21.4, 88, 1.4], things: both(picnic(-14.6, 80.6, -0.3, 0x3a6a88), boards(-29.6, 82, 5)) } }); takeoff(k, [-24.2, 76.9], [-19.8, 76.9], 13.42); church(k);
  // it hangs out over the pavement, so you run along under it or on top of it
  tower(k, { x0: -32, x1: -14.4, z0: 76.8, z1: 98, high: 4.2, skin: "bands", wall: w[0]!, shops: ["x+"], blind: ["z-"], roof: false, hollow: OFFICE }); officeRooms(k); churchRoom(k); for (let z = 78.2; z < 98; z += 4.6) k.cyl("limewash", -10.9, G, z, 0.3, 0.26, 4, 12, { tint: 0xe8e0d0 }); for (const z of [80.5, 85, 89.6, 94.2]) { k.box("enamel", -12.4, 3.9, z, 0.5, 0.08, 0.5, { ...flat, tint: 0x3a4044 }); k.box("lampWarm", -12.4, 3.88, z, 0.4, 0.03, 0.4, flat); k.lamp([-12.4, 3, z], 0xffd8a8, 16, 7); }
  tower(k, { x0: -56, x1: -38, z0: 56, z1: 78, high: 10.02, skin: "loft", wall: w[1]!, shops: ["z-"], gaps: [["x+", 62, 2.4]], plain: [["z+", -56, -38]], mural: plan.side > 0 ? { id: "chicken", y: 5.6, wide: 8.6 } : undefined, wear: { clutter: 0 }, hollow: SHED, up: { say: plan.by("FREE PIES", "NO PIES"), at: [-48.6, 67.4, 1.3], things: both(picnic(-50.4, 61.4, 0.2, 0xe0a030), boards(-39.6, 67, 4.4)) } }); shedRoom(k); falseFront({ k, side: "z-", at: 56 }, -52, -42, 10.02, "round", w[1]!, paint("limewash", 0xf0e8d8), 3); tank(k, -43, 10.02, 72, { r: 1.7, high: 2.6, legs: 2.4 }); fireEscape({ k, side: "x+", at: -38 }, 70, [4.6, 7.3], 0x5a3a30);
  // the tall one, set back so there's a ledge all round it
  tower(k, { x0: -79, x1: -60, z0: 56, z1: 84, high: 12.8, skin: "arch", wall: w[0]!, shops: ["z-", "x-"], plant: false, gaps: [["x+", 60, 2]], glass: plan.by(0xb0a898, 0x90b8c8), roof: true, hollow: BANK, up: { say: "MONEY BELOW", at: [-69.5, 63.4, 1.2], things: both(picnic(-64, 58.8, 1.4, 0x7a3a6a), (s) => drain(s, -76.6, 81.6)) } }); bankRooms(k); rotunda(k, -69.5, 12.8, 74.6, 6.2); halfBuilt(k, -79, -60, 90, 112.4);
  const h = stairs(k, -50.9, 10.02, 60, "x-", 1.7, 2.78, { kind: "iron", rails: [1, -1] }); landing(k, -60, h[0], 12.8, 59.1, 60.9, { rails: ["z0", "z1"] });
}

// ---------------------------------------------------------------- the car park
const CP = { x0: 14, x1: 46, z0: 56, z1: 94 }, RISE = 3.2, LEVELS = 4, FOOT = 82, HEAD = 68, LANE = [[37.7, 41.6], [41.8, 45.7]] as const, WELL = [[15, 16.65], [16.75, 18.4]] as const, S0 = 86, S1 = 90.54;
export const deck = (i: number) => G + RISE * i;
function carpark(k: Kit) {
  const conc = paint("limewash", plan.by(0xe8dccc, 0xd0d8dc)), pop = plan.by(0xe8a030, 0x38a0a8), { x0, x1, z0, z1 } = CP;
  for (let i = 0; i <= LEVELS; i++) {
    const y = deck(i), odd = i % 2, below = i - 1, holes: Rect[] = i ? [[...LANE[below % 2]!, HEAD, FOOT] as Rect, [...WELL[below % 2]!, S0, S1] as Rect] : [];
    const finish = i ? 0 : 0.01;
    for (const [a, b, c, d] of around([x0, x1, z0, z1], holes)) { k.slab("concrete", a, b, y - 0.28, y, c, d, { bevel: 0, tint: 0xe0dcd4, draw: i ? undefined : { max: [0, finish, 0] } }); if (i) k.slab("limewash", a, b, y - 0.3, y - 0.28, c, d, { ...flat, tint: 0xf0ece4 }); }
    // bays painted on the floor, and the number of the floor on a post
    without(k, () => {
      for (const s of [0, 1]) for (let x = 20.6; x < 36; x += 2.6) k.slab("limewash", x - 0.05, x + 0.05, y, y + 0.01, s ? 84 : 58, s ? 89 : 63, { ...flat, tint: 0xf4f0e4, draw: i ? undefined : { max: [0, finish, 0] } });
      if (i) for (const x of [21.9, 29.7]) for (let z = 68; z < 82; z += 2.6) if (i < LEVELS || z < 76) k.slab("limewash", x - 2.4, x + 2.4, y, y + 0.01, z - 0.05, z + 0.05, { ...flat, tint: 0xf4f0e4 });
    }, () => (_, ...p) => p.some((v) => v[1] < y + 0.01 + finish - 1e-4), ["limewash"]);
    const lip = (axis: "x" | "z", at: number, a: number, b: number, gaps: readonly (readonly [number, number])[]) => {
      const across = axis === "x", near = across ? at < (z0 + z1) / 2 : at < (x0 + x1) / 2, edge = 0.035;
      let from = a;
      for (const [g, w] of [...gaps, [b + 9, 18] as const]) {
        const to = Math.min(b, g - w / 2);
        if (to - from > 0.1) {
          // The lips stand proud of the slab edges and meet at the inside of the returns.
          const lo = from === a, hi = to === b;
          const draw = across
            ? { min: [lo ? 0.26 : 0, 0, near ? -edge : 0] as V3, max: [hi ? -0.26 : 0, 0, near ? 0 : edge] as V3 }
            : { min: [near ? -edge : 0, 0, lo ? -edge : 0] as V3, max: [near ? 0 : edge, 0, hi ? edge : 0] as V3 };
          if (across) k.slab(conc.surf, from, to, y - 0.5, y + 0.95, at - 0.13, at + 0.13, { bevel: 0, tint: conc.tint, draw });
          else k.slab(conc.surf, at - 0.13, at + 0.13, y - 0.5, y + 0.95, from, to, { bevel: 0, tint: conc.tint, draw });
        }
        from = g + w / 2;
      }
    };
    lip("z", x0 + 0.13, z0, z1, i === 0 ? [[80, 3]] : i === 3 ? [[65, 2.6]] : []); lip("z", x1 - 0.13, z0, z1, i === 0 ? [[84, 6]] : i === 4 ? [[65, 2.6]] : []); lip("x", z0 + 0.13, x0, x1, i === 0 ? [[26, 6]] : i === 2 ? [[26, 2.4]] : []); lip("x", z1 - 0.13, x0, x1, i === 0 ? [[24, 3]] : []);
    if (i === LEVELS) break;
    for (const x of [14.5, 22, 30, 37.2, 45.6]) for (const z of [56.5, 65, 75, 85, 93.5]) { if (i === 3 && x === 14.5 && z === 65) continue; if (i === 0 && x === 14.5 && z === 85) continue; k.box(conc.surf, x, y, z, 0.5, RISE - 0.28, 0.5, { bevel: 0, tint: conc.tint }); if (x > 15 && x < 40 && z > 60 && z < 90) k.box("paint", x, y + 0.9, z, 0.53, 0.5, 0.53, { ...flat, tint: pop }); }
    // fins over some of the bays, so there are few places to be seen from
    const fins = (axis: "x" | "z", at: number, a: number, b: number) => { k.slab("profile", axis === "x" ? a : at - 0.03, axis === "x" ? b : at + 0.03, y + 0.95, y + RISE - 0.3, axis === "x" ? at - 0.03 : a, axis === "x" ? at + 0.03 : b, { bevel: 0, tint: pop }); /* their tops are up under the next deck */ pare(k, () => { for (let u = a; u < b; u += 1.6) k.box("enamel", axis === "x" ? u : at, y + 0.9, axis === "x" ? at : u, axis === "x" ? 0.1 : 0.4, RISE - 1.2, axis === "x" ? 0.4 : 0.1, { ...flat, tint: conc.tint, draw: axis === "x" ? { min: [0.014, 0, 0], max: [-0.014, 0, 0] } : { min: [0, 0, 0.014], max: [0, 0, -0.014] } }); }, (_x, up) => up > 0.96); };
    fins("z", x0 + 0.13, i === 3 ? 66.6 : 65.2, 74.8); fins("z", x0 + 0.13, 85.2, 93.4); fins("x", z0 + 0.13, 14.6, 21.8); fins("x", z0 + 0.13, 30.2, 45.4); if (i) { fins("z", x1 - 0.13, 56.6, 74.8); fins("x", z1 - 0.13, 22.2, 45.4); }
    // up to the next: ramp for cars, stair for feet
    const [a, b] = LANE[odd]!, mid = (a + b) / 2; ramp(k, [mid, y, odd ? HEAD : FOOT], [mid, y + RISE, odd ? FOOT : HEAD], b - a, { m: paint("concrete", 0xd8d0c4), rails: false, thick: 0.24 }); const [c, d] = WELL[odd]!; stairs(k, (c + d) / 2, y, odd ? S1 : S0, odd ? "z-" : "z+", d - c - 0.05, RISE, { rails: [odd ? -1 : 1, odd ? 1 : -1], kind: "iron", run: S1 - S0 });
    for (const [x, z] of [[26, 62], [27, 80], [40, 62], [38, 88]] as const) tubeLight(k, x, y + RISE - 0.3, z, 1.6, "x", 0xffeccc, 26);
  }
  // rails round the holes
  for (let i = 1; i <= LEVELS; i++) { const y = deck(i), [a, b] = LANE[(i - 1) % 2]!, low = i % 2 ? FOOT : HEAD, o = 0.06; k.slab("limewash", a, b, y, y + 0.95, low - 0.1, low + 0.1, { bevel: 0, tint: conc.tint }); rail(k, [a - (a > 40 ? 0.1 : -o), y, HEAD], [a - (a > 40 ? 0.1 : -o), y, FOOT], "iron", pop); if (a < 40) rail(k, [b + 0.1, y, HEAD], [b + 0.1, y, FOOT], "iron", pop); const [c, d] = WELL[(i - 1) % 2]!, foot = i % 2 ? S0 : S1; rail(k, [c, y, foot], [d, y, foot], "iron", pop); rail(k, [i % 2 ? c : d, y, S0], [i % 2 ? c : d, y, S1], "iron", pop); if (i === LEVELS) rail(k, [i % 2 ? d : c, y, S0], [i % 2 ? d : c, y, S1], "iron", pop); }
  // who's still parked
  const P: [number, number, number, number, "hatch" | "saloon" | "estate" | "pickup"][] = [[21.9, 0, 60.4, 0, "saloon"], [27.1, 4, 60.4, 0, "saloon"]]; for (const [x, i, z, yaw, kind] of P) car(k, [x, deck(i), z], yaw, { kind }); van(k, [21.9, deck(4), 73.2], 1.57, { tint: plan.by(0xe8b83c, 0x3a7a8a) });
  for (const [x, i, z, yaw] of [[24.5, 1, 60.4, 0], [32.3, 2, 86.4, 0], [21.9, 3, 70.6, 1.57], [32.3, 0, 86.4, 0.03], [32.3, 4, 86.4, 3.14]] as const) k.prop("covered_car", x, deck(i), z, yaw);
  // on the roof: lamps, a sofa somebody carried up, and the best seat in town
  const y = deck(4); for (const z of [66, 80]) { pole(k, paint("enamel", 0x5a6064), [33.6, y, z], [33.6, y + 5, z], 0.07, true); k.box("enamel", 33.6, y + 5, z, 1.8, 0.1, 0.3, { solid: false, tint: 0x5a6064 }); } k.prop("sofa_02", 17.6, y, 58, 0.3); k.prop("plastic_crate_02", 18.4, y, 59.6, 0.4); k.prop("boombox", 18.4, y + 0.3, 59.6, 2.6); balloons(k, [15, y + 0.9, 61], 5); for (const x of [34, 35.4]) k.prop("concrete_road_barrier", x, y, 64.4 + x * 0.02, 1.57);
  // its two short walls on the street, which somebody has found
  for (const [side, at, a, b] of [["x-", x0, 85.4, 93.4], ["x-", x0, 66, 74.6], ["x+", x1, 57, 74.6]] as const) weather({ k, side, at }, { from: a, to: b, y0: G + 3.2 - 0.5, y1: G + 3.2 + 0.95, wall: conc, above: 0, tags: 1, clutter: 0, pipes: 0, brick: 0, coat: 0, cracks: 0.6, streaks: 0.7, grime: 0.3 });
  // PARK, up the corner
  k.box("paint", 13.3, 5, 57.2, 0.5, 7.4, 1.7, { solid: false, tint: pop, bevel: 0.03 }); [..."PARK"].forEach((c, i) => { for (const [side, at] of [["z-", 56.35], ["z+", 58.05]] as const) name({ k, side, at }, c, 13.3, 10.7 - i * 1.7, 1.2, 0xf8f0dc, 0.01); name({ k, side: "x-", at: 13.05 }, c, 57.2, 10.7 - i * 1.7, 1.2, 0xf8f0dc, 0.01); }); for (const h of [5.6, 11.6]) k.box("enamel", 13.8, h, 57.2, 0.6, 0.12, 0.12, { solid: false, tint: 0x3a3f44 });
}

// ---------------------------------------------------------------- the tall tower and what's beside it
function tall(k: Kit) {
  const w = plan.by(paint("tanBrick", 0xfff0e0), paint("limewash", 0xd8e4e8)), trim = plan.by(paint("limewash", 0xf0dcc0), paint("concrete", 0xe0e4e4)), T = deck(4); tower(k, { x0: 54, x1: 79, z0: 56, z1: 82, high: T, skin: "piers", wall: w, trim, shops: ["z-", "x+"], gaps: [["x-", 65, 3], ["z+", 56.2, 3.2]], glass: plan.by(0xb8a890, 0x80a8c0) }); takeoff(k, [54.8, 81.9], [57.6, 81.9], T);
  tower(k, { x0: 59, x1: 77, z0: 63, z1: 80, y0: T, high: 7.4, skin: "piers", wall: w, trim, glass: plan.by(0xb8a890, 0x80a8c0), plant: false }); tower(k, { x0: 61.6, x1: 74.4, z0: 65.4, z1: 77.6, y0: T + 7.4, high: 5.6, skin: "arch", wall: w, trim, plant: false }); const y = T + 13;
  // the crown: a copper steeple on one, a radio mast on the other
  if (plan.side > 0) { const q = (x: number, z: number, h: number): V3 => [x, y + h, z], a = q(64.5, 68, 2.4), b = q(71.5, 68, 2.4), c = q(71.5, 75, 2.4), d = q(64.5, 75, 2.4), top = q(68, 71.5, 9.6), m = paint("zinc", 0x7fc0a8); k.box("limewash", 68, y, 71.5, 7, 2.4, 7, { tint: 0xf0dcc0 }); solid(k, m, [[a, b, top], [b, c, top], [c, d, top], [d, a, top], [a, b, c, d]]); rod(k, top, [68, y + 12.4, 71.5], 0.06, 0xe8c050); for (const e of [-1, 1]) { k.cyl("paint", 68, y + 1.25, 71.5 + e * 3.52, 0.95, 0.95, 0.05, 24, { pitch: Math.PI / 2, solid: false, tint: 0xfaf4e4 }); } }
  else { k.box("panel", 68, y, 71.5, 7, 2.4, 7, { tint: 0xd8dcd8 }); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) beam(k, paint("enamel", 0xe0503a), [68 + a * 1.6, y + 2.4, 71.5 + b * 1.6], [68, y + 9.6, 71.5], 0.14, 0.14); for (const h of [4, 5.8, 7.4]) k.box("enamel", 68, y + h, 71.5, (9.6 - h) * 0.44, 0.09, (9.6 - h) * 0.44, { solid: false, tint: 0xf4ece0 }); rod(k, [68, y + 9.4, 71.5], [68, y + 12.4, 71.5], 0.06, 0xf4ece0); k.cyl("paint", 69.4, y + 6, 70.6, 0.9, 0.3, 0.3, 16, { pitch: 1.4, yaw: 0.6, solid: false, tint: 0xf4f0e8 }); }
  // terrace cafe on the ledge
  for (const [x, z] of [[62, 59], [70, 59.4], [75.4, 58.6]] as const) k.prop("outdoor_table_chair_set_01", x, T, z, x); for (const x of [66, 73]) { k.box("concrete", x, T, 60.6, 2.2, 0.7, 0.8, { tint: 0xd8d0c4 }); k.prop("wild_rooibos_bush", x - 0.5, T + 0.66, 60.6, x, 0.8); k.prop("wild_rooibos_bush", x + 0.5, T + 0.66, 60.6, x + 1, 0.8); }
}
function walkup(k: Kit) {
  const st: Style = { ...HOTEL, inner: paint("paint", 0xdce8e0), wall: plan.by(paint("oldBrick", 0xf8e4d8), paint("rosePlaster")), window: { ...HOTEL.window, every: 4 } }, b = roofed(k, () => building(k, { x0: 54, x1: 72, z0: 86, z1: 99, y: G, floors: 3, style: st, blank: ALL, doors: [["x-", 90, 0, { w: 1.8 }], ["z+", 63, 0, { w: 1.8 }]], windows: [["x-", 95, 1], ["z-", 58, 1], ["z-", 66, 2], ["x-", 90, 2]], stairs: [{ side: "x+", from: 97.8, toward: "-", w: 1.8 }], walls: [["z", 62, [92]]], dress: [null, null, null], gaps: [["z-", 56.2, 3.4]] }), (b) => b.y.at(-1)!, { say: "TOO HOT", at: [61, 90, 1], things: picnic(60.6, 94.6, 0.2, 0x3a7a4a) });
  const shut = panes(k, { storey: 3.3, w: 1.4, h: 1.7, sill: 0.85, every: 2.9, trim: st.trim, y: G, x0: 54, x1: 72, z0: 86, z1: 99, floors: 3, sides: ["x-", "z-", "z+"], keep: [["x-", 90, 0, 2], ["z+", 63, 0, 2], ["x-", 95, 1, 1.8], ["z-", 58, 1, 1.8], ["z-", 66, 2, 1.8], ["x-", 90, 2, 1.8]] });
  weatherHouse(b, { sides: ["x-", "z+"], keep: [...shut, { side: "x-", at: 94.4, w: 3.6, lo: G + 1, hi: G + 9.9 }], clutter: 0.3, tags: 0.7, bars: 0.15 }); weatherHouse(b, { sides: ["z-"], keep: shut, clutter: 0, tags: 0.9, pipes: 0.6 });
  fireEscape({ k, side: "x-", at: 54 }, 94.4, [G + 3.3, G + 6.6]); falseFront({ k, side: "z+", at: 99 }, 57, 69, G + 9.9, "steps", st.wall, st.trim, 2.6);
  dressing(k, { x0: 54, x1: 72, z0: 86, z1: 99 }, G + 9.9, st.trim); walkupRooms(k);
  // the corner shop, with a proper roof
  tower(k, { x0: 72, x1: 79, z0: 86, z1: 99, high: 6.6, skin: "brick", wall: paint("ochre", 0xf4e4d0), shops: ["x+"], blind: ["x-"], roof: false }); gableRoof(k, { x0: 72, x1: 79, z0: 86, z1: 99, y: 6.34, m: plan.by(paint("terracotta"), paint("slate")), wall: paint("ochre", 0xf4e4d0), pitch: 0.62, over: 0.3, ridge: "z", trim: paint("limewash", 0xf0e8d8) });
  // three shops in a row that never agreed on anything
  const lime = paint("limewash", 0xf4ecdc), one = plan.by(paint("tanBrick"), paint("oldBrick", 0xf4e4dc)), two = plan.by(paint("rosePlaster"), paint("blue", 0xe8f0f4)), three = plan.by(paint("oldBrick", 0xf8e8e0), paint("limewash", 0xf0dcc8));
  tower(k, { x0: 14, x1: 25, z0: 99, z1: 112.4, high: 8.4, skin: "arch", wall: one, shops: ["z+", "x-"], blind: ["x+"], plant: false }); falseFront({ k, side: "z+", at: 112.4 }, 15.4, 23.6, 8.4, "steps", one, lime, 3); bay({ k, side: "x-", at: 14 }, 102.4, 4.5, 1, 3.2, one, lime);
  tower(k, { x0: 25, x1: 35, z0: 99, z1: 112.4, high: 6.2, skin: "brick", wall: two, shops: ["z+"], blind: ["x-", "x+"], roof: false }); gableRoof(k, { x0: 25.2, x1: 34.8, z0: 99, z1: 112.4, y: 5.94, m: paint("corrugated", plan.by(0xc87860, 0x88a8a8)), wall: two, pitch: 0.55, over: 0.1, ridge: "z", trim: lime });
  tower(k, { x0: 35, x1: 46, z0: 99, z1: 112.4, high: 10, skin: "loft", wall: three, shops: ["z+", "x+"], blind: ["x-"], plant: false }); tank(k, 40.4, 10, 105.4, { r: 1.9, high: 2.8, legs: 2.6 }); for (const x of [38.2, 42.8]) bay({ k, side: "z+", at: 112.4 }, x, 4.5, 1, 4, three, lime, 2.6);
}
function yards(k: Kit) {
  const L = level(G); // a ball court, a garden, the service lane
  k.slab("tarmac", -57, -39, G, G + 0.02, 81, 97, { ...flat, tint: plan.by(0xc89078, 0x88a8a0) }); const line = (a: number, b: number, c: number, d: number) => k.slab("limewash", a, b, G + 0.02, G + 0.03, c, d, { ...flat, tint: 0xf4f0e4 }); for (const x of [-56.6, -39.5]) line(x, x + 0.1, 81.4, 96.6); for (const z of [81.4, 88.95, 96.5]) line(-56.6, -39.4, z, z + 0.1); for (const [z, s] of [[82, 1], [96, -1]] as const) { k.box("enamel", -48, G, z, 0.16, 3.6, 0.16, { tint: 0x4a5054 }); seen(k, (g) => { for (const u of [3.15, 3.45]) g.box("enamel", -48, G + u, z + s * 0.27, 0.08, 0.08, 0.42, { ...flat, tint: 0x4a5054 }); }); k.box("paint", -48, G + 2.9, z + s * 0.5, 1.8, 1.1, 0.06, { tint: 0xf4f0e4 }); k.cyl("enamel", -48, G + 3, z + s * 0.85, 0.24, 0.24, 0.03, 14, { solid: false, caps: false, tint: 0xe0503a }); for (const e of [-3, 3]) line(-48 + e - 0.05, -48 + e + 0.05, s > 0 ? 81.4 : 92, s > 0 ? 86 : 96.6); }
  fence(k, L, [[-57.6, 80.6], [-50.6, 80.6]], { kind: "wire", h: 2.4 }); fence(k, L, [[-45, 80.6], [-38.4, 80.6]], { kind: "wire", h: 2.4 }); k.prop("football", -45, G + 0.02, 90, 0); for (const z of [84, 92]) k.prop("painted_wooden_bench", -57, G, z, 1.57);
  for (const [x, z, h] of [[-54, 104, 7], [-41, 107, 8], [-36, 102.6, 6.5], [76, 106, 7.6], [58, 108, 7]] as const) { k.box("soil", x, G - 0.01, z, 2.4, 0.05, 2.4, flat); broadleaf(k, [x, G, z], { h, tint: k.pick([0xf0d070, 0xe8a048, 0xd8d890]) }); } k.slab("blocks", -52, -46, G, G + 0.95, 99.8, 100.2, { bevel: 0, tint: 0xe0d4c4 }); k.slab("blocks", -58, -57.6, G, G + 0.95, 100, 110, { bevel: 0, tint: 0xe0d4c4 });
  crates(k, [50.6, G, 71], 0.4); crates(k, [-36.8, G, 82], 1.2, 4); for (const [x, z] of [[53, 61], [52.9, 77], [47.4, 91], [-34, 58], [-58.8, 70]] as const) { k.box("shipPaint", x, G, z, 1.3, 1.25, 2.3, { tint: plan.by(0x3a6a5a, 0x4a5a8a) }); k.box("rubber", x, G + 1.25, z, 1.34, 0.08, 2.34, { ...flat, tint: 0x707070 }); k.prop("trashbag", x + 0.9 * Math.sign(-x), G, z + 1, z); } for (const [x, z] of [[66, 103], [70, 108], [-48, 108]] as const) k.prop("wooden_picnic_table", x, G, z, x); for (const [a, b, c, d] of [[53.8, 54.2, 101, 105.4], [53.8, 54.2, 109, 112.8], [54.2, 63, 112.4, 112.8], [66, 79, 112.4, 112.8]] as const) { k.slab("oldBrick", a, b, G, G + 0.85, c, d, { bevel: 0, tint: 0xf0dcd0 }); k.slab("limewash", a - 0.06, b + 0.06, G + 0.85, G + 0.95, c - 0.06, d + 0.06, { bevel: 0, tint: 0xe8dccb }); } k.prop("covered_car", 51, G, 102, 0.05); k.prop("utility_box_02", 46.4, G, 97, 1.57);
  for (const [x, w] of [[-35, 3], [50, 4]] as const) for (const z of [64.6, 88]) rope(k, [x - w, 8 + z / 40, z], [x + w, 8.6, z + 1.4], 0.5); signboard({ k, side: "z-", at: 80.55 }, "NO FUN AFTER DARK", -48, 2.5, 0.3, { board: paint("wood", 0x3a5a6a) });
}

// ---------------------------------------------------------------- over the streets
function bridges(k: Kit) {
  const steel = plan.by(0x4a7a74, 0xb8503a);
  // glass bridge over the avenue: hotel to car park, and a roof to run along
  const a: V3 = [-14, G + 9.9, 65], b: V3 = [14.2, deck(3), 65], W = 1.6; for (const [p, q] of [[a, b]] as const) { ramp(k, p, q, W * 2, { m: paint("slab", 0xf0e8dc), rails: false, thick: 0.4 }); const at = (t: number, h: number, z: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + h, 65 + z]; for (const e of [-1, 1]) { beam(k, paint("limewash", 0xe8dccb), at(0, 0.45, e * W), at(1, 0.45, e * W), 0.16, 0.95, true); beam(k, paint("limewash", 0xe8dccb), at(0, 2.75, e * W), at(1, 2.75, e * W), 0.24, 0.3); beam(k, paint("enamel", steel), at(0, -0.35, e * W), at(1, -0.35, e * W), 0.2, 0.6); for (let i = 0; i <= 8; i++) k.box("enamel", ...at(i / 8, 0.8, e * W), 0.12, 1.95, 0.14, { bevel: 0, tint: steel }); } ramp(k, at(0, 3, 0), at(1, 3, 0), W * 2 + 0.5, { m: paint("zinc", plan.by(0x8fc8b0, 0xd89a78)), rails: false, thick: 0.16, cleats: false }); for (const t of [0.25, 0.75]) k.lamp(at(t, 1.7, 0), 0xffc890, 14, 7); }
  for (const e of [-1, 1]) name({ k, side: e > 0 ? "z+" : "z-", at: 65 + e * (W + 0.08) }, plan.by("THANKS FOR COMING", "SEE YOU NEXT YEAR"), 0, G + 9.96, 0.62, plan.by(0xc83a2e, 0x2f6a80), 0.012);
  bridge(k, [-31.7, G + 9.92, 62], [-38.3, 10.04, 62], { kind: "steel", w: 2, tint: steel });
  // car park to the tower's terrace, hotel to the arcade, car park to the park
  bridge(k, [45.6, deck(4) + 0.02, 65], [54.4, deck(4) + 0.02, 65], { kind: "steel", w: 2.6, tint: steel }); const h = G + 6.6; bridge(k, [-24, h, 56.2], [-24, G + 3.9 + 0.02, 33.8], { kind: "steel", w: 2.4, tint: steel }); for (const x of [-25, -23]) for (const [z, y] of [[52, 6.1], [40, 4.6]] as const) k.box("enamel", x, 0, z, 0.22, y, 0.22, { tint: steel });
  bridge(k, [26, deck(2) + 0.02, 56.4], [26, deck(2) + 0.02, 42.4], { kind: "steel", w: 2.2, tint: steel }); stairs(k, 26, G + 0.03, 42.4 - 9.08, "z+", 2, deck(2) - G - 0.01, { kind: "iron", rails: [1, -1], tint: steel }); for (const x of [25.1, 26.9]) k.box("enamel", x, 0, 42.6, 0.2, 6.2, 0.2, { tint: steel });
}
