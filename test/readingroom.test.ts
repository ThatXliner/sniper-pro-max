import { jumps } from "./jumps";

/** Every takeoff painted in the south hall and under the dome. The north hall is the same turned round. */
await jumps("readingroom", [
  { name: "across the cross aisle, toward the dome", from: [8, 2.9, 25], toward: "z-", edge: 20.55, lands: 2.9, past: 18 },
  { name: "across the cross aisle, back to the wall", from: [8, 2.9, 12.5], toward: "z+", edge: 18.05, lands: 2.9, past: 20.6 },
  { name: "end gallery down onto the stacks", from: [3.3, 4.2, 32], toward: "z-", edge: 27.86, lands: 2.9, past: 25.6 },
  { name: "end gallery down onto the next row", from: [-8, 4.2, 32], toward: "z-", edge: 27.86, lands: 2.9, past: 25.6 },
  { name: "east gallery down onto the stacks", from: [20.4, 4.2, 14.8], toward: "x-", edge: 16.95, lands: 2.9, past: 13.46 },
  { name: "west gallery down onto the stacks", from: [-20.4, 4.2, 13.6], toward: "x+", edge: -16.95, lands: 2.9, past: -13.46 },
  { name: "top ring to the orrery from the south", from: [0, 8.2, 11.6], toward: "z-", edge: 9.03, lands: 8.05, past: 6.45 },
  { name: "top ring to the orrery from the east", from: [11.6, 8.2, 0], toward: "x-", edge: 9.03, lands: 8.05, past: 6.45 },
  { name: "orrery to the top ring", from: [0, 8.05, 4.1], toward: "z+", edge: 6.45, lands: 8.2, past: 9.03 },
  { name: "orrery to the top ring, east", from: [4.1, 8.05, 0], toward: "x+", edge: 6.45, lands: 8.2, past: 9.03 },
]);
