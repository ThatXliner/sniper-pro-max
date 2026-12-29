/** Where people work, get ready and shoot: lockers, benches, a lathe, tyres, targets. */
import type { Kit } from "../../kit";
import { linear, vertex } from "../../kit";
import type { Dir, V2, V3 } from "../../parts/forms";
import { blend, lathe, luck, near, seen, turned, type Luck } from "../../parts/hand";
import { batch, noise, stick } from "../../parts/mesh";
import { falls, machine } from "../../parts/machine";
import { cup, mug } from "../../parts/odds";
import { block, box, disc, endOn, front, jacket, line, rect, ring, say, shape, slabOn, top, wall, type Flat } from "./draw";
import { carton, stand } from "./home";
import { hole, INK, PAPER } from "./ply";

const RED = 0xc83028, BLUE = 0x2858a0, CHROME = 0xb8c2c6, DARK = 0x1c1e20, BRASS = 0xc89a40;
const NAMES = ["PIP", "MO", "BEA", "OLD TIM", "GUS", "NOT GUS", "ROZ", "DUCK", "SPARE", "KIT", "VAL", "IVO", "DEE", "NOBODY", "UNA", "LOU"];
/** Four steel lockers. Every one is somebody's, so no two rows match. About 170 triangles. */
export function lockers(k: Kit, x: number, z: number, yaw: number, n: number, team: number) {
  stand(k, x, 0, z, yaw, () => block(k, "shutter", [-0.8, 0.8, 0, 1.9, 0, 0.45], 0x88a0a0), (g, l) => {
    const body = near(l, 0x5a7478, 0.05), f = front(0.43), W = 0.4, ajar = Math.floor(l(0, 6)); box(g, "paint", [-0.8, 0.8, 0.07, 1.9, 0.01, 0.42], blend(body, 0, 0.3), "XxYZ"); box(g, "paint", [-0.78, 0.78, 0, 0.07, 0.03, 0.38], DARK, "XxZ");
    for (let i = 0; i < 4; i++) {
      const a = -0.8 + i * W, m = a + W / 2, tint = l.one(7) ? team : near(l, i % 2 ? 0x7d9a9c : 0x74908f, 0.06), dark = blend(tint, 0, 0.6);
      if (i === ajar) {
        // left open: a coat, a boot and a shelf with a tin on it
        rect(g, f, "paint", a + 0.015, 0.08, a + W - 0.015, 1.885, 0, 0x20282a); rect(g, f, "paint", a + 0.03, 1.5, a + W - 0.03, 1.52, 0.003, 0x8aa0a0); jacket(g, f, m + 0.01, 1.42, 0.8, near(l, l.pick([0xb86a3a, 0x4a6a8a, 0x6a7a4a]), 0.15)); rect(g, f, "paint", m - 0.13, 1.52, m + 0.02, 1.64, 0.004, l.pick([0xd8982c, RED, 0x3a5a8a])); shape(g, f, "paint", [[m - 0.12, 0.09], [m + 0.1, 0.09], [m + 0.1, 0.15], [m, 0.18], [m - 0.01, 0.33], [m - 0.12, 0.33]], 0.004, 0x5a4030);
        const t = 1.15, c = Math.cos(t), s = Math.sin(t), X = a + 0.012, P = (u: number, y: number, o: number): V3 => [X + u * c - o * s, y, 0.43 + u * s + o * c]; for (const [o, q] of [[0.018, 1], [0, -1]] as V2[]) { const F: Flat = { right: [c * q!, 0, s * q!], n: [-s * q!, 0, c * q!], P: (u, y, d = 0) => P(q! > 0 ? u : 0.376 - u, y, o! + d * q!) }; rect(g, F, "paint", 0, 0.08, 0.376, 1.885, 0, q! > 0 ? tint : blend(tint, 0, 0.2)); if (q! < 0) { rect(g, F, "paint", 0.1, 1.2, 0.28, 1.45, 0.002, l.pick([0xe8c050, 0x8cc8e8])); disc(g, F, 0.19, 1.33, 0.05, 0.003, 0xf4c838, 9); } } box(g, "paint", [P(0.376, 0, 0.018)[0] - 0.01, P(0.376, 0, 0)[0] + 0.004, 0.08, 1.885, 0.43 + 0.376 * s - 0.004, 0.43 + 0.376 * s + 0.004], dark, "ZX"); continue;
      }
      slabOn(g, f, "paint", a + 0.012, 0.08, a + W - 0.012, 1.885, 0, 0.014, tint, "lrt"); for (const y of [0.24, 1.62]) for (let j = 0; j < 4; j++) { rect(g, f, "paint", m - 0.1, y + j * 0.034, m + 0.1, y + j * 0.034 + 0.013, 0.0155, dark); }
      for (const y of [0.3, 1.0, 1.7]) rect(g, f, "paint", a + 0.004, y, a + 0.02, y + 0.07, 0.016, CHROME); rect(g, f, "paint", m + 0.1, 0.92, m + 0.15, 1.08, 0.0155, 0x3a4446); box(g, "paint", [m + 0.117, m + 0.133, 0.95, 1.04, 0.444, 0.462], CHROME, "XxYZ"); if (l.one(2)) { box(g, "paint", [m + 0.108, m + 0.142, 0.885, 0.93, 0.45, 0.47], l.pick([BRASS, RED, 0x3a5a8a]), "XxYyZ"); }
      rect(g, f, "paint", m - 0.085, 1.42, m + 0.085, 1.5, 0.0155, PAPER); const name = NAMES[(n * 4 + i) % NAMES.length]!; say(g, f, name, m, 1.46, Math.min(0.045, 0.15 / (name.length * 0.71)), INK, 0.017, l);
      const mark = l(); if (mark < 0.2) { disc(g, f, m - 0.06, 1.2, 0.05, 0.0165, 0xf0c030, 10); disc(g, f, m - 0.045, 1.215, 0.007, 0.018, INK, 4); shape(g, f, "paint", [[m - 0.015, 1.21], [m - 0.015, 1.18], [m + 0.022, 1.195]], 0.018, 0xe0702c); } else if (mark < 0.4) for (const r of [0.055, 0.037, 0.018]) disc(g, f, m - 0.05, 1.18, r, 0.0165 + (0.06 - r) * 0.05, r === 0.037 ? PAPER : RED, 9); else if (mark < 0.55) { rect(g, f, "paint", m - 0.13, 0.62, m + 0.02, 0.83, 0.0165, l.pick([0xe8d080, 0x9ac8d8])); say(g, f, l.pick(["GYM?", "OWES 5", "HA", "MINE"]), m - 0.055, 0.73, 0.03, INK, 0.018, l); } else if (mark < 0.7) shape(g, f, "paint", [[m - 0.1, 0.5], [m + 0.03, 0.47], [m + 0.05, 0.6], [m - 0.06, 0.66]], 0.0152, blend(tint, 0, 0.22));
    }
    if (l.one(2)) carton(g, l(-0.4, 0.4), 1.9, 0.2, 0.44, 0.24, 0.32, l, l.pick(["LOST", "FOUND", "HATS", "SPARE BBS"]));
  });
}

