import type { Kit } from "../../kit";
import { CAN_H, CAN_W, FT40 } from "../../steelwork";
import type { Look } from "./box";
import { brick, chance, floor, hue, paintOn, Pen, tone, wall, type Ink } from "./draw";
import { BLACK, STEEL } from "./gear";
import type { S } from "./port";

/** The rest of the port, over the fence and past the last boxes: a goods train, stacks with lanes between, and the masts over them. Only looked at, from 20 m off and more, so a box here is a few flat plates, and none has a back. */
const PITCH = FT40 + 0.5, W = CAN_W / 2, LOW = -0.05;
/** One box seen from the map. `to` is which way that side of it looks: along z, or toward -x. */
function plain(p: Pen, x: number, y: number, z: number, to: S | "x-", look: Look, top: boolean) {
  const c = tone(hue(look.tint), 0.85 + chance(x + y, z, 5) * 0.25), dark = tone(c, 0.5), fold = tone(c, 0.78), across = to !== "x-", f = across ? wall(x, y, z + to * W, to > 0 ? 0 : Math.PI) : wall(x - W, y, z, -Math.PI / 2), L = FT40 / 2;
  brick(p, x, y, z, across ? FT40 : CAN_W, CAN_H - 0.03, across ? CAN_W : FT40, c, (top ? "y" : "yY") + (across ? (to > 0 ? "z" : "Z") : "X"), tone(c, 0.8));
  for (let i = 0; i < 16; i++) { const u = -L + 0.4 + i * 0.73; p.plate(f, u, u + 0.3, 0.16, CAN_H - 0.16, 0.02, fold); } for (const v of [0, CAN_H - 0.19]) p.plate(f, -L, L, v, v + 0.16, 0.03, dark); for (const u of [-L, L - 0.16]) p.plate(f, u, u + 0.16, 0, CAN_H - 0.03, 0.03, dark);
  if (look.brand) paintOn(p, f, look.brand, 0, 0.65, 1.3, hue(look.ink ?? 0xe8e6dc), { middle: true, lift: 0.05 });
}
/** A stack, up to three high, or a gap in the row where the number that belongs to the spot says so. */
function pile(p: Pen, x: number, z: number, to: S | "x-", looks: readonly Look[]) { const n = Math.floor(chance(x, z, 9) * 3.7); for (let i = 0; i < n; i++) plain(p, x, LOW + i * CAN_H, z, to, looks[Math.floor(chance(x, z, 20 + i) * looks.length)]!, i === n - 1); }
/** A mast with three lamps, which light nothing: they're too far off to tell. */
function lit(k: Kit, p: Pen, x: number, z: number, yaw: number) { const q = new Pen(k, "lampAmber"), f = wall(x, 14, z, yaw); brick(p, x, LOW, z, 0.26, 14, 0.26, STEEL, "yY"); p.boss(f, -1.4, 1.4, -0.1, 0.05, -0.1, 0.1, STEEL); for (const u of [-1, 0, 1]) { p.boss(f, u - 0.36, u + 0.36, -0.1, 0.45, 0, 0.2, BLACK); q.plate(f, u - 0.3, u + 0.3, -0.04, 0.39, 0.22, [1, 1, 1]); } }

export function beyond(k: Kit, s: S, end: number, looks: readonly Look[]) {
  const p = new Pen(k, "shipPaint"), q = new Pen(k, "paint"), bed = new Pen(k, "tarmac"), near: S = s > 0 ? -1 : 1, grey = hue(0x8a9296), rust = hue(0x6a5a50);
  // the fence across the end, where the row of boxes stops, and on past the corner
  { const z = s * (end + 2.75), f = wall(0, 0, z, s > 0 ? Math.PI : 0), u = (x: number) => near * x, run = (a: number, b: number, v: number) => q.plate(f, Math.min(u(a), u(b)), Math.max(u(a), u(b)), v, v + 0.014, 0.02, grey); for (let x = 42.8; x < 130; x += 3) brick(q, x, LOW, z, 0.08, 3.3, 0.08, grey, "yY"); for (let v = 0.1; v < 3.3; v += 0.4) run(42.8, 130, v); for (let x = 43; x < 58; x += 0.2) q.plate(f, u(x) - 0.005, u(x) + 0.005, 0.05, 3.2, 0.016, grey); }
  // two tracks, and a train standing on the first
  for (const [i, z] of [s * 96, s * 101].entries()) {
    bed.plate(floor(0, LOW, z), -30, 290, -1.7, 1.7, 0.02, [0.4, 0.38, 0.36]); for (const e of [-0.72, 0.72]) brick(q, 130, LOW, z + e, 320, 0.17, 0.08, rust, s > 0 ? "yZxX" : "yzxX"); if (i) continue;
    for (let n = 0; n < 13; n++) { const x = 18 + n * (FT40 + 1.5); brick(q, x, 0.95, z, FT40 + 0.6, 0.25, 2.5, rust, s > 0 ? "Z" : "z"); for (const e of [-4.4, 4.4]) brick(q, x + e, LOW, z, 2.4, 1, 1.9, BLACK, "yY"); if (chance(x, z, 3) > 0.22) plain(p, x, 1.2, z, near, looks[n % looks.length]!, true); }
  }
  for (const z of [112, 127]) for (let x = 24; x < 180; x += PITCH) pile(p, x, s * z, near, looks);
  // over the side fence, behind the tanks
  for (const x of [104, 119]) for (let z = 8; z < 84; z += PITCH) pile(p, x, s * z, "x-", looks);
  for (const [x, z] of [[66, 105], [104, 105], [142, 105]] as const) lit(k, q, x, s * z, s > 0 ? Math.PI : 0); for (const z of [20, 52, 84]) lit(k, q, 97, s * z, -Math.PI / 2);
}

/** What holds a lamp on the quay wall: a tray with ends and a lid, two bars over the glass, and the pipe its cable comes down. The lamp stands `v` up the wall at `x`. */
export function bulkhead(k: Kit, x: number, z: number, v: number) {
  const p = new Pen(k, "paint"), f = wall(x, 0, z, -Math.PI / 2), c = hue(0x4a5458), e = Math.sign(z), along = (a: number, b: number, v0: number, v1: number, d: number, ink: Ink = c) => p.boss(f, Math.min(e * a, e * b), Math.max(e * a, e * b), v0, v1, 0, d, ink);
  p.boss(f, -0.31, 0.31, v - 0.05, v, 0, 0.13, c); p.boss(f, -0.33, 0.33, v + 0.12, v + 0.15, 0, 0.17, c); for (const e of [-1, 1]) { p.boss(f, e * 0.285 - 0.03, e * 0.285 + 0.03, v, v + 0.12, 0, 0.13, c); p.boss(f, e * 0.09 - 0.008, e * 0.09 + 0.008, v, v + 0.12, 0.1, 0.115, STEEL); }
  // away from the middle, or the pipe would run out over the steps
  along(0.31, 1.1, v + 0.03, v + 0.06, 0.03, STEEL); along(1.1, 1.26, v - 0.05, v + 0.13, 0.09); for (const u of [0.5, 0.9]) along(u - 0.02, u + 0.02, v + 0.015, v + 0.075, 0.04);
}
