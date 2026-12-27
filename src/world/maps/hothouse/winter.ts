import type { Kit } from "../../kit";
import { MARKS, MARK_SHEET, type MarkId } from "../../marks";
import { paint, pole, type Paint, type V2, type V3 } from "../../parts/forms";
import { instead, lathe, luck, lump, near, seen, turned, uneven, type Luck } from "../../parts/hand";
import { add, limb, mix, noise, rgb, skin, stick } from "../../parts/mesh";
import { bird, scrap, write } from "../../parts/odds";
import { strip } from "../../parts/wear";
import { WHITE } from "./glass";

/* What stands about in the frozen garden. All of it is only looked at: what feet, bullets and the baked light know is the plain shape each thing replaces. */
const TAU = Math.PI * 2, UP: V3 = [0, 1, 0], OLD = 0x6a5a48, by = (c: V3, f: number): V3 => [c[0] * f, c[1] * f, c[2] * f];
const WHITER: V3 = [1, 1, 1], SHADE: V3 = [0.78, 0.84, 0.94];

// ---------------------------------------------------------------- snow

/** One lump of snow, thin at its edge. 27 triangles. */
export function heap(g: Kit, l: Luck, p: V3, rx: number, ry: number, rz: number, yaw = 0) { lump(g, "snow", p, [rx, ry, rz], (_, j) => (j ? WHITER : SHADE), { seg: 9, rows: 2, yaw, dent: uneven(l, 0.14) }); }
/** Snow lying along the top of something from `a` to `b`: one long drift, deep here and gone there, that sags over both edges. About 14 triangles a metre. */
export function lying(g: Kit, l: Luck, a: V3, b: V3, wide: number, deep: number, bare = 0.2) {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(3, Math.round(L / 0.42)), d: V3 = [(b[0] - a[0]) / L, 0, (b[2] - a[2]) / L], e: V3 = [-d[2], 0, d[0]], s = l(0, 90);
  const how = (i: number) => { const t = i / n, q = noise(t * L * 0.85 + s, 1.5) * 0.7 + noise(t * L * 2.6 + s, 7) * 0.3; return i === 0 || i === n ? 0 : Math.min(1, Math.max(0, (q - bare) * 2.4)); };
  const P = Array.from({ length: n + 1 }, (_, i) => { const h = how(i), t = i / n, w = (wide / 2) * (0.35 + 0.65 * h), wob = (k: number) => (noise(t * L * 1.9 + s, k * 9 + 3) - 0.5) * 0.12 * h, at = (o: number, y: number): V3 => { const q = add(a, sub3(b, a), t); return [q[0] + e[0] * o, q[1] + y, q[2] + e[2] * o]; }; return [at(w + wob(1), -0.05 * h - 0.02), at(w * 0.72 + wob(1), deep * h * 0.72), at(wob(2), deep * h), at(-w * 0.72 + wob(3), deep * h * 0.7), at(-w + wob(3), -0.05 * h - 0.02)]; });
  skin(g, "snow", P, { crease: -1, tint: (_, j) => (j === 0 || j === 4 ? SHADE : WHITER), skip: (i) => how(i) + how(i + 1) < 0.02 });
}
const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** A stain, a puddle or trodden snow on a floor at height `y`, off the sheet of wear. 2 triangles. */
export function spill(g: Kit, id: MarkId, x: number, y: number, z: number, wide: number, long: number, yaw: number, tint: number, strength: number) {
  const [u, v, w, h] = MARKS[id], c = Math.cos(yaw), s = Math.sin(yaw), q = ([[-1, 1], [1, 1], [1, -1], [-1, -1]] as V2[]).map(([a, b]): V3 => [x + (c * a * wide + s * b * long) / 2, y, z + (-s * a * wide + c * b * long) / 2]), U = (t: number) => (u + 2 + t * (w - 4)) / MARK_SHEET, V = (t: number) => 1 - (v + h - 2 - t * (h - 4)) / MARK_SHEET;
  g.poly("wear", q, UP, [[U(0), V(0)], [U(1), V(0)], [U(1), V(1)], [U(0), V(1)]], tint, false, false); const b = g.batches.get("wear")!, f = (b.fade ??= []); while (f.length < b.pos.length / 3 - 4) f.push(2); for (let i = 0; i < 4; i++) f.push(strength);
}

