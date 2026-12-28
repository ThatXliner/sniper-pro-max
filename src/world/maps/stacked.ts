import type { Kit, MapPlan } from "../kit";
import { building, glazing, surround, type Built } from "../parts/buildings";
import { beam, IRON, paint, pole, STONE, type Face, type V3 } from "../parts/forms";
import { instead, pare, seen } from "../parts/hand";
import { broadleaf, bush, palm } from "../parts/green";
import { bulbs, item, signboard } from "../parts/inside";
import { lowWall } from "../parts/masonry";
import { lit } from "../parts/moods";
import { Plan } from "../parts/plan";
import { lattice } from "../parts/steel";
import { bus, car, van } from "../parts/vehicles";
import { mural as painting, weather } from "../parts/wear";
import { catwalk, landing, rail, stairs, takeoff } from "../parts/ways";
import { bench, crates, lampPost, pallet, stall, umbrella } from "../parts/yard";
import { rod } from "../steelwork";
import { cabin, outside, tankOf } from "./stacked/hill";
import { bullwheel, handrail, hatch, luggage } from "./stacked/dressing";
import { cornerShop, family, joiner, kiteMaker, tavern, terminus, underPitch } from "./stacked/homes";
import { cut, repaint, type Coat, type Side } from "./stacked/repaint";
import { indoors, lives } from "./stacked/rooms";
import { chapel, skyRoom, unfinished } from "./stacked/landmarks";
import { BRICK, CLAY, COOL, FLAKED, HALL, HOLLOW, house, mural, RENDER, terrace, WARM } from "./stacked/look";
import { age, bay, breeze, dish, gallery, keep, roofRoom, shopfront, stack, starter, stilts, tin } from "./stacked/town";
import { tubes } from "../parts/lamps";

/*
 * A hillside in four steps of three metres, climbing toward +x: the road, the low alley, the high alley, the top lane. Every storey is as tall as a step, so
 * the roof of a one-storey house is the floor of the next street up, and a two-storey one is a stair between two streets.
 * Laid out for z > 0 and mirrored, because a hill can't be turned half way round and stay fair.
 * Ways along it: the road, the garage under the pitch, the low alley and over the pitch, the high alley and the top of the stands, the top lane through the cable station, and
 * the roofs: A1, over the alley into B1 or on to A2, B1 to C1, or off B1 onto the cabins hanging by the pitch, the pylon's deck, and the same again on the far side.
 * There are two loops over people's heads. The low one goes round the open floor of the house that's going up, the tin over A3, A2 and the bar's terrace. The high one goes from B1 onto the
 * bar's tin, the slab, the room over the high alley and C3, or off C2's balcony back onto the tin, and off C2's roof over the top lane to the galleries by the chapel.
 * There's a picture at each end of the road (z 55, over y 3) and on each tall house on the top lane (x 25, z 22 to 30), four in all and no two alike.
 */
const plan = new Plan("mirror"), H = 3, ROAD = 0, LOW = H, HIGH = 2 * H, TOP = 3 * H, W = 25, END = 55, LINE = 2.4, CABLE = 12.2;
const flat = { bevel: 0 } as const, warm = (i: number) => plan.by<number>(WARM[i]!, COOL[i]!), stair = (side: "z+" | "z-", from: number) => ({ side, from });

function half(k: Kit) { ground(k); const b = houses(k); steps(k); pitch(k); garage(k); air(k); ends(k); road(k); alleys(k); roofs(k); odds(k); fights(b); }

// ---------------------------------------------------------------- the four steps
function ground(k: Kit) {
  const wall = plan.by(paint("limewash", 0xf4d8a0), paint("limewash", 0xb8dcd8)), face = (x: number, y: number, z0: number, z1: number, t = wall) => { k.slab(t.surf, x - 0.02, x + 0.4, y - 0.3, y + H - 0.12, z0, z1, { ...flat, tint: t.tint }); k.slab("concrete", x - 0.08, x + 0.42, y + H - 0.14, y + H + 0.005, z0, z1, { bevel: 0.02, tint: STONE }); };
  k.slab("tarmac", -W, -17.4, -0.5, 0, 0, END, flat); // what's drawn of it stops at the houses, whose own floors are at the same height
  const apron = (g: Kit, z0: number, z1: number, x1 = -7) => g.slab("concrete", -17.4, x1, -0.5, 0.012, z0, z1, { ...flat, tint: 0xd8d0c4 }); instead(k, () => apron(k, 0, END), (g) => { apron(g, 0, 14); apron(g, 22, 25); apron(g, 38.5, END); apron(g, 14, 22, -16.98); apron(g, 25, 38.5, -16.98); }); for (let z = 1.5; z < END; z += 4) k.slab("limewash", -21.3, -21.18, -0.01, 0.012, z, z + 2, { ...flat, solid: false, tint: 0xf0e8d0 });
  k.slab("cobble", -7, 6, -0.5, LOW, 14, END, { ...flat, tint: 0xf4e8dc }); k.slab("soil", -7, 7.2, -0.5, LOW - 0.006, 0, 14, { ...flat, tint: 0xf4d4b0, draw: { max: [-0.018, 0, 0] } });
  k.slab("concrete", 6, 19, 0, HIGH, 14, END, { ...flat, tint: 0xf0e4d8, draw: { min: [0, 0, -0.018] } }); k.slab("concrete", 7.2, 19, 0, HIGH, 0, 14, { ...flat, tint: 0xf0e4d8 }); k.slab("cobble", 19, W + 8, 0, TOP, 0, END, { ...flat, tint: 0xf4e4d4 });
  // the faces of the steps where no house hides them
  face(-7, 0, 38.5, 49.5); face(6, LOW, 38.5, END); face(6, LOW, 14, 16); face(19, HIGH, 42.5, END); face(19, HIGH, 0, 14);
}

