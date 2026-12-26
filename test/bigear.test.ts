import { jumps } from "./jumps";

/** Over the boards either side of a missing panel on the open dish, both ways, on both sides. Fall short and you are under the dish, which is a way across too. */
await jumps("bigear", [
  { name: "over the hole, south", from: [35.7, -8.7, -2], toward: "z+", edge: 4.85, lands: -8.95, past: 6.45 },
  { name: "back over the hole, south", from: [35.7, -8.0, 13], toward: "z-", edge: 6.45, lands: -8.95, past: 4.85 },
  { name: "over the hole, north", from: [35.7, -8.7, 2], toward: "z-", edge: -4.85, lands: -8.95, past: -6.45 },
  { name: "back over the hole, north", from: [35.7, -8.0, -13], toward: "z+", edge: -6.45, lands: -8.95, past: -4.85 },
]);
