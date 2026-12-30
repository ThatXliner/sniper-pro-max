/** Where zombies are played: the places to defend, with nothing in here but where things are, so the lobby's rules can read it without loading the horde. */
type V3 = [number, number, number];
/** A stretch of wall, gate or barricade that can be knocked down: the middle of its foot, the way across it, half its width and its height. */
export interface WardPlan { id: string; name: string; at: V3; /** radians: the way along it */ yaw: number; wide: number; tall: number; hp: number }
/** What can be put up besides a barricade: a turret that looks after itself, one you climb onto and fire, a bench that sees to your gun, the radio that calls strikes down, and the flag the whole castle is worked up under. */
export const MACHINES = ["sentry", "gun", "bench", "radio", "flag"] as const;
export type Machine = (typeof MACHINES)[number];
/** A spot where one of them can be built. `yaw` is the way it faces, counted like a player's. */
export interface Fixture { id: string; kind: Machine; name: string; at: V3; yaw: number }
/** A place to defend on one map. */
export interface Base {
  map: string; /** the middle of it, where zombies go with nobody left to go for */ core: V3; /** where the defenders start */ spawns: V3[];
  /** where zombies come from */ gates: V3[]; wards: WardPlan[]; /** the ways a behemoth can come, from where it rises to where it stops to batter the walls: it's too big for the ones the rest take */ lanes: V3[][]; /** and, for each of those, how near the wall the smaller sort of giant gets */ close: V3[]; /** the spots where turrets, benches and the radio can go up */ fixtures: Fixture[];
  /** where one sniper sees the most of the ways in, and the giants at the wall */ perch: V3; /** the place to fall back to, out of a giant's reach, with the longest look down the only way in there is */ keep: V3;
}
const WARD_HP = 1000;
export const BASES: Record<string, Base> = {
  drawbridge: {
    map: "drawbridge", core: [0, 0, 24], spawns: [[-3, 0, 15], [3, 0, 15], [-6, 0, 19], [6, 0, 19], [0, 0, 21], [-2, 0, 25], [4, 0, 24], [-5, 0, 23]],
    gates: [[-6, 0, -76], [6, 0, -76], [20, 0, -74], [34, 0, -66], [44, 0, -52], [-20, 0, -74]],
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
      { id: "sentry-gate", kind: "sentry", name: "Gatehouse turret", at: [-5.3, 10.5, 0], yaw: 0 }, { id: "sentry-breach", kind: "sentry", name: "Breach turret", at: [14.3, 7, 1.3], yaw: 0 }, { id: "sentry-west", kind: "sentry", name: "West wall turret", at: [-15.3, 7, 1.3], yaw: 0 }, { id: "sentry-yard", kind: "sentry", name: "Yard turret", at: [3.3, 0, 17.3], yaw: 0 },
      { id: "bench-yard", kind: "bench", name: "Yard bench", at: [-4.3, 0, 14.3], yaw: Math.PI }, { id: "bench-wall", kind: "bench", name: "Tower bench", at: [33, 7, 2.9], yaw: 0 }, { id: "bench-keep", kind: "bench", name: "Keep bench", at: [3, 0, 42], yaw: 0 },
      { id: "flag", kind: "flag", name: "Castle", at: [2.9, 0, 25.4], yaw: 0 },
      { id: "radio", kind: "radio", name: "Radio", at: [-6.6, 0, 19.3], yaw: -Math.PI / 2 },
    ],
    perch: [23.25, 7, 0.25], keep: [-0.25, 0, 57],
  },
};
export const baseOf = (map: string): Base | undefined => BASES[map];
/** The map zombies are played on when nobody has picked one. */
export const HOME = "drawbridge";
