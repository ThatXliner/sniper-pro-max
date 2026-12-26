import { jumps } from "./jumps";

/** Every takeoff painted on the south side of the street. The north side is the same in a mirror. */
await jumps("crossingguard", [
  { name: "flats up to the hotel, over the alley", from: [-39.6, 5.4, 14.6], toward: "x+", edge: -35.65, lands: 6.2, past: -33.35 },
  { name: "hotel down to the flats", from: [-29, 6.3, 14.6], toward: "x-", edge: -33.35, lands: 5.3, past: -35.65 },
  { name: "bank up to the flats at the top", from: [27.4, 9.9, 14.6], toward: "x+", edge: 31.35, lands: 10.8, past: 33.65 },
  { name: "flats at the top down to the bank", from: [37.6, 10.9, 14.6], toward: "x-", edge: 33.65, lands: 9.8, past: 31.35 },
  { name: "tram roof down to the stop", from: [-2.5, 7.4, 3], toward: "z+", edge: 7.5, lands: 6.9, past: 10 },
  { name: "stop up to the tram roof", from: [-2.5, 7, 12.8], toward: "z-", edge: 10, lands: 7.2, past: 7.5 },
]);
