import { jumps } from "./jumps";

/** Every takeoff painted in the south half. The north half is its mirror image. */
await jumps("coldhalt", [
  { name: "carriage to carriage", from: [-4.4, 4.2, 4], toward: "z+", edge: 9, lands: 4.1, past: 9.95 },
  { name: "van down onto the crates", from: [4.4, 4.3, 12], toward: "z-", edge: 6.4, lands: 2.4, past: 3.4 },
  { name: "van to the tank wagon", from: [4.4, 4.3, 12], toward: "z+", edge: 17.4, lands: 3.7, past: 18.8 },
  { name: "tank wagon to the van", from: [4.4, 3.9, 24], toward: "z-", edge: 18.8, lands: 4.1, past: 17.4 },
  { name: "the pub's gallery down to the platform", from: [-12.75, 3.1, 33], toward: "z-", edge: 28.6, lands: 0, past: 25.6 },
]);
