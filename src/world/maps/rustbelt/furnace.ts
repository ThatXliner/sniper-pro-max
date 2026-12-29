/** The tall things of the mill: the furnace, the stoves that blow it, the pipe that takes its gas away, and the drum the gas ends up in. */
import type { Kit } from "../../kit";
import { shade } from "../../steelwork";
import { beam, IRON, mix, paint, pole, solid, type V2, type V3 } from "../../parts/forms";
import { hash } from "../../parts/mesh";
import { aglow, instead, luck, seen, turned } from "../../parts/hand";
import { bow, roundMark, roundRail, runs, within, type Drum } from "../../parts/round";
import { unseen } from "../../shapes";
import { block, FOOT, stamp, stand, TOP } from "./copies";
import { base, cabinet, facing, girder, handwheel, mound, post, pot, ringPipe, sheet, spin, taphole, tuyere } from "./made";
import { write } from "../../parts/odds";
import { noise, rgb } from "../../parts/mesh";
import { catwalk, landing, rail, ramp, stairs, takeoff } from "../../parts/ways";

export const RING = 12, CROWN = 20, RUNWAY = 6, HOLDER = 10.6, STOVES = 20, DRUM = 36, CATCHER = -20, WALK = 7;
const RUST = paint("rust", 0xe8c4b0), SOOT = paint("shipPaint", 0x5c4a44), STEEL = 0x5f6b70, TAU = Math.PI * 2;

/** A deck round something round. `open` lists angles, from and to, with no rail; `gone` ones with no floor either. 0 looks along +x and turns toward +z. */
export function ringDeck(k: Kit, x: number, y: number, z: number, r0: number, r1: number, o: { n?: number; open?: V2[]; gone?: V2[]; tint?: number } = {}) {
  const n = o.n ?? 20, hit = (l: V2[] | undefined, a: number) => l?.some(([p, q]) => [a - TAU, a, a + TAU].some((b) => b > p && b < q)) ?? false;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, m = (a + b) / 2; if (hit(o.gone, m)) continue;
    const P = (t: number, r: number, h: number): V3 => [x + Math.cos(t) * r, y + h, z + Math.sin(t) * r], block = (p0: number, p1: number, h0: number, h1: number, tint: number, surf: "tread" | "enamel") => {
      const lo = [P(a, p0, h0), P(a, p1, h0), P(b, p1, h0), P(b, p0, h0)], hi = [P(a, p0, h1), P(a, p1, h1), P(b, p1, h1), P(b, p0, h1)];
      solid(k, paint(surf, tint), [lo, hi, ...lo.map((_, j) => [lo[j]!, lo[(j + 1) % 4]!, hi[(j + 1) % 4]!, hi[j]!])], surf === "tread");
    };
    unseen(k, () => { block(r0, r1, -0.1, 0, 0xffffff, "tread"); block(r1 - 0.12, r1 + 0.02, -0.34, -0.1, o.tint ?? IRON, "enamel"); if (!hit(o.open, m)) rail(k, P(a, r1 - 0.06, 0), P(b, r1 - 0.06, 0), "iron", o.tint); });
    if (i % 2 === 0) beam(k, paint("enamel", o.tint ?? IRON), P(a, r0 + 0.1, -1.5), P(a, r1 - 0.1, -0.2), 0.1, 0.14);
  }
  // the plates, the edge and the rail, all bent true
  const side = TAU / n, mid = (i: number) => (i + 0.5) * side, edge = within(r1 + 0.02, n), rim: Drum = { k, x, z, r: () => edge }, floor = (i: number) => !hit(o.gone, mid(i)), rusty = (a: number, h: number) => shade(o.tint ?? IRON, 0.72 + 0.28 * hash(Math.round(a * 40), h));
  for (const a of runs(n, floor)) { bow(k, paint("tread", 0xffffff), [x, y, z], [r0, r1], [-0.1, 0], a, { side }); bow(k, paint("enamel", o.tint ?? IRON), [x, y, z], [r1 - 0.12, r1 + 0.02], [-0.34, -0.1], a, { side, tint: rusty }); }
  for (const [a, b] of runs(n, (i) => floor(i) && !hit(o.open, mid(i)))) roundRail(k, x, y, z, within(r1 - 0.06, n), a, b, o.tint ?? IRON);
  // plates under it, bolted edge to edge, and the rust that comes out of the joints
  seen(k, (k) => { for (let i = 0; i < n; i++) { if (!floor(i)) continue; const t = i * side, q = (r0 + r1) / 2; block(k, "enamel", x + Math.cos(t + side / 2) * q, y - 0.125, z + Math.sin(t + side / 2) * q, r1 - r0 - 0.3, 0.025, 0.1, shade(IRON, 0.8), TOP, -(t + side / 2)); for (const e of [0.12, 0.88]) block(k, "rust", x + Math.cos(t + side * e) * edge, y - 0.24, z + Math.sin(t + side * e) * edge, 0.03, 0.05, 0.05, 0xb08068, 2, -(t + side * e)); } });
  for (let i = 0; i < n * 2; i++) if (floor(i >> 1) && hash(i, r1) > 0.3) roundMark(rim, i % 3 ? "streakB" : "blotch", (i + 0.2 + hash(i, 3) * 0.6) * side * 0.5, y - 0.22, { wide: 0.2 + hash(i, 7) * 0.4, high: 0.23, tint: 0x7a3a1c, strength: 0.7 });
}
const band = (k: Kit, x: number, y: number, z: number, r: number, h = 0.16, tint = 0x4a4240) => k.cyl("enamel", x, y, z, r, r, h, 28, { solid: false, tint });

