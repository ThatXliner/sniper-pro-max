import { jumps } from "./jumps";

/** Every takeoff painted in the south half. The north half is the same turned round. */
await jumps("staredown", [
  { name: "gallery onto the guest house roof", from: [8, 8, 57.3], toward: "x+", edge: 11.95, lands: 8, past: 14.65 },
  { name: "guest house roof back to the gallery", from: [19, 8, 57.3], toward: "x-", edge: 14.65, lands: 8, past: 11.95 },
  { name: "terrace onto the kitchen roof", from: [-8.5, 4, 62], toward: "x-", edge: -11.95, lands: 4, past: -14.65 },
  { name: "kitchen roof back to the terrace", from: [-18.5, 4, 62], toward: "x+", edge: -14.65, lands: 4, past: -11.95 },
  { name: "causeway to the first stone", from: [6, 0, 30], toward: "x+", edge: 10.1, lands: -0.65, past: 12.45 },
  { name: "first stone to the second", from: [12.8, -0.65, 30], toward: "x+", edge: 16.15, lands: -1.25, past: 18.65 },
  { name: "second stone to the third", from: [19, -1.25, 30], toward: "x+", edge: 22.35, lands: -1.85, past: 24.85 },
  { name: "third stone to the pillar", from: [25.2, -1.85, 30], toward: "x+", edge: 28.55, lands: -2.5, past: 31 },
  { name: "pillar back to the third stone", from: [33, -2.5, 30], toward: "x-", edge: 31, lands: -1.85, past: 28.55 },
  { name: "third stone back to the second", from: [28.2, -1.85, 30], toward: "x-", edge: 24.85, lands: -1.25, past: 22.35 },
  { name: "second stone back to the first", from: [22, -1.25, 30], toward: "x-", edge: 18.65, lands: -0.65, past: 16.15 },
  { name: "first stone back to the causeway", from: [15.8, -0.65, 30], toward: "x-", edge: 12.45, lands: 0, past: 10.1 },
]);
