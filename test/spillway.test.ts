import { jumps } from "./jumps";

/** Every takeoff painted on the south half and down the middle. The north half is the same in a mirror. */
await jumps("spillway", [
  { name: "off the road onto the giant steps", from: [-3, 22.02, 7.3], toward: "x+", edge: 2, lands: 10, past: 2.6 },
  { name: "off the hoists, over the road and onto the steps", from: [-5.2, 29, 9.2], toward: "x+", edge: -2.3, lands: 10, past: 2 },
  { name: "lip to the first stump, through the water", from: [18.6, 10.28, 0], toward: "x+", edge: 23, lands: 9, past: 25.8 },
  { name: "first stump to the second", from: [26.2, 9, 0], toward: "x+", edge: 28.6, lands: 9, past: 31.4 },
  { name: "second stump to the third", from: [31.8, 9, 0], toward: "x+", edge: 34.2, lands: 9, past: 37 },
  { name: "third stump back to the second", from: [39.6, 9, 0], toward: "x-", edge: 37, lands: 9, past: 34.2 },
  { name: "second stump back to the first", from: [33.8, 9, 0], toward: "x-", edge: 31.4, lands: 9, past: 28.6 },
  { name: "first stump back to the lip", from: [28.2, 9, 0], toward: "x-", edge: 25.8, lands: 9, past: 23 },
]);