/** The one you see from everywhere. It stands in the open bay of the casting hall, with a ring at each level. */
export function furnace(k: Kit) {
  const S = 28, stack: [number, number][] = [[0, 4.6], [4.6, 4.6], [7.6, 5.3], [9.4, 5.3], [CROWN, 3.3]];
  stack.slice(1).forEach(([y, r], i) => { const [y0, r0] = stack[i]!; k.cyl(i ? RUST.surf : "oldBrick", 0, y0, 0, r0, r, y - y0, S, { tint: i ? RUST.tint : 0xc8a898, bevel: 0 }); });
  for (const y of [0.4, 1.8, 3.2]) band(k, 0, y, 0, 4.66, 0.18); for (let y = 10.2; y < CROWN; y += 1.7) {
    const r = mix(5.3, 3.3, (y - 9.4) / (CROWN - 9.4)) + 0.05;
    if (Math.abs(y - (RING - 0.1)) < 0.001) instead(k, () => band(k, 0, y, 0, r, 0.12, 0x6a4a3c), (g) => band(g, 0, y - 0.018, 0, r, 0.138, 0x6a4a3c));
    else band(k, 0, y, 0, r, 0.12, 0x6a4a3c);
  }
  // the pipe that brings the blast, and the pipes that let it in
  instead(k, () => { for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, b = ((i + 1) / 24) * TAU; pole(k, paint("rust", 0xd8b0a0), [Math.cos(a) * 6.3, 4.5, Math.sin(a) * 6.3], [Math.cos(b) * 6.3, 4.5, Math.sin(b) * 6.3], 0.42, false, 10); if (i % 2) { pole(k, SOOT, [Math.cos(a) * 6.2, 4.2, Math.sin(a) * 6.2], [Math.cos(a) * 5.3, 2.9, Math.sin(a) * 5.3], 0.16, false, 8); pole(k, SOOT, [Math.cos(a) * 5.4, 2.95, Math.sin(a) * 5.4], [Math.cos(a) * 4.5, 2.6, Math.sin(a) * 4.5], 0.2, false, 8); k.cyl("lampAmber", Math.cos(a) * 5.5, 2.92, Math.sin(a) * 5.5, 0.09, 0.09, 0.06, 8, { solid: false }); } } }, (g) => { ringPipe(g, 0, 4.5, 0, 6.3, 0.41, 12, 0xd8b0a0); for (let i = 1; i < 24; i += 2) tuyere(g, (i / 24) * TAU); });
  // tapholes, still running
  for (const s of [-1, 1]) { k.box("blocks", 0, 0, s * 4.7, 2.2, 1.9, 0.9, { tint: 0x8a7468, bevel: 0.04 }); instead(k, () => aglow(k, () => k.box("lampAmber", 0, 0.35, s * 5.17, 0.42, 0.5, 0.06, { solid: false, bevel: 0 })), (g) => taphole(g, s, 5.15)); }
  // four legs carry the rings, so nobody has to believe in the furnace holding them up
  for (const a of [0.785, 2.356, 3.927, 5.498]) { const at = (r: number, y: number): V3 => [Math.cos(a) * r, y, Math.sin(a) * r]; instead(k, () => { beam(k, paint("enamel", STEEL), at(8, 0), at(7.2, RING - 0.1), 0.44, 0.44, true); beam(k, paint("enamel", STEEL), at(7.2, RING), at(6.2, CROWN - 0.1), 0.3, 0.3, true); }, (g) => { const out: V3 = [Math.cos(a), 0, Math.sin(a)]; girder(g, at(7.97, 0.45), at(7.2, RING - 0.1), out, 0.43, 0.43); girder(g, at(7.2, RING), at(6.2, CROWN - 0.1), out, 0.29, 0.29); base(g, at(7.97, 0.45), -a, 0.8, 0.8); }); k.box("concrete", ...at(8, -0.05), 1.3, 0.5, 1.3, { yaw: -a, tint: 0xb8b0a8 }); }
  ringDeck(k, 0, RUNWAY, 0, 5, 7.9, { open: [[-0.3, 0.3], [2.84, 3.44], [3.5, 4.0]] });
  ringDeck(k, 0, RING, 0, 4.5, 7.5, { open: [[0.3, 0.72], [-0.72, -0.3], [0.94, 1.85], [-1.85, -0.94], [2.2, 2.85]] });
  ringDeck(k, 0, CROWN, 0, 3.1, 6.4, { open: [[0.35, 0.9], [-0.9, -0.35], [2.7, 3.6]] });
  for (const s of [-1, 1]) { landing(k, Math.min(s * 7.4, s * 11.1), Math.max(s * 7.4, s * 11.1), RUNWAY, -1.1, 1.1, { rails: ["z0", "z1"], draw: { min: [0, -0.018, 0], max: [0, -0.018, 0] } }); takeoff(k, [-0.9, s * 7.36], [0.9, s * 7.36], RING); }
  for (const s of [-1, 1]) ramp(k, [4.1, RING, s * 5.9], [4.1, 11.08, s * 9.6], 1.3, { rails: "wood" }); // and a gangplank to the hall roof
  // ring to ring, on the west
  landing(k, -10.6, -6.2, RUNWAY, -6.1, -4.2, { rails: ["z0"] }); stairs(k, -9.5, RUNWAY, -4.25, "z+", 1.4, RING - RUNWAY, { kind: "iron", rails: [1, -1] }); landing(k, -10.3, -5.4, RING, 4.2, 6.1, { rails: ["x0", "z1"] });
  // something to hide behind on every ring
  for (const [r, a, y] of [[6.7, 2.05, RING], [6.7, 4.23, RING], [5.7, 1.65, CROWN], [5.7, 4.63, CROWN], [7, 1.2, RUNWAY], [7, 5.1, RUNWAY]] as const) instead(k, () => { k.box("shipPaint", Math.cos(a) * r, y, Math.sin(a) * r, 0.8, 1.15, 1.5, { yaw: -a, tint: 0x4f6a6a, bevel: 0.04 }); k.box("enamel", Math.cos(a) * r, y + 1.15, Math.sin(a) * r, 0.5, 0.08, 1.1, { yaw: -a, tint: IRON, solid: false }); }, (g) => cabinet(g, [Math.cos(a) * r, y, Math.sin(a) * r], { w: 0.8, h: 1.17, d: 1.5, yaw: -a, tint: r === 5.7 ? 0x8a5a44 : 0x4f6a6a, kind: r === 5.7 ? "chest" : "doors" }));
  // the bell, the four uptakes and the gas main
  k.cyl("rust", 0, CROWN, 0, 3.3, 2.0, 1.2, S, { tint: 0xd8b0a0 }); k.cyl("shipPaint", 0, CROWN + 1.2, 0, 1.9, 1.1, 2.4, 20, { tint: 0x6a5850 }); k.cyl("rust", 0, CROWN + 3.6, 0, 1.3, 1.3, 1, 20, { tint: 0xc09888 });
  for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) { pole(k, RUST, [a * 2.1, CROWN - 0.1, b * 2.1], [a * 1.5, 26.2, b * 1.5], 0.42, true, 12); pole(k, RUST, [a * 1.5, 26.1, b * 1.5], [0, 27.1, 0], 0.42, true, 12); pole(k, SOOT, [a * 1.5, 26, b * 1.5], [a * 1.5, 30.5, b * 1.5], 0.2, false, 8); aglow(k, () => k.cyl("lampAmber", a * 1.5, 30.45, b * 1.5, 0.17, 0.09, 0.26, 8, { solid: false })); }
  pole(k, RUST, [0, 26, 0], [0, 28.2, 0], 0.9, true, 16); pole(k, RUST, [0.6, 27.3, 0], DOWN[0], 0.95, true, 18); pole(k, RUST, DOWN[0], DOWN[1], 0.95, true, 18); for (let i = 1; i < 7; i++) { const t = i / 7, p = [0, 1, 2].map((q) => mix(DOWN[0][q]!, DOWN[1][q]!, t)) as V3, e = [0, 1, 2].map((q) => mix(DOWN[0][q]!, DOWN[1][q]!, t + 0.008)) as V3; pole(k, SOOT, p, e, 1.02, false, 18); }
  k.lamp([0, 3.4, 9.2], 0xff9a48, 60, 14); k.lamp([0, 3.4, -9.2], 0xff9a48, 60, 14); k.lamp([0, CROWN + 6, 4], 0xffa050, 20, 9); k.lamp([0, CROWN + 6, -4], 0xffa050, 20, 9);
}
/** Where the big pipe comes down. Run it. */
export const DOWN: [V3, V3] = [[-1.6, 27.2, 0], [CATCHER + 0.8, 14, 0]];

