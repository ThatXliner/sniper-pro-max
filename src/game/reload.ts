import type { Rifle } from "./config";
import { COCKED } from "./flintlock";
/** Shares of a reload: the old magazine leaves, the full one clicks in, and the gun is ready with a round chambered. */
export const OUT = 0.16, SEAT = 0.46, READY = 0.84;
/** A shotgun is fed by hand instead: when each shell goes in. */
export const SHELLS = [0.16, 0.31, SEAT];
/** A single-shot with a bolt: when you hear it thrown open, and when you hear it go home. The round lands at `SEAT`. */
export const THROWN = 0.12, SHUT = 0.785;
/** A single-shot with a lever, like the Sharps: when the lever goes back up behind the new round. */
export const LEVER_UP = 0.62;
/** A break-action is opened, its empties come out, a shell goes in for each barrel and it's shut: when each of those is heard, and how far the barrels drop in radians. */
export const BREAK = { open: 0.12, out: [0.2, 0.26], in: [0.32, SEAT], shut: 0.74, angle: 0.62 } as const;
/** BBs are poured in: when the first ones run and when the last do. */
export const POUR = [0.14, 0.86] as const;
/** How a reload began, as everybody is told: the rounds still in the gun, the share of the reload it picks up from, and for a gun that's filling with BBs the share where it filled, which is when the pouring stops. */
export interface Start { had: number; from: number; full: number | null }
/** A round still in the chamber when the reload began. A break-action lies open the whole time, so it never counts. */
export const chambered = (r: Pick<Rifle, "action">, had: number) => had > 0 && r.action !== "break";
/** BBs running into a gun holding `ammo` of `mag`, from share `was` to share `t` of the reload: how many went in, and if that filled it, the share where the last one did. At least one runs in, so a full gun still stops the pour at its first. */
export function pour(mag: number, ammo: number, was: number, t: number): { more: number; end: number | null } {
  const run = (u: number) => Math.floor(mag * Math.min(1, Math.max(0, (u - POUR[0]) / (POUR[1] - POUR[0])))), more = run(t) - run(was), take = Math.max(1, mag - ammo);
  return { more, end: more >= take ? POUR[0] + ((run(was) + take) / mag) * (POUR[1] - POUR[0]) : null };
}
/** A potato cannon's reload, as shares of it: a potato is taken in hand and brought up to the muzzle, shoved down, let go of, and then the back end gets a spray, the can coming and going. */
export const SPUD = { take: [0.03, 0.14], up: [0.1, 0.27], push: [0.3, 0.44], go: [0.46, 0.56], spray: [0.55, 0.63, 0.76, 0.87] } as const;
/** A firework's: the same, but slid into the bottle, and then a hand at its fuse to light it. The fuse is `fuse` metres from where the firework sits, in the gun's own space. */
export const ROCKET = { take: [0.03, 0.14], up: [0.1, 0.27], push: [0.3, 0.44], go: [0.47, 0.57], light: [0.57, 0.65, 0.74, 0.85], fuse: [-0.012, -0.012, 0.06] } as const;
/** A paintball gun's: the hopper's lid opens and shuts, a pod is held from `take` to `go`, and tipped up over the hopper and down again by `pour`. The lid opens `open` radians. */
export const POD = { lid: [0.07, 0.13, 0.6, 0.67], open: 1.9, take: [0.03, 0.14], pour: [0.17, 0.25, 0.5, 0.6], go: [0.6, 0.72] } as const;
/** An empty gun starts loading this many seconds before it could have fired again. */
export const EARLY = 0.05;
/** Whether a trigger pull stops a reload and fires. `warm` means a round was left in the chamber when it started.
 *  Swapping guns, the knife and grenades stop one at any time, and the magazine counts as soon as it clicks in. */
export const canShoot = (t: number, warm: boolean, ready = READY) => warm || t >= ready;
/** Where the new magazine clicks in, as a share of a reload's seconds rather than of its moves: early, so a reload is always worth starting and can be cut short most of the way through. The hands get there quick and take their time over the rest, so it lasts as long as it did. */
export const CLICK = 0.3;
type Paced = { action: string; flint?: unknown; blade?: unknown };
/** Whether a reload keeps that pace: anything that clicks in at `SEAT`, and not a musket loaded step by step, BBs poured in or a bottle drunk. */
const paces = (r: Paced) => !r.flint && !r.blade && r.action !== "lever";
/** How far through its moves a reload is once `s` of its seconds have gone. */
export const paced = (r: Paced, s: number) => (!paces(r) ? s : s < CLICK ? (s * SEAT) / CLICK : SEAT + ((s - CLICK) * (1 - SEAT)) / (1 - CLICK));
/** How much of its seconds a reload `t` of the way through its moves has taken. */
export const spent = (r: Paced, t: number) => (!paces(r) ? t : t < SEAT ? (t * CLICK) / SEAT : CLICK + ((t - SEAT) * (1 - CLICK)) / (1 - SEAT));
/** When a round counts as loaded, and when the gun can fire it. */
export const loads = (r: { flint?: unknown }) => (r.flint ? { seat: COCKED, ready: COCKED } : { seat: SEAT, ready: READY });
