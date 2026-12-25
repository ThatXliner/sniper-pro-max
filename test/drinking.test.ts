import { expect, test } from "bun:test";
import * as THREE from "three";
import { KNIVES, PISTOL, inHand } from "../src/game/config";
import { job, work } from "../src/game/handling";
import { SWIG } from "../src/game/melee";

// what someone else sees you do when you drink, as the body is told it
const bottle = inHand(KNIVES.find((k) => k.id === "bottle")!), muzzle = new THREE.Vector3(0, 0.2, 0), at = (t: number) => work(job(), "reload", t, 0, false, muzzle, 0, bottle);
const swallowing = (SWIG.glugs[0] + SWIG.glugs[1]) / 2;

test("swigging from a fresh bottle, the head is back and the bottle up at the mouth, bottom up, held by its body", () => {
  const j = at(swallowing); expect(j.move).toBe(1); expect(j.tip).toBeGreaterThan(0.5); expect(j.at.y).toBeGreaterThan(0.15); expect(j.up.y).toBeGreaterThan(0.6); expect(j.body).toBe(1);
});
test("the neck goes back by the ear and out to the right, and the hand goes down to the hip for a fresh one", () => {
  expect(at(SWIG.wind[1]).at.z).toBeGreaterThan(0.05); expect(at(SWIG.toss).at.x).toBeGreaterThan(0.25); expect(at(SWIG.reach[1]).at.y).toBeLessThan(-0.45);
});
test("held upright by its body before and after the swig, and caught back by the neck to be swung", () => {
  for (const t of [SWIG.pop, SWIG.lower]) { const j = at(t); expect(j.up.y).toBeLessThan(-0.8); expect(j.tip).toBe(0); }
  const done = at(0.99); expect(done.body).toBe(0); expect(done.up.y).toBeGreaterThan(0.9);
});
test("a bottle that isn't one that breaks reloads like any gun, with nothing to drink", () => {
  const j = work(job(), "reload", swallowing, 0, false, muzzle, 0, PISTOL); expect(j.tip).toBe(0); expect(j.body).toBe(0);
});
test("an energy drink goes up to the mouth in the left hand, tipped back with the head", () => {
  const j = work(job(), "sip", 0.6, 0, true, muzzle, 0); expect(j.left.off).toBe(1); expect(j.left.away).toBe(1); expect(j.left.body.y).toBeGreaterThan(0); expect(j.tip).toBeGreaterThan(0.5); expect(j.sup).toBeGreaterThan(1.5); expect(j.move).toBe(0);
  const start = work(job(), "sip", 0.05, 0, true, muzzle, 0); expect(start.tip).toBe(0);
});
