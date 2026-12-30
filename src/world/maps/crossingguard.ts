import { aglow, instead, seen } from "../parts/hand";
import type { Kit, MapPlan } from "../kit";
import type { SurfaceId } from "../surfaces";
import { building, chimney, mass, skyline, STYLES, type Built, type Style } from "../parts/buildings";
import { beam, IRON, paint, pole, prism, STONE, type Face, type Rect, type V2, type V3 } from "../parts/forms";
import { birch, broadleaf, bush, clump, cypress, ivy } from "../parts/green";
import { clamp, noise, smooth } from "../parts/ground";
import { inked } from "./crossingguard/inked";
import { item, pendant, seating, signboard as sharedSignboard } from "../parts/inside";
import { column, lowWall } from "../parts/masonry";
import { lit } from "../parts/moods";
import { Plan } from "../parts/plan";
import { bus, car, van } from "../parts/vehicles";
import { landing, rail, stairs, takeoff, tunnel } from "../parts/ways";
import { tank } from "../parts/steel";
import { barrels, barriers, bench, crate, fence, gravestone, lampPost, sandbags as bags, stoneWall } from "../parts/yard";
import { across as overLane, attic, balconies, bar, crest, portico, quoins, shade, turret, unfinished } from "./crossingguard/houses";
import { crossing, wire } from "./crossingguard/crossing";
import { hopscotch, lollipop, orpheum, stop, stripes, under } from "./crossingguard/kerbside";
import { grubby, scars } from "./crossingguard/scars";
import { altar, bed, candle, coped, drift, garage, hymns, paving, shedFront, shelter, tombFront } from "./crossingguard/outdoors";
import { drawBoxes } from "./crossingguard/joints";
import { bank, hotel, plainer, runner } from "./crossingguard/rooms";
import { coping, packed, square, thin } from "./crossingguard/thin";
import { parked } from "./crossingguard/trams";
import { strewn } from "./crossingguard/rubble";
import { flats, heap, lean, steeple } from "./crossingguard/wrecks";
import { tubes } from "../parts/lamps";

/*
 * One long street running downhill, and a team on each side of it. x runs up the hill from the picture house to the church, z across the road.
 * South (z > 0) is drawn and mirrored. From the bottom, each side has a shop, a block of flats with its front off, a hotel on the corner, the avenue, a bank on the other corner, more flats, and the churchyard.
 * Ways over: the picture house steps, behind the lower tram, through the tram across the middle, the subway under it, behind the fallen steeple, and through the church.
 */
const plan = new Plan("mirror"), KERB = 0.12, FRONT = 9, BACK = 21, END = 50, X0 = -74, X1 = 86;
/** Height of the hill. Flat at both ends, where the picture house and the church stand. */
const hill = (x: number) => { const t = clamp((x + 60) / 114); return 8.3 * (t * 0.86 + 0.14 * smooth(0, 1, t)); };
const HOLES: [x: number, z: number, r: number, deep: number][] = [[-49, 1.5, 2.6, 0.7], [-13, 4.6, 1.9, 0.5], [27, 3.6, 2.4, 0.65], [-26, 42, 2.4, 0.6], [30, 41, 2.2, 0.6], [-64, 27, 2.6, 0.8], [62, 24, 2.2, 0.6]];
const soft = (x: number, z: number) => { const a = Math.abs(z); return a <= BACK + 0.5 || Math.abs(x) <= 10 ? 0 : (noise(x / 5, a / 5) - 0.5) * 0.34 * smooth(BACK + 0.5, BACK + 4, a) * smooth(10, 13, Math.abs(x)); };
const crater = (x: number, z: number) => { let s = 0; const a = Math.abs(z); for (const [u, v, r, d] of HOLES) { const far = r * 1.6, dx = x - u, dz = a - v; if (dx > far || dx < -far || dz > far || dz < -far) continue; const q = Math.hypot(dx, dz) / r; s = s - d * smooth(1, 0.15, q) + d * 0.28 * smooth(0.8, 1.05, q) * smooth(1.6, 1.05, q); } return s; };
const y = (x: number, z: number) => { const a = Math.abs(z), paved = a >= 6 && a < FRONT && (x < -10 || x > 10) && x < 55; return hill(x) + soft(x, z) + crater(x, z) + (paved ? KERB : 0); }, land = { y };
/** The road and the pavement as they're drawn, flat between the corners of a metre grid: a brick on `y` hangs over every dip. */
const lain = (x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z), s = x - i, t = z - j, h = (p: number, q: number) => hill(p) + soft(p, q) + crater(p, q), h0 = h(i, j), h1 = h(i + 1, j + 1), up = y(x, z) - hill(x) - soft(x, z) - crater(x, z); return up + (t > s ? h0 + t * (h(i, j + 1) - h0) + s * (h1 - h(i, j + 1)) : h0 + s * (h(i + 1, j) - h0) + t * (h1 - h(i + 1, j))); };
const on = (x: number, z: number, up = 0): V3 => [x, y(x, z) + up, z], floorAt = (x: number) => hill(x) + KERB + 0.04;

// ---------------------------------------------------------------- the buildings, from the bottom of the hill
const SHOP: Rect = [-70, -58, FRONT, BACK], LOW: Rect = [-53, -37, FRONT, BACK], HOTEL: Rect = [-32, -10, FRONT, BACK], BANK: Rect = [10, 30, FRONT, BACK], HIGH: Rect = [35, 51, FRONT, BACK], WELL: Rect = [7, 9, 12, 18];
const H = { low: 4.1, hotel: 3.4, bank: 4, high: 3.3 }, F = { shop: floorAt(-64), low: floorAt(-45), hotel: floorAt(-21), bank: floorAt(20), high: floorAt(43), church: hill(60) + 0.06 };
const SUB = hill(8) - 3.45, WIRES = [-46, -33, 11, 34];
// The wooden rails on the signs project over the ends of the painted board.
const signboard = (...args: Parameters<typeof sharedSignboard>) =>
  drawBoxes(args[0].k, (s, _x, _y, _z, _w, h) => s === "wood" && h === 0.05 ? { min: [0, -0.006, 0], max: [0, 0.006, 0] } : undefined, () => sharedSignboard(...args));
const sandbags = (k: Kit, on: typeof land, line: V2[], rows: number) => packed(k, line, () => bags(k, on, line, rows));
/** Every floor in every building, for telling what lies on one. Nothing in the subway counts, since people look up out of it. */
const STOREYS: [Rect, number[]][] = [[LOW, [0, 1, 2, 3].map((i) => F.low + i * H.low)], [HOTEL, [0, 1, 2, 3].map((i) => F.hotel + i * H.hotel)], [BANK, [0, 1, 2].map((i) => F.bank + i * H.bank)], [HIGH, [0, 1, 2, 3].map((i) => F.high + i * H.high)]];
const floorUnder = (x: number, up: number, z: number) => {
  const a = Math.abs(z);
  if (x < X0 || x > X1 || a > END || (x > 6.6 && x < 9.4 && a < 18.4)) return null;
  for (const [r, floors] of STOREYS) {
    if (x <= r[0] - 1.4 || x >= r[1] + 1.4 || a <= r[2] || a >= r[3]) continue;
    for (let i = floors.length - 1; i >= 0; i--) if (floors[i]! <= up + 0.05) return floors[i]!;
    break;
  }
  return up > hill(x) + 2 ? null : y(x, z);
};

