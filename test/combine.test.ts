import { buildKit, loadMap } from "../src/world/build";
import { Collision } from "../src/engine/world";
import * as THREE from "three";
import { jumps } from "./jumps";

/** The gaps in the south field's irrigator, each way. The other one is the same turned round. The land rolls, so its height is read off the map. */
const world = new Collision(buildKit(await loadMap("combine")).soup), y = world.cast(new THREE.Vector3(16, 20, 38), new THREE.Vector3(0, -1, 0), 40)!.point.y;
await jumps("combine", ([[21.6, 24.3], [35, 37.7], [48.4, 51.1]] as const).flatMap(([a, b]) => [
  { name: `irrigator at ${a}, outward`, from: [a - 7, y, 38] as [number, number, number], toward: "x+" as const, edge: a, lands: y, past: b },
  { name: `irrigator at ${a}, back`, from: [b + 7, y, 38] as [number, number, number], toward: "x-" as const, edge: b, lands: y, past: a },
]));
