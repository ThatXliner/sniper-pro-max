import type { Kit, Strung } from "../../kit";
import { beam, IRON, paint, pole, prism, type V2, type V3 } from "../../parts/forms";
import { blend, instead, lathe, luck, lump, near, seen, uneven } from "../../parts/hand";
import { noise, placed, rgb, skin, smooth, type V3 as P3 } from "../../parts/mesh";
import { trace, type Land } from "../../parts/ground";
import { cable, hung } from "../../parts/hung";
import { loose } from "../../parts/loose";
import { button, machine, turns } from "../../parts/machine";
import { landing, rail, stairs } from "../../parts/ways";
import { letters, textWidth, write } from "../../steelwork";
import { unseen } from "../../shapes";
import { disc } from "./outside";
import { stave, bit, face, OAK, pair } from "./rooms";

/** What a ski village is made of and nothing else needs. */

const SLAT = [0xd8a868, 0xcc9a5c, 0xe0b478];
/** A bench for two that rides sideways, like the lifts of the fifties: you sit looking down the valley, so the bench is long enough to land on. `out` is the side its back is on, and `no` is painted on it. It swings from the rope when it's shot, but not so far that you'd miss it. */
export function chair(k: Kit, x: number, y: number, z: number, out: 1 | -1, cable: number, tint: number, long = 3.2, no = 0, strung?: Strung) {
  const w = 1.35, h = long / 2, m = paint("paint", tint), X = x + out * (w / 2 - 0.05);
  hung(k, [x, cable, z], () => {
  unseen(k, () => { k.slab("wood", x - w / 2, x + w / 2, y - 0.14, y, z - h, z + h, { bevel: 0 }); k.box("wood", X, y, z, 0.1, 0.9, long - 0.1, { bevel: 0 }); });
  seen(k, (g) => {
    const l = luck([x, y, z], 20); for (let i = 0; i < 6; i++) bit(g, "woodLight", x - w / 2 + (i + 0.5) * (w / 6), y - 0.05, z, w / 6 - 0.02, 0.05, long, near(l, SLAT[i % 3]!, 0.12), 0, true); for (const u of [0.16, 0.42, 0.68]) bit(g, "woodLight", X, y + u, z, 0.05, 0.2, long - 0.12, near(l, SLAT[u > 0.4 ? 1 : 2]!, 0.12), 0, true);
    // the frame it's bolted to: two runners, three bearers, a hoop at each end and the bar up to the rope
    for (const e of [-1, 1]) { bit(g, "paint", x + e * 0.42, y - 0.17, z, 0.06, 0.08, long - 0.06, tint, 0, true); bit(g, "paint", X, y - 0.1, z + e * (h - 0.12), 0.07, 1.1, 0.07, tint); stave(g, m, [X, y + 1.0, z + e * (h - 0.12)], [x + out * 0.55, cable - 0.9, z], 0.06); } for (const e of [-1, 1]) bit(g, "paint", x, y - 0.11, z + e * (h - 0.3), w - 0.06, 0.06, 0.07, tint, 0, true);
    stave(g, m, [x + out * 0.55, cable - 0.95, z], [x + out * 0.3, cable - 0.2, z], 0.09); stave(g, m, [x + out * 0.3, cable - 0.24, z], [x, cable - 0.05, z], 0.08);
    // the grip: a jaw over the rope, its spring and a bolt through it
    bit(g, "plating", x, cable - 0.09, z, 0.13, 0.17, 0.4, 0x50565c, 0, true); bit(g, "plating", x + out * 0.16, cable - 0.01, z, 0.2, 0.08, 0.08, 0xb8bcc0, 0, true);
    if (no) { const t = String(no), s = 0.17, wide = textWidth(t, s), u = X - out * 0.027, v = X + out * 0.03; bit(g, "paint", X, y + 0.7, z, 0.058, 0.2, 0.38, 0xf4ecd8); for (const [q, n] of [[u - out * 0.004, -out], [v + out * 0.002, out]] as const) write(g, "paint", letters(t, -wide / 2, 0, s, 0.17), 0, (a, b) => [q, y + 0.715 + b, z - n * a], [n, 0, 0], 0x24282e); }
    if (l.one(5)) for (const e of [0, 0.13]) g.box("cloth", x + 0.1 * out + e, y, z + 0.6 + e, 0.1, 0.045, 0.19, { solid: false, bevel: 0, tint: 0x2f6fb0, yaw: e * 5 }); // somebody will miss those
  });
  }, { toll: "chair", weight: 1, most: 0.15, dies: 0.13, strung, seat: { at: [x, y, z], half: [w / 2, h] } });
}
/** The lift's rope, a thin three-sided strip that dips when it or a chair on it is hit. `held` says where it's on a wheel. */
export const rope = (k: Kit, pts: V3[], held: (z: number) => boolean, r = 0.026) => cable(k, pts, ([, , z]) => held(z), (p, q) => seen(k, (g) => { const at = ([x, y, z]: V3, i: number): V3 => { const a = (i / 3) * Math.PI * 2 + Math.PI / 6; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; }; for (let e = 0; e < 3; e++) { const a = ((e + 0.5) / 3) * Math.PI * 2 + Math.PI / 6; face(g, "rubber", [at(p, e), at(p, e + 1), at(q, e + 1), at(q, e)], [Math.cos(a), Math.sin(a), 0], 0xa0a4a8); } }));
/** A wheel the rope runs over, on its side: a rubber liner in the groove, spokes you can count, a greased hub. */
const sheave = (g: Kit, x: number, y: number, z: number) => { lathe(g, "tyre", [x - 0.055, y, z], [[0.1, 0.02], [0.17, 0], [0.18, 0.02], [0.155, 0.055], [0.18, 0.09], [0.17, 0.11], [0.1, 0.09]], { seg: 12, roll: -Math.PI / 2, tint: (_u, j) => rgb(j > 1 && j < 5 ? 0x5a5c60 : 0xa8acb0) }); lathe(g, "plating", [x - 0.075, y, z], [[0.05, 0], [0.05, 0.15], [0, 0.15]], { seg: 6, roll: -Math.PI / 2, tint: 0xd8b060 }); bit(g, "plating", x, y - 0.1, z, 0.03, 0.2, 0.05, 0x9aa0a4); bit(g, "plating", x, y - 0.025, z, 0.03, 0.05, 0.2, 0x9aa0a4); };
/** Four of them on their rocker, hung from the end of a crossarm. */
export const sheaves = (k: Kit, x: number, y: number, z: number, out: 1 | -1, at: readonly number[]) => seen(k, (g) => { for (const d of at) sheave(g, x, y, z + d); const a = at[0]!, b = at.at(-1)!, X = x + out * 0.15; bit(g, "paint", X, y - 0.04, z + (a + b) / 2, 0.05, 0.12, b - a + 0.25, IRON, 0, true); for (const d of at) lathe(g, "plating", [X, y, z + d], [[0.035, 0], [0.03, 0.05], [0, 0.05]], { seg: 6, roll: -out * Math.PI / 2, tint: 0xc8ccd0 }); stave(g, paint("paint", IRON), [X, y + 0.04, z], [X - out * 0.05, y + 0.3, z], 0.09); });
/** The big wheel at the bottom of the lift: a grooved rim, eight spokes, and the gearbox it hangs from. Drawn round its axle, `y` its rim's underside. */
export function bullwheel(k: Kit, x: number, y: number, z: number, r: number, tint: number, top: number, back: number) {
  seen(k, (g) => {
    lathe(g, "paint", [x, y, z], [[r - 0.34, 0.02], [r - 0.02, 0], [r, 0.02], [r - 0.07, 0.07], [r, 0.12], [r - 0.02, 0.14], [r - 0.34, 0.12], [r - 0.34, 0.02]], { seg: 28, tint: (_u, j) => rgb(j > 1 && j < 5 ? 0x4a4e54 : tint) }); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI + 0.2; g.box("paint", x, y + 0.03, z, 2 * r - 0.62, 0.08, 0.16, { solid: false, bevel: 0, yaw: a, tint }); g.box("paint", x, y + 0.012, z, 2 * r - 0.62, 0.018, 0.06, { solid: false, bevel: 0, yaw: a, tint: blend(tint, 0xffffff, 0.3) }); }
    lathe(g, "paint", [x, y - 0.14, z], [[0, 0], [0.16, 0], [0.18, 0.04], [0.34, 0.06], [0.36, 0.14]], { seg: 14, tint: IRON }); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; bit(g, "plating", x + Math.cos(a) * 0.26, y - 0.1, z + Math.sin(a) * 0.26, 0.05, 0.03, 0.05, 0xc8ccd0); }
    lathe(g, "paint", [x, y + 0.12, z], [[0.42, 0], [0.42, 0.1], [0.3, 0.14], [0.3, top - y - 0.12]], { seg: 14, tint: 0x8a9096 }); for (const e of [-1, 1]) { bit(g, "paint", x + e * 0.32, top - 0.14, z + (back - z) / 2, 0.12, 0.14, back - z + 1.4, IRON, 0, true); } stave(g, paint("plating", 0xb8bcc0), [x, y + 0.3, z + 0.3], [x, y + 0.3, back], 0.1); });
}
/** What turns it: the motor in its housing, with vents, a dial, a big red button and a list of rules nobody reads. The box to bump into is a metre and a half square. */
export function engine(k: Kit, x: number, y: number, z: number, tint: number, top: number) {
  unseen(k, () => { k.box("paint", x, y, z, 1.7, 1.9, 1.5, { bevel: 0 }); k.box("paint", x, y + 1.9, z, 0.6, 0.7, 0.6, { bevel: 0 }); });
  seen(k, (g) => { const F = z - 0.76, l = luck([x, y, z], 21); g.box("paint", x, y, z, 1.78, 0.14, 1.58, { solid: false, bevel: 0, tint: IRON }); g.box("paint", x, y + 0.14, z, 1.7, 1.7, 1.5, { solid: false, bevel: 0.05, tint }); g.box("paint", x, y + 1.82, z, 1.78, 0.08, 1.58, { solid: false, bevel: 0, tint: blend(tint, 0x20242a, 0.35) }); lathe(g, "paint", [x, y + 1.9, z], [[0.34, 0], [0.34, 0.12], [0.24, 0.16], [0.24, top - y - 1.9]], { seg: 12, tint: 0x8a9096 });
    for (const e of [-1, 1]) { const X = x + e * 0.855; bit(g, "rubber", X, y + 0.5, z + 0.1, 0.012, 0.6, 0.9, 0x24282c); for (let i = 0; i < 7; i++) g.box("paint", X + e * 0.012, y + 0.52 + i * 0.083, z + 0.1, 0.03, 0.05, 0.9, { solid: false, bevel: 0, roll: e * 0.5, tint: blend(tint, 0xffffff, 0.12) }); bit(g, "paint", X, y + 1.25, z + 0.1, 0.014, 0.34, 0.6, 0xf4c838); face(g, "paint", [[X + e * 0.009, y + 1.3, z - 0.02], [X + e * 0.009, y + 1.3, z + 0.22], [X + e * 0.009, y + 1.52, z + 0.1]], [e, 0, 0], 0x20242a); }
    bit(g, "paint", x - 0.38, y + 0.3, F, 0.016, 1.4, 0.03, IRON); bit(g, "plating", x - 0.3, y + 0.95, F - 0.02, 0.03, 0.2, 0.05, 0xd0d4d8); g.box("paint", x + 0.22, y + 1.05, F - 0.04, 0.98, 0.62, 0.12, { solid: false, bevel: 0, tint: 0xd8d4c8 }); const P = F - 0.104; for (const [u, t] of [[-0.1, 0], [0.2, 1]] as const) { disc(g, "paint", [x + u, y + 1.5, P - 0.012], [0, 0, -1], 0.11, 0xfaf6ea, 14); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.6; g.box("rubber", x + u + Math.sin(a) * 0.09, y + 1.49 + Math.cos(a) * 0.09, P - 0.015, 0.008, 0.02, 0.004, { solid: false, bevel: 0, roll: -a }); } g.box("rubber", x + u + (t ? 0.03 : -0.03), y + 1.5, P - 0.022, 0.012, 0.09, 0.004, { solid: false, bevel: 0, roll: t ? -0.7 : 0.6, tint: 0xc03020 }); } bit(g, "paint", x + 0.52, y + 1.42, P, 0.2, 0.2, 0.01, 0xf4c838); lathe(g, "paint", [x + 0.52, y + 1.52, P], [[0.045, 0], [0.045, 0.03], [0.08, 0.03], [0.08, 0.055], [0, 0.075]], { seg: 12, pitch: -Math.PI / 2, tint: 0xd82820 }); for (let i = 0; i < 4; i++) { bit(g, i < 2 ? "lampAmber" : "enamel", x - 0.16 + i * 0.12, y + 1.26, P - 0.008, 0.05, 0.05, 0.02, i < 2 ? 0xffffff : 0x3a7a4a); } stave(g, paint("plating", 0xd0d4d8), [x + 0.45, y + 1.16, P], [x + 0.45 + l(-0.05, 0.05), y + 1.3, P - 0.14], 0.025); lathe(g, "rubber", [x + 0.45, y + 1.27, P - 0.14], [[0, 0], [0.04, 0.03], [0.03, 0.08], [0, 0.09]], { seg: 7, tint: 0x20242a });
    bit(g, "paint", x + 0.22, y + 0.36, F - 0.008, 0.7, 0.52, 0.016, 0xf8f4ea); write(g, "paint", letters("ONE AT A TIME", -textWidth("ONE AT A TIME", 0.05) / 2, 0, 0.05, 0.17), 0, (a, b) => [x + 0.22 - a, y + 0.77 + b, F - 0.018], [0, 0, -1], 0xc8362c); for (let i = 0; i < 5; i++) bit(g, "paint", x + 0.22 + (i % 2) * 0.04, y + 0.68 - i * 0.065, F - 0.018, 0.56 - (i % 3) * 0.08, 0.016, 0.004, 0x50565c); });
}
/** One of the lift's towers: a tube, a crossarm with the wheels the rope runs on, and a platform to stand on at the height of the benches. */
export function mast(k: Kit, x: number, ground: number, z: number, deck: number, cable: number, tint: number, no: number) {
  k.cyl("concrete", x, ground - 0.6, z, 1.1, 0.95, 1.1, 12, { tint: 0xd8d8d4 }); k.cyl("paint", x, ground + 0.4, z, 0.42, 0.34, cable - ground, 14, { tint });
  for (const e of [-1, 1]) for (const g of [-1, 1]) k.cyl("paint", x + e * 0.36, ground + 0.4, z + g * 0.36, 0.05, 0.05, 0.3, 6, { solid: false, tint: IRON });
  k.box("paint", x, cable - 0.02, z, 6.4, 0.34, 0.5, { tint, bevel: 0.03 }); prism(k, paint("snow"), "x", x - 3.2, x + 3.2, [[z - 0.25, cable + 0.32], [z + 0.25, cable + 0.32], [z, cable + 0.72]]);
  for (const e of [-1, 1] as const) sheaves(k, x + e * 2.65, cable - 0.1, z, e, [-0.75, -0.25, 0.25, 0.75]);
  // flanges where its lengths are bolted together, and rungs up to the arm for whoever greases the wheels
  seen(k, (g) => { for (const y of [ground + 0.4, (ground + deck) / 2 - 0.3, cable - 0.32]) { lathe(g, "paint", [x, y, z], [[0.36, 0], [0.52, 0], [0.52, 0.06], [0.36, 0.06]], { seg: 14, tint: blend(tint, 0x20242a, 0.25) }); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; bit(g, "plating", x + Math.cos(a) * 0.46, y + 0.06, z + Math.sin(a) * 0.46, 0.05, 0.035, 0.05, 0xb8bcc0); } } for (const e of [-0.2, 0.2]) bit(g, "plating", x + e, deck + 0.3, z - 0.52, 0.04, cable - deck - 0.2, 0.04, 0xa8adb2); for (let y = deck + 0.45; y < cable; y += 0.3) bit(g, "plating", x, y, z - 0.52, 0.4, 0.03, 0.03, 0xa8adb2); for (const y of [deck + 0.7, cable - 0.4]) for (const e of [-0.2, 0.2]) bit(g, "plating", x + e, y, z - 0.45, 0.03, 0.03, 0.16, 0xa8adb2); });
  landing(k, x - 3.4, x + 3.4, deck, z - 2, z + 2, { kind: "steel" }); for (const g of [-1, 1]) rail(k, [x - 1.7, deck, z + g * 1.95], [x + 1.7, deck, z + g * 1.95]); for (const e of [-1, 1]) { rail(k, [x + e * 3.36, deck, z - 1.95], [x + e * 3.36, deck, z + 1.95]); for (const g of [-1, 1]) beam(k, paint("paint", tint), [x, deck - 1.7, z], [x + e * 2.9, deck - 0.2, z + g * 1.6], 0.12); }
  // its number, so people can say where they are
  for (const g of [-1, 1]) { k.box("paint", x, deck - 3.4, z + g * 0.43, 0.9, 1.1, 0.04, { solid: false, tint: 0xf4d048 }); seen(k, (d) => write(d, "paint", letters(String(no), -textWidth(String(no), 0.7) / 2, 0, 0.7, 0.17), 0, (u, v) => [x + g * u, deck - 3.2 + v, z + g * 0.453], [0, 0, g], 0x20242a)); }
}

