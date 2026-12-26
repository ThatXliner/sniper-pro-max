import { jumps } from "./jumps";

/** Every takeoff painted in the orange half. The blue half is the same in a mirror. */
await jumps("killhouse", [
  { name: "over the missing bay of the catwalk", from: [-12.6, 4, 6], toward: "z-", edge: 1.45, lands: 4, past: -1.45 },
  { name: "false front up to the catwalk", from: [-18, 2.8, 12.6], toward: "x+", edge: -15, lands: 4, past: -13.25 },
  { name: "ply roof to the tower", from: [-10, 2.86, 1.7], toward: "x+", edge: -5.4, lands: 3, past: -3 },
  { name: "tower to the ply roof", from: [0.5, 3, 1.7], toward: "x-", edge: -3, lands: 2.86, past: -5.4 },
]);
