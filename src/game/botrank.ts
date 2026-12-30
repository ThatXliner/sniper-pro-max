import { TIERS } from "../net/glicko";
import { GROWN, type Difficulty } from "./config";

/** The bot level closest to a ranked rating, when the ladder supports a recommendation. */
export function levelForRating(_r: number): Difficulty | null {
  // The 6,720-match calibration in tools/bot-ladder.ts anchors Normal at 1000.
  // Sweaty (1495 ± 82) and Pro Max (1582 ± 87) overlap too much to set thresholds.
  return null;
}

const SILVER = TIERS[1]![1], GOLD = TIERS[2]![1];
/** The player level a rating is worth to the bots: 1 for anybody Normal bots beat, up to `GROWN` for anybody who beats Sharp ones. */
export const ratingAsLevel = (r: number) => 1 + (GROWN - 1) * Math.min(1, Math.max(0, (r - SILVER) / (GOLD - SILVER)));