/** A piste basher: blade in front, tracks, a glass cab, a tiller behind. Tracks 0.95, back 1.5, cab 2.75. */
export function groomer(k: Kit, p: V3, yaw: number, tint = 0xd8402c) {
  placed(k, p, yaw, () => {
    const dark = 0x2a2e32, pale = 0xe8e4dc; for (const e of [-1, 1]) prism(k, paint("tyre", 0x5a5a5a), "x", e * 1.5 - 0.6, e * 1.5 + 0.6, [[-2.6, 0.32], [-2.2, 0], [2.0, 0], [2.6, 0.45], [2.4, 0.95], [-2.3, 0.95]]);
    unseen(k, () => { k.box("paint", 0, 0.4, 0, 1.9, 0.75, 4.6); k.box("paint", 0, 1.1, -1.3, 2.6, 0.42, 2.4); k.box("paint", 0, 1.0, 1.15, 2.5, 0.75, 2.2); k.box("glass", 0, 1.75, 0.95, 2.1, 0.85, 1.75); k.box("paint", 0, 2.6, 0.9, 2.3, 0.16, 2); });
    prism(k, paint("paint", pale), "x", -2.5, 2.5, [[3.2, 0.05], [3.45, 0.05], [3.35, 0.6], [3.15, 0.6]]); prism(k, paint("paint", pale), "x", -2.5, 2.5, [[3.15, 0.6], [3.35, 0.6], [3.55, 1.25], [3.4, 1.25]]); k.box("paint", 0, 0.15, -3.1, 4.6, 0.5, 0.8, { tint: dark });
    seen(k, (g) => { const m = paint("paint", tint), l = luck([0, 0, 0], 22);
      for (const e of [-1, 1]) { for (let i = 0; i < 12; i++) bit(g, "plating", e * 1.5, 0.95, -2.2 + i * 0.4, 1.24, 0.05, 0.08, i % 4 ? 0xb8bcc0 : 0x8a8e92); for (let i = 0; i < 7; i++) g.box("plating", e * 1.5, 0.47 + i * 0.07, 2.5 - (i > 4 ? (i - 4) * 0.05 : 0), 1.24, 0.02, 0.1, { solid: false, bevel: 0, tint: 0xa8acb0 }); for (let i = 0; i < 5; i++) { lathe(g, "paint", [e * 2.08, 0.47, -1.8 + i * 0.9], [[0.32, 0], [0.32, 0.1], [0.24, 0.1], [0.1, 0.03], [0.1, 0.12], [0, 0.12]], { seg: 10, roll: -e * Math.PI / 2, tint: (_u, j) => rgb(j < 3 ? 0x3a3e42 : tint) }); }
        // side of the body: a step, a grab rail, a stripe and the vents of the engine
        bit(g, "plating", e * 1.34, 0.98, 0.5, 0.3, 0.05, 0.6, 0x8a9096); bit(g, "paint", e * 1.303, 1.24, -1.3, 0.012, 0.09, 2.36, pale); for (let i = 0; i < 6; i++) bit(g, "rubber", e * 1.303, 1.36, -2.2 + i * 0.17, 0.012, 0.12, 0.09, 0x202428); stave(g, paint("plating", 0xc8ccd0), [e * 1.2, 1.55, -0.12], [e * 1.2, 2.5, -0.12], 0.035);
        stave(g, paint("paint", dark), [e * 0.95, 2.35, 1.7], [e * 1.5, 2.3, 1.95], 0.035); g.box("paint", e * 1.52, 1.98, 1.96, 0.2, 0.4, 0.07, { solid: false, bevel: 0, tint: dark }); bit(g, "glass", e * 1.52, 2.01, 1.92, 0.16, 0.34, 0.006, 0xc8d8e4); }
      bit(g, "paint", 0, 0.4, 0, 1.9, 0.72, 4.6, dark); g.box("paint", 0, 1.1, -1.3, 2.6, 0.42, 2.4, { solid: false, bevel: 0.05, tint }); prism(g, m, "x", -1.25, 1.25, [[0.05, 1.0], [2.32, 1.0], [2.25, 1.45], [1.95, 1.76], [0.05, 1.76]], false);
      // the cab: raked glass you can see a seat through the edge of, pillars, wipers, a roof with lamps on it
      prism(g, paint("glass", 0x90a8b8), "x", -1.03, 1.03, [[0.1, 1.76], [1.88, 1.76], [1.66, 2.6], [0.1, 2.6]], false); for (const e of [-1, 1]) { stave(g, m, [e * 1.03, 1.74, 1.9], [e * 1.03, 2.62, 1.67], 0.08); bit(g, "paint", e * 1.04, 1.76, 0.1, 0.07, 0.86, 0.09, tint); bit(g, "paint", e * 1.04, 1.76, 0.95, 0.06, 0.86, 0.06, dark); bit(g, "plating", e * 1.07, 1.98, 0.84, 0.03, 0.04, 0.14, 0xd0d4d8); stave(g, paint("rubber", 0x181a1c), [e * 0.2, 1.78, 1.91], [e * 0.55 + 0.15, 2.3, 1.775], 0.02); }
      g.box("paint", 0, 2.6, 0.88, 2.3, 0.14, 1.96, { solid: false, bevel: 0.05, tint }); bit(g, "paint", 0, 2.74, 1.55, 1.9, 0.05, 0.08, dark); for (const x of [-0.8, -0.3, 0.3, 0.8]) { lathe(g, "paint", [x, 2.88, 1.5], [[0.05, 0], [0.11, 0.1], [0.11, 0.14]], { seg: 9, pitch: Math.PI / 2, tint: dark }); lathe(g, "lampWarm", [x, 2.88, 1.63], [[0.1, 0], [0, 0.02]], { seg: 9, pitch: Math.PI / 2, tint: 0xffffff }); } lathe(g, "paint", [0, 2.74, 0.2], [[0.09, 0], [0.09, 0.05]], { seg: 8, tint: dark }); lathe(g, "lampAmber", [0, 2.79, 0.2], [[0.07, 0], [0.06, 0.12], [0, 0.15]], { seg: 8, tint: 0xffffff });
      // front: a grille, two headlamps, its number
      const G = 2.33; bit(g, "rubber", 0, 1.06, G, 1.0, 0.26, 0.03, 0x1c1e20); for (let i = 0; i < 4; i++) bit(g, "paint", 0, 1.09 + i * 0.065, G + 0.02, 1.0, 0.02, 0.02, pale); for (const e of [-1, 1]) { bit(g, "paint", e * 0.85, 1.05, G, 0.36, 0.28, 0.05, dark); bit(g, "lampWarm", e * 0.85, 1.09, G + 0.028, 0.28, 0.2, 0.01, 0xffffff); }
      // behind: exhaust with its rain cap, a rack with fence poles and a shovel, snow nobody brushed off
      lathe(g, "plating", [0.95, 1.52, -0.5], [[0.07, 0], [0.09, 0.05], [0.09, 0.5], [0.055, 0.55], [0.055, 0.95]], { seg: 9, tint: 0x9a9ea2 }); g.box("plating", 0.95, 2.47, -0.53, 0.13, 0.015, 0.13, { solid: false, bevel: 0, pitch: -0.6, tint: 0x5a5e62 }); for (const e of [-1, 1]) for (const z of [-2.35, -0.95]) bit(g, "plating", e * 0.7 - 0.25, 1.52, z, 0.05, 0.3, 0.05, 0x8a9096); for (const z of [-2.35, -0.95]) bit(g, "plating", -0.25, 1.62, z, 1.4, 0.04, 0.05, 0x8a9096); for (let i = 0; i < 6; i++) stave(g, paint("wood", near(l, 0xe0a850, 0.1)), [-0.78 + i * 0.1, 1.69 + (i % 2) * 0.05, -2.75], [-0.76 + i * 0.1, 1.69 + (i % 2) * 0.05, -0.75], 0.05); stave(g, paint("wood", OAK), [0.1, 1.7, -2.5], [0.12, 1.7, -1.3], 0.035); bit(g, "plating", 0.1, 1.68, -2.62, 0.24, 0.02, 0.32, 0x6a7076);
      lump(g, "snow", [0.35, 1.5, -1.9], [0.5, 0.12, 0.35], 0xf4f7fc, { rows: 2, seg: 8, dent: uneven(l, 0.15) });
      // the blade's wings, ribs and rams, and the tiller's drum and comb
      for (const e of [-1, 1]) { g.box("paint", e * 2.72, 0.05, 3.42, 0.5, 1.12, 0.09, { solid: false, bevel: 0, yaw: -e * 0.7, tint: pale }); stave(g, paint("paint", dark), [e * 0.7, 0.55, 2], [e * 0.7, 0.55, 3.25], 0.2, 0.2); stave(g, paint("plating", 0xd0d4d8), [e * 0.45, 0.98, 2.2], [e * 0.45, 0.85, 3.22], 0.07); stave(g, paint("paint", dark), [e * 0.45, 1.0, 1.95], [e * 0.45, 0.92, 2.75], 0.12); for (const u of [0.6, 1.4, 2.2]) bit(g, "paint", e * u, 0.1, 3.14, 0.07, 1, 0.1, dark); bit(g, "paint", e * 1.7, 0.66, 3.44, 0.9, 0.12, 0.02, 0xf4c838); } bit(g, "plating", 0, 0.03, 3.44, 5, 0.09, 0.05, 0x9a9ea2);
      lathe(g, "plating", [-2.2, 0.2, -3.55], [[0.16, 0], [0.16, 4.4]], { seg: 8, roll: -Math.PI / 2, tint: 0x6a7076 }); for (let i = 0; i < 16; i++) bit(g, "tyre", -2.15 + i * 0.287, 0.0, -3.86, 0.18, 0.05, 0.36, 0x50545a); for (const e of [-1, 1]) stave(g, paint("plating", 0xd0d4d8), [e * 0.5, 1.25, -2.4], [e * 0.6, 0.68, -3.05], 0.08); });
  });
}