/** Flags along the promenade between `x0` and `x1`, swept down the middle, with what was swept lying along the hedge side. */
export function flags(k: Kit, x0: number, x1: number, y: number, z0: number, z1: number) {
  seen(k, (g) => {
    const l = luck([x0, y, z0], 200), rows = [0.24, 0.5, 0.71, 1]; let from = z0 + 0.5;
    for (const r of rows) { const to = z0 + 0.5 + (z1 - z0 - 0.5) * r; for (let x = x0 - l(0, 0.6); x < x1;) { const w = l(0.7, 1.35), a = Math.max(x, x0), b = Math.min(x + w, x1), lift = y + l(0.003, 0.007); if (b - a > 0.1) g.poly("concrete", [[a + 0.008, lift, to - 0.008], [b - 0.008, lift, to - 0.008], [b - 0.008, lift, from + 0.008], [a + 0.008, lift, from + 0.008]], UP, ((u, v) => [[u, v], [u + b - a, v], [u + b - a, v + to - from], [u, v + to - from]] as V2[])(l(0, 9), l(0, 9)), near(l, 0xa8a49c, 0.16), false, false); x += w; } from = to; }
    // ragged along the inside, and only a dusting under the wall
    for (const [z, way, most] of [[z1, -1, 0.8], [z0 + 0.52, 1, 0.34]] as const) { const n = Math.round((x1 - x0) / 0.8), s = l(0, 90), P = Array.from({ length: n + 1 }, (_, i) => { const x = mix(x0, x1, i / n), q = most * (0.12 + noise(x * 0.55 + s, 2) * 0.6 + noise(x * 1.7 + s, 5) * 0.4); return [[x, y - 0.01, z + way * q], [x, y + 0.035, z + way * q * 0.8], [x, y + (way < 0 ? 0.05 : 0.07), z]] as V3[]; }); skin(g, "snow", way < 0 ? P.map((p) => [...p].reverse()) : P, { crease: -1, tint: (_, j) => ((way > 0 ? j === 0 : j === 2) ? SHADE : WHITER) }); }
  });
}

// ---------------------------------------------------------------- things

/** Cut logs, bark outside and rings on the end. No two the same thickness, and an axe left by them. */
export function logs(k: Kit, x: number, z: number, was: () => void) {
  instead(k, was, (g) => {
    const l = luck([x, 0, z], 201);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 9 - j; i++) {
      const r = l(0.112, 0.135), out = l(-0.07, 0.05), at: V3 = [x - 0.5 + out, 0.13 + j * 0.23, z - 1.1 + i * 0.26 + j * 0.13], turn = { seg: 8, pitch: Math.PI / 2, yaw: Math.PI / 2 + l(-0.03, 0.03), roll: l(0, 1) }, skinned = rgb(near(l, l.one(5) ? 0xe0d8d0 : 0xa8927e, 0.16)), wood = rgb(near(l, l.one(4) ? 0xb08a60 : 0xe0b888, 0.12)), dent = uneven(l, 0.07);
      lathe(g, "bark", at, [[r, 0], [r * 0.96, 0.95]], { ...turn, tint: () => skinned, dent }); lathe(g, "woodLight", at, [[0, 0.004], [r * 0.55, 0.002], [r * 0.88, 0], [r, 0.004]], { ...turn, tint: (_, n) => (n === 3 ? [0.16, 0.11, 0.08] : by(wood, [0.55, 0.95, 0.8][n]!)), dent });
    }
    lying(g, l, [x, 0.98, z - 0.8], [x, 0.98, z + 0.75], 0.85, 0.13, 0.05);
    // the axe, by its corner in the end log
    const head: V3 = [x - 0.56, 0.42, z + 1.3]; stick(g, "wood", add(head, [-0.02, 0.02, 0]), [x - 0.74, 0.02, z + 1.72], 0.035, 0.045, 0xc89a68); g.box("enamel", head[0], head[1] - 0.05, head[2], 0.05, 0.11, 0.2, { yaw: 0.3, roll: 0.35, bevel: 0.012, tint: 0x8a3a30 });
  });
}

