import { afterAll, expect, mock, test } from "bun:test";
import * as THREE from "three";
import { CHARACTERS } from "../src/game/characters";
const models = { ...(await import("../src/game/models")) }; mock.module("../src/game/models", () => ({ loadGear: async () => ({ nade: () => new THREE.Object3D() }) }));
afterAll(() => { mock.module("../src/game/models", () => models); }); // it would stay for every test after these
const { arrival } = await import("../src/game/entrance");

test("however they turn up, everyone ends up standing on their mark, facing you", () => {
  for (const c of CHARACTERS) for (const s of [2.5, 9]) { const a = arrival(c.tool, s); expect(a.shown).toBe(true); for (const n of [a.across, a.up, a.turn, a.pose.tilt ?? 0, a.pose.air ?? 0, a.pose.crouch ?? 0, a.pose.reach ?? 0]) expect(Math.abs(n)).toBeLessThan(0.02); }
});
test("nobody jumps from one place to another on the way in", () => {
  for (const c of CHARACTERS) for (let s = 0, was = arrival(c.tool, 0); s < 2.5; s += 1 / 60) { const a = arrival(c.tool, s); expect(Math.hypot(a.across - was.across, a.up - was.up)).toBeLessThan(0.5); was = a; }
});
