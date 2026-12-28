import { expect, test } from "bun:test";
import { Vector3 } from "three";
import { Collision } from "../src/engine/collision";
import { buildKit, loadMap } from "../src/world/build";
import type { SurfaceId } from "../src/world/surfaces";
import { approachDirection, walkAcross } from "../tools/roadcheck";

const down = new Vector3(0, -1, 0);
type Crossing = [edge: Vector3, inward: Vector3];

async function blockedCrossings(map: string, crossings: Crossing[], terrain: RegExp, paving: SurfaceId, bothWays = false) {
  const world = new Collision(buildKit(await loadMap(map)).soup);
  const blocked: string[] = [];
  for (const [edge, inward] of crossings) {
    for (const degrees of [-35, 0, 35]) {
      const approach = approachDirection(inward, degrees);
      const start = world.cast(edge.clone().addScaledVector(approach, -1.4).addScaledVector(down, -1.3), down, 2.6);
      const goal = world.cast(edge.clone().addScaledVector(approach, 0.9).addScaledVector(down, -1.3), down, 2.6);
      expect(start?.surface).toMatch(terrain);
      expect(goal?.surface).toBe(paving);
      if (!walkAcross(world, edge, inward, approach, start!.point, goal!.point.y).crossed) {
        blocked.push(`${edge.x}, ${edge.z} at ${degrees}°`);
      }
      if (!bothWays) continue;
      const outward = inward.clone().negate(), back = approach.clone().negate();
      if (!walkAcross(world, edge, inward, approach, start!.point, goal!.point.y, true).crossed)
        blocked.push(`${edge.x}, ${edge.z} sprinting on at ${degrees}°`);
      for (const sprint of [false, true]) {
        if (!walkAcross(world, edge, outward, back, goal!.point, start!.point.y, sprint).crossed)
          blocked.push(`${edge.x}, ${edge.z} ${sprint ? "sprinting" : "walking"} off at ${degrees}°`);
      }
    }
  }
  return blocked;
}

test("walks from sand onto either side of the Dunes road without jumping", async () => {
  const crossings = [[22.45, 0.09, -99, 1], [30.59, 0.09, -111, -1], [29.8, 0.09, 85.67, 1], [29.95, 0.59, 151, -1]]
    .map(([x, y, z, side]): Crossing => [new Vector3(x, y, z), new Vector3(side, 0, 0)]);
  expect(await blockedCrossings("dunes", crossings, /^(sand|grit)$/, "asphalt")).toEqual([]);
}, 30_000);

test("walks from the grassy approach onto both ends of the Stockfish bridge", async () => {
  const crossings = [-1, 1].flatMap((side) => [-59, -58, -57].map((x): Crossing =>
    [new Vector3(x, 16.4, side * 32), new Vector3(0, 0, -side)]));
  expect(await blockedCrossings("stockfish", crossings, /^grass$/, "tarmac")).toEqual([]);
}, 30_000);

test("crosses the snowy shoulders of the Cold Halt platform ramps", async () => {
  const crossings = [-1, 1].flatMap((side) => [
    [-12.55, 0.68, 40.45, 1],
    [9.35, 0.60, 26.50, -1],
  ].map(([x, y, z, inward]): Crossing => [new Vector3(x, y, side * z), new Vector3(inward, 0, 0)]));
  expect(await blockedCrossings("coldhalt", crossings, /^snow$/, "slab", true)).toEqual([]);
}, 30_000);
