import { jumps } from "./jumps";

/** The gap the sea made, the roofs on the west side, and the ways off the gallery. The north end is the mirror of this one. */
await jumps("lamproom", [
  { name: "over the hole in the wall", from: [13, 2.4, 7], toward: "z-", edge: 1.45, lands: 2.4, past: -1.45 },
  { name: "fog signal to the boathouse", from: [-14.4, 3.2, 12.6], toward: "z-", edge: 8, lands: 3.4, past: 5.3 },
  { name: "boathouse to the fog signal", from: [-14.4, 5.6, 1], toward: "z+", edge: 5.3, lands: 3.2, past: 8 },
  { name: "gallery onto the boathouse", from: [-3.7, 12.2, 0], toward: "x-", edge: -5.5, lands: 5, past: -10.4 },
  { name: "gallery onto the sea wall", from: [3.1, 12.2, 2.5], toward: "x+", edge: 4.9, lands: 2.4, past: 12, core: "from 1.8 m of runway Core only reaches 5.7 m/s, so a sprint comes down on the beach at 9, and a slide carries on past the sea wall, which ends at 14, into the water" },
  { name: "gallery up to the lamp", from: [-5.3, 12.2, 0.6], toward: "x+", edge: -4.9, lands: 14.9, past: -4.1 },
]);
