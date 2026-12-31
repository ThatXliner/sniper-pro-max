/** The same ground before there was a castle on it: what a run of zombies starts as and grows through. Everything in the middle, x -8 to 8 and z 10 to 42, stays clear for what the defenders put up, in the same places as in the castle's own street. */
import type { Kit, MapPlan } from "../../kit";
import { beam, paint, pole, prism, type V3 } from "../../parts/forms";
import { broadleaf } from "../../parts/green";
import { clamp, noise, type Land } from "../../parts/ground";
import { aglow, seen } from "../../parts/hand";
import { limb } from "../../parts/mesh";
import { place } from "../../parts/plan";
import { landing, rail, stairs } from "../../parts/ways";
import { barrels, campfire, crates, tent } from "../../parts/yard";
import { church, country, earth, farmhouse, own } from "../drawbridge";
import { palisade } from "./camp";
import { along, type Seam } from "./seams";

export const OAK = paint("woodLight", 0xc49c78), RAW = paint("woodLight", 0xd8b890), GOLD = [0xc08a2e, 0xf0e0c0, 0xc08a2e];
const CANVAS = [0xe0d0ac, 0xc8a884, 0xd8ccb0] as const;
/** The field in front, with grass worn off within `r` metres of the middle and on the way there. */
export const fieldOf = (r: number): Land => earth(false, (x, z) => { const d = Math.hypot(x, (z - 24) * 0.9), way = z < 10 ? clamp(1.6 - Math.abs(x) / 7) * clamp((z + 46) / 30) : 0; return Math.max(clamp((r - d) / 6), way) * clamp((noise(x / 6, z / 6 + 2) - 0.2) * 3.4); });