/** The fat bottle the big pipe comes down into, with the pipe bridge going round it. */
export function catcher(k: Kit) {
  const x = CATCHER; for (const a of [0.785, 2.356, 3.927, 5.498]) post(k, x + Math.cos(a) * 2.3, 0, Math.sin(a) * 2.3, 0.36, 4.4, 0.36, { tint: STEEL, plate: 0 });
  k.cyl("shipPaint", x, 1.9, 0, 0.5, 2.6, 2.4, 24, { tint: 0x7a6258 }); k.cyl("rust", x, 4.3, 0, 2.6, 2.6, 7.6, 24, { tint: 0xe0bca8 }); k.cyl("rust", x, 11.9, 0, 2.6, 1.5, 1.5, 24, { tint: 0xd0a898 }); for (const y of [4.5, 8.6, 11.6]) band(k, x, y, 0, 2.66, 0.2);
  ringDeck(k, x, WALK, 0, 2.5, 4.3, { n: 16, open: [[1.2, 1.94], [4.34, 5.08], [-0.42, 0.42]] });
  // the dust it drops, and the valve that drops it
  mound(k, "rubble", x, 0, 1.5, 0.95, 0x8a7a74, () => k.box("rubble", x, 0, 0, 1.7, 0.7, 1.7, { tint: 0x8a7a74, bevel: 0.25, yaw: 0.4 })); seen(k, (g) => {
    spin(g, "paint", turned([x, 1.28, 0]).put, [[0.16, 0], [0.24, 0.02], [0.24, 0.3], [0.42, 0.32], [0.42, 0.4], [0.2, 0.41], [0.2, 0.52], [0.62, 0.62], [0.62, 0.72], [0.5, 0.73]], 18, { sharp: true, tint: (_a, j) => rgb(j === 2 || j === 7 ? 0x3a3634 : 0x5c5048) }); handwheel(g, [x + 0.24, 1.43, 0], [1, 0, 0], 0.2, 0xa83a2c); });
}

