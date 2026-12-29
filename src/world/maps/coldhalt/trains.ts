import type { Kit } from "../../kit";
import { on, paint, prism, type Dir, type Face, type V3 } from "../../parts/forms";
import { instead, luck } from "../../parts/hand";
import { mix, noise, skin } from "../../parts/mesh";
import { place, type Plan } from "../../parts/plan";
import { locomotive, track, wagon } from "../../parts/vehicles";
import { ramp, stairs, takeoff } from "../../parts/ways";
import { clod, crest, drift } from "../thinice/snow";
import { tubes } from "../../parts/lamps";

const BED = 0.1, RAIL = BED + 0.16, WEST = -4.4, EAST = 4.4;
/** Snow along the top of something, rounded off at its long edges. Shoot any of it and the whole roof lets go, lump after lump away from the hit, each off its own side over an edge `out` from the middle. */
const lid = (k: Kit, x: number, y: number, z0: number, z1: number, w: number, out: number, h = 0.1) => instead(k, () => prism(k, paint("snow"), "z", z0, z1, [[x - w, y - 0.12], [x - w * 0.55, y + h * 0.7], [x, y + h], [x + w * 0.55, y + h * 0.7], [x + w, y - 0.12]], false), (g) => {
  const n = Math.round((z1 - z0) / 1.2), l = luck([x, y, z0], 68), cut = Array.from({ length: n + 1 }, (_, i) => z0 + ((z1 - z0) * (i + (i && i < n ? l(-0.2, 0.2) : 0))) / n), top = (v: number) => (v < 0.55 ? mix(h, h * 0.7, v / 0.55) : mix(h * 0.7, -0.12, (v - 0.55) / 0.45));
  for (const e of [-1, 1]) for (let i = 0; i < n; i++) clod(g, (u, v) => { const z = mix(cut[i]!, cut[i + 1]!, u); return [x + e * w * v * (0.94 + 0.12 * noise(z * 1.9, e * 4 + x)), y - 0.13 - 0.02 * v, z]; }, (p, v) => 0.13 + 0.02 * v + top(v) + (0.09 * noise(p[0] * 2 + 7, p[2] * 1.4) - 0.02) * (v < 0.99 ? 1 : 0), out - w / 2 + 0.15, [3, 3], "slab");
});

/**
 * A third-class carriage: wider doors than the ones in the parts, three to a side, benches down one wall only, and open ends. A whole team can run the length of the train in here.
 * Its floor is 1.2 over the rails and its roof 3.9.
 */
