import { COCKED } from "./flintlock";
/** Shares of a reload: the old magazine leaves, the full one clicks in, and the gun is ready with a round chambered. */
export const OUT = 0.16, SEAT = 0.46, READY = 0.84;
/** A shotgun is fed by hand instead: when each shell goes in. */
export const SHELLS = [0.16, 0.31, SEAT];
/** A single-shot with a bolt: when you hear it thrown open, and when you hear it go home. The round lands at `SEAT`. */
export const THROWN = 0.12, SHUT = 0.785;
/** BBs are poured in: when the first ones run and when the last do. */
export const POUR = [0.14, 0.86] as const;
/** An empty gun starts loading this many seconds before it could have fired again. */
export const EARLY = 0.05;
/** Whether a trigger pull stops a reload and fires. `warm` means a round was left in the chamber when it started.
 *  Swapping guns, the knife and grenades stop one at any time, and the magazine counts as soon as it clicks in. */
export const canShoot = (t: number, warm: boolean, ready = READY) => warm || t >= ready;
/** When a round counts as loaded, and when the gun can fire it. */
export const loads = (r: { flint?: unknown }) => (r.flint ? { seat: COCKED, ready: COCKED } : { seat: SEAT, ready: READY });