/** Three brick-lined bottles in a row, and a walk along the back of them. */
export function stoves(k: Kit) {
  const x = STOVES; for (const z of [-8, 0, 8]) {
    k.cyl("concrete", x, -0.05, z, 2.95, 2.95, 0.35, 24, { tint: 0xb8b0a8 }); instead(k, () => { k.cyl("shipPaint", x, 0.3, z, 2.6, 2.6, 14.7, 24, { tint: z ? 0x9a5a48 : 0xa8684e }); for (const y of [0.4, 4, 7.6, 11.2, 14.8]) band(k, x, y, z, 2.67, 0.18, 0x5a3c34); }, (g) => stove(g, x, z)); k.dome("shipPaint", x, 15, z, 2.6, 0.9, z ? 0x8a5040 : 0x985a46);
    k.cyl("enamel", x, 17.2, z, 0.35, 0.35, 0.7, 12, { tint: IRON }); instead(k, () => k.box("enamel", x - 2.75, 1.0, z, 0.5, 1.6, 1.1, { tint: 0x4f6a6a, bevel: 0.04 }), (g) => stamp(g, "burner", [x - 3, 1.0, z], 0, (g) => burner(g, 0, 0, 0))); pole(k, SOOT, [x - 2.5, 5.4, z], [x - 5, 5.4, z], 0.5, false, 14);
  }
  pole(k, paint("rust", 0xd0a898), [x - 5, 5.4, -10.4], [x - 5, 5.4, 10.4], 0.6, true, 16); for (const z of [-10, 10]) post(k, x - 5, 0, z, 0.26, 4.8, 0.5, { tint: STEEL, plate: 0 });
  landing(k, x + 2.4, x + 4.5, RING, -11.6, 11.6, { rails: ["x0", "z0", "z1"] }); for (const [a, b] of [[-11.6, -1.3], [1.3, 11.6]] as const) rail(k, [x + 4.44, RING, a], [x + 4.44, RING, b], "iron"); for (const z of [-8, 0, 8]) { beam(k, paint("enamel", IRON), [x + 2.6, RING - 1.8, z], [x + 4.3, RING - 0.2, z], 0.12, 0.16); } takeoff(k, [x + 4.42, -1.2], [x + 4.42, 1.2], RING);
  for (const s of [-1, 1]) catwalk(k, [[6.1, RING, s * 4], [x + 2.5, RING, s * 4]], 1.5); // between them to the furnace
}

