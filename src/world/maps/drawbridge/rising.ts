import type { Kit } from "../../kit";
import type { V3 } from "../../parts/forms";
import { rail } from "../../parts/ways";
import { breach, curtain, earth, floor, gatehouse, moat, portcullis, span } from "../drawbridge";
import { STONE_OUTER, along } from "./seams";
import { fieldOf, GOLD, hearth, site, stores } from "./early";
import { banner, BED, DEEP, drum, hanging, wall, WALK } from "./stone";
import { hall, house, masons, quarters } from "./walls";

/*
 * The castle going up, a part at a time, round what was there before it. Each part is the castle's own, in the castle's own place.
 */
const X = 36, BACK = 78, NOOK = 1.3, SPAWNS: V3[] = [[-3, 0, 15], [3, 0, 14], [-6, 0, 19], [6, 0, 18], [0, 0, 21], [-2, 0, 25], [5, 0, 27], [-5, 0, 24]];
const TREES = [[-31, 58], [28, 61], [-12, 66], [9, 70]] as const;
/** What they lived in before, still in the middle of it all. */
function within(k: Kit) { hearth(k); stores(k); hall(k); house(k); quarters(k); masons(k); }

const on = (run: "x" | "z", line: number, half = 0) => along(STONE_OUTER, run, line).filter((p) => !half || p * half > 0);
/** Walls as far out as they'll ever go, with a hole in them, and no towers yet but the old ones by the gate. */
export const outer = site("drawbridge-outer", fieldOf(46), SPAWNS, (k) => {
  within(k);
  wall(k, "z-", 0, -X, -6.4, { stairs: { from: -9.4, toward: "-" }, open: [[-X + NOOK, 2.6]], weak: on("x", 1.3, -1) }); wall(k, "z-", 0, -6.4, 6.4, { gate: { at: 0, w: 3.6, h: 3.15 } }); wall(k, "z-", 0, 6.4, 17.4, { stairs: { from: 9.2, toward: "+" } }); wall(k, "z-", 0, 26.6, X, { open: [[X - NOOK, 2.6]], weak: on("x", 1.3, 1) });
  wall(k, "x-", -X, DEEP, BACK - DEEP, { stairs: { from: 9.2, toward: "+" }, buttress: [14, 24, 44, 54, 66], weak: on("z", -34.7) }); wall(k, "x+", X, DEEP, BACK - DEEP, { gate: { at: 38, w: 2.1, h: 2.6 }, stairs: { from: 62, toward: "-" }, buttress: [12, 22, 50, 60, 70], weak: on("z", 34.7) });
  wall(k, "z+", BACK, -X, X, { stairs: { from: -12, toward: "-" }, open: [[-X + NOOK, 2.6], [X - NOOK, 2.6]], weak: on("x", 76.7) }); breach(k);
  for (const s of [-1, 1]) { drum(k, s * 4.7, -0.9, 2.3, BED - 0.4, 10, [[180, 360]]); hanging({ k, side: "z-", at: -3.2 }, s * 4.7, 8.4, 1.5, 3.8, GOLD); for (const [a, b] of [[0, DEEP], [BACK - DEEP, BACK]] as const) rail(k, [s * (X - 0.06), WALK, a], [s * (X - 0.06), WALK, b], "wood"); banner(k, [s * (X - 0.5), WALK, 0.6], GOLD, 3.2); }
}, TREES);
/** The same with the castle's own gatehouse and a tower at every corner. */
export const towers = site("drawbridge-towers", fieldOf(46), SPAWNS, (k) => { within(k); gatehouse(k); curtain(k, false); breach(k); portcullis(k); flags(k); }, TREES);
/** With water all round it, and everything that comes and goes over that. */
export const moated = site("drawbridge-moat", earth(true), SPAWNS, (k) => { within(k); floor(k); gatehouse(k); curtain(k); breach(k); span(k); portcullis(k); moat(k); flags(k); }, []);
function flags(k: Kit) { for (const s of [-1, 1]) { banner(k, [s * 39, 10.5, -2.9], GOLD, 3.6); hanging({ k, side: "z-", at: -5.9 }, s * 9.4, 10.6, 1.5, 3.8, GOLD); } }