// ---------------------------------------------------------------- the houses
/** What `building` puts on shelves, for `goods` to do better, and a curtain that would hang through a cupboard. */
const GOODS = ["cloth", "enamel"] as const, CURTAIN = ["cloth", "wood"] as const;
/** A1's shutters on the garage side fold back over a tiled foot that's higher than their sills, so the tiles stop short of them, and one stops short of the door. */
const shutters = ({ surf, lo, hi }: Side): Coat[] | null => {
  if (lo[2] < 13.8 || hi[2] > 14.03) return null; if (surf === "enamel" && lo[0] < -10.52 && hi[0] > -10.75 && lo[1] > 0.8 && hi[1] < 2.3) return [cut((p) => p[0] + 10.54)];
  if ((surf !== "whiteTile" && surf !== "concrete") || hi[1] > 1.28 || (surf === "concrete" && lo[1] < 1.19)) return null; const at = [-14.5, -9.5].find((u) => lo[0] < u + 1.2 && hi[0] > u - 1.2); if (at === undefined) return null;
  return [cut((p) => 0.89 - p[1]), cut((p) => p[1] - 0.89, (p) => at - 1.2 - p[0]), cut((p) => p[1] - 0.89, (p) => p[0] - at - 1.2)];
};
interface Homes { a1: Built; a2: Built; b1: Built; b2: Built; c2: Built }
function houses(k: Kit): Homes {
  const w2 = { w: 2, bare: true }, thru = { bare: true }, lime = (i: number) => paint("limewash", warm(i)), tiled = paint("whiteTile", plan.by(0xf4d8a8, 0x9cc8dc)), own = lives((a, b) => plan.by(a, b));
  // off the road: up through them to the low alley
  const a1 = indoors(k, { x0: -17, x1: -7, z0: 14, z1: 22, y: ROAD, ...own.a1, first: shutters, gone: [[-16.6, -14.8, 14.3, 14.9], [-7.9, -7.3, 14.4, 16.8], [-7.9, -7.3, 17.2, 18.95]].map(([a, b, c, d]) => ({ box: [a!, b!, ROAD, 2.5, c!, d!] as const, of: GOODS })), stairs: [stair("z+", -15.95)], roof: "terracotta" }, () => building(k, { x0: -17, x1: -7, z0: 14, z1: 22, floors: 2, style: house(warm(0), { upper: lime(5), foot: tiled, high: 1.2, door: 0x3f7a70, win: "shutters", bands: true, roof: terrace(paint("terracotta", 0xf4d8c8)) }), doors: [["x-", 16.6], ["z-", -11.4], ["x+", 17.4, 1, w2], ["z-", -10, 1]], windows: [["x-", 17, 1], ["z-", -14.6, 1]], blank: ["z+", ["x-", 18.4, 22]], stairs: [{ side: "z+", from: -15.95, toward: "+" }], dress: ["shop", "home"], gaps: [["x+", 17.4, 2.2], ["z+", -9, 2]], head: "hut" }));
  const a2 = indoors(k, { x0: -17, x1: -7, z0: 25, z1: 32, y: ROAD, ...own.a2, gone: [{ box: [-12.45, -10.7, ROAD, 2, 31, 31.7], of: GOODS }], stairs: [stair("z-", -15.95)], roof: "concrete" }, () => building(k, { x0: -17, x1: -7, z0: 25, z1: 32, floors: 2, style: house(BRICK, { foot: warm(4), high: 1.9, door: 0xc8583c, win: "sash" }), doors: [["x-", 29.4], ["x+", 28.6, 1, thru]], windows: [["x-", 30, 1]], blank: ["z+", ["x-", 25, 28.4]], stairs: [{ side: "z-", from: -15.95, toward: "+" }], dress: ["workshop", "bedroom"], gaps: [["z-", -9, 2], ["x+", 30, 2.2], ["z+", -9.6, 2.4]] }));
  const a3 = stack(k, { x0: -17, x1: -7, z0: 32, z1: 38.5, y: ROAD, faces: ["x-", "z+"] }, [{ style: house(warm(2), { foot: warm(0), kind: "roller", door: 0xc8d4d0, win: "strip" }), bare: ["x+"], doors: [["x-", 35.2, 0, { w: 2.6, h: 2.4 }]] }]);
  stilted(k);
  // off the low alley: up to the high one
  const b1 = indoors(k, { x0: -4, x1: 6, z0: 16, z1: 25, y: LOW, ...own.b1, stove: warm(5), gone: [{ box: [-3.4, -1.4, LOW, LOW + 3, 16.3, 16.5], of: CURTAIN }], stairs: [stair("z+", -2.6)], roof: "floorTile" }, () => building(k, { x0: -4, x1: 6, z0: 16, z1: 25, y: LOW, floors: 2, style: house(warm(1), { upper: lime(2), foot: warm(5), door: 0x3f7a9c, win: "sash", crown: "coping", roof: terrace(paint("floorTile", plan.by(0xfff0e4, 0xd8e8f0))) }), doors: [["x-", 22.2], ["z-", 0.4], ["x-", 17.4, 1, w2], ["x+", 20.4, 1, thru]], windows: [["z-", -1.6, 1], ["z-", 4, 1]], blank: ["z+", ["x-", 19, 21.9]], stairs: [{ side: "z+", from: -2.6, toward: "+" }], dress: ["home", "bedroom"], gaps: [["z-", LINE, 2.4], ["x+", 18, 2.2], ["z+", 4.3, 2], ["x-", 20.6, 1.8]] }));
  const b2 = indoors(k, { x0: -4, x1: 6, z0: 28, z1: 33, y: LOW, ...own.bar, stove: warm(5), roof: "floorTile" }, () => building(k, { x0: -4, x1: 6, z0: 28, z1: 33, y: LOW, floors: 1, style: house(paint(plan.by("ochre", "blue"), plan.by(0xfff0dc, 0xe8f0ec)), { foot: tiled, high: 1, door: 0x4a7a50, arch: true, quoins: true, roof: terrace(paint("floorTile", plan.by(0xf0c8a8, 0xa8d0d8))) }), doors: [["x-", 30.6], ["z-", -2.6, 0, { bare: true }]], blank: ["z+"], dress: ["tavern"], bare: ["x+"], gaps: [["x-", 30, 2.2], ["z+", -1.8, 2.4], ["z+", 4.6, 2.2]] }));
  const b3 = unfinished(k, LOW, FLAKED, warm(3));
  // off the high alley: up to the top lane
  const c1 = stack(k, { x0: 9, x1: 19, z0: 14, z1: 20, y: HIGH, faces: ["x-", "z-", "z+"] }, [{ style: house(warm(2), { foot: warm(1), win: "sliding", kind: "roller", door: 0xe8d8c0 }), bare: ["x+"], gaps: [["x-", 18, 2.2]], doors: [["x-", 15.9, 0, { w: 2 }]] }]);
  const c2 = indoors(k, { x0: 9, x1: 19, z0: 23, z1: 31, y: HIGH, ...own.c2, stove: warm(5), gone: [{ box: [10.6, 12.4, HIGH, HIGH + 3, 23.3, 23.5], of: CURTAIN }], stairs: [stair("z+", 10.6)], roof: "terracotta" }, () => building(k, { x0: 9, x1: 19, z0: 23, z1: 31, y: HIGH, floors: 2, style: house(warm(0), { upper: FLAKED, foot: warm(4), door: 0x8a4a6a, win: "shutters", bands: true, roof: terrace(paint("terracotta", 0xf0dcd0)) }), doors: [["x-", 27.6], ["x-", 27.9, 1, thru], ["x+", 25.4, 1, thru]], windows: [["x-", 25, 1], ["z-", 12, 1]], blank: ["z+"], stairs: [{ side: "z+", from: 10.6, toward: "+" }], dress: ["home", "office"], gaps: [["z-", 16, 2.2], ["x+", 24.8, 2.2]] }));
  const c3 = stack(k, { x0: 9, x1: 19, z0: 31, z1: 38.5, y: HIGH, faces: ["x-", "z+"] }, [{ style: house(paint("rosePlaster", plan.by(0xffe8dc, 0xe0ecf4)), { foot: warm(2), win: "lattice", roof: terrace(paint("tarRoof")) }), bare: ["x+"], gaps: [["x-", 36.2, 2.1]], doors: [["x-", 33.4]] }]);
  topRow(k); farRow(k);
  const by = <T>(a: T, b: T) => plan.by(a, b); cornerShop(k, by); joiner(k, by); family(k, by); tavern(k, by); kiteMaker(k, by);
  // some are looked after and some aren't: A1, the bar and C3 were painted this year, A3 and the house that's going up never will be
  age(a1, { "x-": ROAD, "x+": LOW, "z-": LOW, "z+": LOW }, { ...FRESH, seed: seed(1), clutter: 0.4, steps: ["z+"], keep: [keep("x-", 18.7, 21.8, 2.5, 5.3), keep("x-", 15.2, 18.7, 2.2, 3.4), keep("x+", 19.3, 21.9, 5.5, 9)] });
  age(a2, { "x-": ROAD, "x+": LOW, "z-": LOW, "z+": LOW }, { seed: seed(2), tags: 0.8, streaks: 0.9, clutter: 0.5, bars: 0.5, steps: ["z-"], keep: [keep("x-", 25.2, 28.2, 1.9, 6.1), keep("x-", 28.2, 31.3, 2.2, 2.9)] });
  age(a3, { "x-": ROAD, "z+": LOW }, { ...ROUGH, seed: seed(3), clutter: 0.2, steps: ["z+"], keep: [keep("x-", 33.4, 37.9, 2.2, 3.4)] });
  age(b1, { "x-": LOW, "x+": HIGH, "z-": LOW, "z+": HIGH }, { seed: seed(4), brick: 0.4, tags: 0.25, coat: 0, clutter: 0.5, steps: ["z+"], keep: [keep("x-", 22.2, 25, 5.5, 7.1), keep("x-", 19.3, 21.9, 5.5, 9.2)] });
  age(b2, { "x-": LOW, "z-": LOW }, { ...FRESH, seed: seed(5), clutter: 0, steps: ["z-"], keep: [keep("x-", 28.1, 29.7, 3.8, 6)] });
  age(b3, { "x-": LOW, "z+": LOW }, { ...ROUGH, seed: seed(6), clutter: 0, brick: 0, steps: ["z+"] });
  age(c1, { "x-": HIGH, "z-": HIGH, "z+": HIGH }, { ...ROUGH, seed: seed(7), tags: 0.6, clutter: 0, steps: ["z+"] });
  age(c2, { "x-": HIGH, "x+": TOP, "z-": TOP, "z+": TOP }, { seed: seed(8), brick: 0, tags: 0.5, cracks: 0.9, clutter: 0.4, steps: ["z-"], keep: [keep("x-", 26.6, 30.7, 8.5, 10.1), keep("z+", 14, 18.8, 11, 12)] });
  age(c3, { "x-": HIGH, "z+": HIGH }, { ...FRESH, seed: seed(9), clutter: 0, steps: ["z+"], keep: [keep("x-", 34.8, 37.6, 8.1, 12)] });
  return { a1, a2, b1, b2, c2 };
}
/** Painted this year, and past caring. Everybody else is somewhere between. */
const FRESH = { grime: 0.3, streaks: 0.25, cracks: 0, brick: 0, fade: 0.15, coat: 0, tags: 0, pipes: 0.4, bars: 0.15 } as const, ROUGH = { grime: 1, streaks: 1, cracks: 1, brick: 1, fade: 0.8, coat: 0.6, tags: 1, pipes: 0.6, bars: 0.6 } as const;
/** The two sides are mirrored, so without this they'd have the same cracks. */
const seed = (n: number) => plan.by(n, n + 50);
/** The last house by the road stands on legs, because the hill had already gone when they got to it. You can run under it from the road to the yard's stairs. */
function stilted(k: Kit) {
  stilts(k, [-16.6, -12, -7.4], [42.9, 46, 49.1], ROAD, LOW, { w: 0.34 }); k.slab("concrete", -17.9, -7.02, LOW - 0.24, LOW, 42.5, 49.5, { ...flat, tint: 0xd8ccc0, draw: { min: [0.865, 0, 0] } });
  const home = stack(k, { x0: -17, x1: -7.02, z0: 42.5, z1: 49.5, y: LOW, faces: ["x-", "x+", "z-", "z+"] }, [{ style: house(paint("siding", warm(1)), { foot: null, win: "shutters", door: 0xf4ece0 }), doors: [["x-", 46]], gaps: [["x-", 44.4, 1.8]] }]);
  age(home, { "x-": LOW, "x+": LOW, "z-": LOW, "z+": LOW }, { ...FRESH, seed: seed(10), grime: 0.7, streaks: 0.6, clutter: 0.4 }); weather({ k, side: "x-", at: -7.02 }, { from: 42.6, to: 49.4, y0: ROAD, y1: LOW - 0.4, tags: 0, pipes: 0, clutter: 0, seed: seed(11) });
  const f = { k, side: "x-", at: -17 } as const; gallery(f, 42.5, 49.5, LOW, 0.95, { tint: 0xf4ece0 }); roofRoom(k, [-9.8, HIGH, 46.6], plan.by(0.16, 0.16), 3.4, 2.8, HOLLOW, { door: warm(2) });
  k.lamp([-10, LOW - 1.5, 45.6], 0xffdcb0, 34, 10); k.box("lampWarm", -10, LOW - 0.33, 45.6, 1.2, 0.05, 0.1, { solid: false, bevel: 0 }); k.box("enamel", -10, LOW - 0.29, 45.6, 1.3, 0.05, 0.2, { solid: false, bevel: 0 });
  car(k, [-14.2, ROAD, 45.4], Math.PI / 2, { kind: "hatch", tint: warm(4) }); k.prop("old_tyre", -8.2, 0, 44, 0.4); k.prop("old_tyre", -8.3, 0.2, 44.1, 1.4); item(k, "crates", -7.4, 0, 47.6, -Math.PI / 2);
}
/** Over the top lane, where the hill goes on without us. */
function topRow(k: Kit) {
  const f = { k, side: "x-", at: W } as const, faces = ["x-", "z-", "z+"] as const, row = (z0: number, z1: number, ...levels: Parameters<typeof stack>[2]) => stack(k, { x0: W, x1: W + 7, z0, z1, y: TOP, faces: [...faces] }, levels), up = TOP + H;
  // a long low house under clay tiles, with a tin veranda you can land on from the station
  const low = row(1.4, 11.4, { style: house(warm(3), { foot: warm(0), win: "shutters", door: 0x4a7a50, roof: CLAY }), doors: [["x-", 8]] }); tin(k, { x0: 22.3, x1: W + 0.05, z0: 1.6, z1: 9, y: TOP + 2.75, fall: 0.35, down: "x-", posts: [[22.5, TOP, 1.8], [22.5, TOP, 5.3], [22.5, TOP, 8.8]], skirt: warm(1) });
  // the one that took more of the street with every floor
  const wide = row(12, 21.4, { style: house(BRICK, { foot: warm(5), high: 1.9, kind: "roller", door: 0xc8d4d0, win: "small" }), doors: [["x-", 14.4, 0, { w: 2.4 }], ["x-", 18.8, 0, { w: 1 }]] }, { style: house(warm(1), { foot: null, win: "sliding" }), out: { "x-": 1.1 } }, { style: house(HOLLOW, { foot: null, win: "small" }), out: { "x-": 0.5, "z-": -3.6 } }); breeze({ k, side: "x-", at: W - 1.1 }, 13.2, up + 0.7, 1.1, 1.7, warm(5));
  // the tall one: arches along the street, a gallery, and a wall with nothing on it over that
  const tall = row(22, 30, { style: house(paint("tanBrick", 0xfff4ec), { foot: warm(0), kind: "roller", door: warm(4), arch: true, win: "small" }), doors: [["x-", 23.6, 0, { w: 1.8, h: 2.5 }], ["x-", 26, 0, { w: 1.8, h: 2.5 }], ["x-", 28.4, 0, { w: 1.8, h: 2.5 }]] }, { style: house(warm(5), { foot: null }), floors: 2, blank: ["x-"] });
  tin(k, { x0: 22.3, x1: W, z0: 22.6, z1: 26.7, y: up - 0.32, fall: 0.3, down: "x-", posts: [[22.5, TOP, 22.8], [22.5, TOP, 26.5]], skirt: warm(2) }); gallery(f, 26.8, 30.4, up, 1.15, { ends: [false, false], tint: warm(2) });
  // stairs up the outside, to a roof with somebody's room on it
  const four = row(30.6, 36, { style: house(paint("flakedPlaster", 0xfff4e8), { foot: warm(2), win: "small", door: 0x3f7a9c }), gaps: [["x-", 31.4, 1.5], ["x-", 35.55, 1.1]], blank: ["x-"] }); stairs(k, W - 0.67, TOP, 31, "z+", 1.3, H, { m: RENDER, rails: [-1], rail: "iron" }); k.slab("concrete", W - 1.32, W, TOP, up, 35.26, 36, { ...flat, tint: RENDER.tint }); rail(k, [W - 1.28, up, 35.3], [W - 1.28, up, 35.96]); roofRoom(k, [29.6, up, 33.4], -1.35, 3.2, 2.6, BRICK, { door: warm(4) });
  chapel(k, TOP, { ...plan.by({ wall: 0xfffaf0, trim: 0xf0b848, door: 0x3f6a9c }, { wall: 0xfff4e4, trim: 0x4a8ab8, door: 0xc85a40 }), church: plan.side > 0 });
  const last = row(45, END, { style: house(RENDER, { foot: warm(3), high: 1.9, win: "sliding", door: warm(4) }), doors: [["x-", 47.2]] }, { style: house(BRICK, { foot: null, win: "lattice" }), out: { "x-": -1.6, "z-": -1 } });
  const street = { "x-": TOP } as const; age(low, street, { ...FRESH, seed: seed(12), tags: 0.3, clutter: 0, keep: [keep("x-", 1.4, 9.2, 11, 12.1)] }); age(wide, street, { seed: seed(13), tags: 0.8, clutter: 0.5, brick: 0.8, keep: [keep("x-", 12, 21.4, 11, 12), keep("x-", 12.5, 13.9, 12.6, 14.5)] });
  age({ fronts: tall.fronts.slice(0, 3) }, street, { seed: seed(14), tags: 0, clutter: 0, keep: [keep("x-", 22, 30, 11, 12)] }); age({ fronts: tall.fronts.slice(3).filter((q) => q.face.side === "z+") }, { "z+": up }, { ...ROUGH, seed: seed(15), clutter: 0.2 });
  age(four, street, { ...ROUGH, seed: seed(16), clutter: 0, brick: 0, tags: 0.5 }); age(last, street, { seed: seed(17), tags: 0.6, clutter: 0.3 });
  const [w, art] = plan.by([6.6, "chicken"] as const, [6.6, "soup"] as const); painting(f, art, 26, 15.7, { wide: w }); weather(f, { from: 22, to: 30, y0: up, y1: 18, above: 0.6, tags: 0, clutter: 0, pipes: 0, cracks: 0.3, brick: 0, art: [26 - w / 2, 26 + w / 2, 13.5, 17.9], seed: seed(18) });
}
/** And across the end. */
function farRow(k: Kit) {
  const row = (x0: number, x1: number, y: number, side: boolean, ...levels: Parameters<typeof stack>[2]) => stack(k, { x0, x1, z0: END, z1: END + 7, y, faces: side ? ["z-", "x-"] : ["z-"] }, levels), f = { k, side: "z-", at: END } as const;
  // the end of the road: a shop, and a blank wall over it that can be seen from the other end
  const road = row(-W, -15.4, ROAD, false, { style: house(warm(4), { foot: warm(5), high: 1.2, win: "small" }), blank: ["z-"] }, { style: house(warm(5), { foot: null }), floors: 2, blank: ["z-"] }); shopfront(f, -22.4, ROAD, 2.8, 2.3, warm(1), 0); shopfront(f, -18.2, ROAD, 2.8, 2.3, warm(2), 0.7);
  const brick = row(-15, -7, ROAD, false, { style: house(BRICK, { foot: warm(1), high: 1.9, win: "small" }), blank: ["z-"] }, { style: house(warm(0), { foot: null, win: "shutters" }) }, { style: house(HOLLOW, { foot: null, win: "sliding" }), out: { "x-": 0.36 } }); breeze(f, -13.6, LOW + 0.6, 0.9, 1.9, warm(5));
  const yard = row(-7, 6, LOW, true, { style: house(FLAKED, { foot: warm(3), win: "lattice", door: 0x3f7a70, bands: true }), doors: [["z-", -4.6], ["z-", 0.4]] }, { style: house(warm(2), { foot: null, win: "shutters", roof: CLAY }), out: { "z-": 0.7 } });
  const high = row(6, 19, HIGH, true, { style: house(warm(1), { foot: warm(2), win: "sliding", kind: "roller", door: 0xd8d0c4 }), doors: [["z-", 13.4, 0, { w: 2.4 }]] }, { style: house(paint(plan.by("ochre", "blue")), { foot: null, win: "sash" }), out: { "z-": 0.8, "x-": -3 } }); bay({ k, side: "z-", at: END }, 8, HIGH + 3.02, 2.6, 2.3, 0.9, BRICK);
  const top = row(19, W + 7, TOP, false, { style: house(BRICK, { foot: warm(3), high: 1.9, win: "sash" }), doors: [["z-", 21.2]] }, { style: house(warm(3), { foot: null, win: "lattice", roof: CLAY }), out: { "z-": 0.6, "x-": -1.4 } });
  const under = (a: number, b: number, y: number) => keep("z-", a, b, y - 1, y + 0.1); age({ fronts: road.fronts.slice(0, 1) }, { "z-": ROAD }, { ...ROUGH, seed: seed(20), tags: 0, clutter: 0, brick: 0, keep: [keep("z-", -24.2, -20.6, 0, 2.8), keep("z-", -20, -16.4, 0, 2.8)] });
  age(brick, { "z-": ROAD }, { seed: seed(21), tags: 0.9, clutter: 0.6, keep: [keep("z-", -14.3, -12.9, 3.4, 5.7), keep("z-", -12.9, -7, 0, 5.1)] }); age(yard, { "z-": LOW, "x-": LOW }, { seed: seed(22), tags: 0, clutter: 0.3, brick: 0, keep: [under(-7, 6, HIGH)] }); age(high, { "z-": HIGH }, { ...FRESH, seed: seed(23), clutter: 0.5, tags: 0.4, keep: [under(6, 19, TOP), keep("z-", 6.4, 9.6, 8.5, 11.8)] }); age(top, { "z-": TOP }, { ...ROUGH, seed: seed(24), clutter: 0.3, keep: [under(19, W, TOP + H)] });
  // the picture at the end of the road, as wide as the wall on one side and as tall as it on the other
  const [art, w, tall] = plan.by(["cat", 9.2, 3.24] as const, ["octopus", 4.3, 5.6] as const), at = -20.2; painting(f, art, at, 6.1, { wide: w }); weather(f, { from: -W, to: -15.4, y0: LOW, y1: 9.6, above: 0.2, tags: 0.5, clutter: 0, pipes: 0, brick: 0, cracks: 0.4, art: [at - w / 2, at + w / 2, 6.1 - tall / 2, 6.1 + tall / 2], seed: seed(25) });
}