/** A snow gun on a post, its drum pointing up the slope. Hit the drum and it coughs twice, then blows for a bit. You can hide behind the box and stand on nothing. */
export function snowGun(k: Kit, p: V3, yaw: number, tint = 0xf0c83a) {
  placed(k, p, yaw, () => {
    const aim = Math.PI / 2 - 0.35; unseen(k, () => { k.box("paint", 0, 0.08, -0.35, 1.05, 0.95, 0.8, { bevel: 0 }); k.cyl("paint", 0, 1.35, -0.55, 0.46, 0.4, 1.25, 16, { pitch: aim }); });
    seen(k, (g) => { const l = luck([0, 0, 0], 23); for (const e of [-1, 1]) { bit(g, "paint", e * 0.5, 0, 0, 0.1, 0.12, 2, IRON); g.box("paint", e * 0.5, 0.06, 1.0, 0.1, 0.1, 0.3, { solid: false, bevel: 0, pitch: -0.5, tint: IRON }); bit(g, "paint", e * 0.52, 0.95, -0.02, 0.08, 0.9, 0.16, IRON); lathe(g, "plating", [e * 0.56, 1.62, -0.02], [[0.1, 0], [0.08, 0.05], [0, 0.05]], { seg: 8, roll: -e * Math.PI / 2, tint: 0xb8bcc0 }); }
      // the box: a door ajar in its frame, a handle, two gauges, a warning, a cap of snow
      g.box("paint", 0, 0.1, -0.35, 1.05, 0.9, 0.8, { solid: false, bevel: 0.03, tint: 0xe8e6e0 }); bit(g, "paint", 0, 0.2, -0.762, 0.86, 0.7, 0.02, 0xd0cec6); bit(g, "plating", 0.36, 0.5, -0.785, 0.04, 0.16, 0.04, 0x8a9096); for (const u of [-0.24, 0]) { disc(g, "paint", [u, 0.74, -0.786], [0, 0, -1], 0.08, 0xfafaf4, 12); g.box("rubber", u + 0.02, 0.74, -0.79, 0.01, 0.065, 0.004, { solid: false, bevel: 0, roll: -0.6 }); } bit(g, "paint", -0.12, 0.34, -0.775, 0.42, 0.2, 0.01, tint); for (let i = 0; i < 4; i++) g.box("paint", -0.27 + i * 0.1, 0.36, -0.782, 0.035, 0.16, 0.006, { solid: false, bevel: 0, roll: -0.5, tint: 0x20242a }); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) bit(g, "rubber", e * 0.527, 0.3 + i * 0.1, -0.35, 0.01, 0.045, 0.5, 0x303438); lump(g, "snow", [-0.2, 1.0, -0.4], [0.34, 0.09, 0.32], 0xf4f7fc, { rows: 2, seg: 8, dent: uneven(l, 0.2) });
      // the drum: open at the front, a fan inside, water jets round its lip, a cage behind
      const at: V3 = [0, 1.35, -0.55], way: V3 = [0, Math.cos(aim), Math.sin(aim)]; let fan = () => {}; const drum = () => { lathe(g, "paint", at, [[0.31, 0.35], [0.33, -0.09], [0.35, -0.1], [0.46, 0.04], [0.46, 0.3], [0.4, 0.5], [0.4, 1.12], [0.47, 1.25], [0.44, 1.27], [0.36, 1.1], [0.34, 0.45], [0, 0.44]], { seg: 16, pitch: aim, tint: (_u, j) => rgb(j === 6 || j === 7 ? 0xf0ece4 : j > 8 || j < 2 ? 0x24282c : tint) });
      fan = () => placed(g, at, 0, () => { for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.box("plating", Math.cos(a) * 0.19, 0.78, Math.sin(a) * 0.19, 0.28, 0.015, 0.13, { solid: false, bevel: 0, yaw: -a, pitch: 0.5, tint: 0xc8ccd0 }); } lathe(g, "paint", [0, 0.74, 0], [[0.09, 0], [0.08, 0.1], [0, 0.2]], { seg: 8, tint }); }, { pitch: aim });
      placed(g, at, 0, () => { for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; bit(g, "plating", Math.cos(a) * 0.41, 1.24, Math.sin(a) * 0.41, 0.035, 0.07, 0.035, 0xd8b060); } for (const r of [0.12, 0.24]) lathe(g, "plating", [0, -0.12, 0], [[r, 0], [r + 0.02, 0.006], [r, 0.012]], { seg: 10, tint: 0x9a9ea2 }); for (const a of [0, 0.785, 1.57, 2.356]) g.box("plating", 0, -0.11, 0, 0.68, 0.014, 0.014, { solid: false, bevel: 0, yaw: a, tint: 0x9a9ea2 }); }, { pitch: aim }); };
      machine(g, 3.2, [button([0, -way[1], -way[2]], drum, 0.07), turns([at[0], at[1], at[2]], way, 14, () => fan())], { cue: "can_clank", spills: { what: "snow", at: [at[0], at[1] + way[1] * 1.3, at[2] + way[2] * 1.3], way } });
      // its hose, off over the snow
      const H: V3[] = [[0.2, 0.3, -0.76], [0.24, 0.06, -1.0], [0.6, 0.03, -1.5], [0.5, 0.0, -2.2], [0.9, -0.05, -2.7]]; for (let i = 0; i + 1 < H.length; i++) pole(g, paint("rubber", 0x3a5a7a), H[i]!, H[i + 1]!, 0.045, false, 6); });
  });
}

