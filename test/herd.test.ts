import { expect, test } from "bun:test";
import { herd, unherd, type Shamble } from "../src/net/protocol";

const one = (id: number, x: number, more: Partial<Shamble> = {}): Shamble => ({ id, life: 300, hp: 6500, kind: 5, x, y: -3.21, z: -82.4, yaw: -1.2, aim: 0.5, crouch: 1, air: 1, ...more });
test("a horde comes out of a picture as it went in, to the nearest centimetre", () => {
  const [b] = unherd(herd([one(700, 34.56)], 1), undefined, 0);
  expect(b!.slice(0, 7)).toEqual([700, 300, 1, 6500, 34.56, -3.21, -82.4]); expect(Math.cos(b![7] - -1.2)).toBeGreaterThan(0.999); expect(b![12]).toBe(1); expect(b![13]).toBeCloseTo(0.5, 2); expect(b![14]).toBe(1); expect(b![17]).toBe(5);
});
test("how fast one is going is worked out from the picture before, unless it has just got up", () => {
  const before = new Map(unherd(herd([one(1, 0), one(2, 0)], 2), undefined, 0).map((b) => [b[0], b])), now = unherd(herd([one(1, 0.2), one(2, 9, { life: 301 })], 2), before, 0.05);
  expect(now[0]![9]).toBeCloseTo(4, 5); expect(now[1]![9]).toBe(0);
});
test("three hundred of them stay small", () => { const all = Array.from({ length: 300 }, (_, i) => one(i, i / 9)); expect(herd(all, 300).length).toBeLessThan(6500); });
