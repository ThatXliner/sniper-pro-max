/** The hollow the dish sits in, and the jungle round it. Both ends are the same, seen in a mirror across z = 0. */
import { ground, mix, noise, smooth, type Patch, type Way } from "../../parts/ground";
import type { V2 } from "../../parts/forms";

export const HALF: V2 = [95, 140];
/** The dish is a piece of a ball: how wide it is, how big the ball, and how high its edge stands. */
export const DISH = 62, BALL = 128, EDGE = 2, WALK: V2 = [61.4, 64.4];
export const dishY = (r: number) => EDGE - 16 + BALL - Math.sqrt(BALL * BALL - r * r);
/** Where the three towers stand: one in the middle of a long side, one near each end. The turn is how far each is swung round from the first. */
export const TOWERS = [{ x: 80, z: 0, yaw: 0 }, { x: -40, z: 69.3, yaw: (-Math.PI * 2) / 3 }] as const;
export const TERRACE = 3.6;

const lie = (x: number, z: number, s: number, o = 0) => noise(x / s + 30 + o, Math.abs(z) / s + o) - 0.5;
function height(x: number, z: number) {
  const r = Math.hypot(x, z); if (r < 66) { const under = dishY(Math.min(r, DISH)) - mix(4.2, 2.9, smooth(20, 58, r)) + lie(x, z, 7) * 0.7 * smooth(60, 50, r); return mix(under, 0, smooth(60, 66, r)); }
  const out = smooth(74, 104, r), hills = 3.2 + lie(x, z, 26) * 11 + lie(x, z, 9, 7) * 2.6, side = smooth(76, 92, Math.abs(x)) * smooth(70, 30, Math.abs(z)) * 2;
  return out * Math.max(-1.2, hills) + side;
}
/** Up from the ring road to the terrace, and round behind the buildings; then the two trails through the trees. */
const loop = Array.from({ length: 33 }, (_, i): V2 => { const a = (i / 32) * Math.PI * 2; return [Math.sin(a) * 69.5, Math.cos(a) * 69.5]; });
const ways: Way[] = [{ pts: loop, w: 4.6, s: "gravel", shoulder: 2, tint: 0xd0d4d0 }];
for (const s of [1, -1]) ways.push(
  { pts: [[16, 70 * s], [21, 80 * s], [24, 92 * s], [24, 106 * s], [22, 124 * s], [4, 129 * s], [-22, 128 * s]], w: 5, s: "tarmac", shoulder: 3.5 },
  { pts: [[24, 106 * s], [48, 108 * s], [68, 96 * s], [82, 74 * s], [88, 48 * s], [89, 22 * s], [88.5, 0]], w: 2.6, s: "soil", track: true, shoulder: 2.4 },
  { pts: [[-22, 128 * s], [-50, 124 * s], [-74, 104 * s], [-86, 78 * s], [-84, 50 * s], [-80, 24 * s], [-79, 0]], w: 2.6, s: "soil", track: true, shoulder: 2.4 });
const pads = [1, -1].flatMap((s) => [
  { x: -2, z: 103 * s, w: 38, d: 30, y: TERRACE, fade: 6 }, { x: 46, z: 119 * s, w: 24, d: 16, y: TERRACE, fade: 6 }, { x: -46, z: 100 * s, w: 16, d: 14, y: TERRACE - 0.6, fade: 6 }, { x: TOWERS[1].x - 3, z: (TOWERS[1].z + 5.2) * s, w: 15, d: 15, y: 0, fade: 5 },
]).concat([{ x: 82, z: 0, w: 16, d: 14, y: 0, fade: 5 }]);
const patches: Patch[] = [
  { s: "jungle", tint: 0xc8d8a8, where: (x, z) => (Math.hypot(x, z) < 60 || Math.abs(x) > 100 || Math.abs(z) > 145 ? 0 : smooth(0.5, 0.68, noise(x / 10, Math.abs(z) / 10) * 0.7 + noise(x / 2.6, z / 2.6) * 0.3) * 0.75) },
  { s: "soil", tint: 0xc8b8a0, where: (x, z) => smooth(66, 60, Math.hypot(x, z)) * smooth(0.35, 0.65, noise(x / 6 + 9, z / 6)) },
  { s: "meadow", tint: 0xc8dca0, where: (x, z) => (Math.abs(z) > 84 && x > -26 && x < 62 ? smooth(0.32, 0.5, noise(x / 7 + 5, z / 7)) : 0) },
];
export const land = ground({ x: [-HALF[0], HALF[0]], z: [-HALF[1], HALF[1]], step: 2, height, s: "grass", tint: 0xc8e0a8, ways, pads, patches, steep: "mossRock", rim: { h: 26, w: 40 }, beyond: 150 });
