import { jumps } from "./jumps";

/** Every takeoff painted in the south half. The north half is its mirror image. */
await jumps("goatpath", [
  { name: "sea wall over the harbour mouth", from: [24, 1.5, 8.6], toward: "z-", edge: 1.35, lands: 1.5, past: -1.35 },
  { name: "goats' ledge south", from: [-24.2, 10.8, 14], toward: "z+", edge: 20.5, lands: 10.8, past: 23.2 },
  { name: "goats' ledge north", from: [-24.2, 10.8, 30], toward: "z-", edge: 23.2, lands: 10.8, past: 20.5 },
  { name: "baker's roof over the upper street", from: [-8.6, 10.8, 12.6], toward: "x-", edge: -13.1, lands: 10.8, past: -15.5 },
  { name: "goatherd's roof over the upper street", from: [-20, 10.8, 12.6], toward: "x+", edge: -15.5, lands: 10.8, past: -13.1 },
  { name: "captain's roof down to the tavern's", from: [5.4, 7.2, 20.6], toward: "z-", edge: 16, lands: 3.6, past: 13 },
  { name: "jetty onto the fishing boat", from: [9, 0, 8.1], toward: "x+", edge: 14.2, lands: 0.1, past: 15.7 },
]);