// ---------------------------------------------------------------- stairs
/** A flight up from one street to the next, its risers in broken tile. */
function flight(k: Kit, x: number, y: number, z: number, wide: number, to: number, tiles: readonly number[]) {
  const [hx] = stairs(k, x, y, z, "x+", wide, H, { m: paint("concrete", 0xe8dcc8) }); k.slab("concrete", hx, to, y + 0.02, y + H, z - wide / 2, z + wide / 2, { ...flat, tint: 0xe8dcc8 });
  const n = Math.round(H / 0.19), sr = (hx - x) / n, sh = H / n; // only the front and the top edge of a tile can be seen
  pare(k, () => { for (let i = 0; i < n; i++) for (let q = 0, m = Math.round(wide / 0.5); q < m; q++) k.box("whiteTile", x + sr * i - 0.012, y + sh * i + 0.01, z - wide / 2 + (wide * (q + 0.5)) / m, 0.012, sh - 0.06, wide / m - 0.02, { ...flat, solid: false, tint: tiles[(i * 2 + q + (q > m / 2 ? i : 0)) % tiles.length]! }); }, (nx, ny) => ny < 0.9 && nx > -0.9); return hx;
}
const TILES = [0xe04a3a, 0xf4c838, 0x3a8ac8, 0xf4ece0, 0x3fa070, 0xf08a3a];
function steps(k: Kit) {
  seen(k, (g) => { for (const [z, x, y] of [[22, -14.4, ROAD], [25, -1, LOW], [20, 12, HIGH]] as const) handrail({ k: g, side: "z+", at: z }, x, y, warm(2)); });
  flight(k, -14.4, ROAD, 23.5, 2.9, -7, [warm(1), 0xf4ece0, warm(2)]); flight(k, -1, LOW, 26.5, 2.9, 6, [warm(0), 0xf4ece0, warm(4)]); flight(k, 12, HIGH, 21.5, 2.9, 19, [warm(3), 0xf4ece0, warm(1)]);
  // the big one, from the road to the top lane in three flights
  flight(k, -15.4, ROAD, 40.5, 4, -7, TILES); flight(k, -2, LOW, 40.5, 4, 6, TILES); flight(k, 11, HIGH, 40.5, 4, 19, TILES);
  // and the ways out of the yard where people get up
  const plain = paint("concrete", 0xe0d4c4); stairs(k, 5.1, LOW, 45.2, "z+", 1.7, H, { m: plain, rails: [1], rail: "iron" }); k.slab("concrete", 4.2, 6, LOW, HIGH, 49.4, 51.2, { ...flat, tint: 0xe0d4c4 }); rail(k, [4.24, HIGH, 49.5], [4.24, HIGH, 51.16]); rail(k, [4.24, HIGH, 51.16], [6, HIGH, 51.16]); rail(k, [6.05, HIGH, 42.9], [6.05, HIGH, 49.4]); rail(k, [6.05, HIGH, 51.2], [6.05, HIGH, 54.9]);
  stairs(k, 18.1, HIGH, 45.2, "z+", 1.7, H, { m: plain, rails: [1], rail: "iron" }); k.slab("concrete", 17.2, 19, HIGH, TOP, 49.4, 51.2, { ...flat, tint: 0xe0d4c4 }); rail(k, [17.24, TOP, 49.5], [17.24, TOP, 51.16]); rail(k, [17.24, TOP, 51.16], [19, TOP, 51.16]); rail(k, [19.05, TOP, 42.6], [19.05, TOP, 49.4]); rail(k, [19.05, TOP, 51.2], [19.05, TOP, 54.9]);
  stairs(k, -13.4, ROAD, 52, "x+", 3, H, { m: plain, rails: [1, -1], rail: "iron" }); k.slab("concrete", -9.15, -7, 0, LOW, 49.5, END, { ...flat, tint: 0xe0d4c4 }); for (const [a, b] of [[49.55, 50.5], [53.5, 54.95]] as const) rail(k, [-9.1, LOW, a], [-9.1, LOW, b]);
  // edges people could walk off without meaning to
  for (const [x, y, a, b] of [[6.05, HIGH, 14, 16], [7.25, HIGH, 12.6, 14], [19.05, TOP, 0.9, 14]] as const) rail(k, [x, y, a], [x, y, b]); rail(k, [6.05, HIGH, 14.04], [7.25, HIGH, 14.04]);
}

