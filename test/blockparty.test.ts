import { expect, test } from "bun:test";
import { Kit } from "../src/world/kit";
import { draw } from "../src/world/maps/blockparty";
import { drawing, find } from "../src/world/maps/blockparty/buried";
import { DRAWING, HIDES } from "../src/world/maps/blockparty/hidden";
import { UNLIT } from "../src/world/maps/blockparty/unlit";
import { jumps } from "./jumps";

/** Finding them takes half a minute, so they're kept in a file. Anything that moves a triangle on this map, shared parts too, puts it out of date. */
test("the list of faces nobody can see is up to date. If not, run `HIDDEN=write bun test test/blockparty.test.ts`", async () => {
  if (process.env.HIDDEN === "write") { await Bun.write("src/world/maps/blockparty/hidden.ts", `import type { Packed } from "./packed";\n\n/** Written by test/blockparty.test.ts from what buried.ts finds, and the drawing it was found in. */\nexport const DRAWING = ${drawing(draw)};\nexport const HIDES: Packed = {\n${Object.entries(find(draw)).map(([s, [n, runs]]) => `  ${s}: [${n}, "${runs}"],\n`).join("")}};\n`); return; }
  expect(drawing(draw)).toBe(DRAWING); const k = new Kit(); draw(k); for (const [s, [drawn]] of Object.entries(HIDES)) expect(k.batches.get(s as "wood")!.idx.length / 3).toBe(drawn);
}, 300_000);
test("the light was baked from what it's told to leave out", () => { const k = new Kit(); draw(k); expect(k.soup.solid.length).toBe(UNLIT[0]); });

/** Every takeoff painted in the south half. The north half is the same turned round. */
await jumps("blockparty", [
  { name: "hotel roof to the offices", from: [-22, 13.32, 66], toward: "z+", edge: 74, lands: 13.42, past: 76.8 },
  { name: "offices back to the hotel", from: [-22, 13.42, 85], toward: "z-", edge: 76.8, lands: 13.32, past: 74 },
  { name: "platform to the arcade's roof", from: [-13, 8.1, 4.8], toward: "z+", edge: 8.5, lands: 7.92, past: 11.3 },
  { name: "arcade's roof to the platform", from: [-13, 7.92, 14.2], toward: "z-", edge: 11.3, lands: 8.1, past: 8.5 },
  { name: "tower terrace down to the walk-up", from: [56.2, 12.92, 74], toward: "z+", edge: 82, lands: 10.02, past: 86 },
]);
