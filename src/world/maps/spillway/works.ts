/** The dam's machinery. */
import type { Kit } from "../../kit";
import { shade } from "../../steelwork";
import { beam, IRON, paint, pole, type Face, type V2 } from "../../parts/forms";
import { instead, lathe, luck, seen, stain } from "../../parts/hand";
import { place } from "../../parts/plan";
import { rusty } from "../../parts/used";
import { mark, strip } from "../../parts/wear";
import { danger, DIRT, gauge, joint, knob, louvre, lump, patch, plate, seep, sides, SLIME, wheel, words } from "./detail";

const GREEN = 0x4f7a72;
/** A pier between two gates, with the slots the gates slide in. */
export function pier(k: Kit, z: number, y0: number, y1: number) { k.slab("concrete", -6, 2, y0, y1, z - 0.6, z + 0.6, { bevel: 0, tint: 0xd8d2c8 }); k.cyl("concrete", -6, y0 - 1.6, z, 0.6, 0.6, y1 - y0 + 1.6, 14, { tint: 0xd8d2c8 });
  seen(k, (g) => { for (const side of ["z+", "z-"] as const) seep({ k: g, side, at: z + (side === "z+" ? 0.6 : -0.6) }, -5.95, 1.98, y0, y1, { every: 3, tides: [[y0, 1.15, SLIME, 0.55], [y0, 0.62, 0x2c3022, 0.5]] }); strip({ k: g, side: "x+", at: 2 }, "grime", z - 0.59, z + 0.59, y0, 1, { tint: SLIME, strength: 0.9 }); });
}
/** Steel gate between two piers, lifted `up`. */
export function gate(k: Kit, z: number, up: number) {
  const x = -3.6, y = 17.9 + up, w = 6, top = Math.min(21.15, y + 3.25); k.slab("shipPaint", x - 0.09, x + 0.09, y, top, z - w / 2, z + w / 2, { bevel: 0, tint: 0x6a5a4c }); for (let q = y + 0.05; q < top - 0.1; q += 0.8) k.slab("shipPaint", x + 0.09, x + 0.38, q, q + 0.14, z - w / 2, z + w / 2, { bevel: 0, solid: false, tint: GREEN }); for (let i = 0; i <= 6; i++) k.box("shipPaint", x + 0.2, y, z - w / 2 + 0.06 + (i * (w - 0.12)) / 6, 0.26, top - y, 0.12, { solid: false, bevel: 0, tint: GREEN });
}
/** A generator: the round lid you see, over the shaft you don't. */
export function generator(k: Kit, x: number, y: number, z: number, tint: number, no: number) {
  instead(k, () => {
  k.cyl("whiteTile", x, y, z, 3.1, 3.1, 0.35, 28, { tint: 0xd8d8cc }); k.cyl("shipPaint", x, y + 0.35, z, 2.6, 2.6, 1.5, 28, { tint }); k.cyl("shipPaint", x, y + 1.85, z, 2.6, 2.2, 0.3, 28, { tint: shade(tint, 0.85) }); k.cyl("shipPaint", x, y + 2.15, z, 1.0, 0.9, 0.9, 20, { tint: 0xe0dccc }); k.cyl("zinc", x, y + 3.05, z, 0.5, 0.3, 0.3, 14, { tint: 0xc8ccc8 });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; k.box("enamel", x + Math.cos(a) * 2.62, y + 0.6, z + Math.sin(a) * 2.62, 0.06, 0.9, 0.8, { yaw: -a, solid: false, bevel: 0, tint: shade(tint, 0.55) }); } for (const e of [-1, 1]) pole(k, paint("enamel", GREEN), [x - 2.4, y + 0.25, z + e * 0.7], [x - 4.2, y + 0.25, z + e * 0.7], 0.2, false, 10);
  }, (g) => {
    const l = luck([x, y, z], 320), dark = shade(tint, 0.55), S = Math.PI / 28, R = 2.6 * Math.cos(S); g.cyl("whiteTile", x, y, z, 3.1, 3.1, 0.35, 28, { tint: 0xd8d8cc }); lathe(g, "zinc", [x, y, z], [[3.095, 0.3], [3.11, 0.33], [3.09, 0.365], [3.0, 0.365]], { seg: 28, tint: 0x9a9e9a });
    stain(g, () => { g.cyl("shipPaint", x, y + 0.35, z, 2.6, 2.6, 1.5, 28, { tint, caps: false }); g.cyl("shipPaint", x, y + 1.85, z, 2.6, 2.2, 0.3, 28, { tint: shade(tint, 0.85) }); }, rusty(l, 0.5)); g.cyl("shipPaint", x, y + 2.15, z, 1.0, 0.9, 0.9, 20, { tint: 0xe0dccc }); g.cyl("zinc", x, y + 3.05, z, 0.5, 0.3, 0.3, 14, { tint: 0xc8ccc8 });
    // a foot, a bolted rim under the lid, and a cream band
    lathe(g, "shipPaint", [x, y + 0.35, z], [[R + 0.14, 0], [R + 0.14, 0.05], [R, 0.06]], { seg: 28, tint: dark }); lathe(g, "shipPaint", [x, y + 1.76, z], [[R, 0], [R + 0.08, 0.01], [R + 0.08, 0.09], [R, 0.1]], { seg: 28, tint: shade(tint, 0.8) }); lathe(g, "paint", [x, y + 1.6, z], [[R + 0.008, 0], [R + 0.008, 0.07]], { seg: 28, tint: 0xe4dcc8 });
    for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * Math.PI * 2; lathe(g, "zinc", [x + Math.cos(a) * (R + 0.045), y + 1.858, z + Math.sin(a) * (R + 0.045)], [[0.028, 0], [0.026, 0.03], [0, 0.03]], { seg: 6, tint: 0x8a8c88 }); }
    // round the side: vents, and a door to climb in by. The curve falls away from a flat panel, so each stands on a frame
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; place(g, { x: x + Math.cos(a) * (R - 0.02), y: y + 0.6, z: z + Math.sin(a) * (R - 0.02), yaw: Math.PI / 2 - a }, () => {
      const f: Face = { k: g, side: "z+", at: 0 }; g.box("shipPaint", 0, 0, 0, 0.84, 0.9, 0.1, { solid: false, bevel: 0, tint: shade(tint, 0.82) }); if (i % 5 === 1) { lump(f, "shipPaint", 0, 0.05, 0.7, 0.8, 0.02, tint, 0.05, 0.006); for (const v of [0.16, 0.66]) lump(f, "zinc", -0.33, v, 0.05, 0.1, 0.03, 0x7a7e80, 0.06); lump(f, "zinc", 0.27, 0.36, 0.03, 0.18, 0.04, 0x9aa09c, 0.07, 0.006); danger(f, -0.02, 0.56, 0.24, 0.074); words(f, "NOBODY INSIDE", 0, 0.26, 0.055, 0xf0ece0, 0.074, l); }
      else { louvre(f, 0, 0.08, 0.68, 0.74, shade(tint, 0.62), 6, 0.05); for (const e of [-0.395, 0.395]) for (const v of [0.05, 0.83]) patch(f, "zinc", e, v, 0.026, 0.026, 0x8a8c88, 0.054); } }); }
    for (const a of [0.31, 3.46]) place(g, { x: x + Math.cos(a) * (R + 0.012), y: y + 1.3, z: z + Math.sin(a) * (R + 0.012), yaw: Math.PI / 2 - a }, () => plate({ k: g, side: "z+", at: 0 }, [`UNIT ${no}`], 0, 0.02, 0.15));
    // lid: eyes to lift it by. Above it the exciter, with a slot for the brushes
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.6, c = [x + Math.cos(a) * 1.7, y + 2.15, z + Math.sin(a) * 1.7] as const; g.box("enamel", c[0], c[1] - 0.01, c[2], 0.22, 0.03, 0.22, { solid: false, bevel: 0.006, yaw: -a, tint: 0x3a4044 }); lathe(g, "zinc", [c[0], c[1] + 0.09, c[2]], Array.from({ length: 6 }, (_, j): V2 => { const b = -Math.PI / 2 + (j / 5) * Math.PI * 2; return [0.065 + Math.cos(b) * 0.018, Math.sin(b) * 0.018]; }), { seg: 10, tint: 0x9a9e9c, pitch: Math.PI / 2, yaw: a }); }
    lathe(g, "enamel", [x, y + 2.15, z], [[1.09, 0], [1.09, 0.05], [0.96, 0.06]], { seg: 28, tint: 0x4a4e4c }); lathe(g, "enamel", [x, y + 2.98, z], [[0.88, 0], [0.96, 0.01], [0.96, 0.08], [0.5, 0.09]], { seg: 28, tint: 0x4a4e4c }); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; place(g, { x: x + Math.cos(a) * 0.92, y: y + 2.44, z: z + Math.sin(a) * 0.92, yaw: Math.PI / 2 - a }, () => louvre({ k: g, side: "z+", at: 0.012 }, 0, 0, 0.36, 0.3, 0x5a605c, 2)); }
    // cooling water in and out, with a valve on each, and a flange where they go into the floor
    for (const e of [-1, 1]) { const p = z + e * 0.7, green = 0x4f7a72; stain(g, () => pole(g, paint("paint", green), [x - 2.4, y + 0.25, p], [x - 4.2, y + 0.25, p], 0.2, false, 16), rusty(l, 0.8)); joint(g, [x - 3.25, y + 0.25, p], 0.2, shade(green, 0.78), "x"); g.box("concrete", x - 4.2, y, p, 0.5, 0.52, 0.66, { solid: false, bevel: 0.03, tint: 0xb8b2a4 }); g.box("paint", x - 3.62, y + 0.1, p, 0.36, 0.38, 0.4, { solid: false, bevel: 0.06, tint: shade(green, 0.9) }); lathe(g, "zinc", [x - 3.62, y + 0.45, p], [[0.03, 0], [0.03, 0.26]], { seg: 8, tint: 0x9a9e9c }); lathe(g, "paint", [x - 3.62, y + 0.69, p], Array.from({ length: 6 }, (_, j): V2 => { const b = -Math.PI / 2 + (j / 5) * Math.PI * 2; return [0.19 + Math.cos(b) * 0.016, Math.sin(b) * 0.016]; }), { seg: 16, tint: e > 0 ? 0xb8382a : 0x3a78b0 }); for (let i = 0; i < 2; i++) g.box("paint", x - 3.62, y + 0.68, p, 0.38, 0.02, 0.025, { solid: false, bevel: 0, yaw: i * 1.57 + 0.4, tint: e > 0 ? 0xb8382a : 0x3a78b0 }); }
  });
}
/** Oil-filled transformer with its cooling fins and bushings. A good thing to hide behind and a poor one to stand by. */
export function transformer(k: Kit, x: number, y: number, z: number) {
  k.slab("concrete", x - 1.7, x + 1.7, y - 0.1, y + 0.2, z - 2, z + 2, { tint: 0xc0bab0, bevel: 0.03 }); k.box("shipPaint", x, y + 0.2, z, 1.9, 2.1, 3, { tint: 0x7f948a, bevel: 0.05 }); for (const s of [-1, 1]) { k.box("shipPaint", x + s * 1.22, y + 0.5, z, 0.5, 1.5, 2.5, { tint: 0x5f746a, bevel: 0 }); for (let i = 0; i < 9; i++) k.box("shipPaint", x + s * 1.25, y + 0.45, z - 1.2 + i * 0.3, 0.56, 1.6, 0.07, { solid: false, bevel: 0, tint: 0x7f948a, draw: s < 0 ? { max: [0.014, 0, 0] } : { min: [-0.014, 0, 0] } }); }
  k.cyl("shipPaint", x - 0.2, y + 2.75, z - 1.1, 0.3, 0.3, 2.2, 14, { pitch: Math.PI / 2, tint: 0x8fa49a }); for (const e of [-0.8, 0, 0.8]) instead(k, () => { beam(k, paint("enamel", IRON), [x + e, y + 2.2, z], [x + e, y + 2.5, z], 0.14); for (let i = 0; i < 5; i++) k.cyl("whiteTile", x + e, y + 2.45 + i * 0.22, z, 0.15 - i * 0.015, 0.08, 0.17, 9, { solid: false, tint: 0x9a5a44 }); }, (g) => {
    // glazed sheds, one under another, with a cap for the wire
    lathe(g, "enamel", [x + e, y + 2.3, z], [[0.17, 0], [0.17, 0.05], [0.09, 0.07], [0.09, 0.16]], { seg: 12, tint: 0x6f847a }); const line: V2[] = []; for (let i = 0; i < 5; i++) { const r = 0.165 - i * 0.015, v = i * 0.215; line.push([0.075, v], [r, v + 0.06], [0.08, v + 0.13]); } lathe(g, "paint", [x + e, y + 2.45, z], line, { seg: 10, tint: 0x8a3f28 }); lathe(g, "zinc", [x + e, y + 3.52, z], [[0.06, 0], [0.06, 0.09], [0.02, 0.1], [0.02, 0.2], [0, 0.2]], { seg: 8, tint: 0xb0b4b0 });
  });
  seen(k, (g) => {
    const l = luck([x, y, z], 321), S = sides(g, x, z, 1.9, 3), grey = 0x7f948a, dark = shade(grey, 0.7); g.box("shipPaint", x, y + 2.27, z, 2.04, 0.06, 3.14, { solid: false, bevel: 0.012, tint: shade(grey, 0.85) }); for (let i = 0; i < 6; i++) for (const e of [-1, 1]) lathe(g, "zinc", [x + e * 0.98, y + 2.33, z - 1.4 + i * 0.56], [[0.024, 0], [0.022, 0.024], [0, 0.026]], { seg: 6, tint: 0x9a9c98 });
    for (const s of [S["z+"], S["z-"]]) { const i = s.side === "z+" ? 1 : -1; plate(s, [`T${i > 0 ? 1 : 2}`, "OIL 400 GAL"], x, y + 1.72, 0.09); danger(s, x - 0.55, y + 1.3, 0.34); for (const e of [-0.86, 0.86]) lump(s, "shipPaint", x + e, y + 0.24, 0.06, 2.0, 0.05, shade(grey, 0.9)); gauge(s, x + 0.5, y + 1.32, 0.11, l); louvre(s, x + 0.05, y + 0.5, 0.5, 0.34, dark, 5); mark(s, "streakB", x + 0.5, y + 0.8, { wide: 0.5, tint: 0x5a3622, strength: 0.6 }); strip(s, "grime", x - 0.92, x + 0.92, y + 0.2, 0.45, { tint: DIRT, strength: 0.8 }); wheel(s, x - 0.6, y + 0.5, 0.11, 0xb8382a, 0.12); words(s, l.pick(["IT HUMS", "WARM. KEEP OFF", "DO NOT LICK"]), x + 0.1, y + 1.02, 0.1, 0xf0ece0, 0.006, l); }
    // headers that feed the fins, the oil tank's end caps, sight glass and pipe
    for (const s of [-1, 1]) for (const v of [0.5, 1.98]) pole(g, paint("shipPaint", dark), [x + s * 1.27, y + v, z - 1.25], [x + s * 1.27, y + v, z + 1.25], 0.07, false, 10); for (const e of [-1.12, 1.12]) lathe(g, "shipPaint", [x - 0.2, y + 2.75, z + e], [[0, -0.02], [0.34, -0.02], [0.34, 0.02], [0, 0.02]], { seg: 18, tint: shade(0x8fa49a, 0.8), pitch: Math.PI / 2 }); knob({ k: g, side: "z+", at: z + 1.14 }, "glass", x - 0.2, y + 2.75, [[0.09, 0], [0.09, 0.02], [0, 0.024]], 0xe0a040, 12); for (const e of [-0.6, 0.6]) g.box("enamel", x - 0.2, y + 2.3, z + e, 0.42, 0.24, 0.05, { solid: false, bevel: 0, tint: dark }); pole(g, paint("paint", dark), [x + 0.02, y + 2.3, z + 0.95], [x + 0.02, y + 2.6, z + 0.95], 0.05, false, 8);
    for (const s of ["x+", "x-", "z+", "z-"] as const) { const f = sides(g, x, z, 3.4, 4)[s], m = s[0] === "x" ? z : x, w = s[0] === "x" ? 1.98 : 1.68; strip(f, "grime", m - w, m + w, y, 0.18, { tint: DIRT, strength: 0.8 }); }
  });
}