// ---------------------------------------------------------------- the pitch, half way up
const STAND = { x0: 3, x1: 7.2, z: 12.6 };
function pitch(k: Kit) {
  k.slab("concrete", -17, -7, LOW - 0.28, LOW - 0.02, 0, 14, { ...flat, tint: 0xd8ccc0 }); k.slab("soil", -17, -7, LOW - 0.02, LOW - 0.006, 0, 14, { ...flat, tint: 0xf4d4b0 });
  // lines, worn where people run
  const line = (a: number, b: number, c: number, d: number) => { const X = b - a > d - c, n = Math.max(1, Math.round((X ? b - a : d - c) / 0.8)); for (let i = 0; i < n; i++) { if (k.rand() < 0.13) continue; const p = (X ? a : c) + ((X ? b - a : d - c) * i) / n, q = p + (X ? b - a : d - c) / n; k.slab("limewash", X ? p : a, X ? q : b, LOW - 0.01, LOW + 0.004, X ? c : p, X ? d : q, { ...flat, solid: false }); } };
  line(-16, 2.4, 12.4, 12.5); line(-16, -15.9, 0, 12.4); line(2.3, 2.4, 0, 12.4); line(-10.6, -3, 9, 9.1); line(-10.6, -10.5, 9, 12.4); line(-3.1, -3, 9, 12.4); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI, b = ((i + 0.8) / 12) * Math.PI; beam(k, paint("limewash"), [-6.8 + Math.cos(a) * 3, LOW + 0.004, Math.sin(a) * 3], [-6.8 + Math.cos(b) * 3, LOW + 0.004, Math.sin(b) * 3], 0.1, 0.02); }
  // goal
  for (const x of [-8.5, -5.1]) { pole(k, paint("paint"), [x, LOW, 12.4], [x, LOW + 2.1, 12.4], 0.055, true); rod(k, [x, LOW + 2.1, 12.4], [x, LOW, 13.7], 0.025, 0xe8e4dc); } pole(k, paint("paint"), [-8.55, LOW + 2.1, 12.4], [-5.05, LOW + 2.1, 12.4], 0.055); for (let i = 0; i <= 12; i++) { const x = -8.5 + (3.4 * i) / 12; rod(k, [x, LOW + 2.08, 12.42], [x, LOW, 13.7], 0.008, 0xf4f0e8, "cloth", 4); } for (let j = 1; j < 8; j++) { const t = j / 8; rod(k, [-8.5, LOW + 2.1 * (1 - t), 12.4 + 1.3 * t], [-5.1, LOW + 2.1 * (1 - t), 12.4 + 1.3 * t], 0.008, 0xf4f0e8, "cloth", 4); }
  // a wall along the drop to the road, with a way down in it, and a net nobody has mended
  lowWall(k, [-16.75, 0], [-16.75, 6.4], LOW, 0.95, plan.by(paint("limewash", 0xf2b470), paint("limewash", 0x7cc4d0)), 0.3); lowWall(k, [-16.75, 8.8], [-16.75, 13.9], LOW, 0.95, plan.by(paint("limewash", 0xf2b470), paint("limewash", 0x7cc4d0)), 0.3); takeoff(k, [-16.9, 6.6], [-16.9, 8.6], LOW);
  for (const z of [0, 4.6, 9.2, 13.8]) pole(k, paint("paint", 0x6a8a80), [-16.75, LOW, z], [-16.75, LOW + 5, z], 0.05); for (const y of [2, 3, 4, 5]) k.cable([-16.75, LOW + y, 0], [-16.75, LOW + y, 13.8], 0.06, 0.01); for (let z = 0.6; z < 13.6; z += 0.75) if (z < 5.4 || z > 9.4) rod(k, [-16.75, LOW + 1.9, z], [-16.75, LOW + 4.95, z], 0.006, 0xd8dcd0, "cloth", 4);
  // things to get behind
  lowWall(k, [-13.6, 5.6], [-10.4, 5.6], LOW, 0.95, paint("limewash", warm(2))); lowWall(k, [-3.6, 7.4], [-0.6, 7.4], LOW, 0.95, paint("limewash", warm(3))); pallet(k, [-0.6, LOW, 11.2], 0.2, { load: "bricks" }); pallet(k, [-13.8, LOW, 10.6], 1.4, { load: "sacks" }); k.prop("old_tyre", -12.4, LOW, 11.6, 0.4); k.prop("old_tyre", -12.3, LOW + 0.2, 11.7, 1.4); bench(k, [-15.6, LOW, 3], Math.PI / 2, 0x4a8ab0); item(k, "crates", 1.4, LOW, 13.6, Math.PI);
  // the stands
  const { x0, x1, z } = STAND, n = 8, t = (x1 - x0) / n; for (let i = 0; i < n; i++) { k.slab("concrete", x0 + t * i, x1, LOW + (H / n) * i - (i ? 0.01 : 0.2), LOW + (H / n) * (i + 1), 0, z, { ...flat, tint: i % 2 ? 0xf0e4d4 : 0xe0d4c4, draw: i ? { min: [0, 0.01, 0] } : undefined }); if (i % 2) for (let q = 0.4; q < z - 1; q += 1.5) if (k.rand() < 0.85) k.slab("limewash", x0 + t * i + 0.03, x0 + t * i + 0.36, LOW + (H / n) * (i + 1) - 0.01, LOW + (H / n) * (i + 1) + 0.012, q, q + 1.25, { ...flat, solid: false, tint: [warm(1), warm(2), 0xf4ece0][Math.floor(q) % 3]! }); }
  lowWall(k, [7.35, 3.2], [7.35, 6], HIGH, 0.95, paint("limewash", warm(0)), 0.3); lowWall(k, [7.35, 8.6], [7.35, 11.2], HIGH, 0.95, paint("limewash", warm(0)), 0.3); umbrella(k, [4.7, LOW + 1.4, 9.4], { tints: [warm(1), 0xf4ece0] });
}
/** Under the pitch: where the vans get mended. Open to the road, and to the houses at both ends. */
function garage(k: Kit) {
  k.wall("limewash", "z", -16.85, 0, 14, 0, LOW - 0.28, 0.3, [{ at: 3.6, w: 4.4, h: 2.45 }, { at: 10.2, w: 4.6, h: 2.45 }], { tint: warm(5) }); k.slab("limewash", -17.03, -16.98, 0, 0.85, 0, 1.4, { ...flat, solid: false, tint: warm(1) }); k.slab("limewash", -17.03, -16.98, 0, 0.85, 5.8, 7.9, { ...flat, solid: false, tint: warm(1) });
  for (const z of [4.6, 9.2, 13.6]) k.slab("concrete", -16.7, -7, LOW - 0.52, LOW - 0.28, z - 0.15, z + 0.15, { ...flat, solid: false, tint: 0xc8beb2 }); for (const z of [6.9]) k.box("concrete", -12, 0, z, 0.4, LOW - 0.28, 0.4, { tint: 0xd0c6ba, bevel: 0.03 });
  k.slab("limewash", -7.06, -7, 0, LOW - 0.28, 0, 14, { ...flat, solid: false, tint: warm(3) }); item(k, "bench", -7.1, 0, 3.4, -Math.PI / 2); repaint(k, () => item(k, "shelves", -7.1, 0, 10.4, -Math.PI / 2), (q) => (q.surf === "cloth" || q.surf === "enamel" ? [] : null)); item(k, "toolcart", -7.1, 0, 6.2, -Math.PI / 2); car(k, [-10, 0, 8.8], 0.12, { kind: "hatch", tint: warm(1) }); for (const [x, z, y] of [[-14.4, 13, 0], [-14.4, 13, 0.21], [-14.5, 13, 0.42], [-13.6, 13.2, 0]] as const) k.prop("old_tyre", x, y, z, x * 3 + y); k.prop("Barrel_01", -15.8, 0, 7, 0.4);
  for (const z of [3.2, 10.6]) { k.lamp([-12, LOW - 1.5, z], 0xffdcb0, 30, 9); tubes(k, -12, LOW - 0.36, z, 1.2, 0.05, 0.1); k.box("enamel", -12, LOW - 0.31, z, 1.3, 0.04, 0.2, { solid: false, bevel: 0 }); }
  underPitch(k, (a, b) => plan.by(a, b));
}