function ground(k: Kit) {
  // The field reads the same one-metre samples for adjacent vertices and their normals.
  const stride = X1 - X0 + 3, dents = new Float64Array(stride * (END + 2)), heights = new Float64Array(dents.length);
  const at = (x: number, z: number) => x - X0 + 1 + Math.abs(z) * stride;
  for (let x = X0 - 1; x <= X1 + 1; x++) {
    const grade = hill(x);
    for (let z = 0; z <= END + 1; z++) {
      const i = at(x, z), dent = crater(x, z);
      dents[i] = dent;
      heights[i] = grade + soft(x, z) + dent;
    }
  }
  const lay = (s: SurfaceId, [a, b, c, d]: Rect, tint: number, up = 0, holes: Rect[] = []) => {
    const r = (tint >> 16) / 255, g = ((tint >> 8) & 255) / 255, bl = (tint & 255) / 255;
    k.field(s, { x0: a, z0: c, step: 1, nx: b - a, nz: d - c }, (x, z) => heights[at(x, z)]! + up, (x, z) => {
      const v = 0.84 + 0.3 * noise(x / 4, z / 4) - 0.25 * smooth(-0.05, -0.4, dents[at(x, z)]!);
      return [r * v, g * v, bl * v];
    }, { skip: holes.length ? (x, z) => holes.some((h) => x >= h[0] && x < h[1] && z >= h[2] && z < h[3]) : undefined });
  };
  const houses = [SHOP, LOW, HOTEL, BANK, HIGH], tower: Rect = [55, 64, 0, 4], nave: Rect = [64, 84, 0, 8];
  lay("cobble", [X0, 55, 0, 6], 0xc8c0bc); lay("concrete", [X0, -10, 6, FRONT], 0xe8dccc, KERB); lay("concrete", [10, 55, 6, FRONT], 0xe8dccc, KERB);
  lay("cobble", [-10, 10, 6, 34], 0xd0c8c0, 0, [WELL]); lay("cobble", [X0, -10, FRONT, 23], 0xb8b0a4, 0, houses); lay("cobble", [10, 55, FRONT, 23], 0xb8b0a4, 0, houses); lay("cobble", [55, 60, 0, 12], 0xd8d0c8, 0, [tower]); lay("meadow", [60, X1, 0, 12], 0xd8d8c0, 0, [tower, nave]); lay("meadow", [55, X1, 12, 34], 0xd8d8c0);
  lay("meadow", [X0, -10, 23, 34], 0xe0dcc4); lay("meadow", [10, 55, 23, 34], 0xe0dcc4); lay("gravel", [X0, X1, 34, 39], 0xd8ccc0); lay("cracked", [X0, X1, 39, END], 0xc8b8a4);
  // kerbs, tram lines and gutters all follow the hill
  const run = (m: SurfaceId, a: number, b: number, z: number, w: number, h: number, up: number, tint: number, solid = false) => { for (let x = a; x < b - 0.01; x += 2.5) { const e = Math.min(b, x + 2.5); beam(k, paint(m, tint), [x, hill(x) + up + h, z], [e, hill(e) + up + h, z], w, h, solid); } };
  for (const [a, b] of [[X0, -10], [10, 55]] as const) run("limewash", a, b, 6.02, 0.24, 0.3, -0.16, 0xd8d0c4, true); seen(k, (g) => { for (const [a, b] of [[X0, -10], [10, 55]] as const) paving(g, a, b, 6, FRONT, y, 0.024); const gate = (x: number) => x > -10 && x < 10; for (const [at, sides] of [[34, [-1]], [39, [1]]] as const) drift(g, "x", at, X0, X1, sides, y, 0xd8ccc0); for (const [a, b] of [[X0, -10], [10, 55]] as const) drift(g, "x", 23, a, b, [-1, 1], y, 0xc8bca8, gate); drift(g, "z", 60, 0, 12, [-1, 1], y, 0xc8bca8, (_x, z) => z < 5); }); for (const z of [0.72]) run("plating", X0, 30, z, 0.09, 0.05, -0.02, 0x7a7470);
  for (const x of [-3.4, -1.6]) k.slab("plating", x - 0.045, x + 0.045, hill(x) + 0.005, hill(x) + 0.03, 0, 34, { bevel: 0, solid: false, tint: 0x7a7470 });
  // the crossing everybody is told to use
  instead(k, () => { for (let z = 0.55; z < 6; z += 1.1) k.slab("limewash", 3, 6.2, hill(4.6) + 0.02, hill(4.6) + 0.03, z, z + 0.55, { bevel: 0, solid: false, tint: 0xe8e4dc }); }, (g) => { stripes(g, 3, 6.2, [0, 1, 2, 3, 4].map((i): V2 => [0.55 + i * 1.1, 1.1 + i * 1.1]), (x) => hill(x)); hopscotch(g, 28.6, 7.2, y); });
}

