import { expect, test } from "bun:test";
import { Collision } from "../src/engine/collision";
import { layFloor } from "../src/game/floor";
import { Nav } from "../src/game/nav";
import { buildKit, loadMap } from "../src/world/build";

test("the floor another thread works out is the one the walls have", async () => {
  const def = await loadMap("souk"), { soup } = buildKit(def), walls = new Collision(soup), laid = layFloor(soup, def), far = await laid.nav, near = new Nav(walls, def);
  expect(walls.pack().surf).toEqual((await laid.walls).pack().surf); const o = walls.bvh.geometry.boundingBox; void o; const down = new (await import("three")).Vector3(0, -1, 0); for (const i of [0, 900, 4000]) { const from = down.clone().set(near.x[i]!, near.y[i]! + 1, near.z[i]!); expect((await laid.walls).cast(from, down, 3)!.distance).toBe(walls.cast(from, down, 3)!.distance); }
  expect(far.size).toBe(near.size); expect(far.main).toBe(near.main); expect(far.y).toEqual(near.y); expect(far.region).toEqual(near.region);
  const { spawns } = def, v = far.nearest.bind(far), a = new (await import("three")).Vector3(...spawns[0][0]!), b = a.clone().set(...spawns[1][0]!); expect(v(a)).toBe(near.nearest(a)); expect(far.path(a, b)!.length).toBe(near.path(a, b)!.length);
}, 60_000);
