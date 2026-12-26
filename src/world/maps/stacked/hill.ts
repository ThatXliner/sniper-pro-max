import type { Kit } from "../../kit";
import { rod, shade } from "../../steelwork";
import { on, paint, prism, type Face, type V2 } from "../../parts/forms";
import { broadleaf } from "../../parts/green";
import { horizon } from "../../parts/ground";
import { lattice, tank } from "../../parts/steel";
import { WARM, COOL } from "./look";

/** Height of the hill outside the map, which rises toward +x as the terraces do. */
export const slope = (x: number) => (x < -26 ? (x < -134 ? -31.4 + (x + 134) * 0.4 : Math.max(-31.4, -0.6 + (x + 26) * 0.46)) : x > 33 ? 8.5 + (x - 33) * 0.52 : -0.6 + ((x + 26) / 59) * 9.1);

/** A house nobody goes to: storeys that don't line up, on legs where the hill drops away, under whatever roof was going. About 80 triangles, windows only on the sides that face the map. */
function shack(k: Kit, x: number, y: number, z: number, w: number, d: number, storeys: number, tint: number) {
  const o = { solid: false, bevel: 0 }, below = x < -30, legs = below && k.rand() < 0.4, front = below ? "x+" : "x-"; let yy = legs ? y : y - 3, X = x, Z = z, W = w, D = d;
  if (legs) for (const a of [-1, 1]) for (const b of [-1, 1]) k.box("concrete", x + a * (w / 2 - 0.2), y - 5, z + b * (d / 2 - 0.2), 0.34, 5, 0.34, { ...o, tint: 0xc8beb2 });
  for (let i = 0; i < storeys; i++) {
    // each one is put up by somebody else: a step back, or out over the one below
    const h = i || legs ? 3 : 6; if (i) { W = w * k.rand(0.7, 1.12); D = d * k.rand(0.7, 1.08); X = x + (k.rand() < 0.5 ? (w - W) * 0.5 : k.rand(-0.7, 0.2)); Z = z + k.rand(-0.6, 0.6); }
    const q = k.rand(), [m, c] = i && q < 0.34 ? (["oldBrick", 0xf0dcd0] as const) : i && q < 0.46 ? (["tanBrick", 0xffeadc] as const) : (["limewash", i % 2 ? shade(tint, 0.9) : tint] as const); k.box(m, X, yy, Z, W, h, D, { ...o, tint: c }); k.box("concrete", X, yy + h, Z, W + 0.24, 0.16, D + 0.24, { ...o, tint: 0xc8c0b4 });
    const wide = k.rand() < 0.3; for (const side of [front, z > 0 ? "z-" : "z+"] as const) { const f: Face = { k, side, at: side === "x-" ? X - W / 2 : side === "x+" ? X + W / 2 : side === "z-" ? Z - D / 2 : Z + D / 2 }, L = side[0] === "x" ? D : W, mid = side[0] === "x" ? Z : X, n = wide ? 1 : Math.max(1, Math.round(L / 2.8)); for (let g = 0; g < n; g++) if (k.rand() < 0.8) { const u = mid - L / 2 + (L * (g + 0.5)) / n; on(f, "pane", u, yy + h - 2.1, 0.02, wide ? 2.2 : 0.95, wide ? 0.9 : 1.1, 0.05); if (wide || k.rand() < 0.4) on(f, "enamel", u, yy + h - 2.2, 0.04, wide ? 2.4 : 1.15, 0.09, 0.09, { tint: 0xf4ece0 }); } }
    if (i && k.rand() < 0.3) on({ k, side: front, at: front === "x-" ? X - W / 2 : X + W / 2 }, "concrete", Z, yy, 0.5, D * 0.8, 0.9, 1, { tint: shade(tint, 1.1) });
    yy += h + 0.02;
  }
  const top = k.rand(), R = (up: number): V2[] => [[X - W / 2 - 0.4, yy + 0.1], [X + W / 2 + 0.4, yy + 0.1], [X + W / 2 + 0.4, yy + 0.3 + up], [X - W / 2 - 0.4, yy + 0.3]];
  if (top < 0.24) prism(k, paint("corrugated", k.pick([0xf4f0e8, 0xe8c8b0, 0xc8d4d8])), "z", Z - D / 2 - 0.3, Z + D / 2 + 0.3, below ? R(0.9).map(([a, b]): V2 => [2 * X - a, b]) : R(0.9), false);
  else if (top < 0.42) prism(k, paint("roof", 0xf4e4d8), "x", X - W / 2 - 0.3, X + W / 2 + 0.3, [[Z - D / 2 - 0.35, yy], [Z + D / 2 + 0.35, yy], [Z, yy + D * 0.24]], false);
  else { if (top < 0.75) k.cyl("enamel", X + k.rand(-1, 1), yy + 0.1, Z + k.rand(-1, 1), 0.62, 0.7, 1.1, 8, { solid: false, tint: 0x2f6fb8 }); if (top > 0.6) for (const e of [-1, 1]) k.box("concrete", X + (W / 2 - 0.25) * (below ? 1 : -1), yy, Z + e * (D / 2 - 0.25), 0.26, k.rand(1, 2.2), 0.26, { ...o, tint: 0xc8beb2 }); }
}
/** Everything past the edge: the rest of the hill above, the town and the bay below, and the line going on both ways. */
export function outside(k: Kit) {
  const at = (z: number) => (z > 0 ? WARM : COOL);
  k.field("grass", { x0: -174, z0: -198, step: 6, nx: 60, nz: 66 }, (x, z) => slope(x) + (Math.abs(z) > 70 || x > 40 || x < -36 ? Math.sin(x * 0.11 + z * 0.07) * 1.2 : 0) - (x > -32 && x < 33 && Math.abs(z) < 62 ? 9 : 0), (x) => (x < -92 ? [1.1, 1.0, 0.8] : [0.8, 0.92, 0.7]), { solid: false });
  // up the hill, row behind row, and down it
  for (let r = 0; r < 9; r++) for (let z = -88 - r * 5; z < 88 + r * 5; z += k.rand(6.8, 9.6)) { const x = 38 + r * 8.6 + k.rand(-1.4, 1.4); if (k.rand() < 0.1 + r * 0.035) continue; shack(k, x, slope(x), z, k.rand(5.2, 7), k.rand(5.4, 7.6), k.rand() < 0.4 ? 1 : 2, k.pick(at(z + k.rand(-14, 14)))); }
  for (let r = 0; r < 6; r++) for (let z = -86; z < 88; z += k.rand(8, 12)) { const x = -37 - r * 10 + k.rand(-1.6, 1.6); if (k.rand() < 0.16) continue; shack(k, x, slope(x), z, k.rand(5.4, 7.4), k.rand(5.6, 8), 1, k.pick(at(z + k.rand(-14, 14)))); }
  for (const s of [-1, 1]) for (let r = 0; r < 4; r++) for (let x = -24; x < 34; x += k.rand(7.4, 9.6)) shack(k, x, slope(x) + 0.5, s * (70 + r * 9), k.rand(5.4, 7), k.rand(5, 7), k.rand() < 0.5 ? 2 : 1, k.pick(at(s)));
  // the bay, and the rocks standing in it
  horizon(k, "sea", { y: -33, r: 260 }); rocks(k);
  // the flats along the shore, where the hill looks down on them
  for (let i = 0; i < 46; i++) { const x = k.rand(-130, -98), z = -186 + i * 8.2 + k.rand(-2, 2), h = k.rand(8, 24), w = k.rand(7, 11); k.box("limewash", x, -33, z, w, h, w * 0.8, { solid: false, bevel: 0, tint: k.pick([0xf4f0e8, 0xf0dcc8, 0xe0e8e8, 0xf4e4d0]) }); for (let q = 2.5; q < h - 1.4; q += 3) k.box("pane", x + w / 2, -33 + q, z, 0.1, 1.2, w * 0.66, { solid: false, bevel: 0 }); }
  // what's too steep to build on is green
  for (let i = 0; i < 90; i++) { const side = i % 3, x = side ? k.rand(108, 172) : k.rand(-90, -34), z = side ? k.rand(-150, 150) : k.rand(-110, 110) * (k.rand() < 0.5 ? 1 : 0.9); broadleaf(k, [x, slope(x) - 0.6, side || Math.abs(z) > 92 ? z : (z > 0 ? 96 : -96) + z * 0.4], { far: true, h: k.rand(6, 11), tint: k.pick([0x8ab060, 0x9cc070, 0x74a058]) }); }
  for (const z of [-104, 104]) { const y = slope(5.4); lattice(k, 5.4, y, z, 22 - y, 3, 1); for (const e of [-1, 1]) k.box("enamel", 5.4, 14, z + e * 0.2, 6.6, 0.3, 0.2, { solid: false, tint: 0xd8d4c8 }); }
}
/** Three domes of bare rock standing in the bay, green where they're flat enough to hold soil. */
function rocks(k: Kit) {
  const domes = [[-330, 90, 58, 118, 2.6], [-392, 24, 74, 62, 2], [-300, -170, 84, 56, 2.2]] as const;
  for (const [x, z, r, h, p] of domes) k.field("massif", { x0: x - r * 1.5, z0: z - r * 1.5, step: r / 11, nx: 33, nz: 33 }, (a, b) => { const t = Math.atan2(b - z, a - x), d = Math.hypot(a - x, (b - z) * 0.86) / (r * (1 + Math.sin(t * 3 + x) * 0.06 + Math.sin(t * 7) * 0.025)); return -44 + (h + 11) * Math.exp(-Math.pow(d * 1.45, p)) + Math.max(0, 1.3 - d) * 9; }, (_x, _z, y, n) => (n[1] > 0.72 || y < -22 ? [0.5, 0.72, 0.34] : [0.86, 0.84, 0.76]), { solid: false });
}