// ---------------------------------------------------------------- the street
const HOTEL_ST = (): Style => ({ ...STYLES.tenement, storey: H.hotel, window: { ...STYLES.tenement.window, every: 4.4 }, wall: paint("oldBrick", plan.by(0xffffff, 0xf0dcc8)), base: { ...paint("enamel", plan.by(0x3f6a58, 0x7a3a3a)), high: 0.7 }, inner: paint("limewash", 0xf0e4d0) });
const BANK_ST = (): Style => ({ ...STYLES.townhouse, storey: H.bank, wall: paint(plan.by("sandstone", "limewash"), plan.by(0xf4e8d8, 0xf0e0c0)), roof: { kind: "flat", m: paint("tarRoof") }, window: { ...STYLES.townhouse.window, shutters: undefined, boxes: 0, every: 4.9 }, quoins: false, arch: true });
interface Street { hotel: Built; bank: Built; low: ReturnType<typeof flats>; high: ReturnType<typeof flats> }
function hotelDraw(s: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, o?: Parameters<Kit["box"]>[7]) {
  const run = H.hotel * 1.42, step = run / Math.round(H.hotel / 0.19);
  // The last tread covers the end of the open stringer.
  if (s === "parquet" && x === 0 && w === 1.38 && Math.abs(z + d / 2 - run) < 1e-6 && Math.abs(d - step) < 1e-6) return { max: [0, 0, 0.006] as V3 };
  // The balcony covers the band above the front door.
  if (s === "limewash" && Math.abs(z - 8.97) < 1e-6 && w === 22 && h === 0.15) return { min: [0, 0.006, 0] as V3 };
  // The open door swings into the wainscot. Set the leaf in front of it.
  if (s === "wood" && w === 1.74 && d === 0.06 && Math.abs(y - F.hotel) < 1e-6 && x < -21 && z > FRONT && z < FRONT + 0.5 && o?.solid === false) return { max: [0, 0, 0.006] as V3 };
}
function street(k: Kit): Street {
  const hotel = drawBoxes(k, hotelDraw, () => building(k, { x0: HOTEL[0], x1: HOTEL[1], z0: FRONT, z1: BACK, y: F.hotel, floors: 3, style: HOTEL_ST(), doors: [["z-", -21, 0, { w: 1.8 }], ["z+", -21], ["x+", 17, 0, { h: 3 }], ["x-", 14.6, 1]], windows: [["z-", -27, 1], ["z-", -14, 1], ["z-", -21, 2], ["x+", 12.6, 1], ["z+", -14, 1]], stairs: [{ side: "x-", from: 19.6, toward: "-" }], walls: [["z", -17.4, [12.6]], ["z", -17.4, [16], 1], ["z", -24.6, [16], 1]], dress: ["tavern", "bedroom", null], gaps: [["x+", 12, 2.2]], blank: ["x-"], chimneys: [[-12, 19.4]] }));
  const bank = building(k, { x0: BANK[0], x1: BANK[1], z0: FRONT, z1: BACK, y: F.bank, floors: 2, style: BANK_ST(), doors: [["z-", 20, 0, { w: 1.9 }], ["z+", 20], ["x-", 17, 0], ["x+", 14.6, 1]], windows: [["z-", 14, 1], ["z-", 25.5, 1], ["x-", 12.4, 1], ["z+", 14, 1]], stairs: [{ side: "z+", from: 28.9, toward: "-" }], walls: [["z", 16.6, [14]], ["z", 18.4, [16], 1]], dress: ["office", "home"], clear: [[21, 30, 12.8, 16.4]], gaps: [["x-", 12, 2.2]], blank: ["x+"] });
  const low = flats(k, { x0: LOW[0], x1: LOW[1], z0: FRONT, z1: BACK, y: F.low, storey: H.low, wall: paint(plan.by("limewash", "blue"), plan.by(0xe8b09a, 0xffe8dc)), keep: "x0", papers: plan.by([paint("whiteTile"), paint("ochre", 0xffe8a8), paint("blue", 0xc8e4ec), paint("rosePlaster", 0xffc8c0), paint("limewash", 0xb8d0a0), paint("ochre", 0xf0c890)], [paint("whiteTile"), paint("rosePlaster", 0xffc8b0), paint("limewash", 0xe8c860), paint("blue", 0xb0d8e8), paint("ochre", 0xffe0b0), paint("limewash", 0xa8c8b0)]), side: [["x1", 14.6, 1], ["x0", 17.4, 0]], frame: 0xe9e2d4 });
  const high = flats(k, { x0: HIGH[0], x1: HIGH[1], z0: FRONT, z1: BACK, y: F.high, storey: H.high, wall: paint(plan.by("ochre", "limewash"), plan.by(0xfff0dc, 0xf0dcd0)), keep: "x1", papers: [paint("limewash", 0xa8c8c0), paint("whiteTile"), paint("rosePlaster", 0xffd0b8), paint("limewash", 0xf0d070), paint("blue", 0xd0e8f0), paint("ochre", 0xffe0b0)], side: [["x0", 14.6, 1], ["x1", 17.4, 0]], frame: 0xe9e2d4 });
  // somebody left a light on where no daylight gets in: the hotel's top floor and the flats' ground floors
  for (const [x, z] of [[-13.5, 15], [-21, 14.5], [-28, 14.5]] as const) pendant(k, x, F.hotel + 3 * H.hotel - 0.3, z, 0.4, 12);
  for (const [[x0, x1], top] of [[LOW, F.low + H.low], [HIGH, F.high + H.high]] as const) for (const q of [0.27, 0.73]) pendant(k, x0 + (x1 - x0) * q, top - 0.3, 17, 0.4, 12);
  // the fronts, on the pavement, sloping up to the first floor
  for (const [f, top] of [[low, F.low + H.low], [high, F.high + H.high]] as const) { const c = (f.gone[0] + f.gone[1]) / 2 + f.dir * 0.8; heap(k, [c - 5.6, c + 5.6], [3.4, 13.6], y, top - 0.02, (x, z) => { const side = smooth(5.2, 2.5, Math.abs(x - c) + 1.1 * (noise(x / 1.6, z / 1.6) - 0.5)), up = clamp((z - 4.2) / 7.5); return side * up * (z > 11.9 ? smooth(13.4, 11.9, z) : 1); }, f.papers); lean(k, [c + 3.7, y(c + 3.7, 5.4) + 0.5, 5.6], 2.6, 3, 0.4, -0.5); lean(k, [c - 4, y(c - 4, 6) + 0.35, 6], 2.2, 2.6, -0.5, -0.32, "oldBrick", 0xf0dcd0); beam(k, paint("wood", 0x9a7a5c), [c - 2.8, y(c, 5) + 0.3, 4.6], [c - 4.4, top - 0.7, 11], 0.2, 0.26); beam(k, paint("wood", 0x8a6a50), [c + 4.8, y(c, 5) + 0.1, 6.8], [c + 2.7, top + 0.4, 11.6], 0.2, 0.26); }
  // over the alleys, a storey up
  alley(k, LOW[1], F.low + H.low, HOTEL[0], F.hotel + H.hotel); alley(k, BANK[1], F.bank + H.bank, HIGH[0], F.high + H.high);
  const south = plan.side > 0, corner = bar(k, SHOP, F.shop, 6.5, south); for (const x of [-67.5, -60.5]) { k.cyl("lampAmber", x, F.shop + 2.72, 8, 0.12, 0.16, 0.2, 10, { solid: false }); pole(k, paint("enamel", IRON), [x, F.shop + 2.9, 8], [x, F.shop + 3.2, 8], 0.02); k.lamp([x, F.shop + 2.5, 8], 0xffeedd, 12, 8); } overLane(k, [SHOP[1], LOW[0], 11.8, 16.2], F.shop + 3.3, south); chimney(k, -60, F.shop + 6.4, 18); k.slab("blocks", SHOP[0], SHOP[1], F.shop - 2, F.shop, FRONT, BACK, { bevel: 0, tint: 0xc8bcb0 });
  // the street has climbed since these side doors were hung: a step up out of the hotel, and one down from the bank
  k.slab("blocks", -10.95, -10, F.hotel - 0.1, (F.hotel + hill(-10)) / 2, 16.2, 17.8, { bevel: 0.02, tint: 0xd8d0c6 }); k.slab("blocks", -10.2, -9.96, F.hotel - 0.1, hill(-10) + 0.02, 16.2, 17.8, { bevel: 0.01, tint: 0xd8d0c6 }); k.slab("blocks", 9.25, 10, hill(10) - 0.2, (F.bank + hill(10)) / 2, 16.1, 17.9, { bevel: 0.02, tint: 0xd8d0c6 });
  // a way up to its roof, by the yard
  landing(k, -69, -65, F.shop + 2.2, 21, 23.4, { kind: "wood", legs: F.shop }); landing(k, -64.4, -60.6, F.shop + 4.3, 21, 23.2, { kind: "wood", legs: F.shop }); crate(k, on(-70.2, 22.6), 1.15, 0.1);
  for (const r of [HOTEL, BANK]) k.slab("blocks", r[0], r[1], hill(r[0]) - 1, (r === HOTEL ? F.hotel : F.bank) - 0.02, r[2], r[3], { bevel: 0, tint: 0xc0b8b0 });
  // the hotel: a turret on the crossing, balconies, and the staff's bit of roof
  turret(k, -10.4, F.hotel + H.hotel + 0.1, 9.3, 1.75, 9.4, south ? paint("oldBrick") : paint("limewash", 0xf0dcc8), south ? paint("roof") : paint("enamel", 0x5f9a80)); balconies(k, FRONT, [[-21, F.hotel + H.hotel, 4.4], [-27, F.hotel + 2 * H.hotel, 2.6], [-14.4, F.hotel + 2 * H.hotel, 2.6]]);
  const roof = F.hotel + 3 * H.hotel; if (south) { shade(k, [-22.4, -16.4, 14.6, 19], roof, 0xb8c8c0); tank(k, -26.6, roof, 18.2, { legs: 1.7 }); } else { shade(k, [-27.6, -23, 14.6, 19], roof, 0xd8a890); tank(k, -18, roof, 18.2, { legs: 1.2, steel: true, tint: 0xc8d4cc }); }
  // the bank: a terrace on columns, something grand over the door, and the floor they were adding
  quoins(k, BANK, F.bank, 0.5, F.bank + 2 * H.bank, STONE); portico(k, 20, FRONT, 6.3, F.bank, F.bank + H.bank, south ? 0xf4e8d8 : 0xe8dcc8); crest(k, 20, FRONT, F.bank + 2 * H.bank, 3.6, BANK_ST().wall, !south); unfinished(k, [11.2, 18.6, 13.4, 19.8], F.bank + 2 * H.bank);
  // and somebody's attic over the end of each block that still stands
  const attics = [attic(k, [LOW[0], LOW[0] + 4.4, FRONT, FRONT + 5.8], low.tops[3]!, paint(plan.by("limewash", "blue"), plan.by(0xe8b09a, 0xffe8dc)), south), attic(k, [HIGH[1] - 4.4, HIGH[1], FRONT, FRONT + 5.8], high.tops[3]!, paint(plan.by("ochre", "limewash"), plan.by(0xfff0dc, 0xf0dcd0)), !south)] as [Built, Built];
  // what people hung on the fronts, and where one house leans on the next, so nothing's painted across it
  const up = (side: "x-" | "x+", y: number) => ({ side, at: 14.6, w: 2.7, lo: y - 0.3, hi: y + 2.5 }), step = F.hotel + H.hotel, lobby = F.bank + H.bank;
  scars({ low, high, hotel, bank, bar: corner, attics, hidden: { low: [["x-", 11.3, 16.7]], bar: [["x+", 11.3, 16.7]] }, keep: {
    low: [up("x+", F.low + H.low)], high: [up("x-", F.high + H.high)],
    hotel: [up("x-", step), { side: "z-", at: -20.8, w: 21, lo: F.hotel + 2.1, hi: step + 0.1 }, { side: "z-", at: -21, w: 4.6, lo: step - 0.3, hi: step + 1.1 }, ...[-27, -14.4].map((at) => ({ side: "z-" as const, at, w: 2.8, lo: step + H.hotel - 0.3, hi: step + H.hotel + 1.1 })), { side: "z-", at: -11, w: 2.6, lo: step - 1, hi: roof + 2 }, { side: "x+", at: 10, w: 2.6, lo: step - 1, hi: roof + 2 }],
    bank: [up("x+", lobby), { side: "z-", at: 20, w: 7.7, lo: lobby - 0.7, hi: lobby + 0.1 }],
  } }, south);
  return { hotel, bank, low, high };
}
/** Two balconies a long step apart. `a` belongs to the house below, `b` to the one above. */
function alley(k: Kit, a: number, ya: number, b: number, yb: number) {
  landing(k, a - 0.02, a + 1.35, ya, 13.4, 15.8, { kind: "steel", rails: ["z0", "z1"], draw: { min: [0.024, 0, 0] } }); landing(k, b - 1.35, b + 0.02, yb, 13.4, 15.8, { kind: "steel", rails: ["z0", "z1"], draw: { max: [-0.024, 0, 0] } }); takeoff(k, [a + 1.28, 13.8], [a + 1.28, 15.4], ya); takeoff(k, [b - 1.28, 13.8], [b - 1.28, 15.4], yb);
  for (const z of [13.6, 15.6]) { beam(k, paint("enamel", IRON), [a, ya - 1, z], [a + 1.2, ya - 0.1, z], 0.07); beam(k, paint("enamel", IRON), [b, yb - 1, z], [b - 1.2, yb - 0.1, z], 0.07); }
  // and a line of washing under them that's been out since it started
  const h = Math.max(ya, yb) + 2.2; k.cable([a, h, 18.4], [b, h, 18.4], 0.2); for (const [t, c] of [[0.24, 0xf0e8d8], [0.5, 0xb85a48], [0.76, 0x7a9aa8]] as const) { const x = a + (b - a) * t; k.drape([x - 0.5, h - 0.14, 18.4], [x + 0.5, h - 0.14, 18.4], [x + 0.5, h - 1.25, 18.4], [x - 0.5, h - 1.25, 18.4], 0.06, [c]); }
}