// ---------------------------------------------------------------- benches

/** Tools as they hang: where, and what. Each is flat steel a finger's width off its board. */
function hung(g: Kit, f: Flat, l: Luck) {
  const S = 0x9aa6ac, W = 0xa86c3c, o = 0.022, wood = (pts: V2[], t = W) => shape(g, f, "paint", pts, o + 0.004, t), steel = (pts: V2[], t = S) => shape(g, f, "paint", pts, o, t), at = (a: number, b: number, p: V2[]): V2[] => p.map(([x, y]) => [a + x, b + y]);
  // saw
  steel(at(-0.86, 1.72, [[0, -0.1], [0.42, -0.05], [0.42, 0.0], [0, 0.03]])); for (let i = 0; i < 7; i++) steel(at(-0.84 + i * 0.056, 1.622 + i * 0.0067, [[0, 0], [0.028, -0.016], [0.05, 0.006]])); wood(at(-0.86, 1.68, [[-0.1, -0.09], [0.01, -0.07], [0.01, 0.07], [-0.08, 0.07]])); disc(g, f, -0.9, 1.68, 0.024, o + 0.0055, 0x6a4a30, 8);
  // hammer
  wood(at(-0.27, 1.4, [[-0.012, 0], [0.012, 0], [0.01, 0.36], [-0.01, 0.36]]), 0xd8a860); steel(at(-0.27, 1.72, [[-0.03, 0], [0.07, 0.004], [0.07, 0.05], [-0.03, 0.05]]), 0x5a6468); steel(at(-0.27, 1.72, [[-0.1, -0.012], [-0.03, 0.01], [-0.03, 0.05]]), 0x5a6468);
  // spanners, big to small
  for (let i = 0; i < 4; i++) { const a = -0.08 + i * 0.09, h = 0.3 - i * 0.045, w = 0.022 - i * 0.003; steel(at(a, 1.78 - h, [[-w * 0.4, 0], [w * 0.4, 0], [w * 0.4, h], [-w * 0.4, h]])); ring(g, f, a, 1.78, w * 0.55, w * 1.25, o + 0.001, S, 8); ring(g, f, a, 1.78 - h, w * 0.5, w * 1.1, o + 0.001, S, 8); }
  // screwdrivers in a rack
  rect(g, f, "paint", 0.34, 1.69, 0.74, 1.72, o + 0.012, 0x6a5a48); for (let i = 0; i < 5; i++) { const a = 0.38 + i * 0.08, h = 0.11 + ((i * 3) % 4) * 0.02; steel(at(a, 1.7 - h, [[-0.004, 0], [0.004, 0], [0.004, h], [-0.004, h]])); wood(at(a, 1.72, [[-0.012, 0], [0.012, 0], [0.014, 0.07], [0, 0.09], [-0.014, 0.07]]), [RED, 0xe8b020, 0x2858a0, 0x3a8a5a, RED][i]); }
  // somebody has the big pliers, and there's only their outline
  for (const s of [-1, 1]) { line(g, f, [0.9 + s * 0.012, 1.62], [0.9 + s * 0.045, 1.42], 0.009, 0.004, PAPER); line(g, f, [0.9 + s * 0.02, 1.64], [0.9, 1.74], 0.009, 0.004, PAPER); } if (l.one(2)) say(g, f, "WHO HAS THESE", 0.72, 1.33, 0.03, PAPER, 0.004, l); else say(g, f, "PUT IT BACK", 0.62, 1.33, 0.035, PAPER, 0.004, l);
}
/** A tin toolbox with its handle up. 40 triangles. */
export function toolbox(g: Kit, x: number, y: number, z: number, w: number, h: number, d: number, tint: number) { box(g, "paint", [x - w / 2, x + w / 2, y, y + h * 0.7, z - d / 2, z + d / 2], tint, "XxZz"); const T = blend(tint, 0xffffff, 0.12), b = batch(g, "paint"), c = linear(T), P = (a: number, v: number, o: number): V3 => [x + (a * w) / 2, y + v * h, z + (o * d) / 2]; for (const [q, n] of [[[P(-1, 0.7, 1), P(1, 0.7, 1), P(1, 1, 0.45), P(-1, 1, 0.45)], [0, 0.7, 0.7]], [[P(1, 0.7, -1), P(-1, 0.7, -1), P(-1, 1, -0.45), P(1, 1, -0.45)], [0, 0.7, -0.7]], [[P(-1, 1, 0.45), P(1, 1, 0.45), P(1, 1, -0.45), P(-1, 1, -0.45)], [0, 1, 0]], [[P(1, 0.7, 1), P(1, 0.7, -1), P(1, 1, -0.45), P(1, 1, 0.45)], [1, 0, 0]], [[P(-1, 0.7, -1), P(-1, 0.7, 1), P(-1, 1, 0.45), P(-1, 1, -0.45)], [-1, 0, 0]]] as [V3[], V3][]) { const i = b.pos.length / 3; for (const p of q) vertex(b, p[0], p[1], p[2], n[0], n[1], n[2], p[0], p[1], c); b.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  const f = front(z + d / 2, x, y); line(g, f, [-w / 2, h * 0.7], [w / 2, h * 0.7], 0.007, 0.0015, DARK); for (const a of [-0.28, 0.28]) box(g, "paint", [x + a * w - 0.016, x + a * w + 0.016, y + h * 0.6, y + h * 0.78, z + d / 2, z + d / 2 + 0.01], CHROME, "XxYZ"); for (const a of [-0.2, 0.2]) box(g, "paint", [x + a * w - 0.008, x + a * w + 0.008, y + h, y + h + 0.05, z - 0.008, z + 0.008], CHROME, "XxZz"); box(g, "paint", [x - 0.23 * w, x + 0.23 * w, y + h + 0.045, y + h + 0.068, z - 0.013, z + 0.013], DARK, "XxYyZz"); }
/** Something to work at: a thick scarred top on a frame, a vice, and tools on the wall over it. */
export function workbench(k: Kit, x: number, z: number, yaw: number, team: number) {
  stand(k, x, 0, z, yaw, () => { block(k, "wood", [-1, 1, 0.7, 0.9, 0, 0.8]); block(k, "wood", [-0.9, 0.9, 0, 0.7, 0.05, 0.55]); block(k, "enamel", [0.16, 0.84, 0.9, 1.26, 0.22, 0.58]); }, (g, l) => {
    const t = near(l, 0xe8c48c, 0.05), leg = near(l, 0xd8ac70, 0.06); box(g, "woodLight", [-1, 1, 0.82, 0.9, 0, 0.8], t, "XxYyZ"); for (const a of [-0.88, 0.88]) for (const b of [0.1, 0.7]) box(g, "woodLight", [a - 0.05, a + 0.05, 0, 0.82, b - 0.05, b + 0.05], leg, "XxZz"); box(g, "woodLight", [-0.83, 0.83, 0.66, 0.82, 0.71, 0.74], leg, "zZy"); box(g, "woodLight", [-0.93, 0.93, 0.24, 0.27, 0.08, 0.72], leg, "YyZ"); 
    const T = top(0.9, 0, 0.4); shape(g, T, "paint", [[-0.35, -0.3], [-0.05, -0.33], [0, -0.1], [-0.2, 0.02], [-0.4, -0.08]], 0.0055, 0xd4ae7c); for (let i = 0; i < 5; i++) { const a = l(-0.9, 0.1), b = l(-0.35, 0.3), r = l(-0.4, 0.4); line(g, T, [a, b], [a + l(0.1, 0.35), b + r * 0.2], 0.009, 0.0025, 0x7a5a38); } disc(g, T, -0.2, -0.2, 0.045, 0.013, team, 9); disc(g, T, -0.13, -0.27, 0.02, 0.013, team, 7);
    rect(g, front(0.012), "paint", -1, 1.28, 1, 1.9, 0, 0x3f6068); const F = front(0.012); for (const [p, q] of [[[-1, 1.28], [1, 1.28]], [[-1, 1.9], [1, 1.9]]] as [V2, V2][]) line(g, F, p, q, 0.03, 0.006, 0xd8ac70); for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) disc(g, F, -0.92 + i * 0.167 + (j % 2) * 0.08, 1.42 + j * 0.17, 0.006, 0.002, 0x20383e, 4); hung(g, F, l);
    toolbox(g, 0.5, 0.9, 0.4, 0.62, 0.3, 0.32, l.pick([RED, 0x2f6a8a, 0x4a7a4a])); say(g, front(0.561, 0.5, 0.9), l.pick(["NOT YOURS", "SANDWICHES", "DUCK BITS"]), 0, 0.1, 0.045, PAPER, 0.003, l);
    // the vice, with a rubber duck's worth of grip
    const V = 0x3a6484, X = -0.68; box(g, "paint", [X - 0.08, X + 0.08, 0.9, 0.93, 0.56, 0.8], blend(V, 0, 0.3), "XxYZz"); box(g, "paint", [X - 0.055, X + 0.055, 0.93, 1.02, 0.64, 0.78], V, "XxYZz"); box(g, "paint", [X - 0.095, X + 0.095, 0.98, 1.06, 0.735, 0.775], V, "XxYyZz"); box(g, "paint", [X - 0.095, X + 0.095, 0.98, 1.06, 0.815, 0.86], V, "XxYyZz"); for (const q of [0.776, 0.808]) box(g, "paint", [X - 0.09, X + 0.09, 1.03, 1.062, q, q + 0.007], CHROME, "XxYZz"); box(g, "paint", [X - 0.03, X + 0.03, 0.93, 0.985, 0.77, 0.9], V, "XxYyZ"); lathe(g, "paint", [X, 0.955, 0.9], [[0.014, 0], [0.014, 0.06], [0.022, 0.06], [0.022, 0.085], [0, 0.085]], { seg: 7, pitch: Math.PI / 2, tint: CHROME }); stick(g, "paint", [X - 0.1, 0.9, 0.972], [X + 0.1, 1.01, 0.972], 0.011, 0.011, CHROME); box(g, "woodLight", [X - 0.16, X + 0.15, 1.0, 1.12, 0.783, 0.808], 0xf4dcb0, "XxYyZz");
    if (l.one(2)) mug(g, [-0.32, 0.9, 0.22], l); else cup(g, [-0.36, 0.9, 0.24], l); carton(g, -0.45, 0.27, 0.42, 0.5, 0.26, 0.4, l, l.pick(["SCREWS", "ODD SCREWS", "HINGES"])); carton(g, 0.2, 0.27, 0.4, 0.36, 0.2, 0.36, l, "PLY BITS"); lathe(g, "paint", [0.66, 0.27, 0.42], [[0.09, 0], [0.09, 0.2], [0.095, 0.205], [0.085, 0.205], [0, 0.19]], { seg: 10, tint: (_, j) => linear(j > 2 ? team : CHROME) as V3 });
  });
}
/** A lathe, with a leg for the duck's next chair in it: a bed on two feet, a gearbox, a chuck, a carriage with wheels and a tailstock. */
export function turningLathe(k: Kit, x: number, z: number, yaw: number, tint: number) {
  stand(k, x, 0, z, yaw, () => { block(k, "shutter", [-1, 1, 0, 1.05, 0.05, 1.05]); block(k, "shutter", [-0.95, -0.25, 1.05, 1.6, 0.1, 0.9]); }, (g, l) => {
    const D = blend(tint, 0, 0.28), H = blend(tint, 0xffffff, 0.14), Z = 0.5; for (const [a, b] of [[-0.95, -0.35], [0.5, 0.95]] as V2[]) { box(g, "paint", [a, b, 0.06, 0.78, 0.18, 0.88], tint, "XxZ"); box(g, "paint", [a - 0.03, b + 0.03, 0, 0.06, 0.15, 0.93], D, "XxYZ"); const f = front(0.88); door2(g, f, a + 0.05, 0.14, b - 0.05, 0.7, H, D); }
    box(g, "paint", [-1.0, 1.0, 0.78, 0.86, 0.1, 1.0], D, "XxYyZ"); for (const q of [0.34, 0.6]) box(g, "paint", [-0.3, 1.0, 0.86, 1.0, q - 0.05, q + 0.05], CHROME, "XYZz"); box(g, "paint", [-0.35, 0.5, 0.3, 0.33, 0.25, 0.85], D, "YyZ");
    // headstock
    box(g, "paint", [-0.95, -0.28, 0.86, 1.52, 0.14, 0.86], tint, "XxZ"); box(g, "paint", [-0.97, -0.26, 1.52, 1.57, 0.12, 0.88], H, "XxYyZ"); const f = front(0.86); for (const [a, b, r] of [[-0.8, 1.36, 0.05], [-0.62, 1.36, 0.05], [-0.42, 1.34, 0.065]] as V3[]) { lathe(g, "paint", [a, b, 0.86], [[r, 0], [r * 0.9, 0.03], [0, 0.03]], { seg: 10, pitch: Math.PI / 2, tint: DARK }); const q = l(0, 3); stick(g, "paint", [a, b, 0.9], [a + Math.sin(q) * r * 1.5, b + Math.cos(q) * r * 1.5, 0.91], 0.012, 0.012, CHROME); } rect(g, f, "paint", -0.88, 1.05, -0.5, 1.2, 0.003, PAPER); for (let i = 0; i < 4; i++) line(g, f, [-0.86, 1.18 - i * 0.035], [-0.52, 1.18 - i * 0.035], 0.004, 0.005, INK); disc(g, f, -0.38, 1.12, 0.032, 0.012, RED, 9); disc(g, f, -0.38, 1.02, 0.02, 0.008, 0x3a9a5a, 8); say(g, f, "TURNIP 3", -0.62, 1.47, 0.045, PAPER, 0.004);
    // chuck, the work, tailstock: all along x
    const r90 = -Math.PI / 2; lathe(g, "paint", [-0.28, 1.24, Z], [[0.09, 0], [0.09, 0.03], [0.17, 0.035], [0.17, 0.13], [0.15, 0.145], [0.03, 0.145]], { seg: 16, roll: r90, tint: (u, j) => linear(j === 3 && Math.round(u * 16) % 5 === 0 ? 0x5a6468 : CHROME) as V3 }); for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.283 + 0.4; stick(g, "paint", [-0.13, 1.24 + Math.sin(a) * 0.12, Z + Math.cos(a) * 0.12], [-0.13, 1.24 + Math.sin(a) * 0.045, Z + Math.cos(a) * 0.045], 0.05, 0.04, 0x6a7478); }
    lathe(g, "paint", [-0.13, 1.24, Z], [[0.04, 0], [0.04, 0.09], [0.024, 0.11], [0.05, 0.17], [0.05, 0.23], [0.022, 0.29], [0.03, 0.46], [0.045, 0.6], [0.02, 0.64], [0, 0.72]], { seg: 9, roll: r90, tint: 0xf0c888 });
    box(g, "paint", [0.62, 0.9, 1.0, 1.1, 0.3, 0.7], D, "XxYZ"); box(g, "paint", [0.67, 0.88, 1.1, 1.33, 0.4, 0.6], tint, "XxYZz"); lathe(g, "paint", [0.67, 1.24, Z], [[0.034, 0], [0.034, 0.06], [0, 0.13]], { seg: 9, roll: Math.PI / 2, tint: CHROME }); lathe(g, "paint", [0.88, 1.24, Z], [[0.018, 0], [0.018, 0.04], [0.085, 0.045], [0.085, 0.07], [0, 0.07]], { seg: 14, roll: r90, tint: (_, j) => linear(j < 2 ? CHROME : DARK) as V3 });
    // carriage, wheels, tool
    box(g, "paint", [0.1, 0.42, 1.0, 1.05, 0.26, 0.72], H, "XxYZ"); box(g, "paint", [0.1, 0.42, 0.7, 1.05, 0.72, 0.9], tint, "XxYyZ"); for (const [a, b, r] of [[0.2, 0.93, 0.075], [0.62, 0.82, 0.06]] as V3[]) { const z = b < 0.9 ? 1.0 : 0.9; lathe(g, "paint", [a, b, z], [[0.014, 0], [0.014, 0.04], [r, 0.04], [r, 0.058], [r * 0.75, 0.058], [r * 0.7, 0.045], [0, 0.05]], { seg: 14, pitch: Math.PI / 2, tint: (_, j) => linear(j < 2 ? CHROME : j < 5 ? DARK : 0x8a9498) as V3 }); lathe(g, "paint", [a + r * 0.6, b + r * 0.5, z + 0.055], [[0.008, 0], [0.013, 0.05], [0, 0.055]], { seg: 6, pitch: Math.PI / 2, tint: RED }); } box(g, "paint", [0.2, 0.32, 1.05, 1.17, 0.58, 0.7], 0x5a6468, "XxYZz"); box(g, "paint", [0.245, 0.275, 1.18, 1.21, 0.55, 0.72], CHROME, "XxYyZz"); 
    // shavings
    for (let i = 0; i < 14; i++) { const a = l(-0.25, 0.55), b = l(0.3, 0.95), t = l(0, 6), c = Math.cos(t) * 0.04, s = Math.sin(t) * 0.04; shape(g, top(0.862, a, b), "paint", [[-c, -s], [s * 0.4, -c * 0.4], [c, s]], l(0, 0.012), 0xf0d098); }
  });
}
const door2 = (g: Kit, f: Flat, a0: number, b0: number, a1: number, b1: number, tint: number, dark: number) => { slabOn(g, f, "paint", a0, b0, a1, b1, 0, 0.012, tint, "lrtb"); for (let i = 0; i < 5; i++) rect(g, f, "paint", a0 + 0.06, b0 + 0.08 + i * 0.03, a1 - 0.06, b0 + 0.095 + i * 0.03, 0.0135, dark); disc(g, f, a1 - 0.05, (b0 + b1) / 2 + 0.06, 0.016, 0.016, CHROME, 7); };

