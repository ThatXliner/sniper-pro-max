/** Where zombies are played: the places to defend, with nothing in here but where things are, so the lobby's rules can read it without loading the horde. */
import { LOG_FRONT, LOG_REST, LOG_RING, SEAM, STONE_FRONT, STONE_OUTER, STONE_ROUND, type Seam, type Stuff } from "../world/maps/drawbridge/seams";

type V3 = [number, number, number];
/** A stretch of wall, gate or barricade that can be knocked down: the middle of its foot, the way across it, half its width and its height. */
export interface WardPlan { id: string; name: string; at: V3; /** radians: the way along it */ yaw: number; wide: number; tall: number; hp: number; /** it's at a ruin out in the field, so whoever comes through is no nearer to being in */ afield?: true; /** it's the weak place in a wall and nobody put it up: what it's made of, half how thick it is, and the two ends of the stretch that wears it down */ wall?: { of: Stuff; deep: number; from: [number, number]; to: [number, number] } }
/** What can be put up besides a barricade: a turret that looks after itself, one you climb onto and fire, a bench that sees to your gun, the radio that calls strikes down, the horn that brings the next wave on, the armory where you change what you carry, the med bay that heals you, and the flag the whole place is worked up under. Then the ruins out in the field that can be repaired. */
export const RUINS = ["tower", "farm"] as const, MACHINES = ["sentry", "gun", "bucket", "grenade", "bench", "radio", "horn", "armory", "medbay", "flag", ...RUINS] as const;
export type Ruin = (typeof RUINS)[number];
export type Machine = (typeof MACHINES)[number];
/** A spot where one of them can be built. `yaw` is the way it faces, counted like a player's. */
export interface Fixture { id: string; kind: Machine; name: string; at: V3; yaw: number; /** it stands out over the edge in front of it on an arm, so it can fire straight down past the battlements */ over?: true }
/** A place to defend on one map. */
export interface Base {
  map: string; /** how many times its flag has gone up when you get there */ step: number; /** what sort of place that makes it: what the waves and what can be built go by */ stage: number; /** what stands on the same ground once the flag goes up again */ next?: string; /** the ruins that have been repaired */ ruins: readonly Ruin[]; /** the middle of it, where zombies go with nobody left to go for */ core: V3; /** where the defenders start */ spawns: V3[];
  /** where zombies come from */ gates: V3[]; wards: WardPlan[]; /** the ways a behemoth can come, from where it rises to where it stops to batter the walls: it's too big for the ones the rest take */ lanes: V3[][]; /** and, for each of those, how near the middle the smaller sort of giant gets */ close: V3[]; /** the spots where turrets, benches and the radio can go up */ fixtures: Fixture[];
  /** where one sniper sees the most of the ways in, and the giants at the wall */ perch: V3; /** the place to fall back to, out of a giant's reach, with the longest look at whoever follows */ keep: V3; /** and once a ruin has been made good, which changes the ways they come, if that's another */ keepAfter?: V3; /** the campfire, where that isn't `FIRE`, or null for a place with none */ fire?: V3 | null;
}
const WARD_HP = 1000, TURN = Math.PI / 2;
/** Where they come out of the ground, the same for everything that stands here. */
const GATES: V3[] = [[-6, 0, -76], [6, 0, -76], [20, 0, -74], [34, 0, -66], [44, 0, -52], [-20, 0, -74]];
/** The ways the giants come, and how near the smaller ones get, before there's a moat or a siege tower to go round. */
const LANES: V3[][] = [[[0, 0, -82], [0, 0, -62], [1, 0, -34], [0, 0, -15]], [[18, 0, -78], [20, 0, -58], [18, 0, -34], [14, 0, -15]], [[-20, 0, -76], [-13, 0, -52], [-12, 0, -30], [-13, 0, -15]]], CLOSE: V3[] = [[0, 0, -3.2], [13, 0, -3.4], [-12, 0, -3.4]];
/** What's in the middle of all of them, in the same place each time, so it's still there when the place grows. */
const YARD: Fixture[] = [{ id: "sentry-yard", kind: "sentry", name: "Yard turret", at: [3.3, 0, 17.3], yaw: 0 }, { id: "bench-yard", kind: "bench", name: "Yard bench", at: [-4.3, 0, 14.3], yaw: Math.PI }, { id: "horn", kind: "horn", name: "Goat horn", at: [5, 0, 11.8], yaw: 0 }, { id: "armory", kind: "armory", name: "Armory", at: [6, 0, 15.4], yaw: TURN }, { id: "medbay", kind: "medbay", name: "Med bay", at: [-4, 0, 28], yaw: -TURN }], FLAG: Fixture = { id: "flag", kind: "flag", name: "Flag", at: [2.9, 0, 25.4], yaw: 0 }, RADIO: Fixture = { id: "radio", kind: "radio", name: "Radio", at: [-6.6, 0, 19.3], yaw: -TURN };
/** Where the campfire burns. */
export const FIRE: V3 = [0.2, 0, 30];
/** Where you stand to repair each ruin. */
const RUINED: Fixture[] = [{ id: "ruin-tower", kind: "tower", name: "Chapel tower", at: [31.6, 1.13, -53.5], yaw: 0 }, { id: "ruin-farm", kind: "farm", name: "Farm", at: [-15.5, 0.02, -44.4], yaw: 0 }];
/** The three ways into the ring of carts, and the two that aren't the gate in a wall of logs. */
const GAPS: WardPlan[] = [{ id: "west", name: "West gap", at: [-18.4, 0, 22.7], yaw: TURN, wide: 1.75, tall: 2, hp: WARD_HP }, { id: "east", name: "East gap", at: [18.4, 0, 26.7], yaw: TURN, wide: 1.75, tall: 2, hp: WARD_HP }, { id: "back", name: "Back gap", at: [0, 0, 45], yaw: 0, wide: 2, tall: 2, hp: WARD_HP }];
const LOG_GATE: WardPlan = { id: "gate", name: "Gate", at: [0, 0, 2], yaw: 0, wide: 1.85, tall: 3.1, hp: WARD_HP }, LOG_WARDS: WardPlan[] = [LOG_GATE, { id: "west-gate", name: "West gate", at: [-21, 0, 27], yaw: TURN, wide: 1.6, tall: 2.7, hp: WARD_HP }, { id: "postern", name: "Side door", at: [21, 0, 34], yaw: TURN, wide: 1.1, tall: 2.6, hp: WARD_HP }];
const LOG_GUNS: Fixture[] = [{ id: "gun-gate", kind: "gun", name: "Gate gun", at: [4.2, 1.95, 3.05], yaw: 0, over: true }, { id: "sentry-gate", kind: "sentry", name: "Gate turret", at: [-3.6, 1.95, 3.05], yaw: 0, over: true }];
const STONE_GATE: WardPlan = { id: "gate", name: "Gate", at: [0, 0, 1.3], yaw: 0, wide: 1.8, tall: 3.1, hp: WARD_HP }, STONE_WARDS: WardPlan[] = [STONE_GATE, { id: "west-gate", name: "West gate", at: [-25.7, 0, 27], yaw: TURN, wide: 1.5, tall: 3.2, hp: WARD_HP }, { id: "postern", name: "Postern", at: [25.7, 0, 38], yaw: TURN, wide: 1.05, tall: 2.6, hp: WARD_HP }];
const STONE_GUNS: Fixture[] = [{ id: "gun-gate", kind: "gun", name: "Gate gun", at: [0, 7, 1.2], yaw: 0, over: true }, { id: "sentry-gate", kind: "sentry", name: "Gate turret", at: [-8.6, 7, 1.2], yaw: 0, over: true }, { id: "sentry-breach", kind: "sentry", name: "East wall turret", at: [15, 7, 1.2], yaw: 0, over: true }, { id: "sentry-west", kind: "sentry", name: "West wall turret", at: [-16, 7, 1.2], yaw: 0, over: true }];
const BREACH: WardPlan[] = [{ id: "breach-w", name: "West breach", at: [18.85, 1.9, 1.3], yaw: 0, wide: 1.5, tall: 2.4, hp: WARD_HP }, { id: "breach-e", name: "East breach", at: [25.15, 1.9, 1.3], yaw: 0, wide: 1.5, tall: 2.4, hp: WARD_HP }], POSTERN: WardPlan = { id: "postern", name: "Postern", at: [34.7, 0, 38], yaw: TURN, wide: 1.1, tall: 2.6, hp: WARD_HP };
/** Up on the castle's walls and its gatehouse. */
const HIGH_GUNS: Fixture[] = [
  { id: "gun-breach", kind: "gun", name: "Breach gun", at: [21.4, 7, 1], yaw: 0, over: true }, { id: "gun-gate", kind: "gun", name: "Gatehouse gun", at: [0.3, 10.5, 0], yaw: 0, over: true }, { id: "gun-east", kind: "gun", name: "East wall gun", at: [27.8, 7, 1.2], yaw: 0, over: true },
  { id: "sentry-gate", kind: "sentry", name: "Gatehouse turret", at: [-5.3, 10.5, 0], yaw: 0, over: true }, { id: "sentry-breach", kind: "sentry", name: "Breach turret", at: [14.3, 7, 1.3], yaw: 0, over: true }, { id: "sentry-west", kind: "sentry", name: "West wall turret", at: [-15.3, 7, 1.3], yaw: 0, over: true },
], TOWER_BENCH: Fixture = { id: "bench-wall", kind: "bench", name: "Tower bench", at: [33, 7, 2.9], yaw: 0 };
const CASTLE_DEFENSES: Fixture[] = [
  { id: "bucket-breach", kind: "bucket", name: "Trench bucket", at: [23.6, 7, 1], yaw: 0, over: true },
  { id: "grenade-gate", kind: "grenade", name: "Grenade turret", at: [4, 10.5, 0], yaw: 0, over: true },
];
/** The same ways for the giants, but the one on the right goes for the breach. */
const TO_BREACH: V3[][] = [LANES[0]!, [[18, 0, -78], [20, 0, -58], [21, 0, -34], [22, 0, -16]], LANES[2]!], AT_BREACH: V3[] = [CLOSE[0]!, [22, 0, -3.4], CLOSE[2]!];
const CASTLE_WARDS: WardPlan[] = [
  { id: "gate", name: "Gate", at: [0, 0, 1.2], yaw: 0, wide: 1.85, tall: 3.1, hp: WARD_HP },
  { id: "tower", name: "Siege tower", at: [-20, 7, 0.4], yaw: 0, wide: 1.75, tall: 2.3, hp: WARD_HP },
  ...BREACH,
  { id: "drain", name: "Drain", at: [-28, -3.2, 3], yaw: 0, wide: 1.05, tall: 2.2, hp: WARD_HP },
  { id: "watergate", name: "Water gate", at: [-34.7, -3.2, 34], yaw: TURN, wide: 1.75, tall: 3.5, hp: WARD_HP },
  POSTERN,
];
/** Once there's a moat the giants go round what it was filled with. */
const OVER_MOAT: V3[][] = [LANES[0]!, TO_BREACH[1]!, [[-20, 0, -76], [-13, 0, -52], [-11, 0, -30], [-12, 0, -15]]], AT_MOAT: V3[] = [CLOSE[0]!, AT_BREACH[1]!, [-16, 0, -10.5]];
const weak = (s: Seam): WardPlan => { const { wide, tall, deep } = SEAM[s.of], on = (k: number): [number, number] => (s.run === "x" ? [k, s.line] : [s.line, k]), [x, z] = on(s.at); return { id: s.id, name: s.name, at: [x, 0, z], yaw: s.run === "x" ? 0 : TURN, wide, tall, hp: WARD_HP, wall: { of: s.of, deep, from: on(s.from), to: on(s.to) } }; };
/** Something with the same id in the next one along is the same thing: what was built there moves over with it. */
export const BASES: Record<string, Base> = {
  "drawbridge-camp": {
    map: "drawbridge-camp", step: 0, stage: 0, next: "drawbridge-logs", ruins: [], core: [0, 0, 24], spawns: [[-3, 0, 15], [3, 0, 14], [-6, 0, 18], [6, 0, 19], [0, 0, 21], [-2, 0, 25], [5, 0, 25], [-5, 0, 24]], gates: GATES, lanes: LANES, close: CLOSE,
    wards: [{ id: "gate", name: "Front gap", at: [0, 0, 4.2], yaw: 0, wide: 1.85, tall: 2.4, hp: WARD_HP }, ...GAPS], fixtures: [...YARD, FLAG, ...RUINED], perch: [8.6, 3.4, 9.6], keep: [0, 0, 24],
  },
  "drawbridge-logs": {
    map: "drawbridge-logs", step: 1, stage: 1, next: "drawbridge-ring", ruins: [], core: [0, 0, 24], spawns: [[-3, 0, 15], [3, 0, 14], [-6, 0, 18], [6, 0, 19], [0, 0, 21], [-2, 0, 25], [5, 0, 25], [-5, 0, 24]], gates: GATES, lanes: LANES, close: CLOSE,
    wards: [LOG_GATE, ...GAPS, ...LOG_FRONT.map(weak)], fixtures: [...LOG_GUNS, ...YARD, FLAG, ...RUINED], perch: [8.6, 3.4, 9.6], keep: [0, 0, 40],
  },
  "drawbridge-ring": {
    map: "drawbridge-ring", step: 2, stage: 1, next: "drawbridge-fort", ruins: [], core: [0, 0, 24], spawns: [[-3, 0, 15], [3, 0, 14], [-6, 0, 18], [6, 0, 18], [0, 0, 21], [-2, 0, 25], [5, 0, 27], [-5, 0, 24]], gates: GATES, lanes: LANES, close: CLOSE,
    wards: [...LOG_WARDS, ...LOG_RING.map(weak)], fixtures: [...LOG_GUNS, ...YARD, FLAG, ...RUINED], perch: [8.6, 3.4, 9.6], keep: [0, 0, 40],
  },
  "drawbridge-fort": {
    map: "drawbridge-fort", step: 3, stage: 1, next: "drawbridge-front", ruins: [], core: [0, 0, 24], spawns: [[-3, 0, 15], [3, 0, 14], [-6, 0, 18], [6, 0, 18], [0, 0, 21], [-2, 0, 25], [5, 0, 27], [-5, 0, 24]], gates: GATES, lanes: LANES, close: CLOSE,
    wards: [...LOG_WARDS, ...LOG_RING.map(weak)], fixtures: [...LOG_GUNS, ...YARD, FLAG, ...RUINED], perch: [11.6, 5.4, 8.6], keep: [0, 0, 40],
  },
  "drawbridge-front": {
    map: "drawbridge-front", step: 4, stage: 1, next: "drawbridge-stone", ruins: [], core: [0, 0, 24], spawns: [[-3, 0, 15], [3, 0, 14], [-6, 0, 19], [6, 0, 18], [0, 0, 21], [-2, 0, 25], [5, 0, 27], [-5, 0, 24]], gates: GATES, lanes: LANES, close: CLOSE,
    wards: [...STONE_WARDS, ...STONE_FRONT.map(weak), ...LOG_REST.map(weak)], fixtures: [...STONE_GUNS, ...YARD, FLAG, ...RUINED], perch: [24.4, 7, 1.2], keep: [0, 0, 46],
  },
  "drawbridge-stone": {
    map: "drawbridge-stone", step: 5, stage: 2, next: "drawbridge-walls", ruins: [], core: [0, 0, 24], spawns: [[-3, 0, 15], [3, 0, 14], [-6, 0, 19], [6, 0, 18], [0, 0, 21], [-2, 0, 25], [5, 0, 27], [-5, 0, 24]], gates: GATES, lanes: LANES, close: CLOSE,
    wards: [...STONE_WARDS, ...STONE_ROUND.map(weak)], fixtures: [...STONE_GUNS, ...YARD, FLAG, RADIO, ...RUINED], perch: [25.8, 7, 5], keep: [0, 7, 50],
  },
  "drawbridge-walls": {
    map: "drawbridge-walls", step: 6, stage: 2, next: "drawbridge-outer", ruins: [], core: [0, 0, 24], spawns: [[-3, 0, 15], [3, 0, 14], [-6, 0, 19], [6, 0, 18], [0, 0, 21], [-2, 0, 25], [5, 0, 27], [-5, 0, 24]], gates: GATES, lanes: LANES, close: CLOSE,
    wards: [...STONE_WARDS, ...STONE_ROUND.map(weak)], fixtures: [...STONE_GUNS, ...YARD, { id: "bench-wall", kind: "bench", name: "Wall bench", at: [21.6, 7, 2], yaw: 0 }, FLAG, RADIO, ...RUINED], perch: [25.8, 7, 5], keep: [24, 7, 20],
  },
  "drawbridge-outer": {
    map: "drawbridge-outer", step: 7, stage: 2, next: "drawbridge-towers", ruins: [], core: [0, 0, 24], spawns: [[-3, 0, 15], [3, 0, 14], [-6, 0, 19], [6, 0, 18], [0, 0, 21], [-2, 0, 25], [5, 0, 27], [-5, 0, 24]], gates: GATES, lanes: TO_BREACH, close: AT_BREACH,
    wards: [STONE_GATE, ...BREACH, POSTERN, ...STONE_OUTER.map(weak)], fixtures: [HIGH_GUNS[2]!, ...STONE_GUNS.slice(0, 2), ...HIGH_GUNS.slice(4), ...YARD, { ...TOWER_BENCH, name: "Wall bench", at: [33, 7, 1.5] }, FLAG, RADIO, ...RUINED], perch: [23.25, 7, 0.25], keep: [0, 7, 78],
  },
  "drawbridge-towers": {
    map: "drawbridge-towers", step: 8, stage: 2, next: "drawbridge-moat", ruins: [], core: [0, 0, 24], spawns: [[-3, 0, 15], [3, 0, 14], [-6, 0, 19], [6, 0, 18], [0, 0, 21], [-2, 0, 25], [5, 0, 27], [-5, 0, 24]], gates: GATES, lanes: TO_BREACH, close: [[0, 0, -7.4], AT_BREACH[1]!, AT_BREACH[2]!],
    wards: [STONE_GATE, ...BREACH, POSTERN, ...STONE_OUTER.map(weak)], fixtures: [...HIGH_GUNS, ...YARD, TOWER_BENCH, FLAG, RADIO, ...RUINED], perch: [23.25, 7, 0.25], keep: [0, 0, 62],
  },
  "drawbridge-moat": {
    map: "drawbridge-moat", step: 9, stage: 2, next: "drawbridge", ruins: [], core: [0, 0, 24], spawns: [[-3, 0, 15], [3, 0, 14], [-6, 0, 19], [6, 0, 18], [0, 0, 21], [-2, 0, 25], [5, 0, 27], [-5, 0, 24]], gates: GATES, lanes: OVER_MOAT, close: AT_MOAT,
    wards: CASTLE_WARDS, fixtures: [...HIGH_GUNS, ...YARD, TOWER_BENCH, FLAG, RADIO, ...RUINED], perch: [23.25, 7, 0.25], keep: [32, 7, 30],
  },
  drawbridge: {
    map: "drawbridge", step: 10, stage: 3, ruins: [], core: [0, 0, 24], spawns: [[-3, 0, 15], [3, 0, 15], [-6, 0, 19], [6, 0, 19], [0, 0, 21], [-2, 0, 25], [4, 0, 24], [-5, 0, 23]], gates: GATES, lanes: OVER_MOAT, close: AT_MOAT,
    wards: CASTLE_WARDS, fixtures: [...HIGH_GUNS, ...YARD, TOWER_BENCH, { id: "bench-keep", kind: "bench", name: "Keep bench", at: [3, 0, 42], yaw: 0 }, FLAG, RADIO, ...RUINED, ...CASTLE_DEFENSES], perch: [23.25, 7, 0.25], keep: [32, 7, 30], keepAfter: [0, 0, 66], fire: null,
  },
};
/** What repairing each ruin adds to a place, and the ways round it for whoever comes: none of them out of the ground at its door, and no giant through the middle of it. */
const REPAIRED: Record<Ruin, { wards: WardPlan[]; fixtures: Fixture[]; gates?: (g: V3) => V3; lanes?: (l: V3[], i: number) => V3[] }> = {
  tower: {
    wards: [{ id: "tower-nave", name: "Tower door", at: [34.5, 1.1, -53], yaw: TURN, wide: 0.75, tall: 2.5, hp: WARD_HP, afield: true }, { id: "tower-side", name: "Chapel door", at: [38, 1.1, -50.2], yaw: 0, wide: 0.7, tall: 2.5, hp: WARD_HP, afield: true }],
    fixtures: [{ id: "sentry-tower", kind: "sentry", name: "Tower turret", at: [36.4, 11, -56.6], yaw: 0, over: true }, { id: "bench-tower", kind: "bench", name: "Tower bench", at: [37, 7.7, -57], yaw: Math.PI }],
    gates: ([x, y, z]) => (x > 30 ? (z < -60 ? [28, y, -78] : [48, y, -77]) : [x, y, z]),
    lanes: (l, i) => (i === 1 ? [[15, 0, -80], [13, 0, -58], ...l.slice(2)] : l),
  },
  farm: {
    wards: [{ id: "farm-front", name: "Farm front", at: [-15.6, 0, -48.4], yaw: 0, wide: 0.75, tall: 2.2, hp: WARD_HP, afield: true }, { id: "farm-back", name: "Farm back", at: [-13, 0, -41], yaw: 0, wide: 0.8, tall: 2.2, hp: WARD_HP, afield: true }, { id: "farm-side", name: "Farm side", at: [-11, 0, -45], yaw: TURN, wide: 0.9, tall: 2, hp: WARD_HP, afield: true }],
    fixtures: [{ id: "gun-farm", kind: "gun", name: "Farm gun", at: [-18, 1.6, -47.1], yaw: 0 }],
    lanes: (l, i) => (i === 2 ? [l[0]!, [-30, 0, -58], [-29, 0, -40], [-18, 0, -27], ...l.slice(3)] : l),
  },
};
/** A place by its map and the ruins that have been repaired there, as in `drawbridge-fort+tower`, and back again. */
export const siteOf = (map: string, ruins: readonly Ruin[]) => [map, ...RUINS.filter((r) => ruins.includes(r))].join("+");
export const partsOf = (site: string): { map: string; ruins: Ruin[] } => { const [map, ...rest] = site.split("+"); return { map: map!, ruins: RUINS.filter((r) => rest.includes(r)) }; };
const made = new Map<string, Base>();
/** The place that goes by this name, or nothing when there's no such place. */
export function baseOf(site: string): Base | undefined {
  const { map, ruins } = partsOf(site), bare = Object.hasOwn(BASES, map) ? BASES[map] : undefined; if (!bare || siteOf(map, ruins) !== site) return undefined; if (!ruins.length) return bare;
  let b = made.get(site); if (!b) { b = { ...bare, map: site, ruins, keep: bare.keepAfter ?? bare.keep }; for (const { wards, fixtures, gates, lanes } of ruins.map((r) => REPAIRED[r])) b = { ...b, wards: [...b.wards, ...wards], fixtures: [...b.fixtures, ...fixtures], gates: gates ? b.gates.map(gates) : b.gates, lanes: lanes ? b.lanes.map(lanes) : b.lanes }; made.set(site, b); } return b;
}
/** The map zombies are played on when nobody has picked one. */
export const HOME = "drawbridge";
/** What a run on a map goes through, first to last, whatever has been repaired on the way. */
export const sitesOf = (site: string): string[] => { const out: string[] = []; for (let at: string | undefined = partsOf(site).map; at; at = Object.values(BASES).find((b) => b.next === at)?.map) out.unshift(at); return out; };
/** Where a run on a map begins. */
export const openingOf = (map: string) => sitesOf(map)[0]!;
