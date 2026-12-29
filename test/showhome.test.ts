import { jumps } from "./jumps";

/** Every takeoff painted in the south half. The north half is the same turned round. */
await jumps("showhome", [
  { name: "porch roof to the removal van", from: [-2.7, 3, 14.5], toward: "z-", edge: 9.2, lands: 3.35, past: 6.37 },
  { name: "removal van to the bus", /* off a slide you clear the bus altogether, so this one is a hop */ from: [-2.7, 3.36, 5.4], toward: "z-", edge: 4.13, lands: 3, past: 1.25, core: "an apex 1.3 above the van puts your head into the underside of the crane's house at 6.1 to 6.3, which stops you dead over the gap and drops you in the street" },
  { name: "bus to the removal van", from: [-2.7, 3.05, -1.1], toward: "z+", edge: 1.25, lands: 3.35, past: 4.13, core: "the same: your head hits the underside of the crane's house over the gap and you drop in the street" },
  { name: "removal van back to the porch", from: [-2.7, 3.36, 4.3], toward: "z+", edge: 6.37, lands: 3, past: 9.2 },
  { name: "side balcony to the tree house", from: [-6.5, 3, 14.6], toward: "x-", edge: -10.4, lands: 2.9, past: -13.2 },
  { name: "tree house to the side balcony", from: [-15.9, 2.9, 14.6], toward: "x+", edge: -13.2, lands: 3, past: -10.4 },
  { name: "garage roof to the camper", from: [7, 3, 17], toward: "x+", edge: 11.6, lands: 2.3, past: 15.2 },
]);
