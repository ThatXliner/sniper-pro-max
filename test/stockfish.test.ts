import { jumps } from "./jumps";

/** The painted takeoffs on the south side. The north side is the same in a mirror. */
await jumps("stockfish", [
  { name: "west boathouse roof to the next", from: [-28, 8.2, 12.5], toward: "x+", edge: -20.7, lands: 7.8, past: -18.3 },
  { name: "and back", from: [-11, 8.2, 12.5], toward: "x-", edge: -18.3, lands: 7.8, past: -20.7 },
  { name: "east boathouse roof to the next", from: [12, 8.2, 12.5], toward: "x+", edge: 19.8, lands: 7.8, past: 22.2 },
  { name: "and back again", from: [29.5, 8.2, 12.5], toward: "x-", edge: 22.2, lands: 7.8, past: 19.8 },
  { name: "over the hole in the breakwater, out", from: [57, 3.1, 20], toward: "z-", edge: 13.4, lands: 3.1, past: 10.6 },
  { name: "over the hole in the breakwater, home", from: [57, 3.1, 5], toward: "z+", edge: 10.6, lands: 3.1, past: 13.4 },
]);
