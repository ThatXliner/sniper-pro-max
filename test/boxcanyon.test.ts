import { jumps } from "./jumps";

/** The hats, from the ledge down to the middle of the canyon and back, in the south half. The north is the same in a mirror. */
await jumps("boxcanyon", [
  { name: "ledge out to the first hat", from: [-49, 7.4, 40], toward: "x+", edge: -46.4, lands: 6.6, past: -43.5 },
  { name: "first hat to the second", from: [-43, 6.7, 40], toward: "x+", edge: -38.7, lands: 5.7, past: -35.5 },
  { name: "second hat to the third", from: [-35, 5.8, 40], toward: "x+", edge: -30.6, lands: 4.9, past: -27.4 },
  { name: "third hat to the fourth", from: [-25, 5, 42], toward: "z-", edge: 37.5, lands: 4.1, past: 34.4 },
  { name: "fourth hat back to the third", from: [-25, 4.2, 30], toward: "z+", edge: 34.4, lands: 4.9, past: 37.5 },
  { name: "second hat back to the first", from: [-31.6, 5.8, 40], toward: "x-", edge: -35.5, lands: 6.6, past: -38.7 },
]);
