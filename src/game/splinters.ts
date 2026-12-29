import * as THREE from "three";
import { bits } from "../engine/fire";
import type { Fx } from "./fx";

const P = new THREE.Vector3(), V = new THREE.Vector3(), S = new THREE.Vector3(), roll = (a: number, b: number) => a + Math.random() * (b - a);
/** Wood spits splinters where a round goes in and where it comes out: pale slivers, whatever the paint was. `n` is which way they fly. */
export function splinters(fx: Pick<Fx, "bit">, p: THREE.Vector3, n: THREE.Vector3, power: number) {
  for (let i = 0; i < bits.of(1 + 7 * Math.min(1.4, power)); i++) fx.bit(2, P.copy(p).addScaledVector(n, 0.02), V.set(roll(-1.3, 1.3), roll(-0.6, 1.6), roll(-1.3, 1.3)).addScaledVector(n, roll(0.8, 3.4)), S.set(roll(0.012, 0.026), roll(0.006, 0.012), roll(0.05, 0.15)), roll(0.9, 1.5), 0, i % 3 ? 0xe8cc98 : 0xc89c60);
}
