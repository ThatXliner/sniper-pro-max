import type { Kit } from "../../kit";
import type { V3 } from "../../parts/forms";
import type { Land } from "../../parts/ground";
import { bale, baleStack, crates } from "../../parts/yard";
import { cart, gabions, stakes } from "./camp";
import { banner } from "./stone";
import { LOG_FRONT, LOG_RING } from "./seams";
import { fieldOf, GOLD, hearth, lookout, pale, posts, site, stores, tents } from "./early";

const X = 21, F = 2, B = 47;
/** Logs across the front with a step to shoot from, a gate in the middle and stakes before it. */
function facing(k: Kit, land: Land) {
  pale(k, [X, F], [1.85, F], [[3.2, -1], [16.4, 1]], LOG_FRONT); pale(k, [-1.85, F], [-X, F], [[2.8, 1]], LOG_FRONT); posts(k, 0, F, 1.85, 4.4);
  for (const s of [-1, 1]) { banner(k, [s * 2.1, 5, F], GOLD, 2.4); k.box("wood", s * X, -0.3, F, 0.55, 4.6, 0.55, { tint: 0xa88868 }); }
  stakes(k, land, [-4, -6], [-15, -5]); stakes(k, land, [15, -5], [4, -6]);
}
const CAMP: V3[] = [[-3, 0, 15], [3, 0, 14], [-6, 0, 18], [6, 0, 19], [0, 0, 21], [-2, 0, 25], [5, 0, 25], [-5, 0, 24]];
/** The camp with logs across the front of it, and still only carts and baskets round the rest. */
export const front = site("drawbridge-logs", fieldOf(24), CAMP, (k, land) => {
  hearth(k); stores(k); lookout(k, 8.6, 10.6, 3.4); facing(k, land);
  tents(k, [[-12, 27, Math.PI / 2, "army"], [12, 28.4, -Math.PI / 2, "army"], [-9.4, 38, 2.2, "bell"], [8.6, 38.6, -2.4, "bell"], [-13, 17, 1.9, "bell"]]);
  for (const s of [-1, 1]) gabions(k, land, [s * 20.7, F + 0.8], [s * 18.6, 13.6]);
  gabions(k, land, [-18.4, 14.4], [-18.4, 20.6]); gabions(k, land, [-18.4, 24.8], [-18.2, 35]); gabions(k, land, [18.4, 14.4], [18.4, 24.6]); gabions(k, land, [18.4, 28.8], [18.2, 35]);
  gabions(k, land, [-18, 36], [-12.6, 43.6]); gabions(k, land, [18, 36], [12.6, 43.6]); gabions(k, land, [-12, 44], [-2.4, 45]); gabions(k, land, [2.4, 45], [12, 44]);
  for (const [x, z, y, load] of [[15.4, 21, 0.2, "hay"], [-15, 33, 0.4, "stones"], [5.4, 42.4, 1.4, "none"]] as const) cart(k, [x, 0, z], y, load); bale(k, [15.6, 0, 15], 0.6); crates(k, [-10.4, 0, 42], 0.8, 4); banner(k, [10.5, 4.4, 8.7], GOLD, 2.6);
});
/** Logs all the way round, and nothing but tents inside. */
export const ring = site("drawbridge-ring", fieldOf(27), [[-3, 0, 15], [3, 0, 14], [-6, 0, 18], [6, 0, 18], [0, 0, 21], [-2, 0, 25], [5, 0, 27], [-5, 0, 24]], (k, land) => {
  hearth(k); stores(k); lookout(k, 8.6, 10.6, 3.4); facing(k, land);
  pale(k, [-X, F], [-X, 25.4]); pale(k, [-X, 28.6], [-X, B], [], LOG_RING); pale(k, [-X, B], [X, B], [[8, 1], [34, -1]], LOG_RING); pale(k, [X, B], [X, 35.1]); pale(k, [X, 32.9], [X, F], [], LOG_RING);
  posts(k, X, 34, 1.1, 2.9, true); posts(k, -X, 27, 1.6, 2.9, true); for (const s of [-1, 1]) k.box("wood", s * X, -0.3, B, 0.55, 4.6, 0.55, { tint: 0xa88868 });
  tents(k, [[-13, 33, 2, "army"], [12.6, 29.4, -Math.PI / 2, "army"], [-9, 40, 2.4, "bell"], [9.4, 40, -2.4, "bell"], [-13, 17, 1.9, "bell"]]); banner(k, [10.5, 4.4, 8.7], GOLD, 2.6);
  cart(k, [15.6, 0, 20.6], 0.3, "hay"); cart(k, [-16.4, 0, 41], 1.1, "stones"); baleStack(k, [16.4, 0, 40.4], 0, 3); crates(k, [16.8, 0, 25], 1.2, 5); stakes(k, land, [-19, -3.4], [-26, 1]); stakes(k, land, [26, 1], [19, -3.4]);
});
