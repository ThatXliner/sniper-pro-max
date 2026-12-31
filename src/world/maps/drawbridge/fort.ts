import { STYLES, building } from "../../parts/buildings";
import { paint } from "../../parts/forms";
import { baleStack, crates, stall } from "../../parts/yard";
import { cart, stakes } from "./camp";
import { banner } from "./stone";
import { LOG_RING } from "./seams";
import { fieldOf, GOLD, hearth, lookout, OFF_GROUND, pale, posts, site, stores, tents } from "./early";

const LOGS = { ...STYLES.barn, wall: paint("wood", 0xc09070), trim: paint("wood", 0x9a7a5c), roof: { ...STYLES.barn.roof, m: paint("thatch"), over: 0.3 } };
/** The camp with a wall of logs round it, a tower to see from and a hall to sleep in. */
export default site("drawbridge-fort", fieldOf(27), [[-3, 0, 15], [3, 0, 14], [-6, 0, 18], [6, 0, 18], [0, 0, 21], [-2, 0, 25], [5, 0, 27], [-5, 0, 24]], (k, land) => {
  hearth(k); stores(k); lookout(k, 11.6, 9.6, 5.4, { roof: true });
  // round it the way the outside is on the right: front, west, back, east
  pale(k, [21, 2], [1.85, 2], [[3.2, -1], [16.4, 1]].map(([a, d]) => [21 - (21 - a!), d] as [number, 1 | -1]), LOG_RING); pale(k, [-1.85, 2], [-21, 2], [[2.8, 1]], LOG_RING);
  pale(k, [-21, 2], [-21, 25.4]); pale(k, [-21, 28.6], [-21, 47], [], LOG_RING); pale(k, [-21, 47], [21, 47], [[8, 1], [34, -1]], LOG_RING); pale(k, [21, 47], [21, 35.1]); pale(k, [21, 32.9], [21, 2], [], LOG_RING);
  posts(k, 0, 2, 1.85, 4.4); posts(k, 21, 34, 1.1, 2.9, true); posts(k, -21, 27, 1.6, 2.9, true); for (const s of [-1, 1]) { banner(k, [s * 2.1, 5, 2], GOLD, 2.4); for (const z of [2, 47]) k.box("wood", s * 21, -0.3, z, 0.55, 4.6, 0.55, { tint: 0xa88868 }); }
  building(k, { x0: -19, x1: -9.6, z0: 11, z1: 22, y: OFF_GROUND, floors: 1, style: LOGS, ridge: "z", doors: [["x+", 18, 0, { w: 2.2 }], ["z+", -14.4, 0, { w: 2 }]], windows: [["x+", 13.6]], dress: ["barn"] });
  tents(k, [[-13, 33, 2, "army"], [12.6, 29.4, -Math.PI / 2, "army"], [-9, 40, 2.4, "bell"], [9.4, 40, -2.4, "bell"]]); stall(k, [-7, 0, 27.6], Math.PI / 2, { tints: [0xc08a2e, 0xf2e8d4], wares: "pots" });
  cart(k, [15.6, 0, 20.6], 0.3, "hay"); cart(k, [-16.4, 0, 41], 1.1, "stones"); baleStack(k, [16.4, 0, 40.4], 0, 3); crates(k, [16.8, 0, 25], 1.2, 5);
  stakes(k, land, [-4, -6], [-15, -5]); stakes(k, land, [15, -5], [4, -6]); stakes(k, land, [-19, -3.4], [-26, 1]); stakes(k, land, [26, 1], [19, -3.4]);
});
