import { afterAll, beforeEach, expect, mock, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import type { Input } from "../src/engine/input";
import type { Pipeline } from "../src/engine/pipeline";
import type { Fx } from "../src/game/fx";
import { DRINK, NADES, PACKS, plain } from "../src/game/config";
import { Player } from "../src/game/player";
import { Kit } from "../src/world/kit";
const models = { ...(await import("../src/game/models")) }; mock.module("../src/game/models", () => ({ loadGear: async () => ({ nade: () => new THREE.Object3D() }) }));
afterAll(() => { mock.module("../src/game/models", () => models); });
const { Gadgets } = await import("../src/game/gadgets");

const k = new Kit(); k.slab("cobble", -400, 400, -1, 0, -400, 400); const world = new Collision(k.soup), hand = new THREE.Vector3();
const run = { down: new Set(["sprint"]), take: () => false, axis: (_: string, to: string) => (to === "forward" ? 1 : 0) } as unknown as Input;
let p: Player, g: InstanceType<typeof Gadgets>, heard: string[] = [], blasts = 0;
/** Runs flat out for `s` seconds and says how fast that got you. */
const sprint = (s: number) => { let top = 0; for (let t = 0; t < s - 1e-6; t += 1 / 60) { p.update(1 / 60, run, 0, 1); g.update(1 / 60, p, hand); top = p.speed; } return top; };
beforeEach(() => {
  p = new Player(world); p.spawn(new THREE.Vector3(0, 0, 0), 0); p.tireless = true; heard = []; blasts = 0;
  g = new Gadgets(world, { room: new Float32Array(400), smoke: Array.from({ length: 4 }, () => new THREE.Vector4(0, -100, 0, 0)) } as unknown as Pipeline, { puff() {}, emit() {} } as unknown as Fx, "none");
  g.onEvent = (e) => heard.push(e); g.onBlast = () => blasts++;
});

test("drinking makes you run faster for a while, then it wears off", () => {
  const plainTop = sprint(3); expect(g.drink(p)).toBe(true);
  sprint(DRINK.sip + DRINK.ease + 0.5); const buzzing = sprint(1); expect(buzzing).toBeGreaterThan(plainTop * 1.05); expect(buzzing).toBeLessThan(plainTop * 1.25);
  sprint(DRINK.lasts); const worn = sprint(3); expect(worn).toBeCloseTo(plainTop, 1); expect(g.buzz).toBe(0);
});
test("the speed and the wider view build up and fade away, they never jump", () => {
  g.drink(p); const seen: number[] = [], views: number[] = []; for (let t = 0; t < DRINK.sip + DRINK.lasts + 1; t += 1 / 60) { sprint(1 / 60); seen.push(p.haste); views.push(g.wide); }
  for (const list of [seen, views]) { let step = 0; for (let i = 1; i < list.length; i++) step = Math.max(step, Math.abs(list[i]! - list[i - 1]!)); expect(step).toBeLessThan(0.01); expect(Math.max(...list)).toBeGreaterThan(1.05); expect(list.at(-1)).toBe(1); }
  expect(Math.max(...seen)).toBeCloseTo(DRINK.speed, 3); expect(Math.max(...views)).toBeCloseTo(DRINK.view, 3);
});
test("you bend and stop quicker while it lasts", () => {
  const pick = (s: number) => { p.agile = s; p.vel.set(0, 0, 0); let t = 0; while (p.speed < 4 && t < 2) { p.update(1 / 60, run, 0, 1); t += 1 / 60; } return t; };
  const slow = pick(1), quick = pick(DRINK.agile); expect(quick).toBeLessThan(slow);
});
test("your hands are full while it goes down, and it hurts nobody", () => {
  g.drink(p); expect(g.busy).toBe(true); sprint(0.3); expect(g.drink(p)).toBe(false); sprint(DRINK.sip); expect(g.busy).toBe(false);
  expect(g.cans.length).toBe(0); expect(blasts).toBe(0); expect(heard.filter((e) => e === "crack").length).toBe(1); expect(heard.filter((e) => e === "gulp").length).toBeGreaterThan(1); expect(heard.indexOf("crack")).toBeLessThan(heard.indexOf("gulp"));
});
test("a second can has to wait for the first to wear off, and they come back one at a time", () => {
  g.drink(p); sprint(DRINK.sip + 1); expect(g.drink(p)).toBe(false); expect(g.pockets.drink.n).toBe(DRINK.carry - 1);
  sprint(DRINK.lasts); expect(g.drink(p)).toBe(true); expect(g.pockets.drink.n).toBe(0); sprint(DRINK.sip + DRINK.lasts + 0.1); expect(g.pockets.drink.n).toBeLessThanOrEqual(1); sprint(DRINK.refill * 2); expect(g.pockets.drink.n).toBe(DRINK.carry);
});
test("dying with a can in your hand loses the buzz", () => { g.drink(p); sprint(DRINK.sip + 3); expect(p.haste).toBeGreaterThan(1); g.rest(); sprint(0.1); expect(p.haste).toBe(1); expect(g.wide).toBe(1); expect(g.busy).toBe(false); });
test("it's a thing you carry in the grenade slot, not something thrown", () => { expect(plain("m16").nade).toBe("frag"); expect(PACKS.drink).toBe(DRINK); expect(Object.hasOwn(NADES, "drink")).toBe(false); expect(DRINK.note).not.toMatch(/\d/); });
