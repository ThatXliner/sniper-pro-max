import type { Kit } from "../../kit";
import { beam, paint, type Face, type V3 } from "../../parts/forms";
import { poster, tubeLight } from "../../parts/inside";
import { coach, track } from "../../parts/vehicles";
import { landing, rail, ramp, stairs, takeoff } from "../../parts/ways";
import { bench } from "../../parts/yard";
import { rod } from "../../steelwork";
import { without } from "./layers";
import { bunting, DECK, KERB, name, plan, PLAT, rope } from "./kit";

const flat = { solid: false, bevel: 0 } as const, OUT = 4.5, P0 = -14, P1 = 20, IN = 3.95, BACK = 8.5, ROOF = 11.5;
/** The sides of the sleepers under the train, and the ends of those with the platform against them. */
const lost = (_: string, a: V3, b: V3, c: V3) => { const same = (i: 0 | 2) => Math.abs(a[i] - b[i]) + Math.abs(a[i] - c[i]) < 1e-3; return (same(0) && a[0] > 4.4 && a[0] < 40) || (same(2) && a[2] > 3 && a[0] > P0 && a[0] < P1); };
/** The bogies' far sides, which look at a platform from under the floor. */
const under = (_: string, a: V3, b: V3, c: V3) => { if (Math.max(a[1], b[1], c[1]) > DECK + 1.04 || Math.max(a[2], b[2], c[2]) > 2.2) return false; const u = b.map((v, i) => v - a[i]!), w = c.map((v, i) => v - a[i]!), n = [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!]; return n[2]! > 0.7 * Math.hypot(...n); };
/** Half the elevated railway: one track, one platform, a stair at each end of it, and a train with its doors open. */
export function railway(k: Kit) {
  const steel = plan.by(0x4a6a60, 0x7a4238), s = paint("shipPaint", steel), X = 93;
  k.slab("concrete", -X, X, DECK - 0.4, DECK, 0, OUT, { bevel: 0, tint: 0xd8d0c8, draw: { max: [0, 0, -0.01] } }); without(k, () => track(k, [-X, DECK, 2.2], [X, DECK, 2.2], { ballast: false }), () => lost, ["wood"]);
  // plate girder down the side: a parapet you can crouch behind, but for the platform and the way down
  for (const [a, b] of [[-X, P0], [P1, 80.6], [83.2, X]] as const) { k.slab(s.surf, a, b, DECK - 0.4, DECK + 0.95, OUT - 0.2, OUT, { bevel: 0, tint: steel }); k.slab("enamel", a, b, DECK + 0.95, DECK + 1.03, OUT - 0.3, OUT + 0.1, { bevel: 0, tint: steel }); } k.slab(s.surf, -X, X, DECK - 1.5, DECK - 0.4, OUT - 0.2, OUT, { ...flat, tint: steel }); k.slab("enamel", -X, X, DECK - 1.58, DECK - 1.48, OUT - 0.35, OUT + 0.15, { ...flat, tint: steel });
  for (let x = -92; x < X; x += 2.3) k.box("enamel", x, DECK - 1.5, OUT + 0.05, 0.1, x > P0 - 1 && x < P1 + 1 ? 1.1 : 2.45, 0.12, { ...flat, tint: steel }); for (let x = -92; x < X; x += 4.6) k.slab("enamel", x - 0.12, x + 0.12, DECK - 1.1, DECK - 0.4, 0, OUT - 0.2, { ...flat, tint: steel });
  // columns with a brace each way, clear of the road
  for (const x of [-88.8, -73, -58, -40, -26, -10.4, 10.4, 26, 42, 58, 73, 88.8]) { k.box("shipPaint", x, 0, 3.7, 0.5, DECK - 1.5, 0.5, { tint: steel, bevel: 0.02 }); k.box("concrete", x, 0, 3.7, 1, 0.5, 1, { tint: 0xd0c8c0 }); for (const e of [-1, 1]) beam(k, paint("enamel", steel), [x, DECK - 3.4, 3.7], [x + e * 1.8, DECK - 1.6, 3.7], 0.16, 0.2); beam(k, paint("enamel", steel), [x, DECK - 1.6, 0], [x, DECK - 1.6, 3.7], 0.24, 0.4); }
  for (const x of [-72, -48, -24, 0, 24, 48, 72]) if (Math.abs(x) > 1 || plan.side > 0) { if (x <= P0 || x >= P1) { k.box("enamel", x, DECK, OUT - 0.35, 0.16, 5.4, 0.16, { tint: 0x5a6468, bevel: 0 }); beam(k, paint("enamel", 0x5a6468), [x, DECK + 5.2, OUT - 0.35], [x, DECK + 5.2, 0], 0.08); } } for (const z of [2.2]) rope(k, [-X, DECK + 4.9, z], [X, DECK + 4.9, z], 0.02, 0.014);
  // light on the pavement below
  k.slab("limewash", -X, X, DECK - 0.44, DECK - 0.4, 0, OUT - 0.2, { ...flat, tint: 0xe8e0d4 }); for (const x of [-81, -65, -49, -33, -17, 0, 17, 34, 50, 65, 81]) { k.box("enamel", x, DECK - 1.72, 3.6, 1.3, 0.12, 0.3, { ...flat, tint: 0x4a5458 }); k.box("lampWarm", x, DECK - 1.75, 3.6, 1.1, 0.04, 0.18, flat); k.lamp([x, DECK - 2.4, 3.6], 0xffd8a4, 40, 13); }
  station(k, steel);
  without(k, () => { coach(k, [13, DECK, 2.2], Math.PI / 2, { tint: plan.by(0x2f5a6a, 0x8a3a34), lit: true }); coach(k, [31.4, DECK, 2.2], Math.PI / 2, { tint: plan.by(0x2f5a6a, 0x8a3a34) }); }, () => under);
  // what a railway leaves lying about, and what you hide behind on a long straight deck
  for (const [x, w] of [[-34, 1.2], [-66, 1.4], [54, 1.2], [76, 1]] as const) { k.box("panel", x, DECK, 3.6, w, 1.35, 0.8, { tint: 0xb8c4c0 }); } for (const x of [-50, 65]) for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) k.box("wood", x, DECK + r * 0.2, 0.5 + i * 0.3 + r * 0.14, 2.5, 0.2, 0.26, { tint: 0xa08870, bevel: 0 }); for (const x of [-20, 45, 62]) { k.box("enamel", x, DECK, 0.12, 0.14, 3.2, 0.14, { tint: 0x3a4044 }); k.box("enamel", x, DECK + 3, 0.12, 0.3, 0.9, 0.3, { solid: false, tint: 0x2a3034 }); k.box("lampAmber", x - 0.16, DECK + 3.2, 0.12, 0.03, 0.16, 0.16, flat); }
  // down to the street at the far end
  const h = stairs(k, 71.0, KERB, 5.6, "x+", 1.8, DECK - KERB, { kind: "iron", rails: [1, -1], tint: steel }); landing(k, h[0], 83.2, DECK, OUT - 0.02, 6.6, { rails: ["x1", "z1"], tint: steel, legs: KERB });
}
function station(k: Kit, steel: number) {
  const roof = paint("zinc", plan.by(0x8fc0ac, 0xd09a80)), y = PLAT; k.slab("slab", P0, P1, y - 0.3, y, IN, BACK, { bevel: 0, tint: 0xe8dccc }); k.slab("blocks", P0, P1, DECK - 1.4, y - 0.3, OUT + 0.2, BACK - 0.1, { bevel: 0, tint: 0xd8ccc0 }); k.slab("limewash", P0, P1, y, y + 0.012, IN + 0.25, IN + 0.4, { ...flat, tint: 0xe8b83c }); k.slab("shipPaint", P0, P1, DECK - 1.6, y + 0.02, BACK - 0.1, BACK + 0.06, { bevel: 0, tint: steel });
  // rails at the back, open where the corner of the arcade's roof is one jump away
  for (const [a, b] of [[P0, 9.8 - 30 + 0], [-12, -9.6], [9.6, P1]] as const) if (b > a) rail(k, [a, y, BACK - 0.05], [b, y, BACK - 0.05], "iron", steel, 1); k.slab("limewash", -9.6, 9.6, y, y + 0.98, BACK - 0.16, BACK, { bevel: 0, tint: 0xf0e4d0 });
  // roof on slim posts, high enough to be worth the climb
  k.slab(roof.surf, P0 + 1, P1 - 1, ROOF - 0.16, ROOF, IN + 0.3, BACK + 0.5, { bevel: 0, tint: roof.tint }); for (let x = P0 + 1.2; x < P1 - 1; x += 1.6) k.box(roof.surf, x, ROOF, (IN + BACK) / 2 + 0.4, 0.07, 0.05, BACK - IN + 0.1, { ...flat, tint: roof.tint }); for (const z of [IN + 0.3, BACK + 0.5]) k.box("wood", (P0 + P1) / 2, ROOF - 0.42, z, P1 - P0 - 2, 0.42, 0.06, { ...flat, tint: 0xf0e4cc, draw: { max: [0, 0.018, 0] } });
  for (const x of [-11.5, -4.5, 3, 10.5, 17.5]) { k.box("shipPaint", x, y, 7.1, 0.22, ROOF - y - 0.16, 0.22, { tint: steel }); for (const e of [-1, 1]) beam(k, paint("enamel", steel), [x, ROOF - 1, 7.1], [x, ROOF - 0.2, 7.1 + e * 1.2], 0.08); } for (const x of [-8, -1, 7, 14]) tubeLight(k, x, ROOF - 0.16, 6, 1.6, "x", 0xffe8c8, 26);
  k.box("limewash", 5.8, ROOF, 6.6, 3, 1.1, 1.4, { tint: 0xe8dccb }); k.box("panel", -7, ROOF, 6.6, 1.6, 1, 2, { tint: 0xc8d0cc }); // cover up top
  const wall: Face = { k, side: "z-", at: BACK - 0.16 }; bench(k, [-2.4, y, 7.9], Math.PI); bench(k, [4.6, y, 7.9], Math.PI); k.prop("metal_trash_can", 1, y, 8, 0); k.box("paint", 13.6, y, 7.7, 1.2, 1.9, 0.8, { tint: plan.by(0xc83a2e, 0x2f6a80) }); k.box("winDim", 13.6, y + 0.7, 7.28, 0.9, 1, 0.03, flat); void wall;
  k.slab("limewash", -8.6, -5.8, y, y + 2.3, 7.5, 8.34, { bevel: 0, tint: 0xf0e4d0 }); poster({ k, side: "z-", at: 7.5 }, "street", -7.2, y + 1.3, 1.4);
  // off the platform's end onto the track
  ramp(k, [-12.4, DECK + 0.01, 1.3], [-12.4, y, IN + 0.02], 2, { m: paint("woodLight", 0xd8c4a8), rails: false, thick: 0.1 });
  // stairs to the pavement at both ends
  const m = { kind: "iron" as const, rails: [1, -1] as (1 | -1)[], tint: steel }; stairs(k, P1 + (y - KERB) * 1.42, KERB, 6.7, "x-", 2.6, y - KERB, m); stairs(k, P0 - (y - KERB) * 1.42, KERB, 6.7, "x+", 2.6, y - KERB, m); for (const [x, s] of [[P0, 1], [P1, -1]] as const) for (const [a, b] of [[IN + 0.1, 5.35], [8.05, BACK]] as const) rail(k, [x + s * 0.05, y, a], [x + s * 0.05, y, b], "iron", steel);
  takeoff(k, [-13.8, BACK - 0.06], [-12.1, BACK - 0.06], y);
  // the name over the avenue, a clock each way, flags
  k.box("paint", 0, DECK - 1.35, BACK + 0.12, 9.4, 1.5, 0.12, { ...flat, tint: plan.by(0x2f5a6a, 0x8a3a34) }); name({ k, side: "z+", at: BACK + 0.18 }, plan.by("DOWNTOWN", "UPTOWN"), 0, DECK - 1.05, 0.9, 0xf8f0dc, 0.012);
  k.box("limewash", 0, ROOF - 0.4, BACK + 0.5, 3.4, 3.3, 0.7, { tint: 0xf0e4d0 }); k.box(roof.surf, 0, ROOF + 2.9, BACK + 0.5, 3.8, 0.3, 1.1, { tint: roof.tint }); k.cyl("paint", 0, ROOF + 1.35, BACK + 0.84, 1.3, 1.3, 0.06, 28, { pitch: Math.PI / 2, solid: false, tint: 0xfaf4e4 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; k.box("rubber", Math.sin(a) * 1.08, ROOF + 1.35 + Math.cos(a) * 1.08 - 0.09, BACK + 0.92, 0.07, 0.18, 0.02, flat); } rod(k, [0, ROOF + 1.35, BACK + 0.94], [0.62, ROOF + 1.75, BACK + 0.94], 0.05, 0x2a2e32); rod(k, [0, ROOF + 1.35, BACK + 0.94], [-0.3, ROOF + 2.3, BACK + 0.94], 0.035, 0x2a2e32);
  bunting(k, [P0 + 1, ROOF - 0.2, BACK + 0.6], [-2, ROOF - 0.2, BACK + 0.7], 0.7); bunting(k, [2, ROOF - 0.2, BACK + 0.7], [P1 - 1, ROOF - 0.2, BACK + 0.6], 0.9);
  // the duck is tied to the roof
  for (const x of [-9, 9]) rod(k, [x, ROOF, 7.4], [x * 0.24, 18.6, 1.4], 0.03, 0xe8e0d0);
}
