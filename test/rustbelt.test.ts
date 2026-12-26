import { jumps } from "./jumps";

/** Every takeoff painted in the south half. The north half is the same in a mirror. */
await jumps("rustbelt", [
  { name: "ore bridge down to the hall roof", from: [21, 12.02, 31], toward: "x-", edge: 16.4, lands: 8.8, past: 13.4 },
  { name: "vent to vent over the crane", from: [0, 13.42, 29], toward: "z-", edge: 23.4, lands: 13.4, past: 20.9 },
  { name: "vent to vent, coming back", from: [0, 13.42, 15.4], toward: "z+", edge: 20.9, lands: 13.4, past: 23.4 },
  { name: "ridge onto the furnace ring", from: [0, 12, 12.6], toward: "z-", edge: 9, lands: 12, past: 7.5 },
  { name: "furnace ring onto the ridge", from: [0, 12, 5.3], toward: "z+", edge: 7.4, lands: 11.9, past: 9 },
  { name: "stoves out to the gasholder", from: [22.8, 12, 0], toward: "x+", edge: 24.5, lands: 10.5, past: 27.8 },
]);