/** A brick box with a sloping lid of two glazed sashes, frosted over. Something green is getting on with it underneath. */
export function frame(k: Kit, x: number, z: number, brick: Paint, was: () => void) {
  instead(k, was, (g) => {
    const l = luck([x, 0, z], 202), lo = 0.6, hi = 0.93, top = (v: number) => mix(lo, hi, (v + 0.75) / 1.5) + 0.012, T = 0.22, b = brick.surf, t = { tint: near(l, brick.tint, 0.08), bevel: 0.012, solid: false };
    g.box(b, x, 0, z - 0.75 + T / 2, 2.4, lo - 0.01, T, t); g.box(b, x, 0, z + 0.75 - T / 2, 2.4, hi - 0.05, T, t);
    for (const e of [-1, 1]) { const u = x + e * 1.2, v = x + e * (1.2 - T), side: V3[] = [[u, 0, z - 0.75], [u, 0, z + 0.75], [u, hi - 0.02, z + 0.75], [u, lo - 0.01, z - 0.75]], lid: V3[] = [[u, lo - 0.01, z - 0.75], [u, hi - 0.02, z + 0.75], [v, hi - 0.02, z + 0.75], [v, lo - 0.01, z - 0.75]]; g.poly(b, e > 0 ? [...side].reverse() : side, [e, 0, 0], (e > 0 ? [...side].reverse() : side).map((p) => [p[2], p[1]]), t.tint, false, false); g.poly(b, e > 0 ? [...lid].reverse() : lid, [0, 1, 0], (e > 0 ? [...lid].reverse() : lid).map((p) => [p[0], p[2]]), t.tint, false, false); }
    for (const e of [-1, 1]) {
      const c = x + e * 0.6, P = (u: number, v: number, up = 0): V3 => [c + u, top(v) + up, z + v], W = 0.57, F = 0.8, s = l(0, 90), tint = near(l, WHITE.tint, 0.06);
      for (const u of [-W, W]) stick(g, "paint", P(u, -F, 0.05), P(u, F, 0.05), 0.07, 0.06, tint); for (const v of [-F + 0.035, F - 0.035]) stick(g, "paint", P(-W, v, 0.052), P(W, v, 0.052), 0.09, 0.062, tint); for (const u of [-W / 3, W / 3]) stick(g, "paint", P(u, -F, 0.045), P(u, F, 0.045), 0.026, 0.035, tint);
      const nx = 6, nz = 6; skin(g, "glass", Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: nz + 1 }, (_, j) => P(mix(-W, W, i / nx), mix(F, -F, j / nz), 0.02))), { crease: -1, tint: (i, j) => { const edge = j === 0 || j === nz ? 0.9 : i % 2 ? 0 : 0.55, q = Math.min(1, Math.max(0, edge * 0.7 + noise(i * 0.9 + s, j * 0.7) * 0.9 - 0.25)); return [mix(5, 78, q), mix(9, 70, q), mix(4, 82, q)]; } });
      // the pull
      stick(g, "enamel", P(-0.07, -F - 0.02, 0.05), P(0.07, -F - 0.02, 0.05), 0.02, 0.03, 0x2c3034);
    }
    const q = l(-0.7, 0.5); heap(g, l, [x + q, top(0.25) + 0.05, z + 0.28], 0.5, 0.1, 0.34, l(-0.3, 0.3)); heap(g, l, [x - q * 0.9, top(0.62) + 0.05, z + 0.6], 0.42, 0.07, 0.16); lying(g, l, [x - 1.15, 0.0, z - 0.82], [x + 1.15, 0, z - 0.82], 0.34, 0.11, 0.1);
  });
}

