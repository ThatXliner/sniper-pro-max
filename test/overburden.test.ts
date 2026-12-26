import { jumps } from "./jumps";

/** The gaps between the machine's booms and the benches. The north end is the same turned round, but for the wheel beside it. */
await jumps("overburden", [
  { name: "pale boom out to the bench", from: [12.9, -6.5, 63.6], toward: "z+", edge: 70.8, lands: -6.5, past: 73.2 },
  { name: "bench back onto the pale boom", from: [14, -6.4, 79.5], toward: "z-", edge: 73.3, lands: -6.5, past: 70.8 },
  { name: "red boom out to the bench", from: [-12.9, -6.5, -63.6], toward: "z-", edge: -70.8, lands: -6.5, past: -73.2 },
  { name: "bench back onto the red boom", from: [-14, -6.4, -79.5], toward: "z+", edge: -73.3, lands: -6.5, past: -70.8 },
]);