/** The brickwork's steel coat: courses of plate, hoops round it, and what the rain has done under them. */
function stove(g: Kit, x: number, z: number) {
  const R = within(2.6, 24), line: V2[] = [], tone: number[] = [], c = rgb(z ? 0x9a5a48 : 0xa8684e), rust = rgb(0x6a3018), add = (r: number, y: number, t: number) => { line.push([r, y]); tone.push(t); }; add(R + 0.12, 0.3, -1); add(R + 0.12, 0.36, -1); add(R, 0.37, 0); const hoops = [0.42, 4, 7.6, 11.2, 14.8]; hoops.forEach((y, i) => { if (i) { add(R, y - 1.9, 0.05); add(R, y - 0.75, 0.25); add(R, y, 0.9); } add(R + 0.065, y + 0.002, -1); add(R + 0.065, y + 0.178, -1); if (i < 4) add(R, y + 0.18, 0.2); }); add(R - 0.1, 15.12, -1);
  spin(g, "shipPaint", turned([x, 0, z]).put, line, 32, { crease: 0.6, tint: (a, j) => { const t = tone[j]!; if (t < 0) return rgb(0x5a3c34); const i = Math.round(a * 32), w = t * Math.max(0, noise(i * 0.9 + x + z, j * 0.02) - 0.3) * 1.5, f = (i % 8 === 0 ? 0.62 : 1) * (0.9 + 0.2 * noise(i * 0.35, j * 0.6 + z)); return [0, 1, 2].map((q) => mix(c[q]! * f, rust[q]!, Math.min(0.85, w))) as V3; } });
  // a way in for the bricklayers, on the side you walk past, and its number
  for (const e of z ? [-Math.sign(z), 1] : [1, -1]) { const a = e > 0 ? 0.35 : -0.35, n: V3 = [Math.cos(a) * (z ? 1 : e), 0, Math.sin(a)], f = facing([x + n[0] * R, 1.55, z + n[2] * R], n); spin(g, "paint", f.put, [[0.5, -0.05], [0.5, 0.07], [0.42, 0.08], [0.4, 0.14], [0.12, 0.17], [0, 0.17]], 14, { tint: 0x5c4640 }); for (let i = 0; i < 8; i++) { const t = (i / 8) * TAU; block(g, "paint", ...f.put([Math.cos(t) * 0.45, 0.07, Math.sin(t) * 0.45]), 0.05, 0.05, 0.05, 0x3a3432, 2); } if (z) break; }
  const f = (a: number, y: number, s: string, high: number) => { const n: V3 = [Math.cos(a), 0, Math.sin(a)]; [...s].forEach((ch, i) => { const t = a - ((i - (s.length - 1) / 2) * high * 0.75) / R, m: V3 = [Math.cos(t), 0, Math.sin(t)]; write(g, ch, [x + m[0] * (R + 0.012), y, z + m[2] * (R + 0.012)], [m[2], 0, -m[0]], [0, 1, 0], high, 0xe0d0bc, { middle: true }); }); void n; }; const no = z < 0 ? "3" : z ? "1" : "2"; f(Math.PI - 0.72, 2.7, no, 0.8); f(0, 13.4, no, 0.8); if (!z) f(Math.PI + 0.72, 2.7, no, 0.8);
}
/** The burner on a stove: a hinged iron door with a wheel to screw it shut, and a spyhole. Its back is against the stove. */
function burner(g: Kit, x: number, y: number, z: number) {
  const b = (m: "paint" | "rust" | "lampAmber", X: number, Y: number, Z: number, w: number, h: number, d: number, tint: number) => block(g, m, x + X, y + Y, z + Z, w, h, d, tint); b("paint", 0.28, 0, 0, 0.44, 1.6, 1.08, 0x46585a); b("paint", 0.04, 0.06, 0, 0.06, 1.48, 0.98, 0x5a7474); for (const q of [-0.42, 0, 0.42]) b("paint", 0.01, 0.08, q, 0.04, 1.44, 0.05, 0x425456); for (const h of [0.24, 1.2]) { b("rust", 0.0, h, 0, 0.05, 0.09, 1.06, 0x9a8478); b("rust", 0.05, h - 0.05, 0.54, 0.1, 0.19, 0.08, 0x8a7468); }
  handwheel(g, [x + 0.0, y + 0.76, z], [-1, 0, 0], 0.2, 0xa83a2c); spin(g, "paint", facing([x + 0.02, y + 1.38, z - 0.2], [-1, 0, 0]).put, [[0.07, 0], [0.07, 0.05], [0.045, 0.05], [0.04, 0.02]], 10, { tint: 0x3a3634 }); spin(g, "lampAmber", facing([x + 0.02, y + 1.38, z - 0.2], [-1, 0, 0]).put, [[0.042, 0.03], [0, 0.03]], 8);
}

