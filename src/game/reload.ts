/** Shares of a reload: the old magazine leaves, the full one clicks in, and the gun is ready with a round chambered. */
export const OUT = 0.16, SEAT = 0.46, READY = 0.84;
/** An empty gun starts loading this many seconds before it could have fired again. */
export const EARLY = 0.05;
/** Whether a trigger pull stops a reload and fires. `warm` means a round was left in the chamber when it started.
 *  Swapping guns, the knife and grenades stop one at any time, and the magazine counts as soon as it clicks in. */
export const canShoot = (t: number, warm: boolean) => warm || t >= READY;
