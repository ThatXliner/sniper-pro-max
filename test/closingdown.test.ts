import { jumps } from "./jumps";

/** The bridge with its middle gone, and the ways off the roofs that are marked in yellow. The other half is the same in a mirror. */
await jumps("closingdown", [
  { name: "over the broken bridge, going west", from: [8.4, 5, 36.5], toward: "x-", edge: 1.55, lands: 5, past: -1.55 },
  { name: "over the broken bridge, going east", from: [-8.4, 5, 36.5], toward: "x+", edge: -1.55, lands: 5, past: 1.55 },
  { name: "shop roof down to the car deck", from: [-19, 10.05, 30.7], toward: "x-", edge: -23, lands: 5, past: -28 },
  { name: "atrium roof down to the shops, west", from: [-10.6, 15, 13.6], toward: "z+", edge: 17.3, lands: 10, past: 18 },
  { name: "atrium roof down over the skylight", from: [5.4, 15, 13.6], toward: "z+", edge: 17.3, lands: 10, past: 18 },
]);
