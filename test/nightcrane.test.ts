import { jumps } from "./jumps";

/** Every takeoff painted in the south half. The north half is the same in a mirror. */
await jumps("nightcrane", [
  { name: "stack into the hanging box", from: [5.75, 5.2, 15], toward: "z-", edge: 8.7, lands: 5.2, past: 6.1 },
  { name: "hanging box onto the stack", from: [5.75, 5.2, 0], toward: "z+", edge: 6.1, lands: 5.2, past: 8.7 },
  { name: "quayside stack, outward", from: [-5.25, 5.2, 31], toward: "z-", edge: 25.84, lands: 5.2, past: 23.1 },
  { name: "quayside stack, homeward", from: [-5.25, 5.2, 18], toward: "z+", edge: 23.1, lands: 5.2, past: 25.84 },
]);
