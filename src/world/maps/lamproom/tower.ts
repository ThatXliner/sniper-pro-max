import type { Kit } from "../../kit";
import { unseen } from "../../shapes";
import { IRON, paint, pole, solid, type V3 } from "../../parts/forms";
import { ball, clamp, hash, mix, noise, rgb, skin, smooth } from "../../parts/mesh";
import { roundMark, roundStrip, type Drum } from "../../parts/round";
import { rail } from "../../parts/ways";

/**
 * The lighthouse. Two stairs wind up inside it, half a turn apart, one from each door, and they never meet.
 * You hear the other lot climbing on the far side of the wall. The south door comes out on the gallery at the west, the north door at the east.
 * Over the gallery is the lamp's own floor, which has no stair at all: jump, or hook it.
 */
export const TOWER = { base: 1.2, rise: 11, wind: 2.25, inner: 3, gallery: 5.5, lamp: 2.6 } as const;
const TAU = Math.PI * 2, show = { solid: false, bevel: 0 } as const, WHITE = 0xfbf7ee, RED = 0xc63a2e, N = 24, sector = TAU / N;
export function tower(k: Kit) {
  const { base, rise, wind, inner, gallery, lamp } = TOWER, deck = base + rise, top = deck + lamp, outer = (y: number) => 4.25 - (0.75 * (y - base)) / rise, at = (a: number, q: number, y: number): V3 => [Math.cos(a) * q, y, Math.sin(a) * q];
  const block = (a0: number, a1: number, lo: [number, number, number], hi: [number, number, number], m = paint("paint", WHITE), hard = true) => { const b = [at(a0, lo[0], lo[2]), at(a1, lo[0], lo[2]), at(a1, lo[1], lo[2]), at(a0, lo[1], lo[2])], t = [at(a0, hi[0], hi[2]), at(a1, hi[0], hi[2]), at(a1, hi[1], hi[2]), at(a0, hi[1], hi[2])]; solid(k, m, [b, t, ...b.map((_, i) => { const j = (i + 1) % 4; return [b[i]!, b[j]!, t[j]!, t[i]!]; })], hard); };
  // holes: a door each at the foot, a door each at the gallery, and one window on each stair halfway up
  const holes = (i: number): [number, number][] => { const j = i % 12; return j === 5 || j === 6 ? [[base, base + 2.4]] : j === 1 || j === 2 ? [[deck, deck + 2.25]] : j === 11 ? [[base + 6.4, base + 7.8]] : []; };
  const colour = (y: number) => (y > base + 2.9 && y < base + 5.3) || (y > base + 8.3 && y < base + 10.4) ? RED : WHITE;
  for (let i = 0; i < N; i++) {
    const a = i * sector, b = a + sector, cuts = [...new Set([base - 0.5, ...holes(i).flat(), base + 2.9, base + 5.3, base + 8.3, base + 10.4, top])].sort((p, q) => p - q);
    for (let j = 0; j + 1 < cuts.length; j++) { const lo = cuts[j]!, hi = cuts[j + 1]!, mid = (lo + hi) / 2; if (holes(i).some(([p, q]) => mid > p && mid < q)) continue; block(a, b, [inner, outer(lo), lo], [inner, outer(hi), hi], paint("paint", colour(mid))); }
  }
  coat(k, outer, holes, colour);
  for (const s of [0, 1]) {
    const T = (i: number) => (i + s * 12) * sector; // frames round the openings, and a step at the door
    for (const [i0, i1, lo, hi] of [[5, 7, base, base + 2.4], [1, 3, deck, deck + 2.25], [11, 12, base + 6.4, base + 7.8]] as const) { for (const i of [i0, i1]) { const r = outer(lo) + 0.02; k.box("concrete", ...at(T(i), r, lo), 0.22, hi - lo, 0.2, { ...show, yaw: Math.PI / 2 - T(i), tint: 0xc8ccd0 }); } const m = (T(i0) + T(i1)) / 2, w = 2 * outer(hi) * Math.sin(((i1 - i0) * sector) / 2) + 0.3; k.box("concrete", ...at(m, outer(hi) * Math.cos(((i1 - i0) * sector) / 2) + 0.05, hi), w, 0.24, 0.24, { ...show, yaw: Math.PI / 2 - m, tint: 0xc8ccd0 }); if (i0 === 11) k.box("concrete", ...at(m, outer(lo) - 0.1, lo - 0.1), w, 0.1, 0.5, { ...show, yaw: Math.PI / 2 - m, tint: 0xc8ccd0 }); }
    // the stair
    const a0 = T(6) + 0.1, n = Math.round(rise / 0.2), spin = wind * TAU; for (let i = 0; i < n; i++) { const p = a0 + (i / n) * spin, q = a0 + ((i + 1.04) / n) * spin, h = base + (rise * (i + 1)) / n; block(p, q, [0.68, inner + 0.03, h - 0.17], [0.68, inner + 0.03, h], paint("concrete", i % 2 ? 0xf4f0e8 : 0xdcd8d0)); }
    const e = a0 + spin; for (let i = 0; i < 4; i++) block(e + i * 0.24, e + (i + 1) * 0.24, [0.68, inner + 0.03, deck - 0.17], [0.68, inner + 0.03, deck], paint("concrete", 0xf0ece4)); rail(k, at(e + 0.94, 0.72, deck), at(e + 0.94, inner - 0.05, deck), "iron");
    for (const u of [0.12, 0.34, 0.56, 0.78]) { const a = a0 + u * spin, y = base + rise * u + 2.02, p = at(a, inner - 0.1, y); k.cyl("lampWarm", ...p, 0.08, 0.08, 0.14, 8, { solid: false }); k.cyl("enamel", p[0], p[1] + 0.14, p[2], 0.12, 0.05, 0.08, 8, { solid: false, tint: IRON }); k.lamp(at(a, 1.75, y - 0.25), 0xffecd4, 9, 6); }
    for (let i = 0; i < 26; i++) { const p = a0 + (i / 26) * spin, q = a0 + ((i + 1) / 26) * spin, y = (t: number) => base + rise * t + 0.95; pole(k, paint("enamel", 0x9a4a30), at(p, inner - 0.07, y(i / 26)), at(q, inner - 0.07, y((i + 1) / 26)), 0.025, false, 6); }
  }
  k.cyl("paint", 0, base - 0.4, 0, 0.7, 0.7, top - base + 0.4, 16, { tint: 0xe8e0d0 }); k.cyl("concrete", 0, base - 0.5, 0, inner + 0.02, inner + 0.02, 0.51, N, { tint: 0xd8d4cc }); k.cyl("concrete", 0, base - 0.9, 0, 5.3, 5.1, 0.915, N, { tint: 0xd8d4cc });
  // the gallery
  for (let i = 0; i < N; i++) { const a = i * sector, b = a + sector, west = i === 12 || i === 11, east = i < 2 || i > 21; block(a, b, [inner + 0.02, gallery, deck - 0.22], [inner + 0.02, gallery, deck], paint("concrete", 0xe8e8e4)); block(a, b, [3.4, gallery + 0.08, deck - 0.36], [3.4, gallery + 0.12, deck - 0.2], paint("concrete", 0xd8dcdc), false); block(a + 0.08, a + 0.17, [outer(deck - 1.2) - 0.05, outer(deck - 1.2) + 0.1, deck - 1.3], [3.3, gallery - 0.3, deck - 0.3], paint("paint", WHITE), false); if (!west && !east) rail(k, at(a, gallery - 0.08, deck), at(b, gallery - 0.08, deck), "iron", 0x7a2a24); }
  // the lamp's floor, and the lamp
  for (let i = 0; i < N; i++) { const a = i * sector, b = a + sector; block(a, b, [0.5, 4.1, top], [0.5, 4.1, top + 0.18], paint("concrete", 0xe8e8e4)); block(a, b, [3.3, 4.16, top - 0.16], [3.3, 4.2, top + 0.02], paint("paint", RED), false); }
  const F = top + 0.18; k.cyl("paint", 0, F, 0, 1.9, 1.9, 0.7, 16, { tint: WHITE }); k.cyl("lampWarm", 0, F + 1.0, 0, 0.3, 0.3, 1.1, 12, { solid: false }); for (let j = 0; j < 9; j++) { const r = 0.78 - Math.abs(j - 4) * 0.07; k.cyl("glass", 0, F + 0.78 + j * 0.18, 0, r, r - 0.05, 0.1, 16, { solid: false, tint: 0xffe8b0 }); } k.cyl("zinc", 0, F + 0.7, 0, 0.6, 0.5, 0.1, 16, { solid: false, tint: 0xe0b860 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, b = ((i + 0.5) / 12) * TAU, c = ((i + 1) / 12) * TAU; pole(k, paint("enamel", RED), at(a, 1.8, F + 0.7), at(a, 1.8, F + 2.6), 0.04, true, 6); pole(k, paint("enamel", RED), at(a, 1.8, F + 1.65), at(c, 1.8, F + 1.65), 0.025); if (i % 2) k.box("zinc", ...at(b, 1.8, F + 0.72), 0.86, 0.04, 0.04, { ...show, yaw: Math.PI / 2 - b, tint: 0xe0b860 }); }
  unseen(k, () => k.cyl("enamel", 0, F + 0.7, 0, 1.0, 1.0, 1.9, 10)); k.cyl("enamel", 0, F + 2.6, 0, 2.15, 2.15, 0.14, 20, { tint: RED }); k.dome("enamel", 0, F + 2.74, 0, 2, 0.55, RED); ball(k, "zinc", [0, F + 4.0, 0], 0.24, 0xe0b860); pole(k, paint("zinc", 0xb8bcc0), [0, F + 4.1, 0], [0, F + 5.8, 0], 0.03); k.box("zinc", 0, F + 5.1, 0, 0.9, 0.05, 0.05, { ...show, yaw: 0.6 }); k.box("zinc", 0.3, F + 5.0, -0.2, 0.3, 0.26, 0.03, { ...show, yaw: 0.6, tint: 0xe0b860 });
  k.lamp([0, F + 2, 0], 0xffd890, 30, 14);
}

/**
 * What you see of the outside: the wall is 24 flat panels, so this goes round it as a true curve, a centimetre out, and only drawn.
 * The paint has had fifty winters: salt and splashed mud at the foot, rust run down from the gallery's bolts, and the weather side worse than the lee.
 */
function coat(k: Kit, outer: (y: number) => number, holes: (i: number) => [number, number][], colour: (y: number) => number) {
  const { base, rise, gallery, lamp } = TOWER, deck = base + rise, top = deck + lamp, FINE = 4, M = N * FINE, ring = (i: number, r: number, y: number): V3 => { const a = (-i / M) * TAU; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
  const bands = [base - 0.5, base + 2.9, base + 5.3, base + 8.3, base + 10.4, top], open = [...new Set(Array.from({ length: N }, (_, i) => holes(i)).flat(2))];
  for (let b = 0; b + 1 < bands.length; b++) {
    const lo = bands[b]!, hi = bands[b + 1]!, steps = Math.round((hi - lo) / 0.32), ys = [...new Set([...Array.from({ length: steps + 1 }, (_, j) => lo + ((hi - lo) * j) / steps), ...open.filter((y) => y > lo && y < hi)])].sort((p, q) => p - q).filter((y, j, all) => !j || open.includes(y) || y === hi || (y - all[j - 1]! > 0.12)), paintwork = rgb(colour((lo + hi) / 2));
    const worn = (i: number, j: number): V3 => {
      const a = ((i % M) / M) * TAU, y = ys[j]!, u = Math.cos(a) * 3, v = Math.sin(a) * 3, side = 0.6 + 0.4 * Math.cos(a - 0.9), blotch = smooth(0.3, 0.8, noise(u * 0.8 + 40, v * 0.8 + y * 0.45 + 40)), fine = hash(i % M, 5), under = (lid: number, reach: number) => (y < lid ? smooth(lid - reach * (0.35 + hash(i % M, 9)), lid, y) : 0);
      const run = clamp(under(deck - 0.2, 5.5) + under(top, 2.2) * 0.7) * smooth(0.42, 0.95, fine) * (0.7 + 0.3 * side), soot = clamp(under(deck - 0.2, 4)) * 0.3, foot = (1 - smooth(base - 0.1, base + 1 + blotch * 1.3 + hash(i % M, 2) * 0.5, y)) * 0.72, bare = smooth(0.66, 0.8, noise(u * 2.1 + 80, v * 2.1 + y * 1.7 + 80)) * side * 0.6, dull = 1 - 0.34 * blotch * side - 0.1 * hash(i % M, j + b * 31);
      return paintwork.map((c, n) => { let q = c * dull; for (const [w, to] of [[bare, [0.44, 0.42, 0.38]], [foot, [0.25, 0.22, 0.16]], [soot, [0.2, 0.19, 0.17]], [run * 0.85, [0.27, 0.1, 0.035]]] as const) q += (to[n]! - q) * w; return q; }) as V3;
    };
    skin(k, "paint", Array.from({ length: M }, (_, i) => ys.map((y) => ring(i, outer(y) + 0.012, y))), { closed: true, solid: false, soup: false, crease: 0.2, tint: worn, skip: (i, j) => { const y = (ys[j]! + ys[j + 1]!) / 2, sector = Math.floor(((M - 1 - i) % M) / FINE); return holes(sector).some(([p, q]) => y > p && y < q); } });
  }
  // rust from under both ledges, splashed mud, and paint that has let go
  const wall: Drum = { k, x: 0, z: 0, r: (y) => outer(y) + 0.012 }, clear = (y: number) => (a: number) => holes(Math.floor((((a % TAU) + TAU) % TAU) / sector)).some(([p, q]) => y > p - 0.3 && y < q + 0.1);
  roundStrip(wall, "runoff", deck - 2.7, 2.35, { tint: 0x5a3420, strength: 0.75 }); roundStrip(wall, "runoff", top - 1.4, 1.24, { tint: 0x6a4028, strength: 0.6, skip: clear(top - 1) }); roundStrip(wall, "grime", base - 0.06, 1.1, { tint: 0x4a4030, strength: 0.85, skip: clear(base + 0.5) });
  const free = (a: number, y: number, w: number, h: number) => [-1, 0, 1].every((e) => { const i = Math.floor((((a + (e * w) / 2 / outer(y)) % TAU + TAU) % TAU) / sector); return holes(i).every(([p, q]) => y + h / 2 < p - 0.15 || y - h / 2 > q + 0.15); });
  for (let i = 0; i < 26; i++) { const a = hash(i, 71) * TAU, y = mix(base + 0.9, deck - 0.9, hash(i, 72)), wide = 0.35 + hash(i, 73) * 0.75; if (free(a, y, wide, wide)) roundMark(wall, (["flakeA", "flakeB", "flakeC"] as const)[i % 3]!, a, y, { wide, out: 0.011 }); }
  for (let i = 0; i < 24; i++) { const a = ((i + hash(i, 81) * 0.7) / 24) * TAU, high = 1.8 + hash(i, 82) * 3.4, y = deck - 0.38 - high / 2; if (free(a, y, 0.3, high)) roundMark(wall, (["streakA", "streakB", "streakC"] as const)[i % 3]!, a, y, { wide: 0.5 + hash(i, 83) * 0.7, high, tint: 0x7a3410, strength: 0.75 + hash(i, 84) * 0.25, out: 0.014 }); }
  for (const s of [0, 1]) for (const u of [-0.34, 0.3]) roundMark(wall, "streakB", (11.5 + s * 12) * sector + u / 4, base + 5.75, { wide: 0.2, high: 1.1, tint: 0x4a3a2c, strength: 0.8, out: 0.014 });
  // the two rims, round as well
  for (const [r, y0, y1, w, s, tint] of [[gallery + 0.135, deck - 0.372, deck - 0.188, 0.3, "concrete", 0xd8dcdc], [4.215, top - 0.172, top + 0.032, 0.14, "paint", RED]] as const) skin(k, s, Array.from({ length: M }, (_, i) => [ring(i, r - w, y0), ring(i, r, y0), ring(i, r, y1), ring(i, r - w, y1)]), { closed: true, solid: false, soup: false, crease: 0.6, tint });
}