// ---------------------------------------------------------------- the avenue, and what's behind the houses
function avenue(k: Kit) {
  // down to the subway: two ways out of the same hole would be one too many
  const m = paint("whiteTile", 0xe8ece4), g = hill(8); stairs(k, 8, SUB, 12, "z+", 1.96, g - SUB, { run: 5.95, m: paint("concrete", 0xd8d4cc) }); for (const x of [6.88, 9.12]) k.slab(m.surf, x - 0.12, x + 0.12, SUB - 0.3, g + 0.02, 11.9, 18, { bevel: 0, tint: m.tint }); k.slab(m.surf, 6.9, 9.1, SUB + 2.35, g + 0.02, 11.75, 12, { bevel: 0, tint: m.tint, draw: { min: [0, -0.012, 0], max: [0, 0, 0.012] } }); for (const [a, b] of [[[6.9, g, 18], [6.9, g, 12]], [[9.1, g, 18], [9.1, g, 12]], [[6.9, g, 12], [9.1, g, 12]]] as [V3, V3][]) rail(k, a, b, "iron"); for (const x of [6.9, 9.1]) { pole(k, paint("enamel", IRON), [x, g, 18.1], [x, g + 2.9, 18.1], 0.05); } beam(k, paint("enamel", 0x2f5a8a), [6.8, g + 3, 18.1], [9.2, g + 3, 18.1], 0.1, 0.42);
  // the stop, whose roof is a step up to the tram's
  const f = hill(-2.5); for (const [x, z] of [[-4.2, 10.4], [-0.8, 10.4], [-4.2, 12.8], [-0.8, 12.8]] as const) pole(k, paint("enamel", 0x3a5a50), [x, f - 0.1, z], [x, f + 2.6, z], 0.06, true); k.slab("zinc", -4.6, -0.4, f + 2.6, f + 2.74, 10, 13.2, { tint: 0x8aa89c }); takeoff(k, [-3.4, 10.12], [-1.6, 10.12], f + 2.74); k.box("glass", -2.5, f + 0.4, 12.8, 3.2, 1.9, 0.05, { bevel: 0 }); seen(k, (g) => stop(g, -2.5, f, 12.8, plan.side > 0)); bench(k, [-2.5, f, 12.3], Math.PI);
  // the bus the south side drove across the road, which the north side also thought of
  bus(k, on(0, 29.5, 0.02), Math.PI / 2, { tint: plan.by(0xb8463a, 0x3a6a8a) }); sandbags(k, land, [[-10, 25.8], [-6.4, 25.4]], 5); sandbags(k, land, [[4.4, 24.6], [8.4, 25]], 5); barriers(k, land, [[-9.4, 20], [-5.4, 20.8]], "concrete"); crate(k, on(9.2, 22.4), 1.1, 0.2); crate(k, on(9.1, 23.6), 0.8, 0.5);
  for (const [x, z] of [[-9, 11], [9.4, 20.4], [-9, 22.6]] as const) lampPost(k, on(x, z), x < 0 ? Math.PI / 2 : -Math.PI / 2, { kind: "old" });
}
function yards(k: Kit) {
  // garden walls down the hill, each with somewhere to get through
  coping(k, () => { const brick = { s: "oldBrick" as const, tint: 0xf0dcd0, h: 1.7, w: 0.26 }; for (const [x, gap] of [[-57, 28.5], [-45, 25], [-33.6, 30], [-24.8, 26], [24, 29], [32.4, 25], [43, 30], [54, 26]] as const) { stoneWall(k, land, [[x, 21.6], [x, gap - 1.1]], { ...brick, worn: 0.25 }); stoneWall(k, land, [[x, gap + 1.1], [x, 33.6]], { ...brick, worn: 0.35, ivy: 0.4 }); } });
  for (const [a, b] of [[-73, -58.4], [-55, -47.4], [-43, -36], [-31, -23.4], [-18.6, -11], [11, 18], [22.4, 30], [34.6, 41], [45.4, 52]] as const) fence(k, land, [[a, 33.7], [b, 33.7]], { kind: "board", h: 1.45, worn: 0.4, tint: 0xc0a890 });
  // sheds, a shelter dug in under the beans, a greenhouse with no glass, a swing
  const shed = (x: number, z: number, w = 3.2) => { const g = y(x, z) - 0.2; k.slab("siding", x - w / 2, x + w / 2, g, g + 2.3, z - 1.4, z + 1.4, { tint: 0xd8c0a0, bevel: 0.03 }); prism(k, paint("tarRoof", 0xe0d8d0), "x", x - w / 2 - 0.15, x + w / 2 + 0.15, [[z - 1.65, g + 2.3], [z + 1.6, g + 2.3], [z + 1.6, g + 2.42], [z, g + 2.95], [z - 1.65, g + 2.42]]); k.box("wood", x, g + 0.2, z - 1.42, 1, 1.85, 0.06, { solid: false, tint: 0x8aa088 }); k.box("glass", x + w / 2 - 0.45, g + 1.2, z - 1.42, 0.5, 0.5, 0.05, { solid: false }); seen(k, (d) => shedFront({ k: d, side: "z-", at: z - 1.4 }, x, g + 0.2, w)); }; shed(-51, 31); shed(-14, 31.4); shed(38, 31.2); shed(14, 25.4, 2.8);
  for (const x of [-28, 48]) { const g = y(x, 26); instead(k, () => { prism(k, paint("corrugated", 0xb8c0b8), "z", 24.6, 27.4, [[x - 1.5, g - 0.1], [x - 1.45, g + 1], [x - 0.9, g + 1.65], [x + 0.9, g + 1.65], [x + 1.45, g + 1], [x + 1.5, g - 0.1]]); k.box("rubber", x, g, 24.58, 0.8, 1.4, 0.06, { solid: false, tint: 0x444444 }); }, (d) => shelter(d, x, g, 24.6, 27.4)); for (let i = 0; i < 9; i++) clump(k, [x + k.rand(-1, 1), g + 1.76, k.rand(24.9, 27.1)], "grass", 0.8); }
  const beds = (x: number, z: number) => { for (let j = 0; j < 3; j++) { const u = x + j * 1.3; instead(k, () => k.box("soil", u, y(u, z) - 0.06, z, 0.8, 0.2, 4, { solid: false, bevel: 0.06, tint: 0xc0a890 }), (g) => bed(g, u, z, y, j === 0 ? "cabbage" : j === 2 ? "beans" : "none")); if (j === 1) for (let i = 0; i < 6; i++) clump(k, on(u, z - 1.7 + i * 0.66, 0.1), j === 1 ? "flower" : "grass", 0.8); } }; beds(-41.6, 28); beds(-17.4, 25.4); beds(28, 29.6); beds(35.6, 24.6);
  { const x = 26.6, g = y(x, 25.4); for (const u of [-1.4, 1.4]) { for (const e of [-0.7, 0.7]) pole(k, paint("enamel", 0x8a4a40), [x + u, g - 0.1, 25.4 + e], [x + u, g + 2.2, 25.4], 0.04, true); } pole(k, paint("enamel", 0x8a4a40), [x - 1.4, g + 2.2, 25.4], [x + 1.4, g + 2.2, 25.4], 0.04); for (const u of [-0.6, 0.6]) { for (const e of [-0.2, 0.2]) k.cable([x + u + e, g + 2.2, 25.4], [x + u + e, g + 0.5, 25.4], 0); k.box("wood", x + u, g + 0.46, 25.4, 0.46, 0.05, 0.22, { solid: false, bevel: 0 }); } }
  broadleaf(k, on(-38.6, 24.6), { h: 7 }); birch(k, on(-60.6, 31), { h: 9 }); broadleaf(k, on(17.4, 31.6), { h: 6.4 }); birch(k, on(51.6, 31.4), { h: 8 }); bush(k, on(-24.4, 32.4)); bush(k, on(30.4, 32.2)); bush(k, on(-55.6, 24)); bush(k, on(-68, 32));
  k.prop("wooden_picnic_table", ...on(-48.8, 26.4), 0.4); k.prop("garden_gnome", ...on(-41.8, 31.9), 2); k.prop("football", ...on(23, 26.6)); k.prop("concrete_cat_statue", ...on(-23, 22, KERB), 3); k.prop("metal_trash_can", ...on(-12, 21.9), 1); k.prop("metal_trash_can", ...on(28, 21.8), 2); k.prop("trashbag", ...on(-13, 22), 1); k.prop("covered_car", ...on(-61.6, 25.4), 0.3); item(k, "crates", 41.6, y(41.6, 21.6), 21.2, 0);
  // the back lane, and the yards beyond it where people get up
  car(k, on(-39, 36.4), 1.62, { kind: "estate", flat: true }); van(k, on(27, 36.2), 1.5, { tint: 0xe0d8c4 }); barriers(k, land, [[-20, 37.6], [-15.8, 37.4]], "striped"); sandbags(k, land, [[13, 38], [18.4, 37.6]], 5); sandbags(k, land, [[-56, 38.2], [-51, 37.8]], 5); barrels(k, on(46, 38), 4); crate(k, on(-29, 38.4), 1.2, 0.2); crate(k, on(-27.7, 38.6), 0.9, 0.5); crate(k, on(52.4, 36.4), 1.1, 0.3);
  for (const [a, b, h] of [[-62, -56, 0], [-22, -14, 1], [18, 25, 0], [40, 47, 1]] as const) { grubby(mass(k, { x0: a, x1: b, z0: 41.6, z1: 45.8, y: hill((a + b) / 2) - 0.1, floors: 1, style: { ...STYLES.shed, storey: 3, wall: h ? paint("oldBrick", 0xf0e0d4) : paint("corrugated", 0xc8d0c4), roof: { kind: "flat", m: paint("tarRoof") } }, faces: ["x-", "x+", "z-", "z+"], doors: [["z-", (a + b) / 2, 0, { w: 2.6, h: 2.4, shut: true }]] })); seen(k, (g) => garage({ k: g, side: "z-", at: 41.6 }, (a + b) / 2, hill((a + b) / 2) - 0.1, (plan.side > 0 ? { [-62]: "PICKLES", [-22]: "TRAMWAYS", 18: "COAL - COKE", 40: "UNDERTAKER" } : { [-62]: "ICE", [-22]: "OMNIBUS", 18: "TIMBER", 40: "PIANOS" })[a], 2.4)); }
  lowWall(k, [-46, 43], [-40, 43], y(-43, 43) - 0.25, 1.2); lowWall(k, [31, 44], [36, 44], y(33, 44) - 0.2, 1.2); k.prop("portable_generator", ...on(3, 40), 0.4); bench(k, on(-6, 47.6), Math.PI); barrels(k, on(-9, 45), 3); item(k, "toolcart", 8, y(8, 49.6), 49.6, Math.PI); k.prop("wooden_picnic_table", ...on(3, 45.6), 0.2);
}
/** Graves on both sides of the church, and trees that were there before it. */
function churchyard(k: Kit) {
  drawBoxes(k, (s, _x, _y, _z, w, h, d) => s === "greyRock" && w === 0.72 && h === 0.18 && d === 0.14
    ? { min: [0, 0, -0.006], max: [0, 0, 0.006] } : undefined, () => {
    for (const [x, z, t] of [[64, 13, 0], [68, 12.6, 1], [72.4, 13.4, 2], [77, 12.8, 0], [66, 17.6, 3], [70.4, 18, 0], [75, 17.4, 1], [80, 18, 2], [63.4, 29, 0], [68.4, 28, 4], [73, 27.4, 0], [78, 28.4, 1], [81.6, 23.6, 0], [66, 32, 2], [75.6, 32, 0]] as const) gravestone(k, on(x + k.rand(-0.3, 0.3), z), k.rand(-0.1, 0.1) - Math.PI / 2, (["round", "cross", "slab", "obelisk", "angel"] as const)[t]);
  });
  cypress(k, on(61, 16.4), { h: 9 }); cypress(k, on(83, 14), { h: 10 }); broadleaf(k, on(80, 31), { h: 9 }); broadleaf(k, on(58.4, 22.6), { h: 8.4, tint: 0xf0dca0 }); lowWall(k, [56, 13.4], [60.6, 13.4], y(58, 13), 0.95, paint("rubbleWall")); lowWall(k, [57.4, 32.6], [62.4, 32.6], y(60, 32), 1.1, paint("rubbleWall"));
  // the family that paid for the steeple
  const g = y(71, 22.6), S = paint("castle", 0xe8e0d4); k.slab(S.surf, 68.6, 73.4, g - 0.4, g + 3, 20.6, 24.8, { tint: S.tint, bevel: 0.04 }); k.slab("limewash", 68.3, 73.7, g + 3, g + 3.25, 20.3, 25.1, { tint: STONE, bevel: 0.05 }); k.slab("rubber", 70.4, 71.6, g, g + 2.1, 20.54, 20.62, { solid: false, bevel: 0, tint: 0x3a4a44 }); seen(k, (d) => tombFront(d, 71, g, 20.6)); for (const x of [69, 70, 72, 73]) column(k, x, g, 20.2, 0.16, 3); crate(k, [67.6, g, 23], 1.2, 0.2); for (let i = 0; i < 90; i++) { const x = k.rand(56, 85), z = k.rand(13, 33.6); if (Math.abs(x - 71) > 3 || Math.abs(z - 22.6) > 3) clump(k, on(x, z), k.rand() < 0.2 ? "flower" : "grass", k.rand(0.7, 1.2)); }
  k.prop("gothic_statue", ...on(58.6, 27.4), -1.2);
}
function litter(k: Kit) {
  // in the street: what people left when they ran, and what they've put there since
  car(k, on(-41.6, 5.2), 1.75, { kind: "hatch", flat: true }); car(k, on(20.4, 4.4), 1.35, { kind: "saloon", flat: true }); sandbags(k, land, [[-20.6, 5.6], [-15.8, 5.2]], 5); sandbags(k, land, [[12, 6.6], [12.6, 2.6]], 5); sandbags(k, land, [[-55.6, 4.2], [-56, 8.4]], 5); barriers(k, land, [[-34, 3.4], [-31.4, 6.4]], "concrete"); barriers(k, land, [[31, 4.6], [35, 5.4]], "concrete");
  for (const [x, t] of [[-56.6, 1], [-34.6, 0], [32.6, 0], [53, 1]] as const) lampPost(k, on(x, 6.7), Math.PI, { kind: "old", tint: t ? undefined : 0x2a3a34 }); k.prop("utility_box_02", ...on(-28.6, 8.6), Math.PI); k.prop("metal_trash_can", ...on(13.4, 8.4), 0.3); k.prop("outdoor_table_chair_set_01", ...on(-15, 7.7), 0.4); k.prop("outdoor_table_chair_set_01", ...on(-26.6, 7.8), 1.9); k.prop("planter_box_01", ...on(-18, 8.5), 0); k.prop("planter_box_01", ...on(17.6, 8.5), 0); k.prop("planter_box_01", ...on(22.4, 8.5), 0); bench(k, on(27.6, 8.3), Math.PI); k.prop("hand_truck", ...on(31.4, 11), 0.7); k.prop("trashbag", ...on(-34, 11.4), 1); k.prop("trashbag", ...on(-34.6, 12), 2); barrels(k, on(-55.4, 12), 3); crate(k, on(-54.6, 19), 1.1, 0.2); crate(k, on(33.6, 20), 1.1, 0.4); crate(k, on(52.6, 12), 1.1, 0.1); crate(k, on(52.8, 13.2), 0.8, 0.4);
  const bits: V2[] = []; instead(k, () => { for (let i = 0; i < 150; i++) { const x = k.rand(X0, 54), z = k.rand(0.4, 9), s = 0.06 + 0.2 * k.rand() ** 3; k.box(k.pick(["oldBrick", "blocks", "limewash"] as const), x, y(x, z) - s * 0.2, z, s * k.rand(1, 2), s, s, { yaw: k.rand(0, 3), roll: k.rand(-0.3, 0.3), solid: false, bevel: 0, tint: 0xd8ccc0 }); bits.push([x, z]); } }, (g) => strewn(g, bits, lain, [paint("limewash", 0xe8b09a), paint("ochre", 0xfff0dc), paint("blue", 0xffe8dc)]));
  // awnings over the corner shops
  for (const [a, b, h, c] of [[-31, -23.6, F.hotel + 2.75, plan.by([0x3f6a58, 0xf0e8d8], [0x9a3f3a, 0xf0e8d8])], [-18.2, -10.6, F.hotel + 2.75, plan.by([0x3f6a58, 0xf0e8d8], [0x9a3f3a, 0xf0e8d8])]] as [number, number, number, number[]][]) k.drape([a, h, 9], [b, h, 9], [b, h - 0.55, 7.3], [a, h - 0.55, 7.3], 0.05, c, 9);
  // wires over the road, for the light. `middle` draws them
  for (const x of WIRES) instead(k, () => k.cable([x, hill(x) + 6.4, 0], [x, hill(x) + 7, 9], 0.12, 0.014), () => {});
}
function half(k: Kit) { ground(k); const s = street(k); hotel(k, s.hotel, plan.side > 0); bank(k, s.bank, plan.side > 0); avenue(k); yards(k); churchyard(k); litter(k); edges(k); fights(s); }

