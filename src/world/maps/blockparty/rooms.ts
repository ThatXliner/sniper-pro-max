import type { Face } from "../../parts/forms";
import { against } from "../../parts/drinks";
import { DESK, moved, PART, picture, STICKER } from "./pieces";

/** Papers pinned to a board, over the plain ones. */
export function pinned(f: Face, u: number, y: number, w: number, h: number) { const s = against(f, u); for (let i = 0; i < Math.round(w * h * 1.5); i++) { const c = [DESK.letter, DESK.bingo, PART.label, STICKER.b, DESK.best, DESK.letter, STICKER.d][i % 7]!, W = i % 7 === 3 || i % 7 === 6 ? 0.16 : 0.32, H = (W * c[3]) / c[2]; picture(moved(s, [((i * 0.618) % 1 - 0.5) * (w - 0.5), y + 0.22 + ((i * 0.37) % 1) * (h - 0.45), 0.048 + (i % 4) * 0.002], 0, 0, Math.sin(i * 5) * 0.12), [-W / 2, W / 2, -H / 2, H / 2], 0, c); } }
