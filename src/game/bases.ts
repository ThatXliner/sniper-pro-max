/** Where zombies are played: the places to defend, with nothing in here but where things are, so the lobby's rules can read it without loading the horde. */
type V3 = [number, number, number];
/** A stretch of wall, gate or barricade that can be knocked down: the middle of its foot, the way across it, half its width and its height. */
export interface WardPlan { id: string; name: string; at: V3; /** radians: the way along it */ yaw: number; wide: number; tall: number; hp: number }
/** Something players can be given later, and where it goes. */
export interface Fixture { id: string; kind: "station" | "turret"; at: V3; yaw: number }
/** A place to defend on one map. */
export interface Base {
  map: string; /** the middle of it, where zombies go with nobody left to go for */ core: V3; /** where the defenders start */ spawns: V3[];
  /** where zombies come from */ gates: V3[]; wards: WardPlan[]; /** the ways a behemoth can come, from where it rises to where it stops to batter the walls: it's too big for the ones the rest take */ lanes: V3[][]; /** named places for gun stations and turrets */ fixtures: Fixture[];
  /** where one sniper sees the most of the ways in */ perch: V3;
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
    lanes: [[[0, 0, -82], [0, 0, -62], [1, 0, -34], [0, 0, -12]], [[18, 0, -78], [20, 0, -58], [21, 0, -34], [22, 0, -12.5]], [[-20, 0, -76], [-13, 0, -52], [-11, 0, -30], [-12, 0, -13]]],
    fixtures: [
      { id: "yard", kind: "station", at: [3.5, 0, 13.5], yaw: Math.PI }, { id: "inn", kind: "station", at: [-12, 0, 30], yaw: Math.PI / 2 }, { id: "keep", kind: "station", at: [3, 0, 42], yaw: 0 },
      { id: "tooth", kind: "turret", at: [22, 7, 1.3], yaw: 0 }, { id: "gatehouse", kind: "turret", at: [0, 10.5, 0], yaw: 0 }, { id: "west-wall", kind: "turret", at: [-15.5, 7, 1.3], yaw: 0 },
    ],
    perch: [23.25, 7, 0.25],
  },
};
export const baseOf = (map: string): Base | undefined => BASES[map];
/** The map zombies are played on when nobody has picked one. */
export const HOME = "drawbridge";
