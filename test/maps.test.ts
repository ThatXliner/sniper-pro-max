import { expect, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { Nav } from "../src/game/nav";
import { MAPS, buildKit } from "../src/world/build";

for (const def of MAPS) test(`${def.id}: bots can walk to every fighting spot, spawn and lane point`, () => {
  const world = new Collision(buildKit(def).soup), nav = new Nav(world, new THREE.Vector3(...def.bounds.min), new THREE.Vector3(...def.bounds.max));
  const far = (p: number[]) => { const v = new THREE.Vector3(...(p as [number, number, number])), i = nav.nearest(v); return i < 0 ? 99 : Math.hypot(nav.x[i]! - v.x, nav.y[i]! - v.y, nav.z[i]! - v.z); };
  const lost = [...def.posts.flatMap((p) => [p.cover, p.peek]), ...def.spawns.flat(), ...def.lanes.flat()].filter((p) => far(p) > 1.1);
  console.log(def.id, { cells: nav.size, spots: def.posts.length, lost: lost.map((p) => p.map((x) => +x.toFixed(1)).join(",")) });
  expect(lost.length).toBe(0);
  const eye = (p: number[]) => new THREE.Vector3(p[0]!, p[1]! + 1.5, p[2]!);
  const peeks = def.posts.map((p) => eye(p.peek)); const seesNobody = peeks.filter((a) => !peeks.some((b) => a !== b && a.distanceTo(b) > 12 && world.clear(a, b)));
  expect(seesNobody.length / peeks.length).toBeLessThan(0.08);
});
