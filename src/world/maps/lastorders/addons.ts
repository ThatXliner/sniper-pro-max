import type { Kit } from "../../kit";
import { beam, on, paint, prism, sign, spot, yawOf, type Face, type V2, type V3 } from "../../parts/forms";
import { blend, instead, luck, near, type Luck } from "../../parts/hand";
import { rgb } from "../../parts/mesh";
import { drink, nuts } from "./bar";
import { chalk } from "./neon";
import { at, block, face, hose, on2, round } from "./small";
import { porthole } from "./street";

/** Rooms to sleep in, one bed each, bolted to the corner of a block and up past its roof. Each sticks out as much as it likes, so there's a way up. */
export function capsules(k: Kit, [x, z]: V2, tint: number) {
  const W = 1.62, H = 1.4; for (let row = 0; row < 6; row++) for (let i = 0; i < 3; i++) {
    if (row === 5 && i !== 1) continue; const cx = x + (i - 1) * W, y = 2.7 + row * H, deep = [0.95, 0.5, 1.25, 0.7][(row * 2 + i) % 4]!, lit = (row + i * 2) % 5 < 3, f: Face = { k, side: "z-", at: z };
    k.slab("panel", cx - W / 2 + 0.05, cx + W / 2 - 0.05, y + 0.04, y + H - 0.04, z - deep, z + 1.6, { tint, bevel: 0.06 });
    instead(k, () => { for (const [r, o, s] of [[0.46, 0.03, "enamel"], [0.37, 0.05, lit ? "winWarm" : "pane"]] as const) { const pts = Array.from({ length: 16 }, (_, n) => { const a = (n / 16) * Math.PI * 2; return spot(f, cx - Math.cos(a) * r, y + H / 2 + Math.sin(a) * r, deep + o); }); k.poly(s, pts, [0, 0, -1], pts.map((_, n): V2 => [Math.cos((n / 16) * Math.PI * 2), Math.sin((n / 16) * Math.PI * 2)]), s === "enamel" ? 0x4a5058 : 0xffffff, false); } }, (g) => { const l = luck([cx, y, z], 51); porthole(g, { ...f, k: g }, cx, y + H / 2, deep, lit, l); trimmings(g, { ...f, k: g }, cx, y, W, H, deep, l, row * 3 + i + 101); });
  }
}
/** The rest of a room that came off a lorry: its seams, its number, a vent that drips and a rung to get in by. */
function trimmings(g: Kit, f: Face, u: number, y: number, W: number, H: number, deep: number, l: Luck, no: number) {
  const s = at(spot(f, u, y, deep), yawOf(f.side)), n = s.way([0, 0, 1]), Q = (x0: number, x1: number, y0: number, y1: number, o: number) => [s.put([x0, y0, o]), s.put([x1, y0, o]), s.put([x1, y1, o]), s.put([x0, y1, o])], w = W / 2 - 0.13;
  for (const e of [-1, 1]) for (const [x0, x1, y0, y1] of [[e * w - 0.004, e * w + 0.004, 0.13, H - 0.13]] as const) face(g, Q(x0, x1, y0, y1, 0.0015), n, 0x4a4e52); for (const v of [0.13, H - 0.13]) face(g, Q(-w, w, v - 0.004, v + 0.004, 0.0015), n, 0x4a4e52);
  const e = l.pick([-1, 1]), v = at(s.put([e * 0.6, 0.2, 0]), yawOf(f.side)); block(g, v, 0, 0, 0.02, 0.17, 0.13, 0.04, 0x9aa0a4, { part: "metal", skip: "z-" }); for (let i = 0; i < 3; i++) block(g, v, 0, 0.02 + i * 0.036, 0.045, 0.14, 0.022, 0.016, 0x6a7076, { skip: "z-" });
  const p = at(s.put([-e * 0.58, H - 0.27, 0.004]), yawOf(f.side)); face(g, [p.put([-0.09, -0.05, 0]), p.put([0.09, -0.05, 0]), p.put([0.09, 0.06, 0]), p.put([-0.09, 0.06, 0])], n, 0x2c4658, 1, "gloss"); chalk(g, String(no), 0, -0.035, 0.075, (a, b) => p.put([a, b, 0.002]), n, 0xf0ece0);
  hose(g, "metal", [[-0.17, 0.1, 0], [-0.17, 0.1, 0.07], [0.17, 0.1, 0.07], [0.17, 0.1, 0]].map((q) => s.put(q as V3)), 0.012, 5, 0xb8bec4);
}
/** Four posts, a tin roof with a lean to it, and somewhere to sit out of the rain. Its high edge hangs over the alley. */
export function roofBar(k: Kit, x0: number, x1: number, z0: number, z1: number, y: number, tints: number[]) {
  const iron = paint("enamel", 0x4a5058); for (const x of [x0 + 0.15, x1 - 0.75]) for (const z of [z0 + 0.15, z1 - 0.15]) k.box("enamel", x, y, z, 0.1, 2.5, 0.1, { tint: 0x4a5058 });
  prism(k, paint("zinc", 0xb8a8a0), "z", z0 - 0.2, z1 + 0.2, [[x0 - 0.2, y + 2.4], [x1, y + 2.95], [x1, y + 2.87], [x0 - 0.2, y + 2.32]]); for (const z of [z0 + 0.15, z1 - 0.15]) beam(k, iron, [x0, y + 2.32, z], [x1 - 0.1, y + 2.84, z], 0.08);
  k.drape([x1 + 0.01, y + 2.87, z0 - 0.2], [x1 + 0.01, y + 2.87, z1 + 0.2], [x1 + 0.03, y + 2.55, z1 + 0.2], [x1 + 0.03, y + 2.55, z0 - 0.2], 0.02, tints, 8);
  k.cable([x0 + 0.2, y + 2.3, z0 + 0.3], [x1 - 0.8, y + 2.5, z1 - 0.3], 0.2, 0.012); instead(k, () => { for (let i = 1; i < 6; i++) k.cyl("lampWarm", x0 + 0.2 + ((x1 - x0 - 1) * i) / 6, y + 2.12 + i * 0.03, z0 + 0.3 + ((z1 - z0 - 0.6) * i) / 6, 0.05, 0.04, 0.1, 8, { solid: false }); }, (g) => {
    const l = luck([x0, y, z0], 52); for (let i = 1; i < 6; i++) { const t = i / 6, p: V3 = [x0 + 0.2 + (x1 - x0 - 1) * t, y + 2.3 + 0.2 * t - 0.8 * t * (1 - t) - 0.012, z0 + 0.3 + (z1 - z0 - 0.6) * t]; round(g, "matt", p, [[0.02, -0.05], [0.024, -0.02], [0.014, 0.005]], { seg: 8, tint: 0x1c1a18 }); round(g, "plain", p, [[0, -0.17], [0.03, -0.155], [0.045, -0.12], [0.036, -0.08], [0.02, -0.05]], { seg: 10, tint: l.pick([0xffc070, 0xffb060, 0xff9a50]) }, 7); }
    // a mat, a low table made of a crate lid, cushions and what's left of last night
    const cx = (x0 + x1) / 2 - 0.25, cz = (z0 + z1) / 2, m = at([cx, y, cz], 0.06), up: V3 = [0, 1, 0], mat = (a: number, b: number, h: number) => [m.put([-a, h, b]), m.put([a, h, b]), m.put([a, h, -b]), m.put([-a, h, -b])]; face(g, mat(1.12, 0.92, 0.008), up, 0x6a5a34, 1, "matt"); face(g, mat(1.04, 0.84, 0.0095), up, 0xb8a468, 1, "matt"); for (let i = 0; i < 9; i++) face(g, [m.put([-1.04, 0.0105, -0.8 + i * 0.2]), m.put([1.04, 0.0105, -0.8 + i * 0.2]), m.put([1.04, 0.0105, -0.785 + i * 0.2]), m.put([-1.04, 0.0105, -0.785 + i * 0.2])], up, 0x8c7a48, 1, "matt");
    for (const [x, z, t] of [[-0.62, 0.5, tints[0]!], [0.55, 0.56, 0x3a6a78], [0.66, -0.42, tints[1]!], [-0.58, -0.5, 0xd8a040]] as const) { const q = m.put([x + l(-0.08, 0.08), 0.01, z + l(-0.08, 0.08)]), c = near(l, t, 0.1); round(g, "matt", q, [[0.19, 0], [0.235, 0.035], [0.22, 0.07], [0.13, 0.095], [0.02, 0.078], [0, 0.074]], { seg: 16, yaw: l(0, 6), tint: (_, j) => rgb(j === 1 ? blend(c, 0xffffff, 0.25) : j > 3 ? blend(c, 0, 0.4) : c) }); }
    block(g, m, 0, 0.1, 0, 0.62, 0.03, 0.44, 0x8a5a38, { part: "gloss", skip: "" }); for (const e of [-1, 1]) block(g, m, e * 0.24, 0.01, 0, 0.04, 0.09, 0.38, 0x5a3622, { part: "gloss" }); drink(g, m.put([-0.16, 0.131, 0.08]), l); drink(g, m.put([0.19, 0.131, -0.06]), l); nuts(g, on2(m, [0.02, 0.131, 0.12]), l);
  }); k.lamp([(x0 + x1) / 2, y + 1.8, (z0 + z1) / 2], 0xffb070, 14, 7);
}
/** One more room than the plans allowed, hung off the front. */
export function hangingRoom(f: Face, u: number, w: number, y: number, high: number, deep: number, tint: number) {
  on(f, "limewash", u, y, deep / 2, w, high, deep, { solid: true, tint, bevel: 0.02 }); on(f, "winWarm", u, y + 0.75, deep + 0.01, w - 0.4, 0.95, 0.02); for (const e of [-1, 0, 1]) on(f, "enamel", u + (e * (w - 0.4)) / 2, y + 0.72, deep + 0.03, 0.06, 1.01, 0.05, { tint: 0x3a4048 }); on(f, "enamel", u, y + 0.68, deep + 0.05, w - 0.2, 0.06, 0.14, { tint: 0x5a6068 });
  const s = sign(f.side), o = (d: number) => f.at + s * d; prism(f.k, paint("zinc", 0xb0a8a8), f.side[0] === "x" ? "z" : "x", u - w / 2 - 0.12, u + w / 2 + 0.12, [[o(0), y + high + 0.3], [o(deep + 0.2), y + high + 0.08], [o(deep + 0.2), y + high], [o(0), y + high]]); for (const e of [-1, 1]) beam(f.k, paint("enamel", 0x4a5058), spot(f, u + e * (w / 2 - 0.15), y - 0.6, 0.04), spot(f, u + e * (w / 2 - 0.15), y, deep - 0.1), 0.07);
}
