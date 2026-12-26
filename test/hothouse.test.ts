import { jumps } from "./jumps";

/** The run along the ridge, through the hall by way of the rock. The other way over is the same turned round. */
await jumps("hothouse", [
  { name: "gallery onto the rock", from: [-9.6, 4.2, 0.6], toward: "x+", edge: -5.8, lands: 3.7, past: -2.9 },
  { name: "rock up to the far gallery", from: [-2.4, 3.7, -0.7], toward: "x+", edge: 2.9, lands: 4.2, past: 5.8 },
]);