// ---------------------------------------------------------------- the line overhead
const CABINS = [11.85, 6.05] as const, DECK = 1.9;
function air(k: Kit) {
  cabin(k, LINE, TOP - 2.1, CABINS[0], CABLE, warm(1)); cabin(k, LINE, TOP - 2.1, CABINS[1], CABLE, warm(2));
  takeoff(k, [LINE - 1.1, 16.12], [LINE + 1.1, 16.12], TOP); for (const c of CABINS) for (const e of [-1, 1]) takeoff(k, [LINE - 0.9, c + e * 1.56], [LINE + 0.9, c + e * 1.56], TOP); takeoff(k, [LINE - 0.9, DECK - 0.1], [LINE + 0.9, DECK - 0.1], TOP);
  // more of them, stopped where they were when the power went
  for (const [z, x, i] of [[66, LINE, 3], [84, LINE, 0], [61, 8.4, 1], [92, 8.4, 2]] as const) cabin(k, x, TOP - 2.1 + 0.3, z, CABLE, warm(i)); for (const x of [LINE, 8.4]) { for (let z = 0; z < 104; z += 13) k.cable([x, CABLE + 0.1, z], [x, CABLE + 0.1, z + 13], 0.12, 0.03); }
}

// ---------------------------------------------------------------- where people get up
function ends(k: Kit) {
  const m = paint("limewash", warm(5)); k.wall(m.surf, "x", 42.65, -7, 6, LOW, LOW + 2.5, 0.3, [{ at: -3.3, w: 1.9, h: 2.5 }], { tint: m.tint }); k.wall(m.surf, "x", 42.65, 6, 19, HIGH, HIGH + 2.5, 0.3, [{ at: 9.9, w: 1.9, h: 2.5 }], { tint: m.tint }); for (const [a, b, y] of [[-7, -4.25, LOW], [-2.35, 6, LOW], [6, 8.95, HIGH], [10.85, 17.1, HIGH]] as const) k.slab("concrete", a, b, y + 2.5, y + 2.62, 42.42, 42.88, { bevel: 0.02, tint: STONE });
  k.wall(m.surf, "x", 42.65, 19, 21.4, TOP, TOP + 2.4, 0.3, [], { tint: warm(3) }); k.wall(m.surf, "x", 45, 22.8, W, TOP, TOP + 2.4, 0.3, [], { tint: warm(3) });
  const mix = [warm(0), warm(1), warm(2), warm(3), warm(4), warm(5), warm(5)]; for (const [side, z] of [["z+", 42.8], ["z-", 42.5]] as const) { mural({ k, side, at: z }, -2.2, side === "z+" ? 4 : 2, LOW + 0.1, LOW + 2.4, mix); mural({ k, side, at: z }, 10.95, side === "z+" ? 17 : 14.8, HIGH + 0.1, HIGH + 2.4, mix); } mural({ k, side: "x-", at: 18.98 }, 51.3, 54.9, HIGH + 0.1, HIGH + 2.7, mix); mural({ k, side: "x-", at: 5.98 }, 51.3, 54.9, LOW + 0.1, LOW + 2.7, mix); mural({ k, side: "x-", at: 18.98 }, 1, 9, HIGH + 0.1, HIGH + 2.7, mix);
  // low yard
  k.drape([-6.4, LOW + 2.3, 46], [-2.6, LOW + 2.2, 46.4], [-2.6, LOW + 1.0, 46.4], [-6.4, LOW + 1.1, 46], 0.08, [0xf4ece0, warm(1), 0xf4ece0, warm(2)], 8); k.cable([-7, LOW + 2.5, 45.9], [0.4, LOW + 2.4, 46.7], 0.14); k.box("wood", 0.4, LOW, 46.7, 0.1, 2.5, 0.1, { tint: 0xa88868 }); k.prop("outdoor_table_chair_set_01", -1.2, LOW, 48.6, 0.6); tankOf(k, -6, LOW, 54); k.prop("planter_pot_clay", 3.4, LOW, 43.4, 0); bush(k, [2.6, LOW, 54.2], { r: 0.8, cell: "jungle" }); item(k, "crates", 0.4, LOW, 54.85, Math.PI); k.prop("football", -3.6, LOW, 50.4, 0); bulbs(k, [-6.9, LOW + 3.4, 47], [5.9, HIGH + 0.6, 52], 16, 0.7);
  // high yard
  broadleaf(k, [13.4, HIGH, 50.4], { h: 7.5, wide: 1.1, tint: 0x9cc070 }); k.cyl("blocks", 13.4, HIGH - 0.05, 50.4, 1.1, 1.1, 0.5, 14, { tint: 0xe0d4c4 }); bench(k, [11.4, HIGH, 54.3], Math.PI, 0xc8583c); tankOf(k, 7.4, HIGH, 54); item(k, "barrels", 15.6, HIGH, 54.8, Math.PI); k.prop("wooden_picnic_table", 9.4, HIGH, 47.4, 0.3); crates(k, [14.6, HIGH, 44.4], 0.2, 3);
  // the top of the lane and the bottom of the road
  tankOf(k, 24, TOP, 54); crates(k, [23.6, TOP, 48.4], 1.2, 4); van(k, [-20.6, ROAD, 53.2], Math.PI / 2, { tint: warm(2) }); k.prop("metal_trash_can", -15.6, 0, 54.2, 0); item(k, "barrels", -12, 0, 49.6, 0);
}

