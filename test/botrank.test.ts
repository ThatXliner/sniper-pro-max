import { expect, test } from "bun:test";
import { GROWN } from "../src/game/config";
import { levelForRating, ratingAsLevel } from "../src/game/botrank";

test("an inconclusive bot ladder gives no recommendation at any ranked tier", () => {
  for (const rating of [0, 1200, 1350, 1500, 1650, 1800, 2400, NaN, Infinity]) {
    expect(levelForRating(rating)).toBeNull();
  }
});

test("a rank is worth level 1 until it beats Normal bots, and full strength from Gold", () => {
  expect(ratingAsLevel(700)).toBe(1); expect(ratingAsLevel(1000)).toBe(1); expect(ratingAsLevel(1125)).toBeCloseTo((1 + GROWN) / 2);
  expect(ratingAsLevel(1250)).toBe(GROWN); expect(ratingAsLevel(2200)).toBe(GROWN);
});
