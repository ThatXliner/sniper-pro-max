import { jumps } from "./jumps";

/** The painted takeoffs, and the drops and hops people will try first. */
await jumps("longwayround", [
  { name: "over the alley to the print shop", from: [20.5, 7.2, 14], toward: "z-", edge: 9.5, lands: 7.2, past: 6.5 },
  { name: "and back to the inn", from: [20.5, 7.2, 2], toward: "z+", edge: 6.5, lands: 7.2, past: 9.5 },
  { name: "over what's missing from the bridge", from: [31.4, 7.34, 13], toward: "x+", edge: 36.15, lands: 7.34, past: 38.25 },
  { name: "and back over it", from: [42.6, 7.34, 13], toward: "x-", edge: 38.25, lands: 7.34, past: 36.15 },
  { name: "off the corner house and down into the short way", from: [-14.9, 3.6, 21], toward: "z+", edge: 25.6, lands: 0, past: 27 },
]);