// ---------------------------------------------------------------- things on the floor

/** Old tyres laid flat, `n` high, none quite over the one below. 110 triangles each, and none inside where they touch. */
export function tyres(k: Kit, x: number, y: number, z: number, n: number, paintTop = false) {
  seen(k, (g) => { const l = luck([x, y, z], 31), R = 0.33, H = 0.2; for (let i = 0; i < n; i++) { const p: V3 = [x + l(-0.035, 0.035), y + i * H, z + l(-0.035, 0.035)], t = l(0.8, 1.15), last = i === n - 1, dye = paintTop && last ? [0.6, 0.57, 0.5] as V3 : null, c: V3 = [0.027 * t, 0.029 * t, 0.034 * t];
    lathe(g, "tyre", p, [[R * 0.78, 0.0], [R * 0.95, 0.025], [R, 0.05], [R, H - 0.05], [R * 0.95, H - 0.025], [R * 0.78, H - 0.002], [R * 0.6, H - 0.022], ...(last ? [[R * 0.56, H - 0.05], [R * 0.6, 0.02]] as V2[] : [])], { seg: 18, yaw: l(0, 6), tint: (u, j) => { const q = j === 2 || j === 3 ? (Math.round(u * 18) % 2 ? 1.5 : 0.7) : j === 5 ? 1.35 : j > 6 ? 0.45 : 1, o = dye && j > 2 && j < 7 ? dye : c; return [o[0] * q * 8, o[1] * q * 8, o[2] * q * 8]; } }); } });
}
/** What gets shot at: a paper face on ply, hung by two clips. Nothing with a head you'd mistake for somebody's. About 230 triangles. */
export function target(k: Kit, x: number, y: number, z: number, i: number) {
  const W = 0.31, H = 0.8;
  // it's hinged where it hangs: a round slaps it flat, and it swings back down for the next
  machine(k, 2.6, [falls([x, y + H + 0.02, z], [1, 0, 0], 0.25, () => seen(k, (g) => {
    const l = luck([x, y, z], 41), hue = i % 2 ? RED : BLUE; box(g, "woodLight", [x - W, x + W, y, y + H, z - 0.009, z + 0.009], 0xe0b880, "XxYy");
    for (const s of ["z+", "z-"] as const) {
      const f = wall(s, z + (s === "z+" ? 0.01 : -0.01), x, y + 0.42), front = s === "z+"; rect(g, f, "woodLight", -W, -0.42, W, H - 0.42, 0, 0xe8c48c); shape(g, f, "paint", [[-0.285, -0.395], [0.24, -0.395], [0.285, -0.35], [0.285, 0.355], [-0.285, 0.355]], 0.0015, PAPER); shape(g, f, "paint", [[0.24, -0.395], [0.285, -0.35], [0.245, -0.34]], 0.003, 0xcfc4a8);
      const r = [0.255, 0.195, 0.135, 0.075, 0.03]; for (let j = 0; j < 4; j++) ring(g, f, 0, 0, r[j + 1]!, r[j]!, 0.003, j % 2 ? PAPER : hue, 18); disc(g, f, 0, 0, r[4]!, 0.003, PAPER, 10); say(g, f, `NO ${i + 1}`, -0.2, -0.33, 0.035, INK, 0.003, l);
      // somebody drew glasses and a moustache on the one nearest the benches
      if (i === 0 || i === 3) { for (const e of [-1, 1]) ring(g, f, e * 0.075, 0.05, 0.045, 0.055, 0.0045, INK, 12); line(g, f, [-0.03, 0.055], [0.03, 0.055], 0.009, 0.0045, INK); for (const e of [-1, 1]) { line(g, f, [e * 0.125, 0.06], [e * 0.2, 0.09], 0.009, 0.0045, INK); const m: V2[] = [[0, -0.045], [0.05, -0.03], [0.1, -0.06], [0.05, -0.07]]; shape(g, f, "paint", e > 0 ? [...m].reverse() : m.map(([a, b]): V2 => [-a, b]), 0.0045, INK); } line(g, f, [-0.045, -0.115], [0.045, -0.1], 0.009, 0.0045, INK); }
      const n = 5 + (i % 3) * 2; for (let j = 0; j < n; j++) { const a = l(0, 6.28), q = l(0.03, 0.26); hole(g, f, Math.cos(a) * q, Math.sin(a) * q, 0.006, l, 0.009); } if (i === 1 && front) { say(g, f, "GOOD ONE", 0.12, 0.31, 0.03, RED, 0.004, l); }
      for (const a of [-0.24, 0.24]) { slabOn(g, f, "paint", a - 0.025, 0.33, a + 0.025, 0.4, 0, 0.014, DARK, "lrb"); }
    }
  }))], { cue: "hit_wood" });
  seen(k, (g) => {
    for (const e of [-0.24, 0.24]) { ring(g, wall("z+", z, x + e, y + H + 0.02), 0, 0, 0.012, 0.02, 0, CHROME, 8); lathe(g, "paint", [x + e, y + H + 0.03, z], [[0.005, 0], [0.005, 5.2 - y - H - 0.03]], { seg: 4, tint: 0x6a7276 }); lathe(g, "paint", [x + e, 5.09, z], [[0.03, 0], [0.034, 0.05], [0.02, 0.1], [0, 0.11]], { seg: 8, tint: 0x3a4246 }); }
  });
}
/** Somewhere to rest a rifle: a thick top with a strip of carpet, a modesty board in the team's colour and a shelf. */
export function firingBench(k: Kit, x: number, z: number, team: number, i: number) {
  block(k, "wood", [x - 0.75, x + 0.75, 0.82, 0.92, z - 0.35, z + 0.35]); for (const e of [-1, 1]) block(k, "wood", [x + e * 0.66 - 0.04, x + e * 0.66 + 0.04, 0, 0.82, z - 0.3, z + 0.3]); block(k, "paint", [x - 0.75, x + 0.75, 0.3, 0.84, z - 0.3, z - 0.26], team);
  seen(k, (g) => {
    const l = luck([x, 0, z], 51); box(g, "woodLight", [x - 0.76, x + 0.76, 0.85, 0.92, z - 0.36, z + 0.36], near(l, 0xecc88e, 0.05), "XxYyZz"); box(g, "paint", [x - 0.765, x + 0.765, 0.845, 0.925, z + 0.355, z + 0.367], 0x4a3a2c, "XxYyZ"); for (const e of [-1, 1]) box(g, "woodLight", [x + e * 0.66 - 0.04, x + e * 0.66 + 0.04, 0, 0.85, z - 0.3, z + 0.3], near(l, 0xd8ac70, 0.05), "XxZz"); box(g, "paint", [x - 0.62, x + 0.62, 0.3, 0.85, z - 0.3, z - 0.27], team, "yZz"); box(g, "woodLight", [x - 0.62, x + 0.62, 0.2, 0.225, z - 0.27, z + 0.24], 0xd8ac70, "YyZ");
    const T = top(0.92, x, z); rect(g, T, "carpet", -0.5, -0.02, 0.5, 0.31, 0.006, 0x6a8a6a); say(g, wall("z+", z + 0.367, x, 0.885), `LANE ${i + 1}`, 0.45, 0, 0.04, PAPER, 0.002); say(g, wall("z-", z - 0.3, x, 0.58), `${i + 1}`, 0, 0, 0.3, PAPER, 0.003);
    // a score sheet and the ring of somebody's mug, brass where it rolled, a box of BBs, ear defenders
    if (i !== 2) { const a = l(-0.5, -0.35), S = top(0.92, x + a, z + 0.2, l(-0.2, 0.2)); rect(g, S, "paint", -0.09, -0.13, 0.09, 0.13, 0.008, PAPER); for (let j = 0; j < 5; j++) line(g, S, [-0.07, 0.08 - j * 0.032], [l(-0.02, 0.07), 0.08 - j * 0.032], 0.006, 0.0095, j === 2 ? RED : 0x6a6a72); ring(g, S, 0.035, -0.07, 0.03, 0.037, 0.0105, 0x9a6a3c, 12); }
    for (let j = 0; j < 5; j++) lathe(g, "paint", [x + l(-0.3, 0.6), 0.934, z + l(-0.3, 0.3)], [[0.006, 0], [0.006, 0.03], [0, 0.03]], { seg: 5, yaw: l(0, 6), pitch: Math.PI / 2, tint: BRASS }); if (i % 2) mug(g, [x + 0.62, 0.92, z + 0.1], l); if (i === 0 || i === 3) { const bx = x + 0.42, bz = z - 0.12; box(g, "paint", [bx - 0.09, bx + 0.09, 0.92, 1.0, bz - 0.06, bz + 0.06], 0xd8a030, "XxYZz"); rect(g, front(bz + 0.06, bx), "paint", -0.09, 0.94, 0.09, 0.98, 0.0015, RED); say(g, front(bz + 0.06, bx), "BBS", 0, 0.96, 0.028, PAPER, 0.003); }
    if (i === 1 || i === 2) defenders(g, [x + (i === 1 ? 0.2 : -0.2), 0.92, z + 0.12], l(-0.6, 0.6), i === 1 ? 0xe8b020 : RED); if (i === 3 || i === 1) for (let j = 0; j < 3; j++) carton(g, x - 0.35 + j * 0.3, 0.225, z - 0.02, 0.26, 0.18, 0.3, l, l.pick(["BBS", "TARGETS", "PATCHES"]));
  });
}
/** Ear defenders: two cups with soft rims on a sprung band. 100 triangles. */
export function defenders(g: Kit, at: V3, yaw: number, tint: number) { const p = turned(at, yaw).put, hex = linear(tint) as V3; for (const s of [-1, 1]) lathe(g, "paint", p([s * 0.06, 0.05, 0]), [[0.028, 0], [0.046, 0.004], [0.046, 0.02], [0.043, 0.024], [0.036, 0.046], [0, 0.052]], { seg: 9, yaw, roll: -s * Math.PI / 2, tint: (_, j) => (j < 3 ? [0.02, 0.02, 0.022] : hex) }); let q: V3 | null = null; for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI, r = p([Math.cos(a) * 0.092, 0.06 + Math.sin(a) * 0.115, 0]); if (q) stick(g, "paint", q, r, 0.024, 0.008, DARK); q = r; } }
/** The plan of the house, on a whiteboard, by somebody who has only been told about it. */
export function whiteboard(g: Kit, side: Dir, at: number, u: number, team: number) {
  const f = wall(side, at, u, 1.6), l = luck([u, 1.6, at], 61); slabOn(g, f, "paint", -1.1, -0.62, 1.1, 0.62, 0, 0.03, 0xa8b0b4, "lrtb"); rect(g, f, "paint", -1.06, -0.58, 1.06, 0.58, 0.032, 0xf6f8f6); slabOn(g, f, "paint", -0.7, -0.66, 0.7, -0.62, 0, 0.08, 0xa8b0b4, "lrtb"); const o = 0.034, S: V2[][] = [[[-0.95, -0.4], [0.35, -0.4], [0.35, 0.32], [-0.95, 0.32], [-0.95, -0.4]], [[-0.95, 0.08], [-0.66, 0.08]], [[-0.5, 0.08], [0.08, 0.08]], [[0.22, 0.08], [0.35, 0.08]], [[-0.52, 0.32], [-0.52, 0.08]], [[-0.08, 0.32], [-0.08, 0.2]], [[-0.62, -0.4], [-0.62, -0.1]], [[0.05, -0.4], [0.05, -0.05]]]; for (const s of S) for (let i = 0; i + 1 < s.length; i++) line(g, f, s[i]!, s[i + 1]!, 0.012, o, 0x2a4a7a);
  const path: V2[] = [[-0.72, 0.5], [-0.6, 0.2], [-0.58, 0.0], [-0.35, -0.12], [-0.3, -0.26]]; for (let i = 0; i + 1 < path.length; i++) line(g, f, path[i]!, path[i + 1]!, 0.016, o + 0.001, team); for (const s of [-1, 1]) line(g, f, [-0.3, -0.27], [-0.3 + s * 0.05, -0.2], 0.016, o + 0.001, team); disc(g, f, -0.27, -0.31, 0.05, o + 0.001, 0xf0b820, 9, 0.034); disc(g, f, -0.235, -0.275, 0.026, o + 0.002, 0xf0b820, 7); 
  say(g, f, "THE PLAN", -0.3, 0.46, 0.09, 0x2a2a30, o, l); ["1 GO IN", "2 DUCK", "3 NOT THAT", "  DUCK", "4 TEA"].forEach((t, i) => say(g, f, t, 0.71, 0.3 - i * 0.14, 0.065, i === 2 || i === 3 ? RED : 0x2a4a7a, o, l)); say(g, f, "YOU", -0.82, 0.41, 0.05, team, o, l); for (const [i, c] of [RED, 0x2a4a7a, 0x3a9a5a].entries()) slabOn(g, f, "paint", -0.4 + i * 0.16, -0.62, -0.28 + i * 0.16, -0.605, 0.04, 0.02, c, "lrt"); shape(g, f, "paint", [[0.62, -0.52], [1.02, -0.5], [1.0, -0.44], [0.66, -0.45]], o - 0.001, 0xdfe5e6);
}
export { endOn, noise };
