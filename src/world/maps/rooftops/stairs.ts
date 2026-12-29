import type { Kit } from "../../kit";
import { against } from "../../parts/drinks";
import { spot, type Face } from "../../parts/forms";
import { luck, near, piecemeal } from "../../parts/hand";
import type { V3 } from "../../parts/mesh";
import { cut, moved } from "../../parts/painted";
import { shade } from "../../steelwork";
import { ART, INK } from "./sheet";
import { daubs, wares } from "./shops";

/* What's on the walls and ceilings of the stairs in the middle blocks. All of it is only drawn. */
const { picture, crate, turn, lid, bar, piece } = wares, TAU = Math.PI * 2;
/** A flat's number, stuck on. */
const number = (s: ReturnType<typeof against>, n: string, x: number, y: number, z: number, h: number, tint = 0x2a2420) => [...n].forEach((c, i) => daubs.picture(s, [x + (i - n.length / 2) * h * 0.56, x + (i - n.length / 2) * h * 0.56 + h * 0.56, y, y + h], z, INK[`n${c}` as "n0"], { tint }));

/** The letterboxes for everyone upstairs, four across and three down: `u` along the wall, and the lowest `rise` metres over a floor at `ground`. */
export function letterboxes(f: Face, u: number, ground: number, rise: number, other: boolean) {
  const y = ground + rise, s = moved(against(f, u), [0, y, 0]), l = luck(spot(f, u, y, 0), 2), W = 0.27, H = 0.215, D = 0.13, N = [ART.nameA, ART.nameF, ART.nameC, ART.nameG, ART.nameB, ART.nameE, ART.nameD, ART.nameH] as const, paint = other ? 0x8a4a3a : 0x5f8272, frame = shade(paint, 0.62), stuffed = 5, bent = 3;
  crate(s, [-W * 2 - 0.035, W * 2 + 0.035, -0.035, H * 3 + 0.05, 0, D], frame, { show: "flrtu", cell: ART.metal, foot: 0.9 }); crate(s, [-W * 2 - 0.055, W * 2 + 0.055, H * 3 + 0.05, H * 3 + 0.07, 0, D + 0.03], paint, { show: "flrtu", cell: ART.metal, foot: 1 });
  for (let i = 0; i < 12; i++) {
    const x = ((i % 4) - 1.5) * W, b = (2 - Math.floor(i / 4)) * H, w = W / 2 - 0.009, c = i === 6 ? 0xc8a050 : near(l, paint, 0.1), n = `${1 + Math.floor(i / 4)}${1 + (i % 4)}`;
    const door = (p: typeof s, x0: number) => {
      crate(p, [x0, x0 + w * 2, 0.008, H - 0.008, 0, 0.012], c, { show: "flrtub", cell: ART.metal, foot: 0.85 }); const m = x0 + w;
      crate(p, [m - 0.092, m + 0.092, H - 0.062, H - 0.022, 0.012, 0.018], shade(c, 1.25), { show: "flrtu", cell: ART.metal }); picture(p, [m - 0.08, m + 0.08, H - 0.05, H - 0.034], 0.019, ART.plain, { tint: 0x0c0a0a, lit: 0.5 });
      picture(p, [m - 0.1, m + 0.02, 0.05, 0.11], 0.0135, i === 9 ? ART.nameB : N[(i * 5 + (other ? 3 : 0)) % 8]!); number(p, n, m + 0.062, 0.06, 0.0135, 0.05, 0xf0e4c4);
      { const q = moved(p, [m + 0.062, 0.034, 0.012], 0, Math.PI / 2); turn(q, [[0.014, 0], [0.012, 0.005]], { seg: 9, tint: 0xd8b060, cell: ART.brass }); lid(q, 0.012, 0.005, { seg: 9, tint: 0xd8b060, cell: ART.brass }); picture(p, [m + 0.0595, m + 0.0645, 0.026, 0.041], 0.0178, ART.plain, { tint: 0x0c0a0a, lit: 0.5 }); }
    };
    if (i !== bent) { door(moved(s, [x, b, D]), -w); if (i === stuffed) for (let j = 0; j < 5; j++) { const p = moved(s, [x - 0.05 + j * 0.024, b + H - 0.043, D + 0.012], l(-0.25, 0.25), 0.5 + j * 0.16 + l(0, 0.1), l(-0.3, 0.3)), t = [ART.junk, ART.news, ART.junk, ART.plain, ART.junk][j]!; piece(p, [[-0.045, 0, 0], [0.045, 0, 0], [0.045, 0.12, 0], [-0.045, 0.12, 0]], [0, 0, 1], t, cut(0, 1), j === 3 ? 0xe8c8a0 : 0xffffff); piece(p, [[-0.045, 0, -0.001], [0.045, 0, -0.001], [0.045, 0.12, -0.001], [-0.045, 0.12, -0.001]], [0, 0, -1], ART.plain, cut(0, 1), 0xd8d0c0); } continue; }
    /* somebody lost the key, and then their temper */ picture(s, [x - w, x + w, b + 0.008, b + H - 0.008], D + 0.001, ART.plain, { tint: 0x16181a, lit: [0.5, 0.5, 0.25, 0.25] }); crate(s, [x - w, x + w, b + 0.008, b + 0.02, D, D + 0.004], shade(paint, 0.8), { show: "ft" }); door(moved(moved(s, [x + w, b, D + 0.004], 1.05, 0, -0.09), [-w * 2, 0, 0]), 0); picture(s, [x - w + 0.02, x + 0.03, b + 0.02, b + 0.085], D + 0.003, ART.nameE, { lit: 0.8 });
  }
  daubs.picture(s, [-W * 2 - 0.2, W * 2 + 0.2, -0.3, 0], 0.004, INK.streak, { tint: 0x2a1a10, lit: 0.4 }); picture(moved(s, [0.16, 0, 0], 0, 0, 0.05), [-0.11, 0.11, H * 3 + 0.14, H * 3 + 0.433], 0.006, ART.notice);
  /* what was let fall under them */ for (let i = 0; i < 4; i++) { const p = moved(s, [l(-0.5, 0.5), 0.016 - rise + i * 0.0012, l(0.1, 0.42)], l(-1.4, 1.4)); piece(p, [[-0.07, 0, 0.1], [0.07, 0, 0.1], [0.07, 0, -0.1], [-0.07, 0, -0.1]], [0, 1, 0], i % 2 ? ART.junk : ART.news, cut(0, 1)); }
}

