import { jumps } from "./jumps";

/** The loop on the tops of the south half, both ways where it's painted both ways. The north half is the same turned round. */
await jumps("shortstack", [
  { name: "porch into the hanging bin", from: [0, 2.6, 14.4], toward: "z-", edge: 8.8, lands: 2.62, past: 6.1 },
  { name: "bin onto the porch", from: [0, 2.62, 1], toward: "z+", edge: 6.1, lands: 2.6, past: 8.8 },
  { name: "porch to the shed row", from: [1, 2.6, 10.4], toward: "x-", edge: -1.22, lands: 2.6, past: -3.4 },
  { name: "shed row to the porch", from: [-8, 2.6, 10.4], toward: "x+", edge: -3.4, lands: 2.6, past: -1.22 },
  { name: "tower down to the screen", from: [-6.6, 7.8, 18.6], toward: "x+", edge: -2.1, lands: 5.2, past: 2 },
  { name: "stair landing to the runner", from: [11, 2.6, 15.9], toward: "x+", edge: 13.2, lands: 2.6, past: 16 },
  { name: "off the deck to the porch", from: [0, 9, 2.4], toward: "z+", edge: 5.5, lands: 2.6, past: 8.8 },
]);
