import { jumps } from "./jumps";

/** Along the roofs of the queue under the tower, and off the top of the toll plaza. The other half is the same in a mirror. */
await jumps("tollroad", [
  { name: "bus to the first lorry", from: [7, 3.05, 59], toward: "z+", edge: 67.6, lands: 3.35, past: 70.6 },
  { name: "lorry back to the bus", from: [7, 3.35, 75.6], toward: "z-", edge: 70.6, lands: 3, past: 67.6 },
  { name: "lorry to lorry", from: [7, 3.35, 71], toward: "z+", edge: 76, lands: 3.35, past: 78.6 },
  { name: "plaza roof to the lorry", from: [8.8, 5.2, 132.4], toward: "z-", edge: 125, lands: 3.35, past: 121.1 },
]);
