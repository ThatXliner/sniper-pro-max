import { expect, test } from "bun:test";
import { buildKit, loadMap } from "../src/world/build";
import { Kit } from "../src/world/kit";
import { stream } from "../src/world/parts/falls";

test("a stream leaves the spout, lands on the water where it should and has its outside facing out", () => {
  const k = new Kit(); stream(k, [2, 1, 3], [0.5, 0, 0], 0.6, 0.02, 0.4); const b = k.batches.get("falls")!, tube = b.idx.filter((v) => b.col[v * 3 + 2] === 4), P = (v: number) => b.pos.slice(v * 3, v * 3 + 3), ys = tube.map((v) => P(v)[1]!);
  expect(k.soup.pos.length).toBe(0); expect(Math.max(...ys)).toBeCloseTo(1, 1); expect(Math.min(...ys)).toBeCloseTo(0.4, 1); expect(Math.max(...tube.map((v) => P(v)[0]!))).toBeCloseTo(2 + 0.5 * Math.sqrt(1.2 / 9.8), 1);
  for (let i = 0; i < tube.length; i += 3) { const [p, q, r] = [P(tube[i]!), P(tube[i + 1]!), P(tube[i + 2]!)] as [number[], number[], number[]], u = q.map((v, j) => v - p[j]!), w = r.map((v, j) => v - p[j]!), n = [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!]; expect(n.reduce((s, v, j) => s + v * b.nor[tube[i]! * 3 + j]!, 0)).toBeGreaterThan(0); }
});
test("water that runs out of a spout is drawn as running water on every map that has one", async () => {
  for (const id of ["staredown", "viaduct", "goatpath", "hothouse"]) expect([id, buildKit(await loadMap(id)).batches.has("falls")]).toEqual([id, true]);
});