/** Turned stone: foot, stem, fluted bowl and a rolled lip. */
export function urn(k: Kit, x: number, y: number, z: number, tint: number, was: () => void) {
  instead(k, was, (g) => {
    const l = luck([x, y, z], 203), c = rgb(tint), flute = (u: number, j: number) => (j > 4 && j < 8 ? 1 + 0.05 * Math.cos(u * TAU * 8) : 1);
    lathe(g, "limewash", [x, y, z], [[0.2, 0], [0.2, 0.04], [0.1, 0.09], [0.075, 0.17], [0.12, 0.2], [0.2, 0.24], [0.33, 0.35], [0.36, 0.45], [0.33, 0.48], [0.4, 0.52], [0.41, 0.56], [0.35, 0.57], [0.33, 0.52]], { seg: 16, dent: flute, tint: (u, j) => by(c, [0.6, 0.8, 0.7, 0.6, 0.7, 0.62, 0.86, 1, 0.8, 1.02, 1.05, 0.9, 0.7][j]! * (Math.round(u * 16) % 2 && j > 4 && j < 8 ? 0.8 : 1)) }); heap(g, l, [x, y + 0.54, z], 0.32, 0.17, 0.31);
  });
}

/** Made by somebody with an afternoon to spare: pebbles for a smile, a proper scarf and somebody's old rifle. */
export function snowman(k: Kit, x: number, y: number, z: number, scarf: number, was: () => void) {
  instead(k, was, (g) => {
    const l = luck([x, y, z], 204), at = (a: number, r: number, h: number): V3 => [x + Math.sin(a) * r, y + h, z - Math.cos(a) * r], pat = (r: number, h: number, high: number, foot: number) => { const w = uneven(l, 0.035); lump(g, "snow", [x, y + h, z], [r, high, r], (_, j) => (j === 0 ? by(SHADE, foot) : j === 1 ? [0.94, 0.96, 1] : WHITER), { seg: 14, rows: 6, whole: true, dent: w, yaw: l(0, 6) }); };
    pat(0.63, 0.42, 0.52, 0.55); pat(0.43, 1.07, 0.4, 0.8); pat(0.29, 1.57, 0.29, 0.85); heap(g, l, [x, y + 0.01, z], 0.86, 0.15, 0.82);
    const coal = (p: V3, r: number) => lump(g, "rubber", p, [r, r, r * 0.8], () => [0.1, 0.1, 0.11], { seg: 5, rows: 2, whole: true, yaw: l(0, 6), dent: uneven(l, 0.2) });
    for (const e of [-1, 1]) coal(at(e * 0.36, 0.272, 1.64), 0.034); for (let i = 0; i < 6; i++) { const t = (i - 2.5) / 2.5; coal(at(t * 0.42, 0.268, 1.46 + t * t * 0.055), 0.017); } for (const [a, h, r] of [[0.03, 0.96, 0.425], [-0.04, 1.12, 0.427], [0.02, 1.26, 0.385]] as const) coal(at(a, r, h), 0.032);
    lathe(g, "paint", at(0, 0.25, 1.565), [[0.045, 0], [0.036, 0.1], [0.024, 0.2], [0, 0.33]], { seg: 7, pitch: -Math.PI / 2 + 0.12, yaw: 0.1, tint: (_, j) => rgb(j % 2 ? 0xe87a28 : 0xc85a1c) });
    // wool in two colours, round once with the ends hanging
    const two = (i: number) => rgb(Math.floor(i) % 2 ? scarf : 0xf0e6d0), ring = Array.from({ length: 15 }, (_, i): V3 => { const a = (i / 14) * TAU + 0.5; return [x + Math.sin(a) * 0.29, y + 1.35 + Math.cos(a) * 0.025, z - Math.cos(a) * 0.29]; }); limb(g, "cloth", ring, () => 0.062, 6, { solid: false, soup: false, crease: -1, tint: (_, j) => two(j / 1.5) });
    for (const [a, long] of [[0.42, 0.46], [0.62, 0.34]] as const) { const o = Math.sin(a) * 0.36, f = -Math.cos(a) * 0.36, n = 6; for (let i = 0; i < n; i++) { const Y = (t: number) => y + 1.36 - long * t, out = (t: number) => 1 + 0.32 * Math.sin(Math.min(1, t * 1.3) * 1.5), P = (t: number, w: number): V3 => [x + o * out(t) + w, Y(t), z + f * out(t) - 0.02]; g.poly("cloth", [P((i + 1) / n, 0.07), P((i + 1) / n, -0.07), P(i / n, -0.07), P(i / n, 0.07)], [0, 0, -1], [[0, 0], [1, 0], [1, 1], [0, 1]], i % 2 ? scarf : 0xf0e6d0, false, false); } }
    // a hat that has been sat on
    lathe(g, "cloth", [x + 0.02, y + 1.79, z + 0.02], [[0.2, -0.02], [0.37, -0.005], [0.36, 0.02], [0.225, 0.022], [0.23, 0.09], [0.222, 0.1], [0.235, 0.33], [0.2, 0.35], [0, 0.335]], { seg: 14, roll: 0.1, pitch: -0.06, dent: uneven(l, 0.025), tint: (_, j) => (j === 3 || j === 4 ? rgb(scarf) : by([0.045, 0.045, 0.052], j === 2 || j === 7 ? 1.7 : 1)) }); heap(g, l, [x + 0.03, y + 2.11, z + 0.03], 0.17, 0.05, 0.16);
    // arms with fingers, and what they hold
    const twig = (pts: V3[], r: number) => limb(g, "bark", pts, (t) => r * (1 - t * 0.55), 5, { solid: false, soup: false, crease: -1, tint: OLD }), P = (u: number, v: number, w: number): V3 => [x + u, y + v, z + w];
    twig([P(-0.36, 1.14, 0), P(-0.48, 1.08, -0.3), P(-0.26, 1.02, -0.66)], 0.028); twig([P(0.36, 1.14, 0), P(0.44, 1.0, -0.28), P(0.02, 1.0, -0.42)], 0.028); for (const [u, v, w, a, b, c] of [[-0.26, 1.02, -0.66, -0.12, 1.1, -0.7], [-0.27, 1.03, -0.62, -0.13, 0.98, -0.74], [0.04, 1.0, -0.42, -0.14, 1.09, -0.42], [0.04, 1.0, -0.42, -0.12, 0.93, -0.46]] as const) twig([P(u, v, w), P(a, b, c)], 0.013);
    const G0 = P(-0.02, 1.0, -0.08), G1 = P(-0.22, 1.09, -1.3), on = (t: number, up = 0): V3 => { const q = add(G0, sub3(G1, G0), t); return [q[0], q[1] + up, q[2]]; }; stick(g, "wood", on(-0.02, -0.02), on(0.22, 0.03), 0.045, 0.13, 0x9a6844); stick(g, "wood", on(0.2, 0.03), on(0.66, 0.03), 0.045, 0.06, 0xa87850); stick(g, "rubber", on(-0.04, -0.02), on(-0.02, -0.02), 0.05, 0.135, 0x4a4a4a);
    pole(g, paint("enamel", 0x2c3034), on(0.36, 0.035), on(1, 0.035), 0.014, false, 6); g.box("enamel", ...on(0.36, 0.01), 0.038, 0.045, 0.26, { yaw: 0.163, bevel: 0.008, tint: 0x3a4046 }); pole(g, paint("enamel", 0x24282c), on(0.24, 0.105), on(0.5, 0.105), 0.021, false, 8); for (const t of [0.29, 0.45]) stick(g, "enamel", on(t, 0.03), on(t + 0.005, 0.1), 0.016, 0.02, 0x3a4046); stick(g, "enamel", on(0.33, 0.045), add(on(0.32, 0.03), [0.07, -0.02, 0]), 0.014, 0.014, 0x8a9096); bird(g, on(0.9, 0.05), 1.4, 0.9, 0x5a4a3c, 0xc8582c);
  });
}

