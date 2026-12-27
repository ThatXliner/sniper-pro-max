import { expect, test } from "bun:test";
import { advance, filled, PARTS, Tally, type Part } from "../src/ui/boot";

test("the bar never steps back when the total grows", () => {
  let p = advance(0, 3, 4); expect(p).toBe(0.75);
  p = advance(p, 3, 9); expect(p).toBe(0.75);
  expect(advance(p, 9, 9)).toBe(1);
  expect(advance(0, 0, 0)).toBe(0);
});

test("a big file moves the bar further than a small one", () => {
  const sizes: Record<string, number> = { "/tex/sky.hdr": 3_000_000, "/tex/a.webp": 1_000, "/tex/b.webp": 1_000 }, t = new Tally((u) => sizes[u] ?? 1);
  for (const u of Object.keys(sizes)) t.start(u);
  t.end("/tex/a.webp"); t.end("/tex/b.webp"); expect(advance(0, t.loaded, t.total)).toBeLessThan(0.01);
  t.end("/tex/sky.hdr"); expect(advance(0, t.loaded, t.total)).toBe(1);
});

test("items of unknown size count one each", () => {
  const t = new Tally(() => 1); t.start("x"); t.start("y"); t.end("x");
  expect(advance(0, t.loaded, t.total)).toBe(0.5);
});

test("a big file moves the bar while it streams, and never counts more than it weighs", () => {
  const t = new Tally((u) => (u === "sky" ? 1000 : 1)); t.start("sky");
  t.part("sky", 400); expect(advance(0, t.loaded, t.total)).toBe(0.4);
  t.part("sky", 300); expect(t.loaded).toBe(400);
  t.part("sky", 5000); expect(advance(0, t.loaded, t.total)).toBe(1);
  t.end("sky"); expect(t.loaded).toBe(1000);
});

test("the bar is never full while there is work left, and no part steps back from the one before", () => {
  const order: Part[] = ["files", "map", "light", "paint"]; expect(Object.keys(PARTS)).toEqual(order);
  let at = 0; for (const p of order) for (const share of [0, 0.5, 1]) { const now = filled(p, share); expect(now).toBeGreaterThanOrEqual(at); expect(now).toBeLessThan(1); at = now; }
  for (const p of order) expect(filled(p, 0.5)).toBeGreaterThan(filled(p, 0));
});