// ---------------------------------------------------------------- round the edge
/** The same style without the carving, for walls nobody gets close to. */
const plain = (id: keyof typeof STYLES, o: Partial<Style> = {}): Style => { const st: Style = STYLES[id]; return { ...st, quoins: false, bands: false, crown: undefined, ...o, window: { ...st.window, every: 6.6, shutters: undefined, boxes: 0 } }; };
function edges(k: Kit) {
  let i = 0; for (const [a, b, style, floors] of [[-86, -70, "tenement", 2], [-69, -56, "townhouse", 2], [-55, -40, "tenement", 3], [-39, -27, "cottage", 2], [-26, -11, "townhouse", 3], [-10, 9, "tenement", 3], [10, 23, "townhouse", 2], [24, 40, "tenement", 3], [41, 54, "townhouse", 2], [55, 69, "cottage", 2], [70, 88, "tenement", 2]] as const) mass(k, { x0: a, x1: b, z0: END + 0.4, z1: END + 9, y: hill(b) - 1.3, floors, style: plain(style, i++ % 2 ? {} : { wall: paint("limewash", k.pick([0xe8d8c0, 0xd8c8c0, 0xc8d0cc])) }), faces: ["z-"], ridge: "x", blank: [["z-", a, a + 1]] });
  for (let x = -74; x < 86; x += 8) k.slab("oldBrick", x, x + 8, hill(x) - 1, hill(x + 8) + 2.4, END, END + 0.35, { bevel: 0, tint: 0xe8d4c8 }); seen(k, (g) => coped(g, Array.from({ length: 20 }, (_, i) => [-74 + i * 8, Math.min(X1, -66 + i * 8), hill(-66 + i * 8) + 2.4]), END, y));
  for (const [a, b, f] of [[14, 26, 2], [27, 38, 3], [39, 50, 2]] as const) { mass(k, { x0: -84, x1: X0 - 0.4, z0: a, z1: b, y: -0.2, floors: f, style: plain(f === 3 ? "tenement" : "townhouse"), faces: ["x+"], ridge: "z" }); } k.slab("oldBrick", X0 - 0.35, X0, -1, 2.6, 13, END, { bevel: 0, tint: 0xe8d4c8 });
  k.slab("rubbleWall", X1, X1 + 0.6, 7, 11.4, 0, END, { bevel: 0, tint: 0xe8e0d4 }); for (const [x, z] of [[90, 4], [91, 13], [89.6, 21], [92, 30], [90, 40]] as const) broadleaf(k, [x, 8.2, z], { h: 11 + (z % 3), far: true });
}

