import { expect, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { noTags, type Actor } from "../src/game/actor";
import { Bullets } from "../src/game/bullets";
import { RIFLES } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { WALK } from "../src/game/player";
import { Waders } from "../src/game/waders";
import { Water } from "../src/game/water";
import { Kit } from "../src/world/kit";
import { pool } from "../src/world/parts/pool";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), tiles = { surf: "whiteTile", tint: 0xffffff } as const;
const kit = new Kit(); pool(kit, { at: [-5, 5, -4, 4], top: 0.13, water: 0.08, seat: -0.28, floor: -0.69, side: tiles, bed: tiles, line: tiles });
const water = new Water(kit.batches);

test("it knows where the water is and how high", () => {
  expect(water.level(0, 0, -1, 1)).toBeCloseTo(0.08); expect(water.level(9, 0, -1, 1)).toBeNull(); expect(water.level(0, 0, 0.5, 1)).toBeNull();
  const p = water.enters(V(-3, 2.08, 0), V(1, -1.92, 0))!; expect(p.x).toBeCloseTo(-1); expect(p.y).toBeCloseTo(0.08);
  expect(water.enters(V(0, -0.5, 0), V(0, 2, 0))).toBeNull(); expect(water.enters(V(9, 2, 0), V(9, -2, 0))).toBeNull();
});

test("a round splashes once where it goes in, still reaches the bottom, and knocks on nothing down there", () => {
  const splashes: THREE.Vector3[] = [], marks: THREE.Vector3[] = [], heard: string[] = [], r = RIFLES[0]!, fx = { water, impact: (p: THREE.Vector3) => marks.push(p.clone()), trail() {}, splash: (p: THREE.Vector3) => splashes.push(p) } as unknown as Fx;
  const b = new Bullets(new Collision(kit.soup), fx, () => [], () => V(0, 0, 0), { onHit() {}, onImpact: (_, kind) => heard.push(kind), onNearMiss() {}, smokeOnLine: () => false }), from = V(0, 3, 3);
  b.fire({ origin: from, muzzle: from, dir: V(0, -1, -1).normalize(), speed: r.velocity, power: 1, from: { id: 1, human: true, team: 0, alive: true } as unknown as Actor, gun: r, slack: 0, tags: noTags(), color: 0 });
  for (let i = 0; i < 60; i++) b.update(1 / 60);
  expect(splashes).toHaveLength(1); expect(splashes[0]!.y).toBeCloseTo(0.08); expect(marks[0]!.y).toBeCloseTo(-0.69, 1); expect(heard).toEqual(["water"]);
});

const wades = (speed: number, y = -0.69) => { let n = 0; const w = new Waders(water, () => n++); for (let i = 0; i < 90; i++) w.follow(1, V(-4 + (i / 60) * speed, y, 0), V(speed, 0, 0)); return n; };
test("running through it splashes, and creeping, crouching or walking past it doesn't", () => {
  expect(wades(WALK * 1.1)).toBeGreaterThan(3); expect(wades(WALK * 0.5)).toBe(0); expect(wades(WALK * 1.1, 0.3)).toBe(0);
});
test("dropping into it makes one big splash, and coming to life in it none", () => {
  const all: boolean[] = [], w = new Waders(water, (_, _at, _hard, fell) => all.push(fell)); for (let i = 0; i < 40; i++) { const y = Math.max(-0.69, 2 - i * 0.1); w.follow(1, V(0, y, 0), V(0, y > -0.69 ? -6 : 0, 0)); } expect(all).toEqual([true]);
  w.follow(1, V(15, 0, 0), V(0, 0, 0)); w.follow(1, V(1, -0.69, 0), V(0, 0, 0)); w.follow(2, V(1, -0.69, 0), V(0, 0, 0)); expect(all).toEqual([true]);
});

test("the open sea counts too, however far out", () => { const k = new Kit(); k.slab("sea", -400, 400, -4, -3.5, 46, 700, { solid: false, bevel: 0 }); const sea = new Water(k.batches), p = sea.enters(V(0, 1.6, 0), V(0, -10, 400))!; expect(p.y).toBeCloseTo(-3.5); expect(p.z).toBeGreaterThan(46); expect(sea.level(0, 20, -9, 9)).toBeNull(); });
