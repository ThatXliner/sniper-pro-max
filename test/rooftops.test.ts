import { expect, test } from "bun:test";
import { buildKit, loadMap } from "../src/world/build";
import { lightsOf } from "../src/world/lights";
import { type Jump, jumps } from "./jumps";

const kit = buildKit(await loadMap("rooftops"));

/** Every takeoff painted on the north half. The south half is the same plan turned round. `past` is how far along the run counts as across. */
const JUMPS: Jump[] = [
  { name: "long roof up to the ochre roof", from: [-19.5, 0, 38], toward: "z-", edge: 31, lands: 2, past: 28 },
  { name: "ochre roof down to the long roof", from: [-19.5, 2, 22], toward: "z+", edge: 28, lands: 0, past: 31 },
  { name: "tank roof down to the washing", from: [-15, 4.4, 16.5], toward: "z-", edge: 10, lands: 0, past: 7 },
  { name: "garden up to the rose roof", from: [18.5, 0, 36.6], toward: "z-", edge: 34, lands: 2, past: 31 },
  { name: "rose roof down to the garden", from: [18.5, 2, 26], toward: "z+", edge: 31, lands: 0, past: 34 },
  { name: "rose roof down to the pigeons", from: [16, 2, 21.5], toward: "z-", edge: 16, lands: 0, past: 13 },
  { name: "pigeons up to the rose roof", from: [16, 0, 7.6], toward: "z+", edge: 13, lands: 2, past: 16 },
  { name: "sign roof down to the terrace", from: [1, 3, 25.8], toward: "z-", edge: 22, lands: 0, past: 19 },
  { name: "sign roof down to the spawn roof", from: [4.5, 3, 32], toward: "z+", edge: 37, lands: 0, past: 40 },
  { name: "sign roof across the street to the stair head", from: [3.5, 3, 35.9], toward: "x+", edge: 6, lands: 0, past: 9.5 },
  { name: "spawn roof through the open window", from: [-2.2, 0, 46], toward: "z-", edge: 40, lands: 0, past: 37 },
  { name: "open window back to the spawn roof", from: [-2.2, 0, 31.2], toward: "z+", edge: 37, lands: 0, past: 40 },
  { name: "hotel roof down to the terrace", from: [2.5, 5.9, 4], toward: "z+", edge: 9, lands: 0, past: 9.5 },
];

await jumps("rooftops", JUMPS);

test("a shot shop window goes dark all together, and its glass stays in: a hole would look like a way inside", () => {
  const lights = lightsOf(kit.batches, kit.hung.map((h) => h.drawn.body)), windows = [[6, 12], [-11, 25.4], [-6, 42], [11, 22.6], [6, 46], [6, 30.2]].flatMap(([x, z]) => [[x!, z!], [-x!, -z!]] as const);
  for (const [x, z] of windows) {
    const near = (p: readonly number[], r: number) => Math.abs(p[0]! - x) < 0.8 && Math.abs(p[2]! - z) < r && p[1]! > -5.6 && p[1]! < -3.9, here = lights.filter((l) => near(l.at, 1.4)); expect(here).toHaveLength(1); expect(here[0]!.pane).toBe(false); expect(here[0]!.r).toBeGreaterThan(1.4);
    expect(kit.panes.filter((p) => near(p.at, 1.6))).toHaveLength(0);
  }
});
