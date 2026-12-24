import { expect, test } from "bun:test";
import { advance } from "../src/ui/boot";

test("the bar never steps back when the total grows", () => {
  let p = advance(0, 3, 4); expect(p).toBe(0.75);
  p = advance(p, 3, 9); expect(p).toBe(0.75);
  expect(advance(p, 9, 9)).toBe(1);
  expect(advance(0, 0, 0)).toBe(0);
});