/** A cabin off the line: glass above the waist, a roof to land on. `floor` is where your feet go, and the roof is 2.1 over it. */
export function cabin(k: Kit, x: number, floor: number, z: number, cable: number, tint: number, long = 3.3, wide = 2.3) {
  const h = long / 2, w = wide / 2, m = paint("paint", tint), top = floor + 2.1;
  k.slab("tread", x - w, x + w, floor - 0.12, floor, z - h, z + h, { bevel: 0 }); k.slab("paint", x - w + 0.1, x + w - 0.1, floor - 0.3, floor - 0.12, z - h + 0.1, z + h - 0.1, { tint: shade(tint, 0.7), bevel: 0.04 });
  k.slab("paint", x - w, x + w, top - 0.1, top, z - h, z + h, { tint: 0xf4ece0, bevel: 0.03 }); for (const e of [-1, 1]) { k.slab("paint", x + e * (w - 0.03) - 0.05, x + e * (w - 0.03) + 0.05, top - 0.26, top - 0.08, z - h, z + h, { solid: false, tint, bevel: 0 }); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.box("paint", x + a * (w - 0.06), floor, z + b * (h - 0.06), 0.12, 2.02, 0.12, { tint, bevel: 0.02 });
  // the ends are closed to the waist, the pitch side too, and the hill side has the doorway
  for (const b of [-1, 1]) { k.box(m.surf, x, floor, z + b * (h - 0.04), wide - 0.2, 0.92, 0.07, { tint, bevel: 0.015 }); k.box("glass", x, floor + 0.92, z + b * (h - 0.05), wide - 0.24, 0.16, 0.02, { solid: false, bevel: 0 }); }
  k.box(m.surf, x - w + 0.04, floor, z, 0.07, 0.92, long - 0.2, { tint, bevel: 0.015 }); for (const e of [-1, 1]) k.box(m.surf, x + w - 0.04, floor, z + e * (h - 0.5), 0.07, 0.92, 0.8, { tint, bevel: 0.015 });
  k.box("paint", x - w - 0.004, floor + 0.36, z, 0.02, 0.22, long - 0.3, { solid: false, bevel: 0, tint: 0xf4ece0 }); k.box("wood", x - w + 0.32, floor, z, 0.4, 0.42, long - 0.5, { tint: 0xd8b088, bevel: 0.02 });
  rod(k, [x, top, z - 0.5], [x, top + 1, z], 0.05, 0x4a5056); rod(k, [x, top, z + 0.5], [x, top + 1, z], 0.05, 0x4a5056); rod(k, [x, top + 1, z], [x, cable + 0.1, z], 0.06, 0x4a5056); k.box("paint", x, cable - 0.05, z, 0.2, 0.24, 0.9, { solid: false, tint: 0x4a5056 });
}
export const tankOf = (k: Kit, x: number, y: number, z: number) => { tank(k, x, y, z, { r: 0.75, high: 1.15, legs: 0, steel: true, tint: 0x3f86d0 }); };