/** A lamp on the stairs. `at` is the middle of the light and `top` the ceiling it's fixed to: close under it it's a caged glass, and further down it hangs by a flex. */
export function stairLamp(k: Kit, at: V3, top: number) {
  const s = moved(against({ k, side: "z+", at: at[2] }, at[0]), [0, at[1], 0]), up = top - at[1], q = s.put([0, 0, 0]);
  piecemeal()(k, 1, () => {
    if (up < 0.2) {
      const p = moved(s, [0, up, 0], 0, Math.PI); turn(p, [[0.17, 0], [0.17, 0.028], [0.145, 0.04]], { seg: 16, tint: 0x3a4644, cell: ART.metal }); lid(p, 0.146, 0.04, { seg: 16, tint: 0xf0e8d8, cell: ART.gloss });
      k.cyl("lampWarm", q[0], top - 0.13, q[2], 0.075, 0.115, 0.09, 14, { solid: false }); for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI + 0.3, x = Math.sin(a), z = Math.cos(a); bar(p, [-1, -0.92, -0.55, 0, 0.55, 0.92, 1].map((t, j): V3 => [x * t * 0.14, [0.04, 0.09, 0.145, 0.155, 0.145, 0.09, 0.04][j]!, z * t * 0.14]), 0.0055, { seg: 4, tint: 0x3a4644, cell: ART.metal }); }
      bar(p, Array.from({ length: 14 }, (_, i): V3 => [Math.sin((i / 14) * TAU) * 0.13, 0.09, Math.cos((i / 14) * TAU) * 0.13]), 0.005, { seg: 4, tint: 0x3a4644, cell: ART.metal, closed: true }); return;
    }
    turn(moved(s, [0, up, 0], 0, Math.PI), [[0.055, 0], [0.05, 0.03], [0.012, 0.05]], { seg: 12, tint: 0xe8dcc8, cell: ART.gloss }); bar(s, [[0, up - 0.04, 0], [0, 0.14, 0]], 0.006, { seg: 5, tint: 0x2a2220 });
    turn(s, [[0.2, -0.02], [0.185, 0.02], [0.07, 0.075], [0.035, 0.085], [0.03, 0.14], [0.01, 0.15]], { seg: 18, tint: 0x2f5a50, cell: ART.gloss, crease: 0.4 }); /* its white inside */ turn(s, [[0.06, 0.07], [0.182, 0.018], [0.198, -0.02]], { seg: 18, tint: 0xfff0d4, cell: ART.gloss, lit: 1.9 });
    k.cyl("lampWarm", q[0], q[1] - 0.045, q[2], 0.036, 0.055, 0.09, 12, { solid: false });
  });
}
