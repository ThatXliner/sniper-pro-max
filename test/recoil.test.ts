import { expect, test } from "bun:test";
import { RIFLES } from "../src/game/config";
import { pattern, Range } from "../src/game/recoil";

const ak = RIFLES.find((r) => r.name === "AK-47")!, burst = RIFLES.find((r) => r.name === "M16")!, bolt = RIFLES.find((r) => r.action === "bolt")!, height = (h: { up: number }[]) => Math.max(...h.map((q) => q.up));
test("the same gun draws the same pattern every time", () => { expect(pattern(ak, true)).toEqual(pattern(ak, true)); });
test("less kick climbs less", () => { expect(height(pattern({ ...ak, kick: ak.kick * 0.6 }, true))).toBeLessThan(height(pattern(ak, true)) * 0.75); });
test("a bolt gun is back on its mark before the next round", () => { expect(height(pattern(bolt, true))).toBeLessThan(0.1); });
test("hip fire spreads wider than aimed fire on a bolt gun", () => { const wide = (a: boolean) => Math.max(...pattern(bolt, a).map((q) => Math.hypot(q.up, q.right))); expect(wide(false)).toBeGreaterThan(wide(true) + 0.3); });
test("the target fires at the gun's own rate and stops when it's empty", () => { const r = new Range(ak, true); for (let i = 0; i < 120; i++) r.step(1 / 120, true); expect(r.rounds).toBeGreaterThanOrEqual(Math.floor(1 / ak.cycle)); expect(r.rounds).toBeLessThanOrEqual(Math.ceil(1 / ak.cycle) + 1); for (let i = 0; i < 1200; i++) r.step(1 / 120, true); expect(r.rounds).toBe(ak.mag); });
test("one tap of a burst gun is three rounds", () => { const r = new Range(burst, true); r.step(1 / 120, true); for (let i = 0; i < 120; i++) r.step(1 / 120, false); expect(r.rounds).toBe(3); });
