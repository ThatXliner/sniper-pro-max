import type { Kit } from "../../kit";
import { cut, moved, painted, standing, WHOLE, type Light, type Stand } from "../../parts/painted";
import type { V2 } from "../../parts/mesh";
import { CELLS, SHEET } from "./sheet";

/*
 * Building with pictures: shapes are for outlines and for what stands out, and everything else is painted on the `party` sheet.
 * `lit` is how much of the room's light gets to a corner. 1 is all of it, and past that it glows.
 */
export { cut, moved, standing, WHOLE, type Light, type Stand };
export const { side: SIDE, screen: SCREEN, sign: SIGN, face: FACE, wear: WEAR, toy: TOY, ball: BALL, jar: JAR, sticker: STICKER, board: BOARD, desk: DESK, sash: SASH, loft: LOFT, band: BAND, shop: SHOP, part: PART } = CELLS;
export const MIRROR: V2[] = [[1, 0], [0, 0], [0, 1], [1, 1]];
export const { piece, picture, slab, crate, turn, lid, orb, bar, sheetOver } = painted("party", SHEET, PART.plain);
export const here = (k: Kit) => standing(k, [0, 0, 0]);
