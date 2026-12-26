import { jumps } from "./jumps";

/** The bay that fell out of the nave wall, from either side. The other wall is the same turned round. */
await jumps("evensong", [
  { name: "over the fallen bay toward the tower", from: [6.2, 8, 24], toward: "z-", edge: 19.8, lands: 8, past: 17 },
  { name: "over the fallen bay toward the front", from: [6.2, 8, 12], toward: "z+", edge: 17, lands: 8, past: 19.8 },
]);
