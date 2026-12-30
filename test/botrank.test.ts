import { expect, test } from "bun:test";
import { levelForRating } from "../src/game/botrank";

test("an inconclusive bot ladder gives no recommendation at any ranked tier", () => {
  for (const rating of [0, 1200, 1350, 1500, 1650, 1800, 2400, NaN, Infinity]) {
    expect(levelForRating(rating)).toBeNull();
  }
});
