import { jumps } from "./jumps";

/** Every takeoff painted in the south half. The north half is the same turned round. */
await jumps("toppingout", [
  { name: "over the gap in the link's roof", from: [0.6, 0, 7], toward: "z-", edge: 1.45, lands: 0, past: -1.45 },
  { name: "girder to the hanging slab", from: [13, 0, 12.4], toward: "z-", edge: 6.95, lands: 0, past: 4.05 },
  { name: "hanging slab to their girder", from: [13, 0, 2], toward: "z-", edge: -4.05, lands: 0, past: -6.95 },
  { name: "upper slab down to the cabin steps", from: [16.6, 4, 40], toward: "z-", edge: 35.1, lands: 2.6, past: 32.2 },
]);
