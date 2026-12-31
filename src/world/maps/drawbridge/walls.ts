import { STYLES, building } from "../../parts/buildings";
import { paint } from "../../parts/forms";
import { crates, stall } from "../../parts/yard";
import { cart, stakes } from "./camp";
import { banner, hanging, wall, drum, BED } from "./stone";
import { LOG_REST, STONE_ROUND, along } from "./seams";
import { fieldOf, GOLD, hearth, lookout, OFF_GROUND, pale, posts, site, stores, tents } from "./early";
import type { Kit } from "../../kit";
import type { V3 } from "../../parts/forms";
import type { Land } from "../../parts/ground";

const LOGS = { ...STYLES.barn, wall: paint("wood", 0xc09070), trim: paint("wood", 0x9a7a5c), roof: { ...STYLES.barn.roof, m: paint("thatch"), over: 0.3 } }, HOUSE = { ...STYLES.timbered, thick: 0.3 };
const X = 27, F = 0, B = 53;
const SPAWNS: V3[] = [[-3, 0, 15], [3, 0, 14], [-6, 0, 19], [6, 0, 18], [0, 0, 21], [-2, 0, 25], [5, 0, 27], [-5, 0, 24]], NOOK = 1.3;
const weakOn = (run: "x" | "z", line: number, half = 0) => along(STONE_ROUND, run, line).filter((p) => !half || p * half > 0);
/** The wall along the front, with stairs up both halves of it. */
function facing(k: Kit) { wall(k, "z-", F, -X, -6.4, { stairs: { from: -9.4, toward: "-" }, open: [[-X + NOOK, 2.6]], weak: weakOn("x", 1.3, -1) }); wall(k, "z-", F, -6.4, 6.4, { gate: { at: 0, w: 3.6, h: 3.15 } }); wall(k, "z-", F, 6.4, X, { stairs: { from: 9.4, toward: "+" }, open: [[X - NOOK, 2.6]], weak: weakOn("x", 1.3, 1) }); }
/** The walls down both sides and across the back. */
function rest(k: Kit) {
  wall(k, "x-", -X, F + 2.6, B - 2.6, { gate: { at: 27, w: 3, h: 3.2 }, buttress: [10, 19, 36, 44], weak: weakOn("z", -25.7) }); wall(k, "x+", X, F + 2.6, B - 2.6, { gate: { at: 38, w: 2.1, h: 2.6 }, buttress: [10, 19, 28, 46], weak: weakOn("z", 25.7) });
  wall(k, "z+", B, -X, X, { stairs: { from: 6, toward: "-" }, open: [[-X + NOOK, 2.6], [X - NOOK, 2.6]], weak: weakOn("x", 51.7) });
}
/** The round towers either side of the gate, and at these corners. */
function rounds(k: Kit, corners: readonly (readonly [number, number])[]) { for (const s of [-1, 1]) { drum(k, s * 4.7, F - 0.9, 2.3, BED - 0.4, 10, [[180, 360]]); hanging({ k, side: "z-", at: F - 3.2 }, s * 4.7, 8.4, 1.5, 3.8, GOLD); for (const [z, d] of corners) { const x = s * (X + 1.1); drum(k, x, z + d * 1.1, 2.7, BED - 0.4, 8.6, [s > 0 ? (d < 0 ? [-140, 50] : [-50, 140]) : d < 0 ? [130, 320] : [40, 230]]); banner(k, [x, 8.6, z + d * 1.1], GOLD, 3.2); } } }
export function hall(k: Kit) { building(k, { x0: -21, x1: -9.6, z0: 13, z1: 24, y: OFF_GROUND, floors: 1, style: LOGS, ridge: "x", doors: [["x+", 20, 0, { w: 2.2 }], ["z+", -15, 0, { w: 2 }]], windows: [["z-", -13]], dress: ["barn"] }); }
export function house(k: Kit) { building(k, { x0: 9.6, x1: 19.6, z0: 13, z1: 23.4, y: OFF_GROUND, floors: 2, style: { ...HOUSE, roof: { ...HOUSE.roof, over: 0.25 } }, ridge: "z", doors: [["x-", 16], ["z+", 12.6]], windows: [["x-", 20, 1], ["z-", 16.6, 1]], stairs: [{ side: "x+", from: 14.4, toward: "+" }], dress: ["shop", "home"] }); }
export function quarters(k: Kit) { tents(k, [[-14, 34, 2, "army"], [14, 31, -Math.PI / 2, "army"], [-9.4, 42, 2.4, "bell"], [11, 41.6, -2.4, "bell"]]); stall(k, [-7, 0, 27.6], Math.PI / 2, { tints: [0xc08a2e, 0xf2e8d4], wares: "pots" }); }
/** Masons are still at it. */
export function masons(k: Kit) { cart(k, [22, 0, 30], 0.4, "stones"); cart(k, [-22, 0, 42], 1.2, "stones"); for (let i = 0; i < 9; i++) k.box("castle", -19 + (i % 3) * 1.05 + (i > 5 ? 0.5 : 0), i > 5 ? 0.6 : 0, 46 + (i > 5 ? 0.4 : Math.floor(i / 3) * 0.75), 0.98, 0.58, 0.66, { tint: 0xf0e4d4, bevel: 0.05, yaw: k.rand(-0.05, 0.05) }); crates(k, [20, 0, 46], 1.2, 5); }
function spikes(k: Kit, land: Land) { stakes(k, land, [-5, -9], [-17, -8]); stakes(k, land, [17, -8], [5, -9]); stakes(k, land, [-24, -7], [-33, -3]); stakes(k, land, [33, -3], [24, -7]); }

/** Stone across the front. The logs have moved out to meet the ends of it. */
export const front = site("drawbridge-front", fieldOf(34), SPAWNS, (k, land) => {
  hearth(k); stores(k); facing(k); rounds(k, [[F, -1]]);
  const L = 25.7, E = 50; pale(k, [-L, 2.7], [-L, 25.4]); pale(k, [-L, 28.6], [-L, E], [], LOG_REST); pale(k, [-L, E], [L, E], [[10, 1], [41, -1]], LOG_REST); pale(k, [L, E], [L, 39.1]); pale(k, [L, 36.9], [L, 2.7], [], LOG_REST); posts(k, L, 38, 1.1, 2.9, true); posts(k, -L, 27, 1.6, 2.9, true); for (const s of [-1, 1]) k.box("wood", s * L, -0.3, E, 0.55, 4.6, 0.55, { tint: 0xa88868 });
  hall(k); lookout(k, 11.6, 9.6, 5.4, { roof: true }); quarters(k); masons(k); spikes(k, land);
});
/** Stone all the way round, with nothing new inside it yet. */
export const round = site("drawbridge-stone", fieldOf(34), SPAWNS, (k, land) => { hearth(k); stores(k); facing(k); rest(k); rounds(k, [[F, -1], [B, 1]]); hall(k); lookout(k, 11.6, 9.6, 5.4, { roof: true }); quarters(k); masons(k); spikes(k, land); });
/** Stone all the way round, with a gate between two round towers, and still only wood inside. */
export default site("drawbridge-walls", fieldOf(34), SPAWNS, (k, land) => { hearth(k); stores(k); facing(k); rest(k); rounds(k, [[F, -1], [B, 1]]); hall(k); house(k); quarters(k); masons(k); spikes(k, land); });
