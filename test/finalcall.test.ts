import { jumps } from "./jumps";

/** Wing to loader to podium, across the apron. The other half is the same in a mirror. */
await jumps("finalcall", [
  { name: "wing tip to the loader", from: [31.5, 3.2, 26], toward: "z-", edge: 19.4, lands: 3.1, past: 17 },
  { name: "loader to the podium roof", from: [31.5, 3.1, 16.8], toward: "z-", edge: 11.6, lands: 3.2, past: 9 },
  { name: "podium roof back to the loader", from: [31.5, 3.2, 1], toward: "z+", edge: 9, lands: 3.1, past: 11.6 },
]);