const DOORS = [-7, 0, 7], HALF = 9, W = 1.42, FLOOR = 1.2, EAVES = 3.55;
function carriage(k: Kit, z: number, tint: number) {
  wagon(k, [WEST, RAIL, z], 0, { kind: "flat", long: HALF * 2, tint: 0x3f3a38 });
  place(k, { x: WEST, y: RAIL, z }, () => {
    const cream = 0xf0e4c8, hard = { solid: true }, runs = [[-HALF, -7.75], [-6.25, -0.75], [0.75, 6.25], [7.75, HALF]] as const;
    for (const side of ["x+", "x-"] as Dir[]) { const f: Face = { k, side, at: side === "x+" ? W : -W };
      on(f, "shipPaint", 0, 3.05, -0.04, HALF * 2, EAVES - 3.05, 0.08, { ...hard, tint: cream }); for (const [a, b] of runs) { const m = (a + b) / 2, w = b - a; on(f, "shipPaint", m, FLOOR, -0.04, w, 0.95, 0.08, { ...hard, tint }); on(f, "paint", m, FLOOR + 0.86, 0.004, w, 0.05, 0.02, { tint: 0xd8b04a }); const n = Math.max(1, Math.round(w / 1.83)); for (let i = 0; i <= n; i++) on(f, "shipPaint", a + 0.12 + ((w - 0.24) * i) / n, FLOOR + 0.95, -0.04, 0.24, 0.9, 0.08, { ...hard, tint: cream }); }
      for (const d of DOORS) { for (const e of [-1, 1]) on(f, "wood", d + e * 0.78, FLOOR, 0.01, 0.07, 1.9, 0.12, { tint: 0x8a5a40 }); on(f, "shipPaint", d + 1.55, FLOOR + 0.02, 0.05, 1.45, 1.85, 0.05, { tint }); on(f, "pane", d + 1.55, FLOOR + 1.05, 0.08, 0.9, 0.62, 0.02); on(f, "plating", d, FLOOR - 0.4, 0.12, 1.4, 0.05, 0.26, { tint: 0x4a4644 }); }
    }
    // the ends, with a way through
    for (const e of [-1, 1]) { const f: Face = { k, side: e > 0 ? "z+" : "z-", at: e * HALF }; for (const s of [-1, 1]) on(f, "shipPaint", s * 1.09, FLOOR, -0.04, 0.66, EAVES - FLOOR, 0.08, { ...hard, tint }); on(f, "shipPaint", 0, 3.35, -0.04, 1.6, EAVES - 3.35, 0.08, { ...hard, tint }); }
    const arc = Array.from({ length: 11 }, (_, i): V3[] => { const a = (i / 10) * Math.PI, x = Math.cos(a) * (W + 0.05), y = EAVES + Math.sin(a) ** 0.8 * 0.38; return [[x, y, -HALF - 0.05], [x, y, HALF + 0.05]]; }); skin(k, "zinc", arc, { solid: false, tint: 0xb0aca4, crease: 0.3 }); skin(k, "panel", arc.map((q) => q.map((v): V3 => [v[0], v[1] - 0.05, v[2]])), { solid: false, soup: false, flip: true, tint: 0xf4ead4, crease: 0.2 });
    for (const e of [-1, 1]) {
      const a = e * HALF - (e > 0 ? 0.04 : 0), b = e * HALF + (e > 0 ? 0 : 0.04), cap = (g: Kit, dz: number, dy: number) => prism(g, paint("shipPaint", tint), "z", a + dz, b + dz, arc.map((q) => [q[0]![0], q[0]![1] + dy]), false);
      instead(k, () => cap(k, 0, 0), (g) => cap(g, -e * 0.014, -0.018));
    }
    // what you stand on up there
    k.box("limewash", 0, EAVES, 0, W * 2 - 0.02, 0.14, HALF * 2, { tint: 0xf4ead4, bevel: 0 }); prism(k, paint("zinc", 0xb0aca4), "z", -HALF, HALF, [[-W, EAVES + 0.1], [W, EAVES + 0.1], [W * 0.72, EAVES + 0.33], [-W * 0.72, EAVES + 0.33]]);
    // benches in pairs along the east wall, racks over them
    for (const [a, b] of [[-5.9, -1.1], [1.1, 5.9]] as const) { for (let i = 0; i < 3; i++) { const u = a + 0.8 + ((b - a - 1.6) * i) / 2; k.box("woodLight", 0.86, FLOOR, u, 0.94, 0.42, 0.95, { tint: 0xc89a68, bevel: 0.02 }); k.box("woodLight", 0.86, FLOOR + 0.42, u, 0.94, 0.66, 0.09, { tint: 0xb88858, bevel: 0.02 }); } for (const y of [0, 0.12]) k.box("plating", 1.18, FLOOR + 1.95 + y, (a + b) / 2, 0.36 - y, 0.025, b - a, { solid: false, bevel: 0, tint: 0xc89a3a }); }
    k.box("siding", 1.16, FLOOR + 1.98, -3.6, 0.36, 0.26, 0.7, { solid: false, tint: 0x7a4a34 }); k.box("siding", 1.16, FLOOR + 1.98, 4.4, 0.34, 0.3, 0.5, { solid: false, tint: 0x3f6a58 }); for (const u of [-3.5, 3.5]) { tubes(k, -0.1, EAVES - 0.05, u, 0.24, 0.05, 0.6); k.lamp([-0.2, EAVES - 1.0, u], 0xffd09a, 16, 8); }
  });
}
/** The passenger train on the west line faces north, the goods on the east line faces south. Neither is going anywhere. */
export function trains(k: Kit, plan: Plan) {
  for (const x of [WEST, EAST]) track(k, [x, BED, -57], [x, BED, 57], { tint: 0xe8e8ec });
  const L = 18.9; [-L, 0, L].forEach((z, i) => { carriage(k, z, i === 1 ? 0x2f5a4a : 0x8a3438); lid(k, WEST, RAIL + 3.9, z - 9, z + 9, 0.95, W + 0.05); });
  // bellows between the carriages
  for (const s of [-1, 1]) { const a = s * 9.45; k.box("tread", WEST, RAIL + 1.1, a, 1.5, 0.1, 0.98, { bevel: 0 }); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) k.box("rubber", WEST + e * (0.84 + (i % 2) * 0.05), RAIL + 1.15, a - 0.36 + i * 0.24, 0.12, 2.1, 0.25, { bevel: 0, tint: 0x3a3a3a }); k.box("rubber", WEST, RAIL + 3.25, a, 1.8, 0.12, 0.98, { bevel: 0, tint: 0x3a3a3a }); }
  // plates across from the platforms, and steps down between the trains
  const plate = (x0: number, x1: number, z: number, w: number) => ramp(k, [x0, 1.21, z], [x1, RAIL + 1.21, z], w, { cleats: true }), down = (x: number, z: number, dir: "x+" | "x-", w: number) => stairs(k, x, 0, z, dir, w, RAIL + 1.2, { kind: "open", hideStringerEnd: true, m: paint("woodLight", 0xd0bca0), run: 1.95 });
  for (const z of [-L - 7, -L, -7, 7, L, L + 7]) plate(-6.5, WEST - 1.38, z, 1.3); for (const z of [-L, 0, L]) down(-0.98, z, "x-", 1.4); for (const s of [-1, 1]) { plate(6.5, EAST + 1.36, s * 11.9, 2); down(1.02, s * 11.9, "x+", 1.8); }
  locomotive(k, [WEST, RAIL, -36.95], Math.PI, { tint: 0x2f4a3c }); locomotive(k, [EAST, RAIL, 38.1], 0, { tint: 0x2a3a52 });
  // vans you can run through, tanks you can run along, and a flat in the middle to land on
  for (const s of [-1, 1]) { wagon(k, [EAST, RAIL, s * 11.9], 0, { kind: "box", tint: s > 0 ? 0x8a3f30 : 0x5a6a4a }); lid(k, EAST, RAIL + 4.0, s * 11.9 - 5, s * 11.9 + 5, 0.95, 1.35); wagon(k, [EAST, RAIL, s * 23.8], 0, { kind: "tank", tint: s > 0 ? 0xc8c0a8 : 0x3a4a56 }); for (const e of [-1, 1]) instead(k, () => k.box("snow", EAST + e * 0.62, RAIL + 3.62, s * 23.8, 0.3, 0.12, 8, { solid: false, bevel: 0.05 }), (g) => crest(g, luck([EAST + e, RAIL, s * 23.8], 72), (t) => [EAST + e * 0.62, RAIL + 3.6, s * 23.8 - 4 + 8 * t], 20, [e, -0.3, 0], 0.32, 0.13)); }
  wagon(k, [EAST, RAIL, 0], 0, { kind: "flat" }); for (const z of [-2.55, -0.85, 0.85, 2.55]) { k.box("wood", EAST, RAIL + 1.2, z, 2.1, 1.0, 1.69, { tint: z * z < 1 ? 0xc8a078 : 0xb89068, bevel: 0.03 }); for (const e of [-0.6, 0.6]) k.box("wood", EAST + e, RAIL + 1.2, z, 0.14, 1.015, 1.7, { solid: false, bevel: 0, tint: 0x8a6848 }); } k.box("snow", EAST + 0.1, RAIL + 2.2, -0.2, 1.7, 0.05, 5, { solid: false, bevel: 0.02 });
  for (const s of [-1, 1]) { for (const z of [6.5, 17.3]) takeoff(k, [EAST - 0.9, s * z], [EAST + 0.9, s * z], RAIL + 4.05); takeoff(k, [EAST - 0.9, s * 3.32], [EAST + 0.9, s * 3.32], RAIL + 2.215); }
  // boards laid from roof to roof, and over from the canopy
  const roof = RAIL + EAVES + 0.33; for (const s of [-1, 1]) { ramp(k, [WEST, roof + 0.07, s * 8.6], [WEST, roof + 0.07, s * 10.3], 1.3, { cleats: true }); ramp(k, [-7.7, 4.27, s * 12.2], [WEST - 0.85, roof + 0.07, s * 12.2], 1.3, { cleats: true }); }
  // steam that has given up, snow blown under the wheels
  for (const x of [WEST, EAST]) for (let z = -28; z < 29; z += 4.7) drift(k, x + k.rand(-1.5, 1.5), 0, z, k.rand(0.7, 1.3), 0.24);

  // in the seats, on the roofs, in the vans
  const y = RAIL + 1.2; for (const t of [0, 1] as const) { const s = t ? -1 : 1, by = { team: t };
    plan.post([WEST - 0.4, RAIL + 3.9, s * 25.6], [WEST + 0.4, RAIL + 3.9, s * 23.4], by); plan.post([WEST, RAIL + 3.9, s * 6.4], [WEST + 0.5, RAIL + 3.9, s * 4], by);
    plan.post([WEST - 0.9, y, s * 27.5], [WEST, y, s * 26.4], by); plan.post([WEST + 0.2, y, s * 18.9], [WEST, y, s * 17], by); plan.post([WEST - 0.6, y, s * 8.2], [WEST + 0.9, y, s * 8.3], by); plan.post([EAST - 0.8, y, s * 14.6], [EAST - 0.7, y, s * 12.2], by); plan.post([EAST + 0.8, y, s * 9.6], [EAST + 0.7, y, s * 11.6], by); }
}