// ---------------------------------------------------------------- the middle of the road
function church(k: Kit) {
  const S = paint("castle", 0xf0e6d8), Y = F.church, trim = paint("limewash", STONE), tall = 7.4, T = 0.9;
  const tower = building(k, { x0: 55, x1: 64, z0: -4.5, z1: 4.5, y: Y, floors: 3, style: { ...STYLES.castle, quoins: false, wall: S, storey: 4.2, thick: 0.6, inner: paint("castle", 0xf4ece0) }, doors: [["x-", 0, 0, { w: 2.2, h: 3.1 }], ["x+", 0, 0, { w: 2.2, h: 3 }], ["x-", 0, 1, { w: 1.8, h: 2.7, bare: true }], ["x+", 1.6, 1, { w: 1.5 }]], windows: [["x-", 0, 2, { w: 1.4, h: 2.1, sill: 0.95 }]], stairs: [{ side: "z-", from: 56.4, toward: "+" }], dress: [null, null, null], head: "open" }); quoins(k, [55, 64, -4.5, 4.5], Y, 1.1, Y + 12.6, 0xf0e8dc, "sandstone");
  for (const j of [0, 1, 2]) pendant(k, 60.5, Y + 4.2 * (j + 1) - 0.3, 0.8, 0.5, 12);
  // the stump: jagged corners where the steeple snapped off
  const top = tower.y.at(-1)!; for (const [x, z] of [[55.6, -3.9], [55.6, 3.9], [63.4, 3.9], [63.4, -3.9]] as const) for (let j = 0; j < 4; j++) k.box(S.surf, x + k.rand(-0.1, 0.1), top + j * 0.62, z, 1.25 - j * 0.22, 0.62, 1.25 - j * 0.24, { yaw: j * 0.05, tint: S.tint, bevel: 0.03 });
  // a clock with its hands at ten to
  k.cyl("limewash", 54.98, Y + 8.05, 0, 1.0, 1.0, 0.12, 24, { yaw: Math.PI / 2, pitch: -Math.PI / 2, tint: 0xf8f0e0, solid: false }); for (const [a, l, w] of [[1.05, 0.72, 0.05], [-0.55, 0.5, 0.08]] as const) beam(k, paint("enamel", IRON), [54.84, Y + 8.05, 0], [54.84, Y + 8.05 + Math.cos(a) * l, Math.sin(a) * l], w);
  // nave: four walls, half a roof
  const win = (x: number) => ({ at: x, w: 1.5, h: 3.4, sill: 2.4 });
  for (const s of [-1, 1]) { const z = s * (8 - T / 2); k.wall(S.surf, "x", z, 64, 72.4, Y - 1, Y + tall, T, [{ at: 67, w: 2, h: 2.7, sill: 1 }], { tint: S.tint }); k.wall(S.surf, "x", z, 76.4, 84, Y - 1, Y + tall, T, [{ ...win(80), sill: 3.4 }], { tint: S.tint }); k.slab(S.surf, 72.4, 76.4, Y - 1, Y - 0.02, z - T / 2, z + T / 2, { bevel: 0, tint: S.tint }); for (const e of [-1, 1]) for (let j = 0; j < 6; j++) { const w = 0.2 + 0.9 * k.rand() + (j > 3 ? (j - 3) * 0.35 : 0); k.box(S.surf, 74.4 + e * (2 - w / 2), Y + (j * tall) / 6, z, w, tall / 6, T, { bevel: 0.02, tint: S.tint }); } k.slab(trim.surf, 64, 72, Y + tall, Y + tall + 0.16, z - T / 2 - 0.08, z + T / 2 + 0.08, { tint: trim.tint }); k.slab(trim.surf, 76.8, 84, Y + tall, Y + tall + 0.16, z - T / 2 - 0.08, z + T / 2 + 0.08, { tint: trim.tint }); k.arch(S.surf, "x", z, 67, 2, Y + 1.9, Y + 2.72, T, 0.4, S.tint); for (const x of [65.4, 70.6, 77.6, 82.8]) { k.box(S.surf, x, Y - 1, s * 8.4, 0.9, 5.2, 0.9, { tint: S.tint, bevel: 0.04 }); prism(k, trim, "x", x - 0.5, x + 0.5, [[s * 7.9, Y + 4.2], [s * 8.95, Y + 4.2], [s * 7.9, Y + 5.4]]); } ivy(k, s > 0 ? [77, Y - 0.1, 8.02] : [83.8, Y - 0.1, -8.02], s > 0 ? [83.8, Y - 0.1, 8.02] : [77, Y - 0.1, -8.02], 5, { thick: 0.5 }); }
  k.wall(S.surf, "z", 64 - T / 2 + 0.45, -8, -4.5, Y - 1, Y + tall, T, [], { tint: S.tint }); k.wall(S.surf, "z", 64 - T / 2 + 0.45, 4.5, 8, Y - 1, Y + tall, T, [], { tint: S.tint }); k.wall(S.surf, "z", 84 - T / 2, -8, 8, Y - 1, Y + tall, T, [{ at: 0, w: 3.4, h: 4, sill: 3 }], { tint: S.tint }); k.arch(S.surf, "z", 84 - T / 2, 0, 3.4, Y + 4.1, Y + 6.02, T, 0.4, S.tint); k.slab("slab", 64, 84, Y - 0.3, Y, -8 + T, 8 - T, { bevel: 0, tint: 0xffffff, draw: { max: [-0.02, 0, 0] } }); k.slab("sandstone", 64, 79.6, Y, Y + 0.012, -8 + T, 8 - T, { bevel: 0, tint: 0xfff4e4 }); for (const [x, z] of [[66, 0], [70.6, 5.4], [70.6, -5.4], [78.6, 5.6], [78.6, -5.6]] as const) { if (z) { instead(k, () => { pole(k, paint("enamel", IRON), [x, Y, z], [x, Y + 1.5, z], 0.04); k.cyl("lampAmber", x, Y + 1.5, z, 0.05, 0.03, 0.14, 8, { solid: false }); }, (g) => { candle(g, [x, Y, z]); aglow(g, () => g.cyl("lampAmber", x, Y + 1.64, z, 0.018, 0.004, 0.08, 6, { solid: false })); }); } k.lamp([x, Y + (z ? 2 : 3.4), z], 0xffc890, 30, 10); }
  prism(k, S, "x", 83.1, 84, [[-8, Y + tall], [8, Y + tall], [0, Y + tall + 5.6]]); for (const x of [78.2, 81]) { for (const s of [-1, 1]) beam(k, paint("wood", 0x9a7a5c), [x, Y + tall, s * 7.4], [x, Y + tall + 5.1, 0], 0.26, 0.3); k.box("wood", x, Y + tall + 0.1 - 0.3 / 2, 0, 0.26, 0.3, 15.2, { yaw: 0, pitch: -0, tint: 0x9a7a5c, bevel: 0, solid: true, draw: { min: [0.006, 0, 0], max: [-0.006, 0, 0] } }); } for (const s of [-1, 1]) prism(k, paint("slate", 0xc8ccd4), "x", 78.4, 84.3, [[s * 8.4, Y + tall - 0.1], [0, Y + tall + 5.7], [0, Y + tall + 5.9], [s * 8.4, Y + tall + 0.16]]);
  for (const x of [68.6, 73, 77.4]) for (const s of [-1, 1]) column(k, x, Y, s * 4.6, 0.36, 5.6, { broken: x === 73, m: S });
  seating(k, 74.6, Y, 0, Math.PI / 2, 4, 6, { kind: "pew" }); k.slab("slab", 79.6, 83.1, Y, Y + 0.32, -5, 5, { tint: 0xe8e0d8 }); k.box("marbleRaw", 81.8, Y + 0.32, 0, 1, 1.05, 2.6, { tint: 0xf4ece0, bevel: 0.04 }); seen(k, (g) => { altar(g, 81.8, Y + 0.32); runner(g, [[64.2, 0], [79.5, 0]], Y + 0.008, 1.0, 0x7a2430); for (const s of [-1, 1] as const) hymns({ k: g, side: s > 0 ? "z-" : "z+", at: s * (8 - T) }, 78.4, Y + 1.5); }); heapIn(k, Y); lowWall(k, [66, -3.4], [66, -6], Y); lowWall(k, [66, 3.4], [66, 6], Y);
  return tower;
}
const heapIn = (k: Kit, Y: number) => { for (const s of [-1, 1]) heap(k, [72, 77], s > 0 ? [5.6, 10.8] : [-10.8, -5.6], () => Y - 0.1, Y + 0.75, (x, z) => smooth(2.4, 0.8, Math.abs(x - 74.4)) * smooth(2.6, 0.7, Math.abs(Math.abs(z) - 8.2)), [paint("castle", 0xf0e6d8)], 0xe0d4c4); };
function pictureHouse(k: Kit) {
  const st: Style = { ...STYLES.modern, storey: 4.4, wall: paint("limewash", 0xf0dcc0), upper: paint("limewash", 0xe8c8a8), base: { ...paint("enamel", 0x9a3f3a), high: 1.1 } }; mass(k, { x0: -86, x1: X0, z0: -13, z1: 13, y: 0.05, floors: 2, style: st, faces: ["x+", "z-", "z+"], blank: ["x+"] });
  k.slab("enamel", X0, -70.6, 3.5, 4.1, -7, 7, { tint: 0x9a3f3a, bevel: 0.05 }); for (const z of [-6.4, 6.4]) k.cyl("enamel", -71.2, 0, z, 0.2, 0.2, 3.5, 12, { tint: 0xe8dccb }); const f: Face = { k, side: "x+", at: -70.6 }; signboard(f, "LAST SHOWING - FOREVER", 0, 3.56, 0.3, { board: paint("enamel", 0xf4ecdc), ink: 0x2a2a2a }); for (const z of [-4.4, 0, 4.4]) { k.box("glass", X0 + 0.05, 0.1, z, 0.06, 2.6, 3, { solid: false, bevel: 0 }); for (const e of [-1.5, 0, 1.5]) k.box("enamel", X0 + 0.08, 0.05, z + e, 0.1, 2.7, 0.12, { solid: false, tint: 0xd8b04a, bevel: 0 }); } seen(k, (g) => orpheum(g, X0, -70.6));
  k.box("enamel", X0 + 0.5, 4.1, 0, 0.7, 6.4, 1.5, { tint: 0x2f5a6a, bevel: 0.05 }); k.box("enamel", X0 + 0.5, 10.5, 0, 0.9, 0.3, 1.8, { tint: 0xd8b04a }); lowWall(k, [-66, -3], [-66, 3], 0, 0.95); car(k, on(-62.6, 0.6), 0.5, { kind: "saloon", flat: true });
}
function middle(k: Kit) {
  const tower = church(k); pictureHouse(k); steeple(k, [53.4, hill(53.4) + 2.05, 0], [34.4, hill(34.4) + 0.3, 0], 2.2);
  const [a, b] = [-37, -25], c = (a + b) / 2; parked(k, [c, hill(c) + 0.03, 0], Math.PI / 2, -Math.atan((hill(b) - hill(a)) / 12), 12, { tint: 0x2f5f56, no: "7", to: "CHURCH", wakes: "SORRY", ads: ["orbit", "soap"] }); parked(k, [-2.5, hill(-2.5) + 0.03, 0], 0, 0, 15, { tint: 0xa8443a, no: "12", to: "DEPOT", wakes: "DING DING", ads: ["sardine", "moth"] }); for (const s of [-1, 1]) takeoff(k, [-3.4, s * 7.42], [-1.6, s * 7.42], hill(-2.5) + 3.09);
  tunnel(k, [8, SUB, -12], [8, SUB, 12], 2.2, 2.35, { kind: "concrete", lamps: false }); for (const z of [-9.6, -4.8, 0, 4.8, 9.6]) { tubes(k, 8, SUB + 2.27, z, 0.14, 0.07, 1.1); k.lamp([8, SUB + 1.9, z], 0xffe4c0, 26, 9); }
  // her sign. Nobody's had the heart to move it
  const g = hill(6.9); instead(k, () => { pole(k, paint("limewash", 0xf4ecdc), [6.9, g, 0], [6.9, g + 2.1, 0], 0.03); for (const [o, t, r] of [[0, 0xd8b04a, 0.42], [0.012, 0xc8402e, 0.38]] as const) for (const s of [-1, 1]) k.cyl("enamel", 6.9 + s * (0.012 + o), g + 2.45, 0, r, r, 0.012, 24, { yaw: Math.PI / 2, pitch: Math.PI / 2, solid: false, tint: t }); for (const s of [-1, 1]) signboard({ k, side: s > 0 ? "x+" : "x-", at: 6.9 + s * 0.04 }, "STOP", 0, g + 2.36, 0.17, { board: paint("enamel", 0xc8402e), ink: 0xf8f4ea }); }, (d) => lollipop(d, [6.9, g, 0], [7.6, hill(7.6), 0.6], 1.3)); k.prop("plastic_monobloc_chair_01", 7.6, hill(7.6), 0.6, 1.3); seen(k, (d) => under(d, 8, SUB, 1.1, 11.9)); sandbags(k, land, [[7.6, -2], [8.2, 0], [7.6, 2]], 4);
  for (const x of WIRES) wire(k, x, hill(x) + 6.4, hill(x) + 7, 9); crossing(k, [{ side: "z-", at: FRONT }, { side: "z+", at: -FRONT }], BANK[0] + 0.86, y(BANK[0] + 0.86, FRONT - 0.5));
  // names over doors
  for (const [s, hotel, bank] of [[1, "GRAND HOTEL", "SAVINGS AND LOAN"], [-1, "HOTEL ASTORIA", "POST OFFICE"]] as const) { const side = s > 0 ? "z-" : "z+"; signboard({ k, side, at: s * (FRONT - 1.04) }, hotel, -21, F.hotel + 2.73, 0.31, { board: paint("enamel", s > 0 ? 0x2f5a48 : 0x7a3030), ink: 0xf0d890 }); signboard({ k, side, at: s * 6.3 }, bank, 20, F.bank + H.bank - 0.53, 0.24, { board: paint("enamel", 0xe8dccb), ink: 0x3a3a3a }); signboard({ k, side: s > 0 ? "z+" : "z-", at: s * 18.16 }, "SUBWAY", 8, hill(8) + 2.62, 0.3, { board: paint("enamel", 0x2f5a8a), ink: 0xf8f4ea }); }
  skyline(k, { clear: [-94, 98, -66, 66], deep: 46, count: 34, high: [7, 15], y: -0.3, sides: ["x-", "z-", "z+"] }); skyline(k, { clear: [-94, 98, -66, 66], deep: 46, count: 24, high: [6, 11], y: 7.7, sides: ["x+"] }); k.slab("cobble", -300, X0, -0.9, -0.3, -300, 300, { bevel: 0, solid: false, draw: { max: [-0.006, 0, 0] } }); k.slab("meadow", X1, 300, 7.2, 7.8, -300, 300, { bevel: 0, solid: false });
  for (const s of [-1, 1]) k.clip(X0 - 3, X1 + 4, -3, 38, Math.min(s * (END + 0.02), s * (END + 3)), Math.max(s * (END + 0.02), s * (END + 3))); k.clip(X0 - 3, X0 - 0.02, 4.2, 38, -END, END); k.clip(X0 - 3, X0 - 0.02, -3, 4.2, 13, END); k.clip(X0 - 3, X0 - 0.02, -3, 4.2, -END, -13); k.clip(X1 + 0.02, X1 + 4, -3, 38, -END, END); k.clip(X0 - 3, X1 + 4, 37, 38, -END - 3, END + 3);
  const far = { marksman: true }; for (const s of [-1, 1]) { plan.post([57, tower.y[2]!, s * 2], [56.2, tower.y[2]!, s * 0.2], far);  plan.post([68, F.church, s * 5.6], [67, F.church, s * 7]); plan.post([-6, hill(-6), s * 9.4], [-6, hill(-6), s * 7.4]); plan.post([72, F.church, s * 2.6], [70.6, F.church, s * 1.2]); plan.post([-2.5, hill(-2.5) + 0.45, s * 3], [-3, hill(-2.5) + 0.45, s * 6.2]); }
}

