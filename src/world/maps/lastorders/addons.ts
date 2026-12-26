import type { Kit } from "../../kit";
import { beam, on, paint, prism, sign, spot, type Face, type V2 } from "../../parts/forms";

/** Rooms to sleep in, one bed each, bolted to the corner of a block and up past its roof. Each sticks out as much as it likes, so there's a way up. */
export function capsules(k: Kit, [x, z]: V2, tint: number) {
  const W = 1.62, H = 1.4; for (let row = 0; row < 6; row++) for (let i = 0; i < 3; i++) {
    if (row === 5 && i !== 1) continue; const cx = x + (i - 1) * W, y = 2.7 + row * H, deep = [0.95, 0.5, 1.25, 0.7][(row * 2 + i) % 4]!, lit = (row + i * 2) % 5 < 3, f: Face = { k, side: "z-", at: z };
    k.slab("panel", cx - W / 2 + 0.05, cx + W / 2 - 0.05, y + 0.04, y + H - 0.04, z - deep, z + 1.6, { tint, bevel: 0.06 });
    for (const [r, o, s] of [[0.46, 0.03, "enamel"], [0.37, 0.05, lit ? "winWarm" : "pane"]] as const) { const pts = Array.from({ length: 16 }, (_, n) => { const a = (n / 16) * Math.PI * 2; return spot(f, cx - Math.cos(a) * r, y + H / 2 + Math.sin(a) * r, deep + o); }); k.poly(s, pts, [0, 0, -1], pts.map((_, n): V2 => [Math.cos((n / 16) * Math.PI * 2), Math.sin((n / 16) * Math.PI * 2)]), s === "enamel" ? 0x4a5058 : 0xffffff, false); }
  }
}
/** Four posts, a tin roof with a lean to it, and somewhere to sit out of the rain. Its high edge hangs over the alley. */
export function roofBar(k: Kit, x0: number, x1: number, z0: number, z1: number, y: number, tints: number[]) {
  const iron = paint("enamel", 0x4a5058); for (const x of [x0 + 0.15, x1 - 0.75]) for (const z of [z0 + 0.15, z1 - 0.15]) k.box("enamel", x, y, z, 0.1, 2.5, 0.1, { tint: 0x4a5058 });
  prism(k, paint("zinc", 0xb8a8a0), "z", z0 - 0.2, z1 + 0.2, [[x0 - 0.2, y + 2.4], [x1, y + 2.95], [x1, y + 2.87], [x0 - 0.2, y + 2.32]]); for (const z of [z0 + 0.15, z1 - 0.15]) beam(k, iron, [x0, y + 2.32, z], [x1 - 0.1, y + 2.84, z], 0.08);
  k.drape([x1 + 0.01, y + 2.87, z0 - 0.2], [x1 + 0.01, y + 2.87, z1 + 0.2], [x1 + 0.03, y + 2.55, z1 + 0.2], [x1 + 0.03, y + 2.55, z0 - 0.2], 0.02, tints, 8);
  k.cable([x0 + 0.2, y + 2.3, z0 + 0.3], [x1 - 0.8, y + 2.5, z1 - 0.3], 0.2, 0.012); for (let i = 1; i < 6; i++) k.cyl("lampWarm", x0 + 0.2 + ((x1 - x0 - 1) * i) / 6, y + 2.12 + i * 0.03, z0 + 0.3 + ((z1 - z0 - 0.6) * i) / 6, 0.05, 0.04, 0.1, 8, { solid: false }); k.lamp([(x0 + x1) / 2, y + 1.8, (z0 + z1) / 2], 0xffb070, 14, 7);
}
/** One more room than the plans allowed, hung off the front. */
export function hangingRoom(f: Face, u: number, w: number, y: number, high: number, deep: number, tint: number) {
  on(f, "limewash", u, y, deep / 2, w, high, deep, { solid: true, tint, bevel: 0.02 }); on(f, "winWarm", u, y + 0.75, deep + 0.01, w - 0.4, 0.95, 0.02); for (const e of [-1, 0, 1]) on(f, "enamel", u + (e * (w - 0.4)) / 2, y + 0.72, deep + 0.03, 0.06, 1.01, 0.05, { tint: 0x3a4048 }); on(f, "enamel", u, y + 0.68, deep + 0.05, w - 0.2, 0.06, 0.14, { tint: 0x5a6068 });
  const s = sign(f.side), o = (d: number) => f.at + s * d; prism(f.k, paint("zinc", 0xb0a8a8), f.side[0] === "x" ? "z" : "x", u - w / 2 - 0.12, u + w / 2 + 0.12, [[o(0), y + high + 0.3], [o(deep + 0.2), y + high + 0.08], [o(deep + 0.2), y + high], [o(0), y + high]]); for (const e of [-1, 1]) beam(f.k, paint("enamel", 0x4a5058), spot(f, u + e * (w / 2 - 0.15), y - 0.6, 0.04), spot(f, u + e * (w / 2 - 0.15), y, deep - 0.1), 0.07);
}
