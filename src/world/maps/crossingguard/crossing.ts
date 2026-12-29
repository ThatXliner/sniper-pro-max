/** What in the street answers a hit, beside the trams: the lights at her crossing and the wires over the road. Only drawn. */
import type { Kit } from "../../kit";
import { spot, type Face, type V2 } from "../../parts/forms";
import { seen } from "../../parts/hand";
import { button, machine, runs, sways } from "../../parts/machine";
import { flat } from "../../shapes";
import type { SurfaceId } from "../../surfaces";
import { put, words } from "./kerbside";

const BLACK = 0x26292a, GLASS = 0x141a1c, YELLOW = 0xe8b424;
/** Seconds until they go green, how long that lasts, and when it blinks before they're red again. */
const GREEN = 0.5, HELD = 6, BLINKS = [6.85, 7.4, 7.95], RED = 8.5;
/** Half the width of the box the lamps are in, how high and how deep it is, and where the middles of the lamps are. */
const W = 0.25, H = 1.04, D = 0.17, STOP = 0.76, GO = 0.28, R = 0.2;

/** A flat shape on a wall, whichever way round its corners come. */
function lay(f: Face, s: SurfaceId, pts: V2[], out: number, tint: number) {
  let area = 0; pts.forEach(([u, y], i) => { const [v, h] = pts[(i + 1) % pts.length]!; area += u * h - v * y; });
  flat(f.k, s, (area > 0 === (f.side === "z+" || f.side === "x-") ? pts : [...pts].reverse()).map(([u, y]) => spot(f, u, y, out)), tint, false);
}
const round = (u: number, y: number, r: number, n = 14): V2[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [u + Math.cos(a) * r, y + Math.sin(a) * r]; });
/** Somebody made of light, standing still or on their way. Wider than they'd really be, or nobody could tell which from across the street. */
function person(f: Face, s: SurfaceId, u: number, y: number, walks: boolean, out: number) {
  const big = 1.28, bar = (p: V2, q: V2, wide: number) => { const a: V2 = [p[0] * big, p[1] * big], b: V2 = [q[0] * big, q[1] * big], w = wide * big, L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = ((b[1] - a[1]) / L) * (w / 2), h = (-(b[0] - a[0]) / L) * (w / 2); lay(f, s, [[u + a[0] - x, y + a[1] - h], [u + b[0] - x, y + b[1] - h], [u + b[0] + x, y + b[1] + h], [u + a[0] + x, y + a[1] + h]], out, 0xffffff); };
  lay(f, s, round(u, y + 0.105 * big, 0.034 * big, 8), out, 0xffffff); bar([0, 0.07], [0, -0.03], 0.062);
  for (const e of [-1, 1]) if (walks) { bar([0, -0.02], [e * 0.062, -0.135], 0.03); bar([0, 0.058], [e * 0.075, -0.005], 0.024); } else { bar([e * 0.017, -0.02], [e * 0.017, -0.138], 0.028); bar([e * 0.044, 0.066], [e * 0.044, -0.02], 0.022); }
}

/** The lights on both sides of the crossing, on the wall at `u`, `y` the pavement. A round anywhere on a box gets everybody across. One through the red man is the end of him too. */
export function crossing(k: Kit, faces: readonly Omit<Face, "k">[], u: number, y: number) {
  seen(k, (g) => {
    const on = faces.map((f): Face => ({ ...f, k: g })), foot = y + 2.35, each = (draw: (f: Face) => void) => () => on.forEach(draw);
    for (const f of on) {
      put(f, "paint", u, foot + 0.02, 2 * W - 0.02, H - 0.04, 0.03, BLACK, 0.06); for (const h of [0.12, H - 0.16]) put(f, "paint", u, foot + h, 0.1, 0.05, 0.07, BLACK); put(f, "paint", u, y + 1.5, 0.035, foot - y - 1.5, 0.03, 0x8a8c88, 0.045);
      for (const h of [STOP, GO]) lay(f, "paint", round(u, foot + h, R), D + 0.004, GLASS); person(f, "lampRed", u, foot + STOP, false, D + 0.008);
    }
    const box = each((f) => {
      for (const e of [-1, 1]) put(f, "paint", u + e * (W - 0.02), foot, 0.04, H, D, BLACK, 0.06); for (const [h, tall] of [[0, 0.07], [GO + R, STOP - GO - 2 * R], [H - 0.07, 0.07]] as const) put(f, "paint", u, foot + h, 2 * W, tall, D - 0.002, BLACK, 0.06);
      for (const h of [STOP, GO]) for (let i = 0; i < 6; i++) { const a = (i / 5) * Math.PI, b = ((i + 1) / 5) * Math.PI; if (i === 5) break; const p = (t: number, o: number) => spot(f, u + Math.cos(t) * (R + 0.012), foot + h + Math.sin(t) * (R + 0.012), o), q = [p(a, D + 0.05), p(b, D + 0.05), p(b, D + 0.2), p(a, D + 0.2)]; for (const w of [q, [...q].reverse()]) flat(g, "paint", w, BLACK, false); }
      put(f, "paint", u, y + 1.12, 0.24, 0.38, 0.13, YELLOW, 0.045); put(f, "paint", u, y + 1.19, 0.11, 0.11, 0.03, 0xd8d8d0, 0.175); words(f, "PRESS", u, y + 1.42, 0.055, BLACK, 0.18); words(f, "WAIT", u, y + 1.345, 0.055, BLACK, 0.18);
    });
    machine(g, RED + 0.1, [
      button(on[0]!.side[0] === "x" ? [1, 0, 0] : [0, 0, 1], box, 0),
      // red goes behind a shutter, so a lamp that's been shot out stays out
      ...on.flatMap((f) => [runs(spot(f, u, foot + STOP, D), () => lay(f, "paint", round(u, foot + STOP, R), D + 0.014, GLASS), { wait: GREEN - 0.1, secs: RED - GREEN + 0.1 }),
        ...[[GREEN, HELD], ...BLINKS.map((t) => [t, 0.3])].map(([wait, secs]) => runs(spot(f, u, foot + GO, D), () => person(f, "lampTeal", u, foot + GO, true, D + 0.008), { wait, secs }))]),
    ], { feel: () => { box(); each((f) => { for (const h of [STOP, GO]) lay(f, "paint", round(u, foot + h, R), D + 0.004, GLASS); })(); } });
  });
}

/** A tram wire from kerb to kerb, still live. It spits and whips about when it's hit, a flash later, and it's back where it hung each time it spits again. `y0` is how high it is over the rails and `y1` where it's held, `out` metres either way. */
export function wire(k: Kit, x: number, y0: number, y1: number, out: number) {
  const strung = (g: Kit, r: number) => { for (const s of [-1, 1]) g.cable([x, y0, 0], [x, y1, s * out], 0.12, r); };
  seen(k, (g) => machine(g, 2.32, [sways([x, y1, 0], [0, 0, 1], 0.5, 8, () => strung(g, 0.014), { wait: 0.08 })], { cue: "wire_zap", sparks: true, feel: () => strung(g, 0.08) }));
}