// ---------------------------------------------------------------- what's lying about
function road(k: Kit) {
  // the wall over the town, with a way to see past it every so often
  for (const [a, b] of [[0, 8.6], [11.2, 27.4], [30, END]] as const) { k.slab("limewash", -W - 0.3, -W, -0.4, 0.85, a, b, { ...flat, tint: warm(0) }); k.slab("concrete", -W - 0.36, -W + 0.06, 0.85, 0.96, a, b, { bevel: 0.02, tint: STONE }); } for (const [a, b] of [[8.6, 11.2], [27.4, 30]] as const) { k.slab("concrete", -W - 0.3, -W, -0.4, 0.1, a, b, flat); rail(k, [-W - 0.15, 0.1, a], [-W - 0.15, 0.1, b], "bars", IRON, 0.95); }
  stall(k, [-23.6, 0, 15.4], Math.PI / 2, { tints: [warm(1), 0xf4ece0], wares: "fruit" }); van(k, [-22.9, 0, 21.4], 0.04, { tint: warm(0) }); car(k, [-18.7, 0, 32.8], Math.PI + 0.03, { kind: "hatch", tint: warm(3) }); car(k, [-23.3, 0, 38.4], 0.05, { kind: "pickup", tint: warm(2) }); stall(k, [-23.6, 0, 33.4], Math.PI / 2, { tints: [warm(2), 0xf4ece0], wares: "pots" });
  lowWall(k, [-19.6, 26.4], [-17.2, 26.4], 0, 0.95, paint("limewash", warm(4))); palm(k, [-24.2, 0, 26.2], { h: 7.4 }); palm(k, [-24.2, 0, 43.6], { h: 8.4 }); crates(k, [-18.4, 0, 44.6], 0.4, 4); for (const z of [12.4, 36.4]) lampPost(k, [-24.6, 0, z], Math.PI / 2);
  k.prop("small_lpg_tank", -17.4, 0, 25.4, 0); k.prop("small_lpg_tank", -17.4, 0, 25.9, 1); k.prop("plastic_crate_02", -17.5, 0, 18.2, 0.2); k.prop("plastic_crate_02", -17.5, 0.28, 18.2, 0.5); k.prop("plastic_monobloc_chair_01", -17.7, 0, 20, Math.PI / 2 + 3); k.prop("plastic_monobloc_chair_01", -17.8, 0, 21, -1.4); k.prop("trashbag", -17.5, 0, 38, 0); k.prop("trashbag", -17.9, 0, 38.3, 2);
  // awnings over the shops
  for (const [a, b, i] of [[15.4, 18.6, 1], [28.2, 31.2, 2], [33.6, 37, 0]] as const) { k.drape([-17, 2.75, a], [-17, 2.75, b], [-18.5, 2.35, b], [-18.5, 2.35, a], 0.06, [warm(i), 0xf4ece0], 7); for (const z of [a, b]) rod(k, [-17, 2.35, z], [-18.5, 2.35, z], 0.018, 0xe8e4dc); }
}
function alleys(k: Kit) {
  // low alley
  for (const [x, z, id] of [[-4.35, 19.6, "planter_pot_clay"], [-6.6, 26.2, "small_lpg_tank"], [-4.4, 34.4, "planter_pot_clay"], [-6.6, 37.6, "metal_trash_can"], [-4.4, 24.4, "watering_can_metal_01"]] as const) k.prop(id, x, LOW, z, z); lowWall(k, [-7, 23.7], [-5.6, 23.7], LOW, 0.95, paint("limewash", warm(2)), 0.3); item(k, "crates", -5.1, LOW, 15.7, -Math.PI / 2 + Math.PI); k.prop("plastic_monobloc_chair_01", -4.6, LOW, 28.9, -Math.PI / 2);
  bush(k, [-0.4, LOW, 14.9], { r: 0.6, cell: "jungle" });
  // high alley
  for (const [x, z, id] of [[8.7, 21.2, "planter_pot_clay"], [6.4, 35, "planter_pot_clay"], [8.6, 32.2, "small_lpg_tank"], [8.65, 37.4, "metal_trash_can"], [6.4, 23.2, "plastic_crate_02"]] as const) k.prop(id, x, HIGH, z, z); lowWall(k, [7.7, 29.4], [9, 29.4], HIGH, 0.95, paint("limewash", warm(1)), 0.3); lowWall(k, [6, 24.2], [7.3, 24.2], HIGH, 0.95, paint("limewash", warm(5)), 0.3);
  // by the station
  palm(k, [16.6, HIGH, 11.8], { h: 8, lean: 1 }); k.cyl("blocks", 16.6, HIGH - 0.05, 11.8, 0.9, 0.9, 0.45, 12, { tint: 0xe0d4c4 }); stall(k, [11.4, HIGH, 11.6], Math.PI, { tints: [warm(1), 0xf4ece0], wares: "fruit" }); stairs(k, 14.1, HIGH, 9.95, "x+", 1.5, H, { m: paint("concrete", 0xe8dcc8), rails: [1], rail: "iron" }); k.slab("concrete", 18.36, 19, HIGH, TOP, 9.2, 10.7, { ...flat, tint: 0xe8dcc8 });
  // top lane
  bench(k, [24.6, TOP, 5.6], -Math.PI / 2, 0x4a8ab0); item(k, "crates", 24.9, TOP, 10.3, -Math.PI / 2); lowWall(k, [19.2, 13.2], [21.6, 13.2], TOP, 0.95, paint("limewash", warm(1))); lowWall(k, [22.4, 21.6], [W, 21.6], TOP, 0.95, paint("limewash", warm(5)));  lowWall(k, [20.2, 32.6], [22.6, 32.6], TOP, 0.95, paint("limewash", warm(3))); crates(k, [22.9, TOP, 34.4], 0.8, 4); bench(k, [24.6, TOP, 16.8], -Math.PI / 2, 0x4a8ab0); k.prop("planter_pot_clay", 24.6, TOP, 12.6, 2); lampPost(k, [24.7, TOP, 21.9], -Math.PI / 2, { h: 5.4 });
  // wires: far too many of them
  const wire = (g: Kit, a: V3, b: V3) => { for (let i = 0; i < 3; i++) g.cable([a[0], a[1] - i * 0.16, a[2] + i * 0.3], [b[0], b[1] - i * 0.12, b[2] - i * 0.4], 0.3 + i * 0.14, 0.011); };
  // this one is drawn from rod to rod over the roof, not through somebody's bedroom
  instead(k, () => wire(k, [-17, 5.8, 30], [-7, 6.8, 33.2]), (g) => wire(g, [-16.4, HIGH + 1.5, 31.4], [-7.6, HIGH + 1.5, 31.6]));
  for (const [a, b] of [[[-7, 5.9, 26], [-4, 8.7, 34]], [[6, 8.8, 24], [9, 11.6, 27]], [[-24.6, 6.4, 12.4], [-17, 5.8, 15]], [[-24.6, 6.4, 12.4], [-24.6, 6.4, 36.4]], [[-24.6, 6.4, 36.4], [-17, 5.8, 31]], [[19, 11.6, 27], [25, 13, 24]], [[19, 11.6, 24], [25, 12.4, 18]]] as [V3, V3][]) wire(k, a, b);
  // washing between the houses, over people's heads
  const wash = (a: V3, b: V3, n: number) => { k.cable(a, b, 0.12); for (let i = 0; i < n; i++) { const t0 = (i + 0.15) / n, t1 = (i + 0.85) / n, P = (t: number, d: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.1 - d, a[2] + (b[2] - a[2]) * t], d = k.rand(0.5, 1.0); k.drape(P(t0, 0), P(t1, 0), P(t1, d), P(t0, d), 0.05, [k.pick([0xf4ece0, 0xe8705a, 0x5a8ed0, 0xf6cf5c, 0x8cc890, 0xf0a8a0])]); } };
  wash([-7, 5.7, 24], [-4, 5.7, 23.6], 3); wash([6, 8.6, 32.4], [9, 8.6, 32], 3); wash([-7, 5.8, 31.4], [-4, 5.7, 34.4], 4); wash([19.2, 11.6, 30], [24.6, 11.5, 21.9], 7);
}
/** Every roof is somebody's next storey: rods waiting for it, a tank, washing, a dish. All of it can be hidden behind. */
function roofs(k: Kit) {
  const brick = (x: number, y: number, z0: number, z1: number, h = 1) => k.slab("oldBrick", x - 0.1, x + 0.1, y, y + h, z0, z1, { ...flat, tint: 0xffe8dc }), at = { a: HIGH, b: TOP, c: TOP + H };
  // A1: a tin patio over the road, and a room built right across the low alley
  starter(k, -7.6, at.a, 14.6); tin(k, { x0: -17.5, x1: -13.4, z0: 14.2, z1: 18.6, y: at.a + 2.55, fall: 0.35, down: "x-", posts: [[-16.5, at.a, 14.6], [-13.7, at.a, 14.6], [-16.5, at.a, 18.2], [-13.7, at.a, 18.2]] }); tankOf(k, -15.6, at.a, 17.2); dish(k, -16.4, at.a, 19.4); brick(-12.6, at.a, 15.4, 18.2); k.prop("plastic_monobloc_chair_01", -14.4, at.a, 15.8, 2.2);
  gallery({ k, side: "x-", at: -17 }, 18.8, 21.7, LOW, 0.95, { tint: 0xf4ece0 }); breeze({ k, side: "x-", at: -17 }, 20.3, LOW + 0.05, 1.5, 2.1, warm(1));
  const over = FLAKED; k.slab(over.surf, -7.35, -3.95, HIGH - 0.02, HIGH + 2.35, 19.5, 21.7, { ...flat, tint: over.tint }); k.slab("concrete", -7.4, -3.9, HIGH - 0.24, HIGH, 19.4, 21.8, { ...flat, tint: 0xd8ccc0 }); tin(k, { x0: -7.5, x1: -4, z0: 19.2, z1: 22, y: HIGH + 2.75, fall: 0.3, down: "x-" });
  for (const side of ["z-", "z+"] as const) { const f: Face = { k, side, at: side === "z-" ? 19.5 : 21.7 }; surround(f, -5.5, HIGH + 0.95, 1.4, 1.05, { m: paint("concrete", STONE), sill: true, inside: false }); glazing(f, "lattice", -5.5, HIGH + 0.95, 1.4, 1.05, 0.01, warm(1)); }
  // A2, and a workshop under tin on the roof of A3
  starter(k, -7.6, at.a, 31.4); starter(k, -16.4, at.a, 31.4); tankOf(k, -14.8, at.a, 30.4); brick(-12.4, at.a, 28.6, 31.5); bay({ k, side: "x-", at: -17 }, 26.7, LOW + 0.05, 2.8, 2.6, 1, paint("limewash", warm(2)), { frame: 0x3f7a70, props: ROAD });
  tankOf(k, -15.6, LOW, 37); dish(k, -16.3, LOW, 33.2); item(k, "crates", -16.4, LOW, 35, Math.PI / 2); k.slab("oldBrick", -13, -12.8, LOW, LOW + 2.2, 32.9, 37.1, { ...flat, tint: 0xffe8dc }); tin(k, { x0: -13.2, x1: -7.05, z0: 32.7, z1: 37.3, y: LOW + 2.75, fall: 0.35, down: "x-", posts: [[-7.4, LOW, 33], [-7.4, LOW, 37], [-10.2, LOW, 33], [-10.2, LOW, 37]] }); item(k, "bench", -12.7, LOW, 35, Math.PI / 2); pallet(k, [-9, LOW, 33.8], 0.2, { load: "boxes" });
  // B1
  starter(k, -3.4, at.b, 24.4); starter(k, -3.4, at.b, 16.6); tankOf(k, -2.6, at.b, 18.4); dish(k, 5.4, at.b, 16.6); brick(0.2, at.b, 17.4, 20.4); k.prop("boombox", 0.2, at.b + 1, 18.8, 1.2); gallery({ k, side: "x-", at: -4 }, 22.3, 24.9, HIGH, 0.8, { tint: 0xf4ece0 });
  // the bar, and its terrace, shaded with whatever was over
  const bar: Face = { k, side: "x-", at: -4 }; shopfront(bar, 28.9, LOW + 0.95, 1.1, 1.35, warm(4), 0.9); seen(k, (g) => hatch({ ...bar, k: g }, 28.9, LOW + 0.95)); for (const z of [28.5, 29.3]) { k.cyl("wood", -4.45, LOW, z, 0.05, 0.05, 0.7, 8, { solid: false, tint: 0x9a7a5c }); k.cyl("wood", -4.45, LOW + 0.7, z, 0.18, 0.18, 0.06, 12, { solid: false, tint: warm(1) }); }
  tin(k, { x0: 0.6, x1: 6.5, z0: 27.8, z1: 32, y: HIGH + 2.62, fall: 0.16, down: "x-", posts: [[0.9, HIGH, 28.3], [0.9, HIGH, 31.8], [5.8, HIGH, 28.3], [5.8, HIGH, 31.8]], tint: 0xe8f0f0 }); k.prop("outdoor_table_chair_set_01", 2.6, HIGH, 30.2, 0.4); k.prop("planter_pot_clay", -3.4, HIGH, 32.4, 0); k.prop("planter_pot_clay", 5.2, HIGH, 28.6, 0); bulbs(k, [0.9, HIGH + 2.3, 28.3], [-3.6, HIGH + 1.7, 32.6], 8, 0.3, 5);
  // C1, C2's balcony, C3 and the room over the high alley
  tankOf(k, 12.6, TOP, 15.4); starter(k, 9.6, TOP, 14.6); k.slab("rosePlaster", 14.6, 18.4, TOP, TOP + 2.2, 16.4, 19.6, { ...flat, tint: plan.by(0xffe8dc, 0xe0ecf4) }); tin(k, { x0: 14.3, x1: 18.7, z0: 16.1, z1: 19.95, y: TOP + 2.62, fall: 0.35, down: "z-" }); shopfront({ k, side: "z-", at: 16.4 }, 16.5, TOP, 1.8, 2, warm(1)); breeze({ k, side: "x-", at: 14.6 }, 18, TOP + 0.9, 1.6, 1);
  gallery({ k, side: "x-", at: 9 }, 26.7, 30.6, TOP, 1.1, { gap: [28.6, 30.4], tint: warm(1) });
  skyRoom(k, 6, 9, 35, 37.4, TOP, paint("limewash", warm(1)), 0xf4ece0); starter(k, 9.6, TOP, 38); tankOf(k, 17.6, TOP, 37); brick(13.4, TOP, 33, 36.4); dish(k, 10, TOP, 32); tin(k, { x0: 14.2, x1: 18.6, z0: 31.2, z1: 34.6, y: TOP + 2.6, fall: 0.3, down: "z+", posts: [[14.5, TOP, 34.4], [18.3, TOP, 34.4]] }); k.prop("sofa_02", 16.4, TOP, 32, 0);
  tankOf(k, 17.8, at.c, 28); starter(k, 9.6, at.c, 23.6); starter(k, 18.4, at.c, 30.4); dish(k, 9.8, at.c, 27); brick(13.2, at.c, 24, 26.8); k.prop("plastic_monobloc_chair_01", 11.2, at.c, 24.4, 2.4);
  // painted edges where the jumps are
  takeoff(k, [-7.12, 16.4], [-7.12, 18.4], HIGH); takeoff(k, [-10, 21.88], [-8, 21.88], HIGH); takeoff(k, [-10, 25.12], [-8, 25.12], HIGH); takeoff(k, [-7.12, 29], [-7.12, 31], HIGH); takeoff(k, [5.88, 17], [5.88, 19], TOP); takeoff(k, [9.12, 17], [9.12, 19], TOP); takeoff(k, [-3.88, 29], [-3.88, 31], HIGH); takeoff(k, [15, 23.12], [17, 23.12], TOP + H); takeoff(k, [-3.88, 16.5], [-3.88, 18.3], HIGH);
  takeoff(k, [3.4, 24.88], [5.2, 24.88], TOP); takeoff(k, [7.98, 28.7], [7.98, 30.3], TOP); takeoff(k, [18.88, 23.9], [18.88, 25.7], TOP + H); takeoff(k, [18.88, 5.2], [18.88, 7.2], TOP + H);
}