/** The gasholder: a drum of town gas in a cage of columns, up as far as it goes. */
export function gasholder(k: Kit) {
  const x = DRUM, R = 8.2, high = HOLDER, frame = paint("enamel", 0x6f8a86), N = 12; k.cyl("concrete", x, -0.05, 0, R + 0.35, R + 0.35, 0.6, 40, { tint: 0xb8b0a8 }); k.cyl("shipPaint", x, 0.5, 0, R, R, high - 0.9, 40, { tint: 0x7fa098 }); k.cyl("shipPaint", x, high - 0.4, 0, R, R - 0.5, 0.4, 40, { tint: 0x6c8c84 }); instead(k, () => k.cyl("zinc", x, high, 0, R - 0.5, 0.6, 0.55, 40, { tint: 0xd0dcd8 }), (g) => crown(g, x, high, R - 0.52));
  for (const y of [1.2, 3.6, 6, 8.4]) band(k, x, y, 0, R + 0.06, 0.2, 0x58746e); for (let i = 0; i < 20; i++) { const a = ((i + 0.5) / 20) * TAU; k.box("enamel", x + Math.cos(a) * (R + 0.03), 0.6, Math.sin(a) * (R + 0.03), 0.08, high - 1.1, 0.14, { yaw: -a, solid: false, tint: 0x5f7c76, bevel: 0 }); }
  const at = (i: number, y: number): V3 => { const a = ((i + 0.5) / N) * TAU; return [x + Math.cos(a) * (R + 0.95), y, Math.sin(a) * (R + 0.95)]; };
  for (let i = 0; i < N; i++) { const p = at(i, 0); post(k, p[0], 0, p[2], 0.3, 17, 0.3, { yaw: -((i + 0.5) / N) * TAU, tint: frame.tint, plate: 0 }); k.cyl("enamel", p[0], 17, p[2], 0.22, 0.04, 0.6, 8, { solid: false, tint: frame.tint }); for (const y of [13.6, 16.8]) beam(k, frame, at(i, y), at(i + 1, y), 0.16, 0.24); beam(k, frame, at(i, 13.6), at(i + 1, 16.6), 0.05); beam(k, frame, at(i, 16.6), at(i + 1, 13.6), 0.05); }
  // up top: a valve house in the middle and lagged pipes round it
  instead(k, () => { k.box("shipPaint", x, high + 0.3, 0, 2.6, 1.5, 2.6, { tint: 0x8a5a48, bevel: 0.05 }); k.box("zinc", x, high + 1.8, 0, 2.9, 0.12, 2.9, { tint: 0xc0c8c4 }); }, (g) => valves(g, x, high + 0.3)); for (const s of [-1, 1]) { instead(k, () => k.box("shipPaint", x - 3.9, high + 0.1, s * 3.4, 2, 1.0, 0.7, { yaw: s * 0.7, tint: 0x4f6a6a, bevel: 0.04 }), (g) => cabinet(g, [x - 3.9, high + 0.1, s * 3.4], { w: 2, h: 1.02, d: 0.7, yaw: s * 0.7, tint: 0x4f6a6a })); instead(k, () => k.box("shipPaint", x + 4, high + 0.1, s * 3.2, 1.8, 1.0, 0.7, { yaw: -s * 0.7, tint: 0x4f6a6a, bevel: 0.04 }), (g) => cabinet(g, [x + 4, high + 0.1, s * 3.2], { w: 1.8, h: 1.02, d: 0.7, yaw: -s * 0.7, tint: 0x6a6a5a, kind: "chest" })); pole(k, SOOT, [x, high + 0.8, s * 1.3], [x, high + 0.3, s * 6.6], 0.16, false, 8); }
}
/** The lid of the gasholder: plates lapped from the edge up to the valve house, no two of them painted on the same day. */
function crown(g: Kit, x: number, y: number, r: number) {
  const n = 20, rows = [[r, 0.02], [r * 0.72, 0.17], [r * 0.42, 0.33], [0.6, 0.55]] as const, at = (i: number, j: number): V3 => { const a = (i / n) * TAU, [q, h] = rows[j]!, R = q * Math.cos(Math.PI / 40) - 0.002; return [x + Math.cos(a) * R, y + h - 0.012, Math.sin(a) * R]; };
  for (let j = 0; j < 3; j++) for (let i = 0; i < n; i += j === 2 ? 2 : 1) { const e = j === 2 ? 2 : 1; const a = at(i, j), b = at(i + e, j), c = at(i + e, j + 1), d = at(i, j + 1), m = at(i + 1, j); sheet(g, "shipPaint", e === 2 ? [d, c, b, m, a] : [d, c, b, a], shade(0x8ca49c, 0.8 + 0.3 * hash(i, j + 3))); beam(g, paint("paint", 0x5f7c76), at(i, j), at(i, j + 1), 0.07, 0.03); }
}
/** The valve house: ribs, a door with a bar across, shutters for air, and a roof that keeps the rain off. */
function valves(g: Kit, x: number, y: number) {
  const b = (X: number, Y: number, Z: number, w: number, h: number, d: number, tint: number) => block(g, "paint", x + X, y + Y, Z, w, h, d, tint, FOOT), c = 0x8a5a48; b(0, 0, 0, 2.52, 1.48, 2.52, c); b(0, 1.48, 0, 2.86, 0.08, 2.86, 0x6a4a40); b(0, 1.56, 0, 2.3, 0.05, 2.3, 0x7a5a50); for (const e of [-1, 1]) for (const f of [-1, 1]) b(e * 1.24, 0, f * 1.24, 0.12, 1.48, 0.12, 0x5a3e36);
  for (const e of [-1, 1]) { b(e * 1.27, 0.06, 0, 0.03, 1.32, 0.86, 0x4a3632); b(e * 1.29, 0.09, 0, 0.03, 1.26, 0.78, 0xa06a54); b(e * 1.32, 0.66, 0, 0.04, 0.09, 0.98, 0x3a3634); b(e * 1.33, 0.6, 0.3, 0.05, 0.22, 0.05, 0x3a3634); for (const f of [-0.84, 0.84]) b(e * 1.27, 0.75, f, 0.02, 0.5, 0.42, 0x2a2624); for (let i = 0; i < 4; i++) for (const f of [-0.84, 0.84]) b(e * 1.29, 0.78 + i * 0.12, f, 0.04, 0.05, 0.44, 0x8a6052); for (const q of [-0.6, 0, 0.6]) b(q, 0.05, e * 1.265, 0.07, 1.4, 0.04, 0x6a463c); write(g, "GAS", [x, y + 1.0, e * 1.292], [e, 0, 0], [0, 1, 0], 0.32, 0xe8d8b8, { middle: true, thick: 0.05 }); }
}
/** A pot for liquid iron, big enough to hide two people. `full` lights it. */
export function ladle(k: Kit, x: number, y: number, z: number, o: { full?: boolean; yaw?: number; stand?: boolean } = {}) {
  const c = Math.cos(o.yaw ?? 0), s = Math.sin(o.yaw ?? 0), Y = y + (o.stand === false ? 0 : 0.45); instead(k, () => { if (o.stand !== false) for (const e of [-1, 1]) k.box("enamel", x + c * e * 1.0, y, z - s * e * 1.0, 0.4, 1.4, 1.9, { yaw: o.yaw, tint: shade(STEEL, 0.8), bevel: 0.03 });
  k.cyl("rust", x, Y, z, 1.05, 1.4, 2, 20, { tint: 0xc8a090 }); for (const h of [0.5, 1.3]) band(k, x, Y + h, z, 1.26 + h * 0.1, 0.14, 0x4a3a34); k.cyl("shipPaint", x, Y + 2, z, 1.5, 1.5, 0.12, 20, { tint: 0x5a4a44 }); if (o.full) { aglow(k, () => k.cyl("lampAmber", x, Y + 2.1, z, 1.2, 1.2, 0.03, 20, { solid: false })); k.lamp([x, Y + 3.6, z], 0xff9a48, 26, 9); } else k.cyl("rubble", x, Y + 2.1, z, 1.2, 0.5, 0.14, 16, { tint: 0x6a5a54 });
  for (const e of [-1, 1]) pole(k, SOOT, [x + c * e * 1.2, Y + 1.15, z - s * e * 1.2], [x + c * e * 1.75, Y + 1.15, z - s * e * 1.75], 0.16, false, 10);
  }, () => pot(k, [x, Y, z], o.yaw ?? 0, o));
}
/** The long pot on wheels that takes iron down the line. Its back is a run 3 m up. */
export function torpedo(k: Kit, x: number, z: number, o: { hot?: boolean } = {}) {
  const y = 2.05; stand(k, "torpedo", [x, y, z], () => { k.cyl("rust", x, y, z - 2.4, 1.25, 1.25, 4.8, 22, { pitch: Math.PI / 2, tint: 0xb88a78, caps: false }); for (const e of [-1, 1] as const) { const a = (r: number) => r; k.cyl("rust", x, y, z + e * 2.4, 1.25, 0.55, 2.4, 22, { pitch: e * Math.PI / 2, tint: 0xa87c6c }); k.box("enamel", x, 0.75, z + e * 5.1, 1.5, a(1.9), 0.7, { tint: IRON, bevel: 0.04 }); k.box("enamel", x, 0.62, z + e * 5, 2.2, 0.42, 3.2, { tint: 0x3a3634, bevel: 0.04 }); for (const w of [-1, 0, 1]) for (const q of [-0.72, 0.72]) k.cyl("enamel", x + q - 0.06, 0.5, z + e * 5 + w, 0.42, 0.42, 0.12, 14, { roll: -Math.PI / 2, solid: false, tint: 0x54504c }); }
  for (const e of [-1.9, 0, 1.9]) k.cyl("enamel", x, y, z + e - 0.08, 1.31, 1.31, 0.16, 22, { pitch: Math.PI / 2, solid: false, tint: 0x5a4238 }); k.cyl("shipPaint", x, y + 1.1, z, 0.75, 0.6, 0.4, 16, { tint: 0x4a3c38 }); if (o.hot) { aglow(k, () => k.cyl("lampAmber", x, y + 1.5, z, 0.46, 0.46, 0.03, 14, { solid: false })); k.lamp([x, y + 2.8, z], 0xff9a48, 22, 8); }
  }, (g) => bottle(g, x, y, z, !!o.hot), (g) => { const l = luck([x, y, z]), R = within(1.25, 22); for (const e of [-1, 1]) write(g, "NO 6", [x + e * (R + 0.012), y + 0.02, z - e * 0.95], [0, 0, -e], [0, 1, 0], 0.5, 0xd8cab4, { middle: true, l, thick: 0.06 }); });
}
/** The torpedo as it's built: hoops and seams round the belly, a mouth with a lip, cradles that let it roll over to pour, and two trucks of three axles. */
function bottle(g: Kit, x: number, y: number, z: number, hot: boolean) {
  const f = turned([x, y, z], 0, Math.PI / 2).put, R = within(1.25, 22), l = luck([x, y, z]), line: V2[] = [], tone: number[] = [], add = (r: number, h: number, t = 1) => { line.push([r, h]); tone.push(t); }, c = rgb(0xb88a78), dark = rgb(0x4e3c34), s = l(0, 40);
  add(0.3, -4.86, -1); add(0.5, -4.85, -1); add(within(0.55, 22), -4.78); add(within(0.9, 22), -3.6); for (const h of [-2.4, -1.9, 0, 1.9, 2.4]) { const w = Math.abs(h) === 2.4 ? 0.04 : 0.09, d = Math.abs(h) === 2.4 ? 0.025 : 0.06; add(R, h - w, h === 1.9 || h === 0 ? 0.8 : 1); add(R + d, h - w, -1); add(R + d, h + w, -1); add(R, h + w, 0.75); } add(within(0.9, 22), 3.6); add(within(0.55, 22), 4.78, -1); add(0.5, 4.85, -1); add(0.3, 4.86, -1);
  spin(g, "rust", f, line, 28, { crease: 0.6, tint: (a, j) => { const t = tone[j]!; if (t < 0) return dark; const w = noise(a * 11 + s, line[j]![1] * 0.9 + s), up = 0.5 + 0.5 * Math.sin(a * TAU), scorch = Math.max(0, 1 - Math.abs(line[j]![1]) / 1.9) * up; return c.map((q) => q * t * (0.72 + 0.42 * w) * (1 - 0.45 * scorch)) as V3; } });
  spin(g, "rust", turned([x, y + 1.08, z]).put, [[0.86, -0.22], [0.72, 0.3], [0.76, 0.32], [0.76, 0.42], [0.5, 0.43], [0.45, 0.2]], 20, { sharp: true, tint: (_a, j) => rgb(j > 2 ? 0x2a2220 : 0x5a4840) }); if (hot) { aglow(g, () => spin(g, "lampAmber", turned([x, y + 1.08, z]).put, [[0.49, 0.33], [0, 0.33]], 14)); for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4, q = l(0.24, 0.4); g.box("rubble", x + Math.cos(a) * q, y + 1.405, z + Math.sin(a) * q, l(0.14, 0.26), 0.015, l(0.1, 0.2), { yaw: a, bevel: 0, tint: 0x4a342c }); } } else spin(g, "rubble", turned([x, y + 1.08, z]).put, [[0.49, 0.33], [0, 0.28]], 10, { tint: 0x2c2422 });
  const b = (m: "paint" | "rust", X: number, Y: number, Z: number, w: number, h: number, d: number, tint: number) => block(g, m, x + X, Y, z + Z, w, h, d, tint, Y > 1.6 ? FOOT : 0); for (const e of [-1, 1]) {
    // the cradle: two plates with a bearing between, a motor on one side to tip it
    for (const q of [-0.3, 0.3]) { b("paint", 0, 1.02, e * 5.1 + q, 1.44, 0.72, 0.06, 0x3a4248); b("paint", 0, 1.72, e * 5.1 + q, 1.0, 0.9, 0.06, 0x3a4248); } b("paint", 0, 1.02, e * 5.1, 1.44, 0.5, 0.6, 0x30363a); spin(g, "paint", turned([x, y, z + e * 4.74], 0, (e * Math.PI) / 2).put, [[0.42, 0], [0.42, 0.74], [0.3, 0.76], [0.3, 0.82], [0, 0.83]], 16, { tint: 0x5a5450 }); b("paint", 0.52, 1.52, e * 5.1, 0.36, 0.42, 0.54, 0x4a5654); b("paint", 0.52, 1.94, e * 5.1, 0.42, 0.05, 0.54, 0x3a4442); for (const q of [-0.14, 0.14]) b("paint", 0.71, 1.56, e * 5.1 + q, 0.02, 0.34, 0.05, 0x35403e);
    // the truck
    for (const q of [-1.0, 1.0]) { b("paint", q, 0.62, e * 5, 0.12, 0.4, 3.18, 0x34302e); for (const w of [-1, 0, 1]) { b("paint", q * 1.06, 0.36, e * 5 + w, 0.12, 0.36, 0.3, 0x4a4440); b("rust", q * 1.14, 0.42, e * 5 + w, 0.05, 0.17, 0.17, 0x9a8478); } for (const w of [-0.5, 0.5]) for (let i = 0; i < 3; i++) b("rust", q * 1.03, 0.66 - i * 0.055, e * 5 + w, 0.08, 0.05, 0.66 - i * 0.18, 0x80706a); } b("paint", 0, 0.92, e * 5, 2.16, 0.12, 3.18, 0x4a4644); for (const w of [-1.55, 1.55]) b("paint", 0, 0.62, e * 5 + w, 2.1, 0.36, 0.08, 0x34302e);
    for (const w of [-1, 0, 1]) { for (const q of [-1, 1]) spin(g, "rust", turned([x + q * 0.72, 0.5, z + e * 5 + w], 0, 0, (-q * Math.PI) / 2).put, [[0.36, -0.07], [0.46, -0.07], [0.46, -0.035], [0.42, -0.03], [0.41, 0.06], [0.34, 0.06], [0.32, 0.03], [0.14, 0.02], [0.12, 0.09], [0, 0.09]], 16, { sharp: true, crease: 0.6, tint: (_a, j) => rgb(j === 3 || j === 1 ? 0xb0aca4 : j > 5 ? 0x7a665c : 0x6a5c56) }); b("paint", 0, 0.44, e * 5 + w, 1.4, 0.12, 0.12, 0x4a4440); }
    for (const q of [-0.75, 0.75]) spin(g, "paint", turned([x + q, 0.8, z + e * 6.58], 0, (e * Math.PI) / 2).put, [[0.08, 0], [0.08, 0.2], [0.2, 0.22], [0.2, 0.26], [0, 0.29]], 12, { tint: 0x3c3a38 });
  }
}