/** Spears on the bars, a chain round the middle and a card for whoever hasn't got the message. `s` is which end of the garden. */
export function gate(k: Kit, y: number, z: number, s: number) {
  seen(k, (g) => {
    const l = luck([0, y, z], 205), iron = 0x2c3a34, at = z + s * 0.21;
    for (let i = 0; i <= 16; i++) { const x = -1.6 + i * 0.2, top = y + 0.05 + 3.3 - Math.abs(Math.abs(x) - 1.6) * 0.5; lathe(g, "enamel", [x, top - 0.02, at], [[0.018, 0], [0.04, 0.03], [0.045, 0.07], [0, 0.2]], { seg: 4, tint: iron }); if (i % 2 && i < 16) lathe(g, "enamel", [x, y + 0.42, at], [[0.018, 0], [0.034, 0.03], [0.018, 0.06]], { seg: 5, tint: 0x4a5a50 }); }
    for (const e of [-1, 1]) for (const h of [0.2, 2.45]) { lathe(g, "enamel", [e * 1.68, y + h - 0.09, at], [[0.05, 0], [0.05, 0.2], [0, 0.22]], { seg: 7, tint: iron }); g.box("enamel", e * 1.5, y + h - 0.02, at - s * 0.03, 0.3, 0.05, 0.02, { solid: false, bevel: 0, tint: iron }); }
    g.box("enamel", 0.02, y + 1.12, at - s * 0.01, 0.2, 0.26, 0.09, { solid: false, bevel: 0.012, tint: 0x3a4640 }); limb(g, "zinc", Array.from({ length: 23 }, (_, i): V3 => { const t = i / 22; return [mix(-0.22, 0.22, t), y + 1.52 - Math.sin(t * Math.PI) * 0.16, at - s * (0.03 + 0.03 * Math.sin(t * Math.PI))]; }), (t) => (Math.round(t * 22) % 2 ? 0.009 : 0.019), 4, { solid: false, soup: false, crease: -1, tint: 0x9aa0a4 }); g.box("enamel", 0.01, y + 1.24, at - s * 0.07, 0.075, 0.075, 0.03, { solid: false, bevel: 0.008, tint: 0xb89a4a });
    const c: V3 = [-0.8, y + 1.55, at - s * 0.045], roll = l(-0.05, 0.05), { put, way } = turned(c, s > 0 ? Math.PI : 0, 0, roll); g.box("wood", c[0], c[1] - 0.23, c[2], 0.86, 0.46, 0.022, { solid: false, roll: s > 0 ? -roll : roll, bevel: 0.006, tint: 0xd8d0b8 }); for (const [t, v, h] of [["CLOSED", 0.09, 0.13], ["TILL SPRING", -0.07, 0.075], ["MIND THE ICE", -0.17, 0.045]] as const) write(g, t, put([0, v, 0.014]), way([1, 0, 0]), way(UP), h, 0xf4ecd4, { middle: true, l }); for (const e of [-1, 1]) stick(g, "zinc", put([e * 0.36, 0.2, 0.01]), put([e * 0.4, 0.34, -0.03]), 0.006, 0.006, 0x8a9094);
  });
}

