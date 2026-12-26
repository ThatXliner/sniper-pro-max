import { jumps } from "./jumps";

/** Every painted takeoff: bridge to cloud to bridge over the stage, both ways, and the leap to the chandelier. */
await jumps("curtaincall", [
  { name: "front bridge to a cloud", from: [4.2, 6.2, -3.95], toward: "z-", edge: -5.4, lands: 6.2, past: -7.3 },
  { name: "cloud to the back bridge", from: [4.2, 6.2, -7.6], toward: "z-", edge: -9.9, lands: 6.2, past: -11.8 },
  { name: "back bridge to a cloud", from: [-4.2, 6.2, -13.25], toward: "z+", edge: -11.8, lands: 6.2, past: -9.9 },
  { name: "cloud to the front bridge", from: [-4.2, 6.2, -9.6], toward: "z+", edge: -7.3, lands: 6.2, past: -5.4 },
  { name: "lighting bridge to the chandelier", from: [0.9, 9, 4.95], toward: "z+", edge: 6.4, lands: 7.95, past: 8.6 },
]);
