import { expect, test } from "bun:test";
import * as THREE from "three";
import { FALL, FIND, found, frame } from "../src/game/deathcam";

const WIDE = Math.tan(THREE.MathUtils.degToRad(40));
/** The camera the death view makes, and where the killer's feet, chest and head land on it, -1 to 1 up the screen. */
function shoot(eye: THREE.Vector3, chest: THREE.Vector3) {
  const v = frame(eye, chest, WIDE), cam = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * Math.atan(v.tan)), 16 / 9, 0.05, 2000);
  cam.position.copy(eye); cam.rotation.set(v.pitch, v.yaw, 0, "YXZ"); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const at = (dy: number) => chest.clone().setY(chest.y + dy).project(cam);
  return { feet: at(-1.3), chest: at(0), head: at(0.5) };
}

test("whoever killed you ends up on screen, in the middle across and below the name, however far and whichever way", () => {
  const eye = new THREE.Vector3(3, 1.6, -2);
  for (const [x, y, z] of [[0, 1.3, 30], [-120, 14, -40], [8, -6, 2], [0, 1.3, -250], [2, 1.2, 1]] as const) {
    const s = shoot(eye, new THREE.Vector3(x, y, z));
    expect(s.chest.z).toBeLessThan(1);
    expect(Math.abs(s.chest.x)).toBeLessThan(0.01);
    expect(s.chest.y).toBeLessThan(-0.05);
    expect(s.head.y).toBeLessThan(0.5);
  }
});

test("near or far, they take about a fifth of the screen, short of a 5° zoom, and never wider than your own view", () => {
  const eye = new THREE.Vector3(0, 1.6, 0);
  for (const far of [20, 60, 100]) { const s = shoot(eye, new THREE.Vector3(0, 1.3, far)), tall = (s.head.y - s.feet.y) / 2; expect(tall).toBeGreaterThan(0.15); expect(tall).toBeLessThan(0.3); }
  expect(frame(eye, new THREE.Vector3(0, 1.3, 2), WIDE).tan).toBe(WIDE);
});

test("you fall first, then it finds them and stays on them", () => {
  expect(found(0)).toBe(0);
  expect(found(FALL)).toBe(0);
  expect(found(FALL + FIND / 2)).toBeCloseTo(0.5);
  expect(found(FALL + FIND)).toBe(1);
  expect(found(30)).toBe(1);
});