/** What makes a block of stone a plinth: steps at the foot, a moulding on top and a panel with a name on. It faces -z. */
export function plinth(k: Kit, x: number, y: number, z: number, w: number, h: number, tint: number) {
  seen(k, (g) => {
    const l = luck([x, y, z], 206), half = w / 2; g.box("limewash", x, y - 0.02, z, w + 0.18, 0.15, w + 0.18, { solid: false, bevel: 0.03, tint }); g.box("limewash", x, y + h - 0.15, z, w + 0.12, 0.07, w + 0.12, { solid: false, bevel: 0.025, tint }); g.box("limewash", x, y + h - 0.085, z, w + 0.2, 0.075, w + 0.2, { solid: false, bevel: 0.02, tint });
    g.box("enamel", x, y + 0.23, z - half - 0.004, 0.78, 0.34, 0.02, { solid: false, bevel: 0.008, tint: 0x6a5a3c }); for (const [t, v, s] of [["ADA THORNE", 0.44, 0.075], ["PLANTED ALL THIS", 0.33, 0.045]] as const) write(g, t, [x, y + v, z - half - 0.016], [-1, 0, 0], UP, s, 0xe8d8a0, { middle: true }); for (const e of [-1, 1]) for (const v of [0.27, 0.53]) lathe(g, "enamel", [x + e * 0.35, y + v, z - half - 0.012], [[0.014, 0], [0, 0.008]], { seg: 5, pitch: -Math.PI / 2, tint: 0xc8a860 });
    heap(g, l, [x + 0.42, y + h - 0.012, z - 0.4], 0.17, 0.05, 0.15); lying(g, l, [x - 0.7, y, z - 0.72], [x + 0.7, y, z - 0.72], 0.4, 0.14, 0);
  });
}

