import { jumps, type Jump } from "./jumps";

/** Every takeoff painted on the z > 0 side. */
const own: Jump[] = [
  { name: "over the low alley and in upstairs", from: [-12, 6, 17.4], toward: "x+", edge: -7, lands: 6, past: -4 },
  { name: "back out over the low alley", from: [1, 6, 17.4], toward: "x-", edge: -4, lands: 6, past: -7 },
  { name: "over the stairs to the next roof", from: [-9, 6, 16.4], toward: "z+", edge: 22, lands: 6, past: 25 },
  { name: "and back over them", from: [-9, 6, 30], toward: "z-", edge: 25, lands: 6, past: 22 },
  { name: "roof to the bar's terrace", from: [-11, 6, 30], toward: "x+", edge: -7, lands: 6, past: -4 },
  { name: "terrace to the roof", from: [0.5, 6, 30], toward: "x-", edge: -4, lands: 6, past: -7 },
  { name: "over the high alley", from: [1.4, 9, 18], toward: "x+", edge: 6, lands: 9, past: 9 },
  { name: "back over the high alley", from: [12.8, 9, 18], toward: "x-", edge: 9, lands: 9, past: 6 },
  { name: "roof to the first cabin", from: [2.4, 9, 21], toward: "z-", edge: 16, lands: 9, past: 13.5 },
  { name: "cabin to cabin", from: [2.0, 9, 13.2], toward: "z-", edge: 10.2, lands: 9, past: 7.7 },
  { name: "cabin to the pylon", from: [2.0, 9, 7.3], toward: "z-", edge: 4.4, lands: 9, past: 1.9 },
  { name: "pylon to the cabin", from: [2.0, 9, -1.2], toward: "z+", edge: 1.9, lands: 9, past: 4.4 },
  { name: "cabin back to the roof", from: [2.0, 9, 10.5], toward: "z+", edge: 13.5, lands: 9, past: 16 },
  { name: "open floor to the workshop's tin", from: [-0.1, 6, 35.4], toward: "x-", edge: -4, lands: 5.4, past: -7.05 },
  { name: "tin to the next roof", from: [-9.6, 5.6, 36], toward: "z-", edge: 32.7, lands: 6, past: 32 },
  { name: "over the stairs to the bar's tin", from: [4.3, 9, 20], toward: "z+", edge: 25, lands: 8.5, past: 27.8 },
  { name: "bar's tin to the slab", from: [2.6, 8.6, 28.4], toward: "z+", edge: 32, lands: 9, past: 32.9 },
  { name: "balcony to the bar's tin", from: [8.6, 9, 29.5], toward: "x-", edge: 7.9, lands: 8.5, past: 6.5 },
  { name: "bar's tin to the balcony", from: [2, 8.6, 29.5], toward: "x+", edge: 6.5, lands: 9, past: 7.9 },
  { name: "over the top lane to the shop's tin", from: [14.6, 12, 24.8], toward: "x+", edge: 19, lands: 11.35, past: 22.3 },
  { name: "station to the veranda", from: [15.6, 12, 6], toward: "x+", edge: 19, lands: 11.35, past: 22.3, core: "a sprint reaches the veranda wall 0.3 below the lip and isn't caught, where the same gap from the top lane is" },
  { name: "off the pitch into the road", from: [-12, 3, 7.6], toward: "x-", edge: -17, lands: 0, past: -18 },
];
/** The other side is the same in a mirror, but for the air conditioners. */
const theirs = own.map((j): Jump => { const z = j.toward[0] === "z"; return { ...j, name: `${j.name}, other side`, from: [j.from[0], j.from[1], -j.from[2]], toward: z ? (j.toward === "z+" ? "z-" : "z+") : j.toward, edge: z ? -j.edge : j.edge, past: z ? -j.past : j.past }; });
await jumps("stacked", [...own, ...theirs]);