/** A ridge of ploughed snow along `line`. Low ones are cover for somebody crouched, and you can run over them. */
export function berm(k: Kit, land: Land, line: V2[], h = 1.1, w = 1.5) {
  const L = trace(line, 1.1), seed = k.rand(0, 90), n = L.length, prof: V2[] = [[-1, -0.12], [-0.72, 0.42], [-0.4, 0.88], [0, 1], [0.4, 0.86], [0.74, 0.4], [1, -0.12]];
  skin(k, "snow", L.map((q, i): P3[] => { const a = L[Math.max(0, i - 1)]!, b = L[Math.min(n - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, e = smooth(0, 1.6, Math.min(i, n - 1 - i)); return prof.map(([u, v], j): P3 => { const r = u * w * (0.85 + 0.3 * noise(i / 3 + seed, j)), x = q[0] + nx * r, z = q[1] + nz * r; return [x, land.y(x, z) + (v > 0 ? v * h * e * (0.8 + 0.36 * noise(i / 2.2 + seed, j / 2 + 5)) : v), z]; }); }), { crease: 0.2, flip: true, tint: (_, j) => (j === 3 ? [1, 1, 1] : [0.9, 0.93, 0.98]) });
}

/** A slatted snow fence, taller than you, with a drift gone up its lee side. Bullets go through the slats. */
export function snowFence(k: Kit, land: Land, a: V2, b: V2, drift: 1 | -1) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 2.6), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), at = (t: number, up: number): V3 => { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; return [x, land.y(x, z) + up, z]; };
  for (let i = 0; i <= n; i++) { const p = at(i / n, 0); k.box("siding", p[0], p[1] - 0.3, p[2], 0.14, 2.5, 0.14, { yaw, tint: 0xa88a68, bevel: 0 }); if (i < n) for (let j = 0; j < 5; j++) beam(k, paint("siding", [0xb8946c, 0xa8845c, 0xc09c74][(i + j) % 3]!), at(i / n, 0.35 + j * 0.42), at((i + 1) / n, 0.35 + j * 0.42), 0.04, 0.22); }
  unseen(k, () => { for (let i = 0; i < n; i++) { const m = at((i + 0.5) / n, 0); k.box("siding", m[0], m[1] - 0.2, m[2], 0.08, 2.5, L / n, { yaw, bevel: 0 }); } });
  const nx = Math.cos(yaw) * drift, nz = -Math.sin(yaw) * drift; berm(k, land, [[a[0] + nx * 1.3, a[1] + nz * 1.3], [(a[0] + b[0]) / 2 + nx * 1.5, (a[1] + b[1]) / 2 + nz * 1.5], [b[0] + nx * 1.3, b[1] + nz * 1.3]], 0.9, 1.5);
}