/** A fruit tree trained flat against a wall at -`out`, on three wires, with its name on a tag. `at` is the foot of the wall, `right` runs along it. About 250 triangles. */
export function trained(k: Kit, at: V3, right: V3, out: V3, name: string) {
  seen(k, (g) => {
    const l = luck(at, 207), P = (u: number, v: number, o = 0.07): V3 => [at[0] + right[0] * u + out[0] * o, at[1] + v, at[2] + right[2] * u + out[2] * o], bark = near(l, 0x8a7a68, 0.1), o = { solid: false, soup: false, crease: -1, tint: bark } as const, W = l(1.65, 1.95), tiers = [0.72, 1.32, 1.92];
    limb(g, "bark", [P(l(-0.04, 0.04), -0.05), P(0.03, 0.6), P(l(-0.04, 0.02), 1.3), P(0, 1.96)], (t) => 0.055 * (1 - t * 0.6), 6, o);
    for (const y of tiers) { for (const e of [-1, 1]) stick(g, "zinc", P(e * 2.1, y + 0.03, 0.03), P(0, y + 0.02, 0.03), 0.008, 0.008, 0x7a7e80); for (const e of [-1, 1]) { const long = W * l(0.8, 1), rise = l(0.0, 0.05); limb(g, "bark", [P(0, y - 0.13), P(e * 0.22, y - 0.01), P(e * long * 0.6, y + rise), P(e * long, y + rise + 0.03)], (t) => 0.03 * (1 - t * 0.6), 5, o); for (let u = 0.3; u < long; u += l(0.13, 0.24)) { const h = l(0.05, 0.13); scrap(g, [P(e * u - 0.009, y + rise * 0.6), P(e * u + 0.009, y + rise * 0.6), P(e * u + l(-0.03, 0.03), y + h, l(0.07, 0.13))], bark); if (l.one(9)) scrap(g, [P(e * u, y - 0.02, 0.09), P(e * u + 0.035, y - 0.07, 0.1), P(e * u, y - 0.12, 0.1), P(e * u - 0.03, y - 0.07, 0.11)], l.pick([0xa87038, 0x8a5a30, 0xb89a4a])); } if (l.one(2)) lying(g, l, P(e * 0.3, y + 0.025), P(e * (0.3 + l(0.5, 1)), y + 0.03 + rise), 0.05, 0.025, 0); } }
    const c = P(0.14, 1.02, 0.09); g.box("zinc", c[0], c[1] - 0.05, c[2], out[0] ? 0.006 : 0.17, 0.08, out[0] ? 0.17 : 0.006, { solid: false, bevel: 0, tint: 0xb8bcbc }); write(g, name, add(c, [0, -0.01, 0]).map((v, i) => v + out[i]! * 0.006) as V3, right, UP, 0.034, 0x2a2622, { middle: true });
    heap(g, l, P(l(-0.2, 0.2), 0.0, 0.16), 0.42, 0.13, 0.26);
  });
}

/** Years of rain on the garden wall: green at the foot, black runs under the coping. Four triangles for the whole of it. */
export function rained(k: Kit, side: "x+" | "x-" | "z+" | "z-", at: number, a: number, b: number, y: number) { seen(k, (g) => { const l = luck([at, y, a], 208), f = { k: g, side, at }; strip(f, "grime", a, b, y, l(0.7, 1.0), { tint: 0x3a4424, strength: 0.75, slide: l(0, 1) }); strip(f, "runoff", a, b, y + 3.1 - 1.5, 1.5, { tint: 0x241c18, strength: 0.62, slide: l(0, 1) }); }); }
