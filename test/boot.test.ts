import { expect, test } from "bun:test";
import { advance, summary } from "../src/ui/boot";

test("the bar never steps back when the total grows", () => {
  let p = advance(0, 3, 4); expect(p).toBe(0.75);
  p = advance(p, 3, 9); expect(p).toBe(0.75);
  expect(advance(p, 9, 9)).toBe(1);
  expect(advance(0, 0, 0)).toBe(0);
});

test("the score line stays empty until a shot is taken", () => {
  expect(summary({ shots: 0, hits: 0, reacts: [] })).toBe("");
  expect(summary({ shots: 4, hits: 3, reacts: [300, 500] })).toBe("3 hit · 75% accuracy · 400 ms");
  expect(summary({ shots: 2, hits: 0, reacts: [] })).toBe("0 hit · 0% accuracy");
});
