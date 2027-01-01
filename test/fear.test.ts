import { expect, test } from "bun:test";
import { Fear } from "../src/game/fear";

test("personal nerve separates two bots with the same fight under the same pressure", () => {
  const wary = new Fear(), steady = new Fear();
  wary.reset(0, 0.5); steady.reset(1, 0.5);
  for (const f of [wary, steady]) {
    f.feel("death");
    expect(f.cautious).toBe(false);
    f.feel("hit");
  }
  expect(wary.cautious).toBe(true);
  expect(steady.cautious).toBe(false);
  steady.feel("miss");
  expect(steady.cautious).toBe(true);
});

test("fear only subsides after safety and crossing back below the entry threshold isn't enough", () => {
  const f = new Fear();
  f.reset(0, 0.5);
  f.feel("death"); f.feel("hit");
  f.update(10, true);
  f.update(2, false);
  expect(f.level).toBeCloseTo(0.7);
  f.update(1, false);
  expect(f.level).toBeCloseTo(0.58);
  expect(f.cautious).toBe(true);
  f.update(3, false);
  expect(f.cautious).toBe(false);
  expect(f.level).toBeGreaterThan(0);
  for (let i = 0; i < 20; i++) f.feel("miss");
  expect(f.level).toBe(1);
  f.reset(0, 0.5);
  expect(f.level).toBe(0);
  expect(f.cautious).toBe(false);
});
