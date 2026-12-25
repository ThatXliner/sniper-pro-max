import { expect, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { Smoke } from "../src/game/smoke";
import { Kit } from "../src/world/kit";

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
// a street, and a wall 2 m to one side of where the can lands, with a ceiling-less yard behind it
const k = new Kit(); k.slab("cobble", -60, 60, -1, 0, -60, 60); k.slab("cobble", 2, 2.4, 0, 6, -20, 20);
const world = new Collision(k.soup);
const cloud = () => { const s = new Smoke(world, Array.from({ length: 2 }, () => new THREE.Vector4())); s.add(v(0, 0, 0)); s.update(3); return s; };

test("a cloud hides a line on its own side of a wall", () => {
  expect(cloud().blocks(v(-1, 1.8, -8), v(-1, 1.8, 8))).toBe(true);
});

test("a cloud doesn't spill over a wall into the yard behind it", () => {
  // well inside the ball's reach, but behind the wall
  expect(cloud().blocks(v(3.5, 1.8, -8), v(3.5, 1.8, 8))).toBe(false);
});

test("the wall cuts the cloud only where it stands", () => {
  // past the end of the wall there's nothing to stop it, so the far side of the line is still hidden from the near side
  const s = new Smoke(world, [new THREE.Vector4()]); s.add(v(0, 0, 19)); s.update(3);
  expect(s.blocks(v(-1, 1.8, 30), v(-1, 1.8, 10))).toBe(true);
  expect(s.blocks(v(3.5, 1.8, 14), v(3.5, 1.8, 18))).toBe(false);
});
