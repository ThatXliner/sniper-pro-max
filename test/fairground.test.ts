import { jumps } from "./jumps";

/** The run across the tops, drawn at the south end. The north end is its mirror. */
await jumps("fairground", [
  { name: "arcade to the dodgems", from: [-14.2, 3.8, 15], toward: "z-", edge: 10.6, lands: 4.2, past: 8 },
  { name: "dodgems to the arcade", from: [-14.2, 4.2, 3], toward: "z+", edge: 8, lands: 3.8, past: 10.6 },
  { name: "dodgems onto the horses", from: [-12.4, 4.2, 0], toward: "x+", edge: -7.4, lands: 3.5, past: -4.65 },
  { name: "horses back to the dodgems", from: [-0.8, 5, 0.6], toward: "x-", edge: -4.6, lands: 4.2, past: -7.4 },
  { name: "tea tent to the hoopla", from: [0, 4.6, 17], toward: "z-", edge: 13, lands: 2.65, past: 10.55 },
  { name: "hoopla onto the horses", from: [0.3, 2.9, 10], toward: "z-", edge: 6.3, lands: 3.5, past: 4.65 },
  { name: "horses to the pay box", from: [0.8, 5, 0], toward: "x+", edge: 4.6, lands: 2.7, past: 6.1 },
  { name: "pay box onto the slide", from: [6.35, 2.75, 0], toward: "x+", edge: 8.05, lands: 2.8, past: 9.45 },
  { name: "off the top of the helter-skelter onto the horses", from: [12.7, 8.4, -1.1], toward: "x-", edge: 8.6, lands: 3.5, past: 4.6 },
]);
