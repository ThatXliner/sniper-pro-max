import { jumps } from "./jumps";

/** Every takeoff painted on the south pier, and the break in the wreck. The north pier is a mirror of it. */
await jumps("lowtide", [
  { name: "first gap in the pier, going out", from: [44, 1.7, 80], toward: "z-", edge: 72, lands: 1.7, past: 69.1 },
  { name: "first gap, coming home", from: [44, 1.7, 62], toward: "z+", edge: 69.1, lands: 1.7, past: 72 },
  { name: "second gap in the pier, going out", from: [44, 1.7, 59], toward: "z-", edge: 53, lands: 1.7, past: 50.1 },
  { name: "second gap, coming home", from: [44, 1.7, 43], toward: "z+", edge: 50.1, lands: 1.7, past: 53 },
  { name: "off the planks onto the stern", from: [11, 6.4, 0], toward: "x+", edge: 18.2, lands: 6.4, past: 21 },
  { name: "off the stern onto the planks", from: [27, 6.4, 0], toward: "x-", edge: 21, lands: 6.4, past: 18.2 },
]);
