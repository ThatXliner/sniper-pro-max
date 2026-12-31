import { gabions, cart, stakes } from "./camp";
import { banner } from "./stone";
import { fieldOf, GOLD, hearth, lookout, posts, site, stores, tents } from "./early";
import { bale, crates } from "../../parts/yard";

/** A few tents round a fire, with whatever was on the carts drawn up in a ring. The gaps in the ring are the ways in. */
export default site("drawbridge-camp", fieldOf(21), [[-3, 0, 15], [3, 0, 14], [-6, 0, 18], [6, 0, 19], [0, 0, 21], [-2, 0, 25], [5, 0, 25], [-5, 0, 24]], (k, land) => {
  hearth(k); stores(k); lookout(k, 8.6, 10.6, 3.4);
  tents(k, [[-12, 27, Math.PI / 2, "army"], [12, 28.4, -Math.PI / 2, "army"], [-9.4, 38, 2.2, "bell"], [8.6, 38.6, -2.4, "bell"], [-13, 17, 1.9, "bell"]]);
  // the ring: stakes to the front, carts and baskets of earth to the sides
  stakes(k, land, [-2.4, 4], [-14.2, 6.6]); stakes(k, land, [14.2, 6.6], [2.4, 4]); for (const s of [-1, 1]) gabions(k, land, [s * 14.6, 7], [s * 18, 13.6]);
  gabions(k, land, [-18.4, 14.4], [-18.4, 20.6]); gabions(k, land, [-18.4, 24.8], [-18.2, 35]); gabions(k, land, [18.4, 14.4], [18.4, 24.6]); gabions(k, land, [18.4, 28.8], [18.2, 35]);
  gabions(k, land, [-18, 36], [-12.6, 43.6]); gabions(k, land, [18, 36], [12.6, 43.6]); gabions(k, land, [-12, 44], [-2.4, 45]); gabions(k, land, [2.4, 45], [12, 44]);
  posts(k, 0, 4.2, 1.85, 2.9); for (const [x, z, y, load] of [[-15.6, 12.4, 0.7, "none"], [15.4, 21, 0.2, "hay"], [-15, 33, 0.4, "stones"], [5.4, 42.4, 1.4, "none"]] as const) cart(k, [x, 0, z], y, load);
  bale(k, [15.6, 0, 15], 0.6); bale(k, [-9.6, 0, 11], 1.9); crates(k, [-10.4, 0, 42], 0.8, 4); banner(k, [10.5, 4.4, 8.7], GOLD, 2.6);
});