/** Icicles along an eave, from `a` to `b`. Each snaps off when it's shot. */
export function icicles(k: Kit, a: V3, b: V3, n = 16) { for (let i = 0; i < n; i++) { const t = (i + k.rand(0.1, 0.9)) / n, h = k.rand(0.15, 0.6), draw = (g: Kit) => g.cyl("packIce", a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - h, a[2] + (b[2] - a[2]) * t, 0.005, 0.035, h, 5, { solid: false, caps: false }); instead(k, () => draw(k), (g) => loose(g, "icicle", draw)); } }

/** A rack of skis outside a door. Their sizes come off the kit's dice, as they always did. */
export function skis(k: Kit, p: V3, yaw: number, n = 9) {
  placed(k, p, yaw, () => { const high = Array.from({ length: n }, () => { k.rand(); return k.rand(1.55, 1.85); }); unseen(k, () => k.box("wood", 0, 0, 0.02, 2.4, 1.05, 0.4, { bevel: 0 }));
    seen(k, (g) => { const l = luck([0, 0, 0], 24), w = paint("wood", 0xd8a878); for (const x of [-1.2, 1.2]) for (const z of [-0.25, 0.25]) stave(g, w, [x, 0, z], [x, 1.05, 0], 0.07); for (const [y, z] of [[0.3, 0.16], [0.98, 0]] as const) bit(g, "wood", 0, y, z - 0.03, 2.5, 0.08, 0.06, 0xd8a878); for (let i = 0; i < n; i++) if (!l.one(8)) pair(g, l, -1.05 + (i / (n - 1)) * 2.1, 0, 0.3, 0.22, high[i]!); }); });
}

