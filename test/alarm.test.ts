import { describe, expect, test } from "bun:test";
import * as THREE from "three";
import { Alarm, FRESH, bearing } from "../src/game/alarm";
import { HOME, RUINS, siteOf, sitesOf } from "../src/game/bases";
import type { Bot } from "../src/game/bots";
import { Defenses, baseOf, type Ward } from "../src/game/zombies";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), CORE = [0, 0, 20], you = V(0, 0, 20);
const plan = (id: string, at: [number, number, number], yaw: number) => ({ id, name: id, at, yaw, wide: 1.8, tall: 2, hp: 100 });
const body = (x: number, z: number) => ({ alive: true, life: 1, pos: V(x, 0, z) }) as unknown as Bot;
const set = () => { const wards = new Defenses([plan("front", [0, 0, 0], 0), plan("west", [-18, 0, 20], Math.PI / 2)]), alarm = new Alarm(), said: string[] = []; return { wards, alarm, said, look: (zs: Bot[], dt = 0.2) => alarm.update(dt, zs, wards, CORE, you, () => false, (w: Ward) => said.push(w.plan.id)) }; };

describe("who has got in", () => {
  test("nobody is in until they've walked through a gap, and each gap is said once a wave", () => {
    const { wards, alarm, said, look } = set(); wards.set(0, 0); const z = body(0, -1); look([z]); expect(said).toEqual([]); z.pos.z = 1; look([z]); look([z]); expect(said).toEqual(["front"]); expect(alarm.isIn(z)).toBe(true); expect(alarm.open.size).toBe(1);
    alarm.reset(); look([z]); expect(said).toEqual(["front", "front"]); z.pos.z = 9; look([z], FRESH + 1); expect(alarm.open.size).toBe(0); expect(alarm.isIn(z)).toBe(true); (z as { life: number }).life++; look([z]); expect(alarm.isIn(z)).toBe(false);
  });
  test("a gap in a side wall counts from its own side, and one that's standing or walked past doesn't", () => {
    const { wards, said, look } = set(), z = body(-17, 20); look([z]); expect(said).toEqual([]); wards.set(1, 0); look([body(-19, 20), body(-17, 24)]); expect(said).toEqual([]); look([z]); expect(said).toEqual(["west"]);
  });
  test("every way in at every step on the way is told apart from outside to inside, and a ruin's door isn't one", () => {
    for (const map of sitesOf(HOME)) { const base = baseOf(siteOf(map, RUINS))!, wards = new Defenses(base.wards);
      wards.list.forEach(({ plan, at, block: b }, i) => {
        const n = [-b.uz, b.ux] as const, inward = Math.sign((base.core[0] - at.x) * n[0] + (base.core[2] - at.z) * n[1]), stood = (d: number) => ({ alive: true, life: 1, pos: V(at.x + n[0] * d * inward, at.y, at.z + n[1] * d * inward) }) as unknown as Bot, said: string[] = [], alarm = new Alarm(), look = (d: number) => alarm.update(0.2, [stood(d)], wards, base.core, you, () => false, (w) => said.push(w.plan.id));
        for (const w of wards.list) wards.set(wards.list.indexOf(w), w.full); wards.set(i, 0); look(-1.5); expect(said).toEqual([]); look(1.5); expect([map, plan.id, said]).toEqual([map, plan.id, plan.afield ? [] : [plan.id]]);
      }); }
  });
});
describe("which way to look", () => {
  test("bearings go clockwise from where you're facing", () => { expect(bearing(0, you, V(0, 0, 0))).toBeCloseTo(0); expect(bearing(0, you, V(10, 0, 20))).toBeCloseTo(Math.PI / 2); expect(bearing(Math.PI / 2, you, V(-10, 0, 20))).toBeCloseTo(0); });
  test("a crowd coming one way is one arrow, and whoever is inside comes first", () => { const { wards, alarm, look } = set(); wards.set(0, 0); const inn = body(0, 1); look([body(30, 20), body(31, 21), body(29, 19), body(-5, 24), inn]); expect(alarm.threats.length).toBe(3); expect(alarm.threats[0]!.pos).toBe(inn.pos); });
});
