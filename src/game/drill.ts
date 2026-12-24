/** Moves through a list of moments, each a share of the reload with the numbers it wants by then. */
const track = (keys: readonly (readonly number[])[]) => (t: number) => { let i = keys.findIndex((k) => t < k[0]!); if (i < 0) i = keys.length; const a = keys[Math.max(0, i - 1)]!, b = keys[Math.min(keys.length - 1, i)]!, k = b[0]! > a[0]! ? (t - a[0]!) / (b[0]! - a[0]!) : 0, u = Math.min(1, Math.max(0, k)); return a.slice(1).map((v, n) => v + (b[n + 1]! - v) * u * u * (3 - 2 * u)); };

/** Where the musket is held, in front of the eye: lock up for priming, then stood on its butt with the muzzle in reach, then level to cock it. x, y, z, then how far it pitches, turns and rolls. */
const PRIME = [-0.02, -0.15, -0.3, 0.12, 0.5, 0.42], STAND = [0.03, -1.1, -0.2, 1.18, 0.1, 0.12], COCK = [0.02, -0.17, -0.34, 0.1, 0.36, 0.34];
export const stance = track([[0, ...PRIME], [0.27, ...PRIME], [0.31, ...STAND], [0.855, ...STAND], [0.885, ...COCK]]);
/** How far back the cock is, and how far open the frizzen. */
export const lockAt = track([[0, 0, 1], [0.145, 0, 1], [0.165, 0.45, 1], [0.235, 0.45, 1], [0.25, 0.45, 0], [0.88, 0.45, 0], [0.915, 1, 0]]);
/** The ramrod's middle: metres along the barrel, metres above the bore, metres to the right, and how far it has turned end for end. It goes in button first, so it's turned over on the way in and again on the way out. */
const HOME = [0.559, -0.0255, 0, 0], OUT = [1.45, -0.0255, 0, 0], ABOVE = [1.59, 0, 0, Math.PI], DOWN = [0.6, 0, 0, Math.PI];
export const rodAt = track([[0, ...HOME], [0.435, ...HOME], [0.465, ...OUT], [0.482, 1.6, 0.05, 0.03, Math.PI / 2], [0.499, ...ABOVE], [0.545, 0.72, 0, 0, Math.PI], [0.56, 0.72, 0, 0, Math.PI], [0.59, 0.95, 0, 0, Math.PI], [0.625, ...DOWN], [0.725, ...DOWN], [0.77, ...ABOVE], [0.786, 1.6, 0.05, 0.03, Math.PI * 1.5], [0.8, 1.45, -0.0255, 0, Math.PI * 2], [0.845, 0.559, -0.0255, 0, Math.PI * 2]]);
/** The right hand, on the gun: right, up, back, then its turn. It does all the work, as in the manual. */
export const handAt = track([[0, -0.008, -0.03, 0.066, 0, 0, 0], [0.03, 0.12, -0.2, 0.12, 0.4, 0, 0], [0.065, 0.02, 0.07, 0.12, 0.9, 0.4, 0.2], [0.115, 0.02, 0.07, 0.12, 0.9, 0.4, 0.2], [0.15, 0.06, 0.1, -0.02, 0.2, 0.6, 0.6], [0.21, 0.06, 0.1, -0.03, 0, 0.6, 1.2], [0.235, 0.05, 0.11, -0.13, 0, 0.6, 0.6], [0.25, 0.05, 0.1, -0.05, 0, 0.6, 0.6],
  [0.31, 0.03, 0.07, -1.18, 0, 0, 0.3], [0.33, 0.012, 0.06, -1.15, -0.5, 0, 0.5], [0.38, 0.012, 0.06, -1.15, -0.5, 0, 0.5], [0.4, 0.008, 0.05, -1.11, 0, 0, 0], [0.435, 0.008, 0.02, -1.06, 0, 0, 0], [0.465, 0.008, 0.02, -1.42, 0, 0, 0], [0.499, 0.008, 0.045, -1.45, 0, 0, 0], [0.545, 0.008, 0.045, -1.15, 0, 0, 0], [0.56, 0.008, 0.045, -1.15, 0, 0, 0], [0.59, 0.008, 0.045, -1.32, 0, 0, 0], [0.625, 0.008, 0.045, -1.11, 0, 0, 0], [0.725, 0.008, 0.045, -1.11, 0, 0, 0], [0.77, 0.008, 0.045, -1.45, 0, 0, 0], [0.8, 0.008, 0.02, -1.42, 0, 0, 0], [0.845, 0.008, 0.02, -1.08, 0, 0, 0],
  [0.875, 0.045, 0.115, -0.005, 0.3, 0.3, 0.2], [0.885, 0.04, 0.105, 0.0, 0.3, 0.3, 0.2], [0.915, 0.04, 0.09, 0.05, 0.5, 0.3, 0.2], [0.955, -0.008, -0.03, 0.066, 0, 0, 0]]);
/** How far up the barrel the left hand has slid to hold it steady. */
export const steadyAt = track([[0, 0], [0.27, 0], [0.31, 1], [0.855, 1], [0.885, 0]]);
/** The paper cartridge is in the hand from the pouch until its ball is down the muzzle. */
export const PAPER = [0.03, 0.405] as const;
/** Half a ramrod, in metres. */
export const HALF = 0.509;
