import { expect, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { buildKit, loadMap } from "../src/world/build";
import { rig } from "../tools/core";

test("Viaduct's water towers have a roof you can stand on and walk up", async () => {
  const w = new Collision(buildKit(await loadMap("viaduct")).soup), top = (x: number, z: number) => w.cast(new THREE.Vector3(x, 80, z), new THREE.Vector3(0, -1, 0), 100)!.point;
  for (const z of [116.6, -116.6]) {
    const tip = top(-11, z).y, { p, down, step } = rig(w); p.place(top(-8.8, z).setY(top(-8.8, z).y + 0.05), Math.PI / 2, 0); step(180); expect(p.grounded).toBe(true); expect(p.pos.y).toBeGreaterThan(tip - 2.1);
    down.add("forward"); let i = 0; while (p.pos.y < tip - 0.15 && i++ < 200) step(); down.clear(); step(120); expect(p.grounded).toBe(true); expect(p.pos.y).toBeGreaterThan(tip - 0.2);
  }
});
