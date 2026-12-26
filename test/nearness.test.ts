import { expect, test } from "bun:test";
import { ACROSS, CELL, LOW, REACH, SIDE, STEP, measure } from "../src/engine/nearness";
import { Kit } from "../src/world/kit";

/** Reads a room the way the shader does, at the nearest grid point. */
function reader(k: Kit) {
  const r = measure(k.soup, { min: [-14, -1, -14], max: [14, 6, 14] }), row = ACROSS * SIDE;
  return (...p: [number, number, number]) => {
    const g = p.map((v, i) => Math.round((v - r.min[i]!) / CELL)), b = g.map((v) => Math.floor(v / STEP)), at = ((b[2]! * r.size[1] + b[1]!) * r.size[0] + b[0]!) * 4, [u, v, o, kind] = r.index.slice(at, at + 4) as unknown as [number, number, number, number];
    if (kind < 230) return { near: REACH, indoors: kind > 76 ? 1 : 0 };
    const t = (((o * SIDE + g[2]! - b[2]! * STEP) * row + v * SIDE + g[1]! - b[1]! * STEP) * row + u * SIDE + g[0]! - b[0]! * STEP) * 2; return { near: (r.bricks[t]! / 255) * (REACH + LOW) - LOW, indoors: r.bricks[t + 1]! / 255 };
  };
}
const room = () => { const k = new Kit(); k.box("concrete", 0, -0.5, 0, 28, 0.5, 28); k.box("concrete", 0, 3, 0, 10, 0.25, 10); k.box("wood", 0, 0, 0, 2, 1, 2); return k; };

test("knows how far the nearest thing is, under a roof", () => {
  const at = reader(room());
  expect(at(3, 0.25, 3).near).toBeCloseTo(0.25, 1); expect(at(1.5, 0.5, 0).near).toBeCloseTo(0.5, 1); expect(at(3, 1.5, 3).near).toBeCloseTo(REACH, 1);
});
test("tells a room from the open", () => {
  const at = reader(room());
  expect(at(3, 0.5, 3).indoors).toBeGreaterThan(0.9); expect(at(12, 0.5, 12).indoors).toBeLessThan(0.1);
});
test("an awning isn't a roof", () => {
  const k = new Kit(); k.box("concrete", 0, -0.5, 0, 28, 0.5, 28); k.box("wood", 0, 3, 0, 8, 0.1, 1.2);
  expect(reader(k)(0, 0.5, 0).indoors).toBeLessThan(0.1);
});
