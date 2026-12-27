/** Cuts Crossing Guard's marks down to the part of each picture that has something on it. The clear corners of a crack are drawn over the wall like the crack is, and there are thousands of them. */
import type { Kit } from "../../kit";
import { MARKS, MARK_SHEET, type MarkId } from "../../marks";

type Box = readonly [from: number, to: number, top: number, bottom: number];
/** Where the ink is, in pixels from the top left of each picture on the `wear` sheet. Two or three boxes where one would be mostly clear. Anything not in here is kept whole. */
const INK: Partial<Record<MarkId, readonly Box[]>> = {
  flakeA: [[60, 462, 84, 451]],
  flakeB: [[47, 722, 59, 457]],
  flakeC: [[48, 203, 60, 384], [22, 249, 384, 512]],
  flakeLow: [[47, 460, 56, 256]],
  blotch: [[5, 505, 16, 256]],
  crackA: [[23, 398, 10, 256], [208, 459, 256, 430]],
  crackB: [[13, 195, 16, 256], [42, 223, 256, 384], [100, 195, 384, 499]],
  crackC: [[16, 348, 14, 192], [12, 391, 192, 246]],
  crackD: [[308, 499, 33, 128], [193, 394, 128, 192], [131, 411, 192, 246]],
  streakA: [[3, 253, 0, 384], [68, 236, 384, 455]],
  streakB: [[3, 254, 0, 256], [16, 228, 256, 403]],
  streakC: [[4, 253, 0, 256], [8, 220, 256, 420]],
  grime: [[0, 2048, 54, 192]],
  runoff: [[0, 2048, 0, 148]],
  snorp: [[26, 484, 17, 231]],
  bloof: [[23, 486, 19, 231]],
  gumbo: [[23, 489, 20, 235]],
  wobble: [[31, 493, 20, 229]],
  skronk: [[17, 237, 9, 115]],
  mubble: [[17, 237, 10, 115]],
  ziplo: [[35, 232, 11, 64], [15, 229, 64, 121]],
  toof: [[20, 237, 15, 116]],
  glorp: [[23, 233, 15, 115]],
  bopsy: [[17, 239, 11, 115]],
  plumo: [[17, 232, 15, 121]],
  kwib: [[20, 235, 19, 116]],
  yolpo: [[26, 233, 12, 115]],
  frint: [[16, 239, 16, 115]],
  face: [[63, 192, 8, 117]],
  arrow: [[104, 229, 9, 32], [32, 231, 32, 64], [17, 207, 64, 99]],
  crown: [[39, 216, 12, 119]],
  shroom: [[43, 212, 12, 96], [85, 168, 96, 119]],
  snail: [[65, 231, 22, 64], [21, 227, 64, 107]],
  cloud: [[38, 189, 13, 96], [80, 170, 96, 116]],
};
const CELLS = (Object.entries(INK) as [MarkId, readonly Box[]][]).map(([id, boxes]) => { const [x, y, w, h] = MARKS[id]; return { x, y, w, h, /** it repeats from end to end, so there's only an up and a down to it */ long: w === MARK_SHEET, boxes }; });

/** Goes over every four-cornered mark on the map, whoever laid it. */
export function inked(k: Kit) {
  const b = k.batches.get("wear"); if (!b?.fade) return; const { pos: P, nor: N, uv: T, col: C, idx: I, fade: F } = b, out = { pos: [] as number[], nor: [] as number[], uv: [] as number[], col: [] as number[], idx: [] as number[], fade: [] as number[] };
  const corner = (a: number, s: number, v: number) => { for (const [from, to, n] of [[P, out.pos, 3], [T, out.uv, 2]] as const) for (let e = 0; e < n; e++) { const o = from[a * n + e]!; to.push(s || v ? o + (from[(a + 1) * n + e]! - o) * s + (from[(a + 3) * n + e]! - o) * v : o); } out.nor.push(N[a * 3]!, N[a * 3 + 1]!, N[a * 3 + 2]!); out.col.push(C[a * 3]!, C[a * 3 + 1]!, C[a * 3 + 2]!); out.fade.push(F[a] ?? 2); };
  for (let i = 0; i < I.length; i += 6) {
    const a = I[i]!, own = I.slice(i, i + 6), px = (v: number) => T[v * 2]! * MARK_SHEET, py = (v: number) => (1 - T[v * 2 + 1]!) * MARK_SHEET, whole = () => { for (const v of own) { out.idx.push(out.pos.length / 3); corner(v, 0, 0); } };
    // from corner 0, 1 is along it and 3 is up it
    if (own.length < 6 || own.some((v) => v < a || v > a + 3) || Math.abs(py(a) - py(a + 1)) > 0.01 || Math.abs(px(a) - px(a + 3)) > 0.01) { whole(); continue; }
    const x0 = px(a), dx = px(a + 1) - x0, y0 = py(a), dy = py(a + 3) - y0, mx = x0 + dx / 2, my = y0 + dy / 2, cell = CELLS.find((c) => my > c.y && my < c.y + c.h && (c.long || (mx > c.x && mx < c.x + c.w))); if (!cell || !dx || !dy) { whole(); continue; }
    for (const [l, r, t, u] of cell.boxes) {
      const cut = (from: number, d: number, lo: number, hi: number): [number, number] => { const p = (lo - from) / d, q = (hi - from) / d; return [Math.max(0, Math.min(p, q)), Math.min(1, Math.max(p, q))]; };
      const [s0, s1] = cell.long ? [0, 1] : cut(x0, dx, cell.x + l, cell.x + r), [t0, t1] = cut(y0, dy, cell.y + t, cell.y + u); if (s1 - s0 < 0.01 || t1 - t0 < 0.01) continue;
      const base = out.pos.length / 3; for (const [s, v] of [[s0, t0], [s1, t0], [s1, t1], [s0, t1]] as const) corner(a, s, v); for (const v of own) out.idx.push(base + v - a);
    }
  }
  Object.assign(b, out);
}
