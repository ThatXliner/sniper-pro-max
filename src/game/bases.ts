/** Where zombies are played: the places to defend, with nothing in here but where things are, so the lobby's rules can read it without loading the horde. */
type V3 = [number, number, number];
/** A stretch of wall, gate or barricade that can be knocked down: the middle of its foot, the way across it, half its width and its height. */
export interface WardPlan { id: string; name: string; at: V3; /** radians: the way along it */ yaw: number; wide: number; tall: number; hp: number }
/** What can be put up besides a barricade: a turret that looks after itself, one you climb onto and fire, a bench that sees to your gun, the radio that calls strikes down, the horn that brings the next wave on, the armory where you change what you carry, the med bay that heals you, and the flag the whole place is worked up under. */
export const MACHINES = ["sentry", "gun", "bench", "radio", "horn", "armory", "medbay", "flag"] as const;
export type Machine = (typeof MACHINES)[number];
/** A spot where one of them can be built. `yaw` is the way it faces, counted like a player's. */
export interface Fixture { id: string; kind: Machine; name: string; at: V3; yaw: number }
/** A place to defend on one map. */
export interface Base {
  map: string; /** how far up its flag is when you get there, and what stands on the same ground once the flag goes up another step */ stage: number; next?: string; /** the middle of it, where zombies go with nobody left to go for */ core: V3; /** where the defenders start */ spawns: V3[];
  /** where zombies come from */ gates: V3[]; wards: WardPlan[]; /** the ways a behemoth can come, from where it rises to where it stops to batter the walls: it's too big for the ones the rest take */ lanes: V3[][]; /** and, for each of those, how near the middle the smaller sort of giant gets */ close: V3[]; /** the spots where turrets, benches and the radio can go up */ fixtures: Fixture[];
  /** where one sniper sees the most of the ways in, and the giants at the wall */ perch: V3; /** the place to fall back to, out of a giant's reach, with the longest look at whoever follows */ keep: V3; /** the campfire, where that isn't `FIRE`, or null for a place with none */ fire?: V3 | null;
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
/** Something with the same id in the next one along is the same thing: what was built there moves over with it. */
export const BASES: Record<string, Base> = {
  "drawbridge-camp": {
    map: "drawbridge-camp", stage: 0, next: "drawbridge-fort", core: [0, 0, 24], spawns: [[-3, 0, 15], [3, 0, 14], [-6, 0, 18], [6, 0, 19], [0, 0, 21], [-2, 0, 25], [5, 0, 25], [-5, 0, 24]], gates: GATES, lanes: LANES, close: CLOSE,
    wards: [
      { id: "gate", name: "Front gap", at: [0, 0, 4.2], yaw: 0, wide: 1.85, tall: 2.4, hp: WARD_HP },
      { id: "west", name: "West gap", at: [-18.4, 0, 22.7], yaw: TURN, wide: 1.75, tall: 2, hp: WARD_HP },
      { id: "east", name: "East gap", at: [18.4, 0, 26.7], yaw: TURN, wide: 1.75, tall: 2, hp: WARD_HP },
      { id: "back", name: "Back gap", at: [0, 0, 45], yaw: 0, wide: 2, tall: 2, hp: WARD_HP },
    ],
    fixtures: [...YARD, FLAG], perch: [8.6, 3.4, 9.6], keep: [0, 0, 24],
  },
  "drawbridge-fort": {
    map: "drawbridge-fort", stage: 1, next: "drawbridge-walls", core: [0, 0, 24], spawns: [[-3, 0, 15], [3, 0, 14], [-6, 0, 18], [6, 0, 18], [0, 0, 21], [-2, 0, 25], [5, 0, 27], [-5, 0, 24]], gates: GATES, lanes: LANES, close: CLOSE,
    wards: [
      { id: "gate", name: "Gate", at: [0, 0, 2], yaw: 0, wide: 1.85, tall: 3.1, hp: WARD_HP },
      { id: "west-gate", name: "West gate", at: [-21, 0, 27], yaw: TURN, wide: 1.6, tall: 2.7, hp: WARD_HP },
      { id: "postern", name: "Side door", at: [21, 0, 34], yaw: TURN, wide: 1.1, tall: 2.6, hp: WARD_HP },
    ],
    fixtures: [{ id: "gun-gate", kind: "gun", name: "Gate gun", at: [4.2, 1.95, 3.05], yaw: 0 }, { id: "sentry-gate", kind: "sentry", name: "Gate turret", at: [-3.6, 1.95, 3.05], yaw: 0 }, ...YARD, FLAG], perch: [11.6, 5.4, 8.6], keep: [0, 0, 40],
  },
  "drawbridge-walls": {
    map: "drawbridge-walls", stage: 2, next: "drawbridge", core: [0, 0, 24], spawns: [[-3, 0, 15], [3, 0, 14], [-6, 0, 19], [6, 0, 18], [0, 0, 21], [-2, 0, 25], [5, 0, 27], [-5, 0, 24]], gates: GATES, lanes: LANES, close: CLOSE,
    wards: [
      { id: "gate", name: "Gate", at: [0, 0, 1.3], yaw: 0, wide: 1.8, tall: 3.1, hp: WARD_HP },
      { id: "west-gate", name: "West gate", at: [-25.7, 0, 27], yaw: TURN, wide: 1.5, tall: 3.2, hp: WARD_HP },
      { id: "postern", name: "Postern", at: [25.7, 0, 38], yaw: TURN, wide: 1.05, tall: 2.6, hp: WARD_HP },
    ],
    fixtures: [{ id: "gun-gate", kind: "gun", name: "Gate gun", at: [0, 7, 1.2], yaw: 0 }, { id: "sentry-gate", kind: "sentry", name: "Gate turret", at: [-8.6, 7, 1.2], yaw: 0 }, { id: "sentry-breach", kind: "sentry", name: "East wall turret", at: [15, 7, 1.2], yaw: 0 }, { id: "sentry-west", kind: "sentry", name: "West wall turret", at: [-16, 7, 1.2], yaw: 0 }, ...YARD, { id: "bench-wall", kind: "bench", name: "Wall bench", at: [21.6, 7, 2], yaw: 0 }, FLAG, RADIO], perch: [25.8, 7, 5], keep: [0, 0, 46],
  },
  drawbridge: {
    map: "drawbridge", stage: 3, core: [0, 0, 24], spawns: [[-3, 0, 15], [3, 0, 15], [-6, 0, 19], [6, 0, 19], [0, 0, 21], [-2, 0, 25], [4, 0, 24], [-5, 0, 23]],
    gates: GATES,
    wards: [
      { id: "gate", name: "Gate", at: [0, 0, 1.2], yaw: 0, wide: 1.85, tall: 3.1, hp: WARD_HP },
      { id: "tower", name: "Siege tower", at: [-20, 7, 0.4], yaw: 0, wide: 1.75, tall: 2.3, hp: WARD_HP },
      { id: "breach-w", name: "West breach", at: [18.85, 1.9, 1.3], yaw: 0, wide: 1.5, tall: 2.4, hp: WARD_HP },
      { id: "breach-e", name: "East breach", at: [25.15, 1.9, 1.3], yaw: 0, wide: 1.5, tall: 2.4, hp: WARD_HP },
      { id: "drain", name: "Drain", at: [-28, -3.2, 3], yaw: 0, wide: 1.05, tall: 2.2, hp: WARD_HP },
      { id: "watergate", name: "Water gate", at: [-34.7, -3.2, 34], yaw: Math.PI / 2, wide: 1.75, tall: 3.5, hp: WARD_HP },
      { id: "postern", name: "Postern", at: [34.7, 0, 38], yaw: Math.PI / 2, wide: 1.1, tall: 2.6, hp: WARD_HP },
    ],
    lanes: [[[0, 0, -82], [0, 0, -62], [1, 0, -34], [0, 0, -15]], [[18, 0, -78], [20, 0, -58], [21, 0, -34], [22, 0, -16]], [[-20, 0, -76], [-13, 0, -52], [-11, 0, -30], [-12, 0, -15]]],
    close: [[0, 0, -3.2], [22, 0, -3.4], [-16, 0, -10.5]],
    fixtures: [
      { id: "gun-breach", kind: "gun", name: "Breach gun", at: [21.4, 7, 1], yaw: 0 }, { id: "gun-gate", kind: "gun", name: "Gatehouse gun", at: [0.3, 10.5, 0.3], yaw: 0 }, { id: "gun-east", kind: "gun", name: "East wall gun", at: [27.8, 7, 1.2], yaw: 0 },
      { id: "sentry-gate", kind: "sentry", name: "Gatehouse turret", at: [-5.3, 10.5, 0], yaw: 0 }, { id: "sentry-breach", kind: "sentry", name: "Breach turret", at: [14.3, 7, 1.3], yaw: 0 }, { id: "sentry-west", kind: "sentry", name: "West wall turret", at: [-15.3, 7, 1.3], yaw: 0 },
      ...YARD, { id: "bench-wall", kind: "bench", name: "Tower bench", at: [33, 7, 2.9], yaw: 0 }, { id: "bench-keep", kind: "bench", name: "Keep bench", at: [3, 0, 42], yaw: 0 },
      FLAG, RADIO,
    ],
    perch: [23.25, 7, 0.25], keep: [-0.25, 0, 57], fire: null,
  },
};
export const baseOf = (map: string): Base | undefined => BASES[map];
/** The map zombies are played on when nobody has picked one. */
export const HOME = "drawbridge";
/** What a run on a map goes through, first to last. */
export const sitesOf = (map: string): string[] => { const out: string[] = []; for (let at: string | undefined = map; at; at = Object.values(BASES).find((b) => b.next === at)?.map) out.unshift(at); return out; };
/** Where a run on a map begins. */
export const openingOf = (map: string) => sitesOf(map)[0]!;
