import { jumps } from "./jumps";

/** The painters' cradles from gallery to gallery, the top board and the lamp man's walk, and the slot along the ridge. The other half is the same in a mirror. Over the slot you clear the ridge and come down on the glass past it. */
await jumps("deepend", [
  { name: "gallery out to the near cradle", from: [-4, 4.2, 12.2], toward: "z-", edge: 9.6, lands: 4, past: 7.4 },
  { name: "near cradle to the middle one", from: [-4, 4, 6.5], toward: "z-", edge: 3.85, lands: 4, past: 1.75 },
  { name: "middle cradle to the far one", from: [-4, 4, 1.2], toward: "z-", edge: -1.75, lands: 4, past: -3.85 },
  { name: "far cradle to the far gallery", from: [-4, 4, -4.4], toward: "z-", edge: -7.4, lands: 4.2, past: -9.6 },
  { name: "top board to the walk", from: [15.8, 7.8, 0], toward: "x-", edge: 12.4, lands: 8.4, past: 9.6 },
  { name: "walk to the top board", from: [6, 8.4, 0], toward: "x+", edge: 9.6, lands: 7.8, past: 12.4 },
  { name: "over the slot, west", from: [-13.5, 10.6, 5.5], toward: "z-", edge: 1.5, lands: 11.1, past: -1.5 },
  { name: "over the slot, east", from: [16.5, 10.6, 5.5], toward: "z-", edge: 1.5, lands: 11.1, past: -1.5 },
]);
