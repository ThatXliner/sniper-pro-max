import { jumps } from "./jumps";

/** Every takeoff painted in the south half. The north half is the same turned round. */
await jumps("thinice", [
  { name: "tall house over the alley to the tavern", from: [-16.4, 6.6, 7], toward: "z+", edge: 11.5, lands: 6.6, past: 14.6 },
  { name: "tavern back to the tall house", from: [-16.4, 6.6, 19], toward: "z-", edge: 14.6, lands: 6.6, past: 11.5 },
  { name: "tall house's landing down to their boathouse", from: [-17.6, 3.3, 6], toward: "z-", edge: 0.6, lands: 3.4, past: -2.4 },
  { name: "boathouse to their landing", from: [17.6, 3.4, 8], toward: "z-", edge: 2.4, lands: 3.3, past: -0.6 },
  { name: "boathouse to the cafe's landing", from: [17.6, 3.4, 6], toward: "z+", edge: 11, lands: 3.3, past: 13.2 },
  { name: "cafe's landing to the boathouse", from: [17.6, 3.3, 17.6], toward: "z-", edge: 13.2, lands: 3.4, past: 11 },
]);
