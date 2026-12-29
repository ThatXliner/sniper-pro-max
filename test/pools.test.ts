import { beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import type { MapChecks, Pool } from "./pools.worker";

setDefaultTimeout(60_000);

const POOLS: Pool[] = [
  { name: "the bath house", map: "paperlanterns", at: [20.4, 22.9], water: 0.34, deep: 0.74, reach: [2, 3.1] },
  { name: "the other bath house", map: "paperlanterns", at: [-20.4, -22.9], water: 0.34, deep: 0.74, reach: [2, 3.1] },
  { name: "the garden pond", map: "paperlanterns", at: [22.4, 35.3], water: -0.08, deep: 0.5, reach: [2.4, 2.4], jump: true },
  { name: "the villa's pool", map: "harvest", at: [30, 53.5], water: 6.08, deep: 0.74, reach: [4.7, 3.2] },
  { name: "the oasis", map: "longwayround", at: [-14, -67], water: 0.26, deep: 0.7, reach: [4.3, 4.3], jump: true },
  { name: "the tiled fountain", map: "longwayround", at: [-34.4, -21], water: 0.59, deep: 0.2, reach: [2, 1.4], jump: true },
  { name: "the well", map: "longwayround", at: [-31, 30], water: 0.63, deep: 0.23, reach: [1.6, 1.6], jump: true },
  { name: "the fountain", map: "viaduct", at: [33.9, 27.6], water: 0.53, deep: 0.3, reach: [2.6, 1.8], jump: true },
  { name: "the spring", map: "staredown", at: [-8, 77.4], water: 0.545, deep: 0.26, reach: [1.6, 1.6], jump: true },
  { name: "the paddling pool", map: "rooftops", at: [4.2, 4.8], water: 6.25, deep: 0.19, reach: [1.3, 1.3], jump: true },
  { name: "the park fountain", map: "blockparty", at: [48.6, 24], water: 0.62, deep: 0.42, reach: [5.4, 4.8] },
  { name: "the other park fountain", map: "blockparty", at: [-48.6, -24], water: 0.62, deep: 0.42, reach: [5.4, 4.8] },
  { name: "the bowl over it", map: "blockparty", at: [48.1, 23], water: 2.17, deep: 0.09, reach: [2.9, 1.8], jump: true },
  { name: "the duck tank", map: "blockparty", at: [-20.3, 17.5], water: 0.67, deep: 0.3, reach: [1.1, 1.1], jump: true },
];

function checkMap(map: string, pools: Pool[]): Promise<MapChecks> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./pools.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }: MessageEvent<MapChecks>) => {
      worker.terminate();
      resolve(data);
    };
    worker.onerror = (event) => {
      worker.terminate();
      reject(new Error(`Pool fixture for ${map} failed: ${event.message}`));
    };
    worker.postMessage({ map, pools });
  });
}

const maps = new Map<string, Promise<MapChecks>>();
beforeAll(() => {
  // Each map builds its collision mesh and navigation once for all of its pools.
  for (const [map, pools] of Map.groupBy(POOLS, (pool) => pool.map)) {
    const checks = checkMap(map, pools);
    // A later map may finish before the tests reach it.
    checks.catch(() => {});
    maps.set(map, checks);
  }
});

for (const p of POOLS) describe(`${p.name} on ${p.map}`, () => {
  const checks = async () => (await maps.get(p.map)!).pools[p.name]!;
  test("you sink in it, and not so far that anybody crouching is out of sight", async () => {
    const { depth } = await checks();
    expect(depth).toBeGreaterThan(p.deep);
    expect(depth).toBeLessThan(0.8);
  });
  test("you can get out on every side", async () => {
    const { escapes } = await checks();
    for (const { yaw, out } of escapes) expect({ yaw, out }).toEqual({ yaw, out: true });
  });
  test("a bot that's in it knows the way out, and nothing lies over the water", async () => {
    const { hasPath, distance } = await checks();
    expect(hasPath).toBe(true);
    expect(distance).toBeGreaterThan(p.deep + 0.5);
  });
});

test("a bathtub on Block Party is too narrow to stand down in, and never holds on to whoever lands in it", async () => {
  const { bathtubs } = await maps.get("blockparty")!;
  for (const { s, along, settledY, exitY } of bathtubs) {
    expect(settledY).toBeGreaterThan(3.75);
    expect({ s, along, y: exitY < 3.5 }).toEqual({ s, along, y: true });
  }
});
