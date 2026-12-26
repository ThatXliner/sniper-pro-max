import { jumps } from "./jumps";

/** Every takeoff painted in the south half. The north half is the same turned round. */
await jumps("highwater", [
  { name: "near jetty onto the barge", from: [6, 0, 44.4], toward: "x-", edge: 1.6, lands: 0.1, past: -0.8 },
  { name: "barge to the far jetty", from: [-1.2, 0.2, 44.4], toward: "x-", edge: -4.2, lands: 0, past: -6.6 },
  { name: "far jetty onto the barge", from: [-11, 0, 44.4], toward: "x+", edge: -6.6, lands: 0.1, past: -4.2 },
  { name: "palace landing onto the market roof", from: [15.5, 4.1, 15], toward: "z-", edge: 9, lands: 5.1, past: 6.6 },
  { name: "market roof back to the palace landing", from: [16.8, 5.2, 1.8], toward: "z+", edge: 6.6, lands: 4, past: 9 },
  { name: "other palace's roof down to the market", from: [-17.4, 8, 14], toward: "z-", edge: 9, lands: 5.2, past: 6.6 },
  { name: "palace roof steps onto the arcade", from: [15.6, 6.6, 28.6], toward: "x+", edge: 18.6, lands: 5.2, past: 20.7 },
  { name: "other palace's back door onto the boat shed", from: [-13.8, 4, 19.4], toward: "z+", edge: 23.1, lands: 4.4, past: 25.4 },
]);
