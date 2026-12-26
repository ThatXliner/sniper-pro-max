import { jumps } from "./jumps";

/** The painted line from the court's wall to the great tree and back, and the hop off the other side. */
await jumps("greenstone", [
  { name: "court wall to the low tower", from: [8, 4.4, 0], toward: "x+", edge: 12, lands: 5.2, past: 14.9 },
  { name: "low tower to the high one", from: [15.3, 5.2, 0.6], toward: "x+", edge: 20.2, lands: 6.4, past: 23.1 },
  { name: "high tower into the great tree", from: [23.5, 6.4, 0], toward: "x+", edge: 28.5, lands: 7.6, past: 31.4 },
  { name: "out of the tree to the high tower", from: [32.6, 7.6, 0.4], toward: "x-", edge: 31.4, lands: 6.4, past: 28.5 },
  { name: "high tower to the low one", from: [28, 6.4, 0.6], toward: "x-", edge: 23.1, lands: 5.2, past: 20.2 },
  { name: "low tower to the court wall", from: [19.8, 5.2, 0.6], toward: "x-", edge: 14.9, lands: 4.4, past: 12 },
  { name: "court wall to the red tower by the pool", from: [-8, 4.4, 0.4], toward: "x-", edge: -12, lands: 4.2, past: -14.9 },
  { name: "red tower to the court wall", from: [-19.8, 4.2, 0.6], toward: "x+", edge: -14.9, lands: 4.4, past: -12 },
]);