/** A tower to look out from: four legs, a deck `high` up and one long stair at the back. Its front is -z. */
export function lookout(k: Kit, x: number, z: number, high: number, o: { roof?: boolean } = {}) {
  place(k, { x, y: 0, z }, () => {
    const W = 1.9, run = high * 1.42, top = high + (o.roof ? 2.7 : 1.05);
    for (const a of [-W, W]) for (const b of [-W, W]) k.box("woodLight", a, -0.3, b, 0.24, top + 0.3, 0.24, { tint: 0xb89070, bevel: 0.02 });
    for (const a of [-W, W]) { beam(k, OAK, [a, 0.3, -W], [a, high - 0.3, W], 0.1, 0.16); beam(k, OAK, [a, high - 0.3, -W], [a, 0.3, W], 0.1, 0.16); } beam(k, OAK, [-W, 0.3, -W], [W, high - 0.3, -W], 0.1, 0.16); beam(k, OAK, [W, 0.3, -W], [-W, high - 0.3, -W], 0.1, 0.16);
    landing(k, -W, W, high, -W, W, { kind: "wood", rails: ["x0", "x1", "z0"] }); stairs(k, 0, 0, W + run, "z-", 1.5, high, { kind: "open", m: RAW, run, rails: [1, -1], rail: "wood" });
    for (const a of [-1.33, 1.33]) rail(k, [a, high, W], [Math.sign(a) * W, high, W], "wood");
    if (o.roof) { for (const s of [-1, 1]) prism(k, paint("thatch"), "x", -W - 0.4, W + 0.4, [[0, top + 1], [s * (W + 0.5), top - 0.2], [s * (W + 0.5), top], [0, top + 1.24]]); }
  });
}
/** A run of upright logs from `a` to `b` with a walk behind it to shoot over. Its outside is to your right as you go along it. */
export function pale(k: Kit, a: [number, number], b: [number, number], ramps: [number, 1 | -1][] = [], weak: readonly Seam[] = []) {
  const dx = b[0] - a[0], dz = b[1] - a[1], x = !dz, at = along(weak, x ? "x" : "z", x ? a[1] : a[0]).map((p) => (p - (x ? a[0] : a[1])) * Math.sign(x ? dx : dz)).filter((p) => p > 0 && p < Math.hypot(dx, dz)); place(k, { x: a[0], y: 0, z: a[1], yaw: Math.atan2(-dz, dx) }, () => palisade(k, 0, 0, Math.hypot(dx, dz), 0, ramps, at));
}
/** The two posts of a gate and what's across the top, `half` wide either side of the middle. `turned` for one that's gone through along x. */
export function posts(k: Kit, x: number, z: number, half: number, high: number, turned = false) { place(k, { x, y: 0, z, yaw: turned ? Math.PI / 2 : 0 }, () => { for (const s of [-1, 1]) k.box("wood", s * (half + 0.26), -0.3, 0, 0.5, high + 1.1, 0.5, { tint: 0xa88868 }); k.box("wood", 0, high + 0.2, 0, half * 2 + 2, 0.36, 0.34, { tint: 0xa88868 }); }); }
/** Where they sleep and eat: a fire with logs round it, tents and stores. */
export function hearth(k: Kit) {
  campfire(k, [0.2, 0, 30]);
  for (const [x, z, r, h, lean] of [[0.2, 30, 0.17, 1.05, 0.05], [0.05, 30.08, 0.12, 0.74, -0.1], [0.36, 30.06, 0.12, 0.82, 0.12], [0.24, 29.85, 0.11, 0.62, -0.04]] as const) seen(k, (g) => aglow(g, () => limb(g, "lampAmber", [[x, 0.04, z], [x + lean * 0.9, h * 0.34, z], [x + lean * 0.2, h * 0.68, z + lean * 0.4], [x + lean, h, z]], (t) => r * (t < 0.3 ? 0.7 + t : (1 - t) * 1.43) + 0.004, 7, { solid: false, cap: true })));
  for (const [x, z, y] of [[2.2, 31.2, 2.2], [-1.8, 31.4, -2.4], [0.4, 27.7, 1.5]] as const) k.box("bark", x, -0.05, z, 0.42, 0.42, 1.8, { yaw: y, bevel: 0.1, tint: 0xd8c0a4 });
}
export function tents(k: Kit, list: readonly (readonly [number, number, number, "army" | "bell"])[]) { for (const [x, z, yaw, kind] of list) tent(k, [x, 0, z], yaw, { kind, tint: kind === "bell" ? 0xe8dcc0 : k.pick(CANVAS), tint2: 0xc08a2e }); }
export function stores(k: Kit) { crates(k, [7.2, 0, 21.6], 0.3, 5); barrels(k, [-7.4, 0, 22.4], 4, true); for (let i = 0; i < 6; i++) pole(k, paint("bark", 0xd8c0a8), [-7.6 + (i % 3) * 0.42 + (i > 2 ? 0.2 : 0), 0.2 + (i > 2 ? 0.36 : 0), 33.4], [-7.6 + (i % 3) * 0.42 + (i > 2 ? 0.2 : 0), 0.2 + (i > 2 ? 0.36 : 0), 36], 0.2, true, 8); }

const TREES = [[-31, 58], [28, 61], [-12, 66], [9, 70], [-36, 40], [37, 47]] as const;
/** One of them as a map. Nobody fights a match on it, so it has no posts for bots and nowhere for a second side to start. */
export function site(id: string, land: Land, spawns: V3[], build: (k: Kit, land: Land) => void, /** the trees nearest to it */ trees: readonly (readonly [number, number])[] = TREES): MapPlan {
  return {
    ...own, sky: { ...own.sky, skyScale: 1.9 }, id, sound: { music: "dunes", bed: "quarry" }, bounds: { min: [-55, -5, -81], max: [55, 18, 80] }, wide: { cell: 0.5, roof: 13, reach: 1.5 },
    lanes: [[[0, 0, 40], [0, 0, 10], [0, 0, -40], land.at(0, -72)]], spawns: [spawns, [land.at(-6, -76), land.at(6, -76)]], posts: [], menu: { pos: [-26, 7, -20], look: [2, 2, 22] },
    ambience: [{ cue: "wind", at: [0, 12, 20], radius: 70, gain: 0.45 }],
    build: (k) => { country(k, land); farmhouse(k); church(k); for (const [x, z] of trees) broadleaf(k, land.at(x, z), { h: k.rand(7, 9.5) }); build(k, land); },
  };
}
