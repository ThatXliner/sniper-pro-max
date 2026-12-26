import { jumps } from "./jumps";

/** The way off the top of the bridge that has a painted edge: down onto the end of the crane boom. */
await jumps("freighter", [
  { name: "wheelhouse roof onto the boom", from: [0, 14.3, 39.5], toward: "z-", edge: 35.7, lands: 12.96, past: 31.6 },
  { name: "bridge deck onto the funnel", from: [0, 11.72, 44.5], toward: "z+", edge: 46.4, lands: 12.6, past: 48.8 },
]);
