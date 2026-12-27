import { expect, test } from "bun:test";
import { Kit } from "../src/world/kit";
import { airframe } from "../src/world/maps/boneyard/solid";
import { airliner } from "../src/world/parts/vehicles";
import { jumps } from "./jumps";

/** The planes here are drawn by the map and leave their solid triangles by a shorter way than the shared airliner. They have to stay the very same ones. */
test("a plane stops feet, bullets and light just as the shared airliner does", () => {
  for (const o of [{ gear: true, worn: 0.4, tint: 0xe8f0f0 }, { parts: ["cabin"], seats: false, lit: false, stripe: 0xb03a34, worn: 0.9 }, { parts: ["nose"], worn: 0.5 }, { parts: ["left", "tail"], gear: true, roll: 0.05 }, { parts: ["right"], stripe: 0xf0c048 }] as Parameters<typeof airframe>[3][]) {
    const a = new Kit(), b = new Kit(); airliner(a, [3, 0.2, -7], 0.6, o); airframe(b, [3, 0.2, -7], 0.6, o); expect(b.soup.solid).toEqual(a.soup.solid); expect(b.soup.surface).toEqual(a.soup.surface); expect(b.lamps).toEqual(a.lamps); expect(b.rand()).toBe(a.rand());
    for (const q of ["pos", "albedo"] as const) expect(b.soup[q].findIndex((v, i) => Math.abs(v - a.soup[q][i]!) > 1e-6)).toBe(-1);
  }
});

/** The wing-top route, tip to stand to tip, and the roofs of the train. The other half is the same in a mirror. */
await jumps("boneyard", [
  { name: "wing tip to the stand", from: [38.2, 3.23, 9], toward: "z+", edge: 15, lands: 3.23, past: 16.9 },
  { name: "stand to the next wing tip", from: [38.2, 3.23, 17.1], toward: "z+", edge: 20.1, lands: 3.2, past: 22 },
  { name: "roof to roof along the train", from: [-38, 3.8, 45], toward: "z+", edge: 62.6, lands: 3.4, past: 64.6 },
]);