/** Somebody made of three snowballs, with a scarf, a pipe and a smile of coal. */
export function snowman(k: Kit, p: V3, yaw: number, hat = 0x20242a) {
  placed(k, p, yaw, () => { unseen(k, () => k.box("snow", 0, 0, 0, 0.8, 1.4, 0.7, { bevel: 0 })); seen(k, (g) => { const l = luck([0, 0, 0], 25), coal = (x: number, y: number, z: number, r: number) => lathe(g, "tyre", [x, y, z], [[r, 0], [r * 0.7, r * 0.7], [0, r]], { seg: 6, pitch: Math.PI / 2, tint: 0x40444a }), scarf = l.pick([0xd8402c, 0x2f8a6a, 0xe8a83a]);
    for (const [y, r] of [[0.4, 0.5], [1.06, 0.36], [1.56, 0.25]] as const) lathe(g, "snow", [0, y, 0], [[r * 0.5, -r * 0.86], [r * 0.88, -r * 0.45], [r, 0], [r * 0.87, r * 0.5], [r * 0.5, r * 0.86], [0, r]], { seg: 14, tint: 0xf8faff, dent: (u, j) => 1 + (noise(u * 9 + y * 7, j * 1.3) - 0.5) * 0.07 * (u > 0.999 ? 0 : 1) }); lump(g, "snow", [0, 0, 0], [0.72, 0.1, 0.66], 0xf0f4fa, { rows: 2, seg: 12, dent: uneven(l, 0.12) });
    lathe(g, "paint", [0, 1.75, 0], [[0, 0], [0.32, 0], [0.33, 0.02], [0.2, 0.035], [0.215, 0.3], [0.2, 0.32], [0, 0.31]], { seg: 14, roll: 0.09, tint: hat }); lathe(g, "cloth", [0.003, 1.785, 0], [[0.205, 0], [0.212, 0.06]], { seg: 14, roll: 0.09, tint: scarf }); lathe(g, "paint", [0, 1.57, 0.22], [[0.045, 0], [0.036, 0.1], [0.022, 0.22], [0, 0.32]], { seg: 7, pitch: Math.PI / 2 + 0.06, tint: 0xf08a34 });
    for (const e of [-1, 1]) { coal(e * 0.09, 1.65, 0.215, 0.034); coal(e * 0.05, 1.445, 0.215, 0.02); coal(e * 0.105, 1.475, 0.2, 0.02); const h: V3 = [e * 0.86, 1.4 + (e > 0 ? 0.14 : 0), 0.1]; for (const [a, b, r] of [[[e * 0.3, 1.15, 0], h, 0.02], [h, [h[0] + e * 0.13, h[1] + 0.1, 0.12], 0.012], [h, [h[0] + e * 0.15, h[1] + 0.01, 0.16], 0.012], [h, [h[0] + e * 0.05, h[1] + 0.15, 0.08], 0.012]] as [V3, V3, number][]) pole(g, paint("bark", 0x9a8068), a, b, r, false, 5); } for (const y of [0.95, 1.1, 1.24]) coal(0, y, 0.36 - Math.abs(y - 1.06) * 0.28, 0.034);
    lathe(g, "cloth", [0, 1.32, 0], [[0.2, 0], [0.27, 0.02], [0.28, 0.08], [0.2, 0.12]], { seg: 12, tint: scarf }); g.box("cloth", 0.13, 0.98, 0.3, 0.13, 0.4, 0.04, { solid: false, bevel: 0, roll: 0.12, pitch: 0.12, tint: scarf }); bit(g, "cloth", 0.155, 0.98, 0.31, 0.15, 0.04, 0.045, 0xf4ecd8); }); });
}