// ---------------------------------------------------------------- bots
function fights({ hotel, bank, low, high }: Street) {
  const far = { marksman: true }, floor = (...l: [number, number, number, number][]) => { for (const [a, b, c, d] of l) plan.post(on(a, b), on(c, d)); }, front = (b: Built, i: number) => b.windows[i]!.filter((s) => s.out[1] < 0 || s.out[0] !== 0);
  plan.guard(front(hotel, 1)); plan.guard(front(hotel, 2), far); plan.guard(front(bank, 1)); plan.guard(hotel.doors[0]!.slice(0, 1)); plan.guard(bank.doors[0]!.slice(0, 1));
  plan.line([-30, FRONT], [-13.4, FRONT], hotel.y.at(-1)!, [0, -1], 3, far); for (const x of [13, 27]) plan.line([x - 1, FRONT], [x + 1, FRONT], bank.y.at(-1)!, [0, -1], 1, far);
  for (const f of [low, high]) { const u = f.mid + f.dir * 3.4, v = f.mid - f.dir * 1.6; plan.post([u, f.tops[1]!, 16.4], [u, f.tops[1]!, 13.8]); plan.post([v, f.tops[2]!, 17], [v, f.tops[2]!, 14.6], far); plan.post([u, f.tops[2]!, 17.6], [u, f.tops[2]!, 15]); plan.post([u, f.tops[3]!, 18.4], [u, f.tops[3]!, 17.2], far); plan.post([f.mid + f.dir * 1.6, f.tops[0]!, 16.4], [f.mid - f.dir * 5.6, f.tops[0]!, 11]); }
  floor([-54.4, 5.4, -53.4, 5], [-17.6, 7, -14.8, 6.2], [13.6, 4.8, 12.8, 1.6], [33.4, 6.6, 36, 6.6], [-31, 8, -33, 7.4], [-8, 27, -8.2, 24.4], [6.4, 26.4, 5.8, 23.6], [-57.6, 7.6, -56.6, 9.6], [58, 14.8, 58, 12.4], [66.6, 22, 66.4, 19.4], [-56, 31, -56.2, 28.4], [55, 28, 53.2, 26.2], [-34.4, 33, -34.6, 30], [21, 31, 19, 29]);
}
const across = (l: V3[]): V3[] => [...l, ...l.map((p): V3 => [p[0], p[1], -p[2]]).reverse()], way = (...l: V2[]): V3[] => l.map(([x, z]) => on(x, z)), at = (x: number, h: number, z: number): V3 => [x, h, z];
const crossingguard: MapPlan = {
  id: "crossingguard", sound: { music: "souk", bed: "quarry" }, bounds: { min: [X0 - 1, -2.4, -END - 1], max: [X1 + 1, 27, END + 1] }, ...lit("morning", -1.57, { shafts: 1.1 }),
  wide: { cell: 0.75, roof: 22, reach: 1.4 },
  lanes: [
    across([...way([-5, 41], [-7.6, 30], [-7.4, 20], [-6, 9]), ...way([-5, 7.6]), at(-2.5, hill(-2.5) + 0.45, 6)]),
    across([...way([5, 41], [7.4, 30], [6, 21], [8, 19.2]), at(8, SUB, 11), at(8, SUB, 3)]),
    across([...way([-34, 41], [-34.6, 36], [-34.6, 30], [-34.6, 22], [-34.6, 11], [-35, 7.6], [-40.6, 2.4])]),
    across([...way([32, 41], [32.6, 34.6]), ...way([31, 28], [32.4, 21.6], [32.4, 11], [33.4, 7.4], [32.8, 2])]),
    across([...way([48, 41], [56, 35.6], [57, 30], [56, 20], [62, 14], [67, 10.4]), at(67, F.church, 6), at(69.6, F.church, 1.4)]),
    across([...way([-52, 41], [-64, 36], [-57.6, 35.6], [-55.6, 28.4], [-55.6, 20], [-55.6, 11], [-58, 7.6], [-59, 3])]),
    across([...way([-21, 40], [-22, 36], [-22, 30], [-21, 22.4]), at(-21, F.hotel, 19.6), at(-21, F.hotel, 11), ...way([-21, 7.6], [-22, 2.4])]),
    across([...way([20, 40], [21, 35], [21, 27], [20, 22.4]), at(20, F.bank, 19.6), at(20, F.bank, 11), ...way([19, 7.6], [17, 2])]),
  ],
  spawns: plan.spawns([[-60, 47.6], [-57.4, 47.8], [-20.6, 47.6], [-17.8, 47.8], [-15, 47.6], [19.4, 47.6], [22, 47.8], [24.4, 47.6], [41.6, 47.6], [45, 47.8]].map(([x, z]) => on(x!, z!))),
  posts: plan.posts, menu: { pos: [-20, 12, -3], look: [40, 11, 3] },
  ambience: [{ cue: "wind", at: [59, 20, 0], radius: 40, gain: 0.7 }, { cue: "creak", at: [-2.5, 5, 0], radius: 16, gain: 0.6 }, { cue: "creak", at: [-45, 6, 14], radius: 14, gain: 0.5 }, { cue: "creak", at: [-45, 6, -14], radius: 14, gain: 0.5 }],
  build: (k) => { square(k, X0 - 0.4, X1 + 0.2, END + 0.3); plan.build(k, half, middle); plainer(k); inked(k); thin(k, { min: [X0 - 1, -2.4, -END - 1], max: [X1 + 1, 27, END + 1], sun: [-0.79, 0.61, 0], houses: [[...HOTEL, 0.34], [...BANK, 0.32], [...LOW, 0.34], [...HIGH, 0.34]], floor: floorUnder }); },
};
export default crossingguard;