/** The walls nobody's house is behind. */
function odds(k: Kit) {
  weather({ k, side: "x-", at: -17 }, { from: 0, to: 14, y0: ROAD, y1: LOW - 0.28, wall: paint("limewash", warm(5)), tags: 0, clutter: 0.3, pipes: 0, brick: 0, seed: seed(30), gaps: [{ at: 3.6, w: 4.4, lo: 0, hi: 2.45, door: true }, { at: 10.2, w: 4.6, lo: 0, hi: 2.45, door: true }] });
  for (const [side, z] of [["z-", 34.94], ["z+", 37.4]] as const) weather({ k, side, at: z }, { from: 6, to: 9, y0: TOP, y1: TOP + 2.3, wall: paint("limewash", warm(1)), above: 0, tags: 0.4, clutter: 0, pipes: 0, coat: 0, seed: seed(31), gaps: [{ at: 7.5, w: 1.6, lo: TOP + 0.85, hi: TOP + 2.2 }] });
  const plain = { y0: TOP, y1: TOP + 2.4, wall: paint("limewash", warm(3)), tags: 0, clutter: 0, pipes: 0, cracks: 1 }; weather({ k, side: "z-", at: 42.5 }, { ...plain, from: 19, to: 21.4, seed: seed(32) }); weather({ k, side: "z+", at: 42.8 }, { ...plain, from: 19, to: 21.4, seed: seed(33) }); weather({ k, side: "z+", at: 45.15 }, { ...plain, from: 22.8, to: W, seed: seed(34) });
}

// ---------------------------------------------------------------- only one of each
function middle(k: Kit) {
  // the station: the line comes to a stop here, and so does the way along the top
  const station = indoors(k, { x0: 9, x1: 19, z0: -8.4, z1: 8.4, y: HIGH, ...lives((a) => a).station, stairs: [stair("z+", 10.4), stair("z-", 10.4)], roof: "terracotta" }, () => building(k, { x0: 9, x1: 19, z0: -8.4, z1: 8.4, y: HIGH, floors: 2, style: HALL, doors: [["x-", 5, 0, { bare: true }], ["x-", -5, 0, { bare: true }], ["x-", 0, 1, { w: 2.2, bare: true }], ["x+", 5, 1, { w: 2, bare: true }], ["x+", -5, 1, { w: 2, bare: true }]], windows: [["x-", 4.6, 1], ["x-", -4.6, 1]], stairs: [{ side: "z+", from: 10.4, toward: "+" }, { side: "z-", from: 10.4, toward: "+" }], head: "open", dress: ["office", "empty"], gaps: [["x-", 0, 2.4], ["x+", 6.2, 2.2], ["x+", -6.2, 2.2]] }));
  age(station, { "x-": HIGH, "x+": TOP, "z-": HIGH, "z+": HIGH }, { grime: 0.6, streaks: 0.5, cracks: 0.3, brick: 0, coat: 0, tags: 0, clutter: 0.3, pipes: 0.5, seed: 40, keep: [keep("x-", -3.4, 3.4, 9, 12.5)] });
  // tickets, and somewhere to wait
  k.box("limewash", 14, HIGH, 0, 2.4, 2.72, 2.6, { tint: 0x7cc4d0, bevel: 0, draw: { min: [0, -0.03, 0] } }); k.box("limewash", 14, HIGH, 0, 2.5, 0.9, 2.7, { solid: false, tint: 0xe8705c, bevel: 0.02, draw: { min: [0, -0.015, 0] } }); for (const e of [-1, 1]) { k.box("pane", 14, HIGH + 1.1, e * 1.31, 1.5, 1, 0.04, { solid: false, bevel: 0 }); k.box("woodLight", 14, HIGH + 1.02, e * 1.45, 1.7, 0.06, 0.34, { solid: false }); instead(k, () => bench(k, [17.9, HIGH, e * 2.4], -Math.PI / 2, 0xc8583c), (g) => (e > 0 ? luggage(g, [17.9, HIGH, 2.4]) : bench(g, [17.9, HIGH, -2.4], -Math.PI / 2, 0xc8583c))); for (const x of [11.2, 12.4]) { k.box("paint", x - 0.2, HIGH, e * 3.1, 0.24, 1, 1, { tint: 0xe8705c, bevel: 0.03 }); } bulbs(k, [9.4, HIGH + 2.6, e * 3], [18.6, HIGH + 2.6, e * 3], 9, 0.2, 12); k.prop("planter_pot_clay", 9.7, HIGH, e * 2.8, 1); }
  // the wheel it all runs round
  instead(k, () => { k.cyl("paint", 14, TOP + 1.9, 0, 1.7, 1.7, 0.22, 24, { solid: false, tint: 0xe8705c }); k.cyl("paint", 14, TOP + 1.75, 0, 1.45, 1.45, 0.5, 24, { solid: false, tint: 0x4a5056 }); }, (g) => bullwheel(g, [14, TOP + 1.88, 0], 1.7, 0xe8705c)); k.cyl("paint", 14, TOP, 0, 0.4, 0.3, 2.3, 14, { tint: 0xf4ece0 }); k.box("paint", 14, TOP, 0, 1.6, 0.9, 1.6, { tint: 0x4a5056, bevel: 0.04 });
  for (const z of [-3, 3]) lowWall(k, [12, z], [15, z], TOP + H, 0.95, paint("limewash", 0xe8705c)); signboard({ k, side: "x-", at: 9 }, "MORRO ALTO", 0, TOP + 2.52, 0.62, { board: paint("wood", 0xf4ece0), ink: 0xc83a30 });
  terminus(k); pylon(k);
  catwalk(k, [[9.2, TOP + 0.01, 0], [6.4, TOP + 0.01, 0]], 1.8);
  bus(k, [-22.6, 0, 0], 0, { tint: 0xe8705c }); for (const z of [-3.4, 3.4]) k.prop("concrete_road_barrier", -18.6, 0, z, Math.PI / 2);
  // a wall at the end of the top lane's middle, where somebody painted the team
  k.slab("limewash", W, W + 0.4, TOP, TOP + 3, -1.5, 1.5, { ...flat, tint: 0x3fa070 });
  signboard({ k, side: "x-", at: -17 }, "OFICINA DO TIO", 0, LOW + 0.12, 0.4, { board: paint("wood", 0x2f6f80) });
  for (const [z, a, c] of [[17, "PASTEL", "SUCO"], [36.4, "PADARIA", "MERCADO"]] as const) { signboard({ k, side: "x-", at: -17 }, a, z, 2.72, 0.3, { board: paint("wood", 0xc83a30) }); signboard({ k, side: "x-", at: -17 }, c, -z, 2.72, 0.3, { board: paint("wood", 0x2f6f80) }); }
  for (const [z, name, tint] of [[30.6, "CHOPP GELADO", 0xc83a30], [-30.6, "CAFE DO MORRO", 0x2f6f80]] as const) signboard({ k, side: "x-", at: -4 }, name, z, LOW + 2.5, 0.24, { board: paint("wood", tint) }); signboard({ k, side: "x-", at: W - 0.12 }, "SALAO DO MORRO", -39.2, TOP + 3.62, 0.26, { board: paint("wood", 0xe8705c) });
  // nobody gets round behind the town, or under it
  repaint(k, () => outside(k), ({ n, lo, hi }) => (n[1] < -0.95 || (lo[0] > 33 && n[0] > 0.95) || (hi[0] < -27 && n[0] < -0.95) || (lo[2] > 63 && n[2] > 0.95) || (hi[2] < -63 && n[2] < -0.95) ? [] : null));
  kites(k);
  // nobody leaves: walls outside the map, and a lid well over the pylon
  k.clip(-W - 3, -W - 0.02, -2, 30, -END - 3, END + 3); k.clip(W + 6.9, W + 9, -2, 30, -END - 3, END + 3); for (const s of [-1, 1]) k.clip(-W - 3, W + 9, -2, 30, Math.min(s * (END + 6.9), s * (END + 9)), Math.max(s * (END + 6.9), s * (END + 9))); k.clip(-W - 3, W + 9, 29, 30, -END - 9, END + 9);
}
/** The pylon by the pitch: a deck half way that the cabins stop at, and a nest over the arms for anybody with a hook. */
const NEST = 15.6;
function pylon(k: Kit) {
  const x = 5.2, red = 0xe8705c, white = 0xf4ece0; lattice(k, x, LOW + 1.4, 0, TOP - LOW - 1.5, 2.6, 2.2, { tint: red, leg: 0.18 }); lattice(k, x, TOP, 0, 15, 1.1, 0.7, { tint: white, leg: 0.13, bay: 1.5 });
  landing(k, 1.1, 6.5, TOP, -DECK, DECK, { tint: 0x4a5056 }); for (const e of [-1, 1]) { rail(k, [3.8, TOP, e * (DECK - 0.04)], [6.5, TOP, e * (DECK - 0.04)], "iron", red); rail(k, [6.46, TOP, e * (DECK - 0.04)], [6.46, TOP, e * 0.95], "iron", red); k.slab("paint", 1.12, 1.2, TOP, TOP + 0.95, e > 0 ? 0.5 : -DECK, e > 0 ? DECK : -0.5, { tint: red }); }
  for (const e of [-1, 1]) { beam(k, paint("paint", red), [x, CABLE + 0.75, e * 0.32], [LINE - 0.4, CABLE + 0.35, e * 0.32], 0.16, 0.26); beam(k, paint("paint", red), [x, CABLE + 0.75, e * 0.32], [8.8, CABLE + 0.35, e * 0.32], 0.16, 0.26); beam(k, paint("paint", red), [x, CABLE - 1.2, e * 0.32], [LINE, CABLE + 0.2, e * 0.32], 0.09); beam(k, paint("paint", red), [x, CABLE - 1.2, e * 0.32], [8.4, CABLE + 0.2, e * 0.32], 0.09); } for (const q of [LINE, 8.4]) for (const z of [-1.1, -0.4, 0.4, 1.1]) k.cyl("paint", q - 0.06, CABLE + 0.1, z, 0.2, 0.2, 0.12, 14, { roll: -Math.PI / 2, solid: false, tint: 0x4a5056 }); for (const q of [LINE, 8.4]) k.box("paint", q, CABLE + 0.3, 0, 0.14, 0.16, 2.6, { solid: false, tint: red });
  landing(k, x - 1.6, x + 1.6, NEST, -1.6, 1.6, { tint: 0x4a5056 }); for (const e of [-1, 1]) { k.slab("paint", x - 1.6, x + 1.6, NEST, NEST + 0.95, e * 1.6 - 0.04, e * 1.6 + 0.04, { tint: white }); k.slab("paint", x + e * 1.6 - 0.04, x + e * 1.6 + 0.04, NEST, NEST + 0.95, e > 0 ? -1.6 : -1.6, e > 0 ? 1.6 : 0.2, { tint: red }); }
  k.cyl("lampAmber", x, TOP + 15, 0, 0.12, 0.1, 0.24, 10, { solid: false });
}
/** Somebody's kids are still out. */
function kites(k: Kit) {
  for (const [x, y, z, t, hx, hz] of [[-12, 25, 9, 0xe04a3a, -9, 34], [-2, 29, -16, 0xf4c838, 0, -35], [10, 31, 22, 0x3a8ac8, 14, 34], [-20, 23, -28, 0x3fa070, -12, -29], [16, 27, -6, 0xf08a3a, 14, -33]] as const) { const s = 0.62, a: V3[] = [[x, y + s, z], [x + s * 0.8, y, z + 0.1], [x, y - s, z], [x - s * 0.8, y, z + 0.1]]; k.poly("cloth", a, [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], t, false, false); for (let i = 0; i < 5; i++) k.box("cloth", x + Math.sin(i * 1.3) * 0.12, y - s - 0.35 - i * 0.32, z, 0.12, 0.2, 0.02, { ...flat, solid: false, tint: i % 2 ? t : 0xf4ece0, yaw: i }); k.cable([x, y, z], [hx, 6.5, hz], 1.4, 0.005); }
}

