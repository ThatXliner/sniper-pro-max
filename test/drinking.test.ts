import { expect, test } from "bun:test";
import * as THREE from "three";
import { DRINK, KNIVES, PISTOL, RIFLES, inHand, type Rifle } from "../src/game/config";
import { job, work } from "../src/game/handling";
import { Manner } from "../src/game/manner";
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

// the same, on somebody else's screen in a live game, where all it's told is what your hands started on
const told = () => new Manner(true), body = { vel: new THREE.Vector3(), crouch: 0, air: 0, recoil: 0 }, bat = inHand(KNIVES.find((k) => k.id === "bat")!), musket = RIFLES.find((r) => r.flint)!;
const play = (m: Manner, g: Rifle, secs: number) => { const seen: [string, number][] = []; for (let t = 0; t < secs; t += 1 / 60) { m.step(1 / 60, body, g); seen.push([m.act, m.at]); } return seen; };
test("a club is swung through for as long as it takes, and the next cut is the other way", () => {
  const m = told(); m.did("swing", bat); const seen = play(m, bat, bat.blade!.swing - 0.05); expect(seen.every(([a]) => a === "swing")).toBe(true); expect(seen.at(-1)![1]).toBeGreaterThan(0.85);
  play(m, bat, 0.1); expect(m.act).toBe("idle"); const n = m.n; m.did("swing", bat); expect(m.n).toBe(n + 1);
  m.did("lunge", musket); expect(play(m, musket, musket.flint!.bayonet.swing - 0.05).every(([a]) => a === "lunge")).toBe(true);
});
test("a bottle that killed is down to its neck until the swig, which runs the whole drink and flip", () => {
  const m = told(); m.broken = true; m.did("swig", bottle); expect(m.broken).toBe(false);
  const seen = play(m, bottle, bottle.reload - 0.05); expect(seen.every(([a]) => a === "reload")).toBe(true); expect(seen.at(-1)![1]).toBeGreaterThan(SWIG.catch); play(m, bottle, 0.1); expect(m.act).toBe("idle");
});
test("a can is in the left hand and drunk while it lasts, a grenade is held until it's thrown", () => {
  const m = told(); m.did("drink", PISTOL); expect(m.palm).toBe("drink"); expect(play(m, PISTOL, DRINK.sip - 0.05).every(([a]) => a === "sip")).toBe(true); play(m, PISTOL, 0.1); expect(m.palm).toBe(null); expect(m.act).toBe("idle");
  m.did("stun", PISTOL); play(m, PISTOL, 5); expect(m.palm).toBe("stun"); expect(m.act).toBe("cook"); m.throws(); play(m, PISTOL, 0.05); expect(m.palm).toBe(null); expect(m.act).toBe("throw");
});
test("someone who says when they reload isn't guessed to be reloading from their shots", () => {
  const g = { ...PISTOL, mag: 1 }, kick = (m: Manner) => { m.step(1 / 60, { ...body, recoil: 1 }, g); m.step(1 / 60, body, g); return m.act; };
  expect(kick(new Manner())).toBe("reload"); expect(kick(told())).not.toBe("reload");
});
