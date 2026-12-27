import type { V3 } from "../../parts/forms";

/*
 * Where things are on the tutorial yard, for the map that draws them and the tutorial that walks you round it. Nothing here may import the map itself, or the tutorial would load it with the game.
 * You face -z at yaw 0. The field is in the north-west, the ledge and the window south of it, the two tall walls in the south-west and the range along the east.
 */

/** Where each lesson starts, by the place it's in. */
export type Place = "field" | "ledge" | "window" | "alley" | "range" | "booth" | "pit";
/** Where you stand to start each part, and which way you face. */
export const STANDS: Record<Place, { at: V3; yaw: number }> = {
  field: { at: [-31, 0, 22], yaw: 0 },
  ledge: { at: [-31, 0, -26], yaw: 0 },
  window: { at: [-31, 0, -43.5], yaw: 0 },
  alley: { at: [-30, 0, -60], yaw: -Math.PI / 2 },
  range: { at: [28, 0, -58], yaw: Math.PI },
  booth: { at: [39, 0, -58], yaw: Math.PI },
  pit: { at: [20, 0, -58], yaw: Math.PI },
};
/** Open ground to run, slide and jump on. */
export const FIELD = { x0: -42, x1: 12, z0: -28, z1: 30 };
/** A chest-high block to climb, its face toward you at `face`. */
export const LEDGE = { x0: -36, x1: -26, back: -40, face: -34, top: 1.5 };
/** A wall across the way with a window in it at `x`. */
export const WINDOW = { z: -50, x0: -37, x1: -25, x: -31, w: 1.3, sill: 0.95, top: 2.05, high: 4.6 };
/** Two tall walls facing each other across `z0` to `z1`, running east. */
export const ALLEY = { x0: -22, x1: 10, z0: -62, z1: -58, high: 12 };
/** The range: a roofed firing line at `line` looking north, the bank at `berm`, and its own wall to the west. */
export const RANGE = { x0: 14, x1: 44, line: -55, berm: 26 };
/** A ply wall to shoot through. */
export const BOOTH = { z: -44, x0: 35, x1: 43, high: 2.6 };
/** Who stands where, facing the firing line. */
export const TARGETS = {
  near: [[22, 0, -16], [28, 0, -20], [34, 0, -16]] as V3[],
  far: [25, 0, 22] as V3,
  booth: [39, 0, -40.6] as V3,
  pit: [20, 0, -42] as V3,
};
/** Yaw that turns something on the range to face the firing line. */
export const FACING_LINE = 0;
