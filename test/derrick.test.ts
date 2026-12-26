import { jumps } from "./jumps";

/** Every takeoff painted in the south half. The north half is the same turned round. */
await jumps("derrick", [
  { name: "mud tank to mud tank, going home", from: [-15.6, 2.6, 3.6], toward: "z+", edge: 6.8, lands: 2.6, past: 8.8 },
  { name: "mud tank to mud tank, going in", from: [-15, 2.6, 12], toward: "z-", edge: 8.8, lands: 2.6, past: 6.8 },
  { name: "mud tank to the pump house roof", from: [-16.9, 2.6, 9.4], toward: "z+", edge: 12.8, lands: 3.3, past: 15.2 },
]);
