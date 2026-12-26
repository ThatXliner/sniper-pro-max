import { jumps } from "./jumps";

/** Every takeoff painted in the south half. The north half is the same turned round. */
await jumps("offseason", [
  { name: "arcade to the gallery", from: [-13, 4, 21], toward: "z+", edge: 28, lands: 4, past: 30.8 },
  { name: "gallery back to the arcade", from: [-13, 4, 36], toward: "z-", edge: 30.8, lands: 4, past: 28 },
  { name: "dodgems to the café", from: [16.6, 4, 20], toward: "z+", edge: 26.4, lands: 4, past: 29.2 },
  { name: "café to the dodgems", from: [16.6, 4, 34], toward: "z-", edge: 29.2, lands: 4, past: 26.4 },
  { name: "over the hole in the arch", from: [-7, 4, 23.2], toward: "x+", edge: -1.5, lands: 4, past: 1.5 },
  { name: "back over the hole in the arch", from: [7, 4, 23.2], toward: "x-", edge: 1.5, lands: 4, past: -1.5 },
  { name: "coaster onto the gate", from: [-5, 8.2, 46.7], toward: "z+", edge: 49, lands: 7.2, past: 51.6 },
]);