// ---------------------------------------------------------------- bots
function fights(b: Homes) {
  const far = { marksman: true };
  plan.guard(b.a1.windows[1]!); plan.guard(b.b1.windows[1]!, { every: 1, ...far }); plan.guard(b.a2.windows[1]!); plan.guard(b.c2.windows[1]!, far); plan.guard([b.a1.doors[1]![1]!]); plan.guard([b.b1.doors[0]![1]!]);
  // roofs, looking down the hill's length
  plan.post([-11.8, HIGH, 16.6], [-11, HIGH, 14.9]); plan.post([1, TOP, 18.8], [1.6, TOP, 16.9], far); plan.post([10.6, TOP, 16.8], [11, TOP, 14.9]); plan.post([14.4, TOP + H, 25], [14.6, TOP + H, 23.8], far); plan.post([-9, HIGH, 30.6], [-9, HIGH, 26.4]); plan.post([12, TOP, 33.6], [12, TOP, 32]);
  // the house that's going up, and its slab
  plan.post([-2.9, HIGH, 37.5], [-3, HIGH, 35.7]); plan.post([-2.9, TOP, 37], [-3, TOP, 34.7], far);
  plan.row(ROAD, {}, [-23.8, 24.6, -21.2, 24.8], [-18.4, 27.6, -20.4, 27], [-24, 41.8, -21.6, 41], [-18.4, 35.8, -20.2, 35.2], [-15.4, 7, -14.6, 5]);
  plan.row(LOW, {}, [-12, 6.8, -9.8, 6.4], [-2, 8.6, -4.2, 8], [-6.3, 24.7, -5.1, 24.2], [-4.6, 27.6, -5.6, 26.8]);
  plan.row(HIGH, {}, [8.4, 4.6, 8, 2.6], [8.2, 10, 8, 7.4], [8.3, 30.4, 7, 30], [6.7, 25.2, 8, 24.8], [10, 13, 8.4, 12.6]);
  plan.row(TOP, {}, [20.4, 14.2, 22.4, 13.6], [23.8, 22.6, 21.8, 22.2], [21.4, 33.6, 23.4, 33.2]);
}
/** Down to the middle in one's own half, then the same way out through the other. */
const across = (l: V3[]): V3[] => [...l, ...l.map(([x, y, z]): V3 => [x, y, -z]).reverse()];
const stacked: MapPlan = {
  ...lit("tropical", -1.25, { exposure: 0.66 }), id: "stacked", sound: { music: "souk", bed: "rooftops" },
  bounds: { min: [-26, -1.6, -56], max: [26, 28, 56] },
  wide: { cell: 0.5, roof: 12.6, reach: 1.1, snipers: 3 }, uniform: { enemy: 0x2e3a5c, friend: 0xf4ece0 },
  lanes: plan.lanes(
    across([[-3, LOW, 48], [-6, LOW, 52], [-8.4, LOW, 52], [-14.4, 0, 52], [-18.4, 0, 48.6], [-20.6, 0, 42], [-20.6, 0, 28], [-20.6, 0, 14], [-20, 0, 2]]),
    across([[0, LOW, 48], [-3.3, LOW, 44], [-5.4, LOW, 40], [-5.4, LOW, 28], [-5.4, LOW, 20], [-5.6, LOW, 14], [-5, LOW, 4]]),
    across([[10, HIGH, 49], [9.9, HIGH, 43.6], [7.6, HIGH, 40], [7.5, HIGH, 28], [7.5, HIGH, 18], [8, HIGH, 11], [8.1, HIGH, 2]]),
    across([[12, HIGH, 47], [17, HIGH, 44.4], [18.1, HIGH, 45], [18.1, TOP, 50.3], [21, TOP, 50.3], [22.1, TOP, 43.8], [21.8, TOP, 34], [22, TOP, 20], [22, TOP, 6]]),
    across([[-3, LOW, 48], [-8.4, LOW, 52], [-14.4, 0, 52], [-18.4, 0, 48.6], [-19, 0, 30], [-18.4, 0, 16.6], [-14, 0, 16.6], [-11.4, 0, 15], [-13.6, 0, 9], [-13.6, 0, 2]]),
  ),
  spawns: plan.spawns([[-0.6, LOW, 45.2], [-1.4, LOW, 52], [-4.8, LOW, 49], [2.2, LOW, 50.6], [9, HIGH, 51.6], [11, HIGH, 45.4], [15.4, HIGH, 48], [7.6, HIGH, 45.6]]),
  posts: plan.posts, menu: { pos: [-19, 12.5, 27], look: [6, 6, -6] },
  ambience: [{ cue: "traffic", at: [-27, 0, 0], radius: 45, gain: 0.35 }, { cue: "creak", at: [LINE, 10, 0], radius: 18, gain: 0.6 }, { cue: "wind", at: [5, 14, 0], radius: 50, gain: 0.4 }],
  build: (k) => plan.build(k, half, middle),
};
export default stacked;
