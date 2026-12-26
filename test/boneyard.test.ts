import { jumps } from "./jumps";

/** The wing-top route, tip to stand to tip, and the roofs of the train. The other half is the same in a mirror. */
await jumps("boneyard", [
  { name: "wing tip to the stand", from: [38.2, 3.23, 9], toward: "z+", edge: 15, lands: 3.23, past: 16.9 },
  { name: "stand to the next wing tip", from: [38.2, 3.23, 17.1], toward: "z+", edge: 20.1, lands: 3.2, past: 22 },
  { name: "roof to roof along the train", from: [-38, 3.8, 45], toward: "z+", edge: 62.6, lands: 3.4, past: 64.6 },
]);
