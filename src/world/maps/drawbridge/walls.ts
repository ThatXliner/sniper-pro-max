import { STYLES, building } from "../../parts/buildings";
import { paint } from "../../parts/forms";
import { crates, stall } from "../../parts/yard";
import { cart, stakes } from "./camp";
import { banner, hanging, wall, drum, BED } from "./stone";
import { fieldOf, GOLD, hearth, site, stores, tents } from "./early";

const LOGS = { ...STYLES.barn, wall: paint("wood", 0xc09070), trim: paint("wood", 0x9a7a5c), roof: { ...STYLES.barn.roof, m: paint("thatch"), over: 0.3 } }, HOUSE = { ...STYLES.timbered, thick: 0.3 };
const X = 27, F = 0, B = 53;
/** Stone all the way round, with a gate between two round towers, and still only wood inside. */
export default site("drawbridge-walls", fieldOf(34), [[-3, 0, 15], [3, 0, 14], [-6, 0, 19], [6, 0, 18], [0, 0, 21], [-2, 0, 25], [5, 0, 27], [-5, 0, 24]], (k, land) => {
  hearth(k); stores(k); const nook = 1.3;
  wall(k, "z-", F, -X, -6.4, { stairs: { from: -9.4, toward: "-" }, open: [[-X + nook, 2.6]] }); wall(k, "z-", F, -6.4, 6.4, { gate: { at: 0, w: 3.6, h: 3.15 } }); wall(k, "z-", F, 6.4, X, { stairs: { from: 9.4, toward: "+" }, open: [[X - nook, 2.6]] });
  wall(k, "x-", -X, F + 2.6, B - 2.6, { gate: { at: 27, w: 3, h: 3.2 }, buttress: [10, 19, 36, 44] }); wall(k, "x+", X, F + 2.6, B - 2.6, { gate: { at: 38, w: 2.1, h: 2.6 }, buttress: [10, 19, 28, 46] });
  wall(k, "z+", B, -X, X, { stairs: { from: 6, toward: "-" }, open: [[-X + nook, 2.6], [X - nook, 2.6]] });
  for (const s of [-1, 1]) { drum(k, s * 4.7, F - 0.9, 2.3, BED - 0.4, 10, [[180, 360]]); hanging({ k, side: "z-", at: F - 3.2 }, s * 4.7, 8.4, 1.5, 3.8, GOLD); for (const [z, d] of [[F, -1], [B, 1]] as const) { const x = s * (X + 1.1); drum(k, x, z + d * 1.1, 2.7, BED - 0.4, 8.6, [s > 0 ? (d < 0 ? [-140, 50] : [-50, 140]) : d < 0 ? [130, 320] : [40, 230]]); banner(k, [x, 8.6, z + d * 1.1], GOLD, 3.2); } }
  building(k, { x0: -21, x1: -9.6, z0: 13, z1: 24, floors: 1, style: LOGS, ridge: "x", doors: [["x+", 20, 0, { w: 2.2 }], ["z+", -15, 0, { w: 2 }]], windows: [["z-", -13]], dress: ["barn"] });
  building(k, { x0: 9.6, x1: 19.6, z0: 13, z1: 23.4, floors: 2, style: { ...HOUSE, roof: { ...HOUSE.roof, over: 0.25 } }, ridge: "z", doors: [["x-", 16], ["z+", 12.6]], windows: [["x-", 20, 1], ["z-", 16.6, 1]], stairs: [{ side: "x+", from: 14.4, toward: "+" }], dress: ["shop", "home"] });
  tents(k, [[-14, 34, 2, "army"], [14, 31, -Math.PI / 2, "army"], [-9.4, 42, 2.4, "bell"], [11, 41.6, -2.4, "bell"]]); stall(k, [-7, 0, 27.6], Math.PI / 2, { tints: [0xc08a2e, 0xf2e8d4], wares: "pots" });
  // masons are still at it
  cart(k, [22, 0, 30], 0.4, "stones"); cart(k, [-22, 0, 42], 1.2, "stones"); for (let i = 0; i < 9; i++) k.box("castle", -19 + (i % 3) * 1.05 + (i > 5 ? 0.5 : 0), i > 5 ? 0.6 : 0, 46 + (i > 5 ? 0.4 : Math.floor(i / 3) * 0.75), 0.98, 0.58, 0.66, { tint: 0xf0e4d4, bevel: 0.05, yaw: k.rand(-0.05, 0.05) }); crates(k, [20, 0, 46], 1.2, 5);
  stakes(k, land, [-5, -9], [-17, -8]); stakes(k, land, [17, -8], [5, -9]); stakes(k, land, [-24, -7], [-33, -3]); stakes(k, land, [33, -3], [24, -7]);
});
