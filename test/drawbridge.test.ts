import { jumps } from "./jumps";

/** Every takeoff painted along the wall walk. */
await jumps("drawbridge", [
  { name: "wall walk to the inn's roof", from: [-14.4, 7, 0.5], toward: "z+", edge: 2.6, lands: 6.6, past: 5.1 },
  { name: "over the breach to the tooth", from: [14, 7, 1.3], toward: "x+", edge: 17.4, lands: 7, past: 20.3 },
  { name: "off the tooth and on along the wall", from: [20.7, 7, 1.3], toward: "x+", edge: 23.7, lands: 7, past: 26.6 },
  { name: "back over the breach to the tooth", from: [29, 7, 1.3], toward: "x-", edge: 26.6, lands: 7, past: 23.7 },
  { name: "off the tooth toward the gatehouse", from: [23.3, 7, 1.3], toward: "x-", edge: 20.3, lands: 7, past: 17.4 },
  { name: "west wall to the hall's roof", from: [-35.3, 7, 45], toward: "x+", edge: -33.4, lands: 3.5, past: -30.9 },
  { name: "east wall to the storehouse", from: [35.3, 7, 51], toward: "x-", edge: 33.4, lands: 3.3, past: 31 },
]);