/** A slalom gate: two poles and a flag between them, across the way the racers come. */
export function gate(k: Kit, land: Land, x: number, z: number, tint: number, wide = 2.2) { const [a, b] = [land.at(x, z - wide / 2), land.at(x, z + wide / 2)]; for (const p of [a, b]) pole(k, paint("paint", tint), [p[0], p[1] - 0.2, p[2]], [p[0], p[1] + 1.9, p[2]], 0.035); k.drape([a[0], a[1] + 1.75, a[2]], [b[0], b[1] + 1.75, b[2]], [b[0], b[1] + 1.05, b[2]], [a[0], a[1] + 1.05, a[2]], 0.05, [tint]); }

/** A lookout on legs with a stair up and a snowy roof. The stair climbs along z, `up` way. */
export function lookout(k: Kit, x: number, y: number, z: number, up: 1 | -1, high = 3.6, tint = 0xb88a5c) {
  const run = high * 1.42, w = 1.7; landing(k, x - w, x + w, y + high, z - 1.7, z + 1.7, { kind: "wood", legs: y - 0.4, rails: ["x0", "x1", up > 0 ? "z1" : "z0"] }); stairs(k, x, y, z - up * (1.7 + run), up > 0 ? "z+" : "z-", 1.4, high, { kind: "open", hideStringerEnd: true, rails: [1, -1], rail: "wood", m: paint("woodLight", 0xd8b890) });
  for (const e of [-1, 1]) { for (const g of [-1, 1]) k.box("wood", x + e * (w - 0.1), y + high, z + g * 1.6, 0.16, 2.5, 0.16, { tint, bevel: 0 }); beam(k, paint("wood", tint), [x - w, y + 0.3, z + e * 1.6], [x + w, y + high - 0.3, z + e * 1.6], 0.1); for (let i = 0; i < 4; i++) k.box("wood", x + e * (w - 0.02), y + high + 0.05 + i * 0.23, z, 0.05, 0.2, 3.3, { solid: false, bevel: 0, tint }); unseen(k, () => k.box("wood", x + e * (w - 0.02), y + high, z, 0.1, 0.95, 3.3, { bevel: 0 })); }
  prism(k, paint("wood", tint), "x", x - w - 0.4, x + w + 0.4, [[z - 2.1, y + high + 2.4], [z + 2.1, y + high + 2.4], [z, y + high + 3]]); prism(k, paint("snow"), "x", x - w - 0.45, x + w + 0.45, [[z - 2.15, y + high + 2.42], [z + 2.15, y + high + 2.42], [z + 2.05, y + high + 2.62], [z, y + high + 3.25], [z - 2.05, y + high + 2.62]]);
}
