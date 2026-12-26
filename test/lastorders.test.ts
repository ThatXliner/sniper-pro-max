import { jumps } from "./jumps";

/** Every takeoff painted in the near half. The far half is the same turned round. */
await jumps("lastorders", [
  { name: "corner roof to the near roof", from: [-4, 5.6, 17.4], toward: "z-", edge: 13.9, lands: 5.6, past: 12 },
  { name: "near roof to the corner roof", from: [-4, 5.6, 8], toward: "z+", edge: 12, lands: 5.6, past: 13.9 },
  { name: "tall bar to the end roof", from: [3.6, 5.6, 8.6], toward: "z+", edge: 12.2, lands: 5.6, past: 13.4 },
  { name: "end roof to the tall bar", from: [3.6, 5.6, 17], toward: "z-", edge: 13.4, lands: 5.6, past: 12.2 },
  { name: "corner roof over the passage", from: [-6, 5.6, 17], toward: "x-", edge: -10, lands: 5.6, past: -13 },
  { name: "back over the passage", from: [-16.6, 5.6, 17], toward: "x+", edge: -13, lands: 5.6, past: -10 },
  { name: "end roof over the passage", from: [6, 5.6, 16.6], toward: "x+", edge: 10, lands: 5.6, past: 13 },
  { name: "back to the end roof", from: [16.6, 5.6, 16.6], toward: "x-", edge: 13, lands: 5.6, past: 10 },
]);
