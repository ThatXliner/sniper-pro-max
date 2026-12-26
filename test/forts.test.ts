import { jumps } from "./jumps";

/** Every takeoff painted in the south half. The north half is the same turned round. */
await jumps("forts", [
  { name: "terrace out to the hoist", from: [0, 3.6, 24.5], toward: "z-", edge: 15.9, lands: 3.5, past: 13.2 },
  { name: "hoist back to the terrace", from: [0, 3.5, 11.3], toward: "z+", edge: 13.2, lands: 3.6, past: 15.9 },
  { name: "hoist onto the bridge roof", from: [1, 3.5, 12.9], toward: "z-", edge: 10.9, lands: 3.1, past: 8.3 },
  { name: "bridge roof onto the hoist", from: [0.6, 3.8, 2], toward: "z+", edge: 8.3, lands: 3.5, past: 10.9 },
  { name: "bank to the near stump", from: [20, 0, 10], toward: "z-", edge: 7, lands: 0, past: 4 },
  { name: "stump to stump", from: [20, 0, 3.7], toward: "z-", edge: 1.5, lands: 0, past: -1.5 },
  { name: "far stump to the far bank", from: [20, 0, -1.8], toward: "z-", edge: -4, lands: 0, past: -7 },
]);
