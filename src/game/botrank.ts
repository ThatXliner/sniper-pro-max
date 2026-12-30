import type { Difficulty } from "./config";

/** The bot level closest to a ranked rating, when the ladder supports a recommendation. */
export function levelForRating(_r: number): Difficulty | null {
  // The 6,720-match calibration in tools/bot-ladder.ts assumed Normal at 1500.
  // Sweaty (1995 ± 82) and Pro Max (2082 ± 87) overlap too much to set thresholds.
  return null;
}
