import { jumps } from "./jumps";

/** The gallery runs through the piers, and the boards over the river have gone. */
await jumps("viaduct", [
  { name: "over the gap in the gallery", from: [0, 12, 6], toward: "z-", edge: 1.35, lands: 12, past: -1.35 },
  { name: "and back", from: [0, 12, -6], toward: "z+", edge: -1.35, lands: 12, past: 1.35 },
]);
