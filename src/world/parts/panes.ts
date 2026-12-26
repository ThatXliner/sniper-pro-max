import type { Good, Kit, Pane } from "../kit";
import type { SurfaceId } from "../surfaces";
import type { Stand } from "./drinks";
import type { Rect } from "./forms";
import { batch } from "./mesh";

/** One thing to stand behind a pane. It has to be drawn all the way round, since it can end up anywhere, and on `surf` alone. */
export interface Ware { r: number; high: number; ink: number; surf: SurfaceId; glass?: boolean; slumped?: boolean; spare?: boolean }

/**
 * Glass that breaks when it's hit, in the opening `rect` at `z` in front of `s`. It's only a picture: put something solid behind it if bullets should stop there.
 * `shine` draws what you see of it whole, and `behind` whatever moves, flickers or falls out once it's gone. Each thing that can fall goes through `ware`.
 */
export function pane(s: Stand, [x0, x1, y0, y1]: Rect, z: number, o: { deep: number; lit?: boolean; shine(): void; behind(ware: (at: Stand, w: Ware, draw: () => void) => void): void }) {
  const k: Kit = s.g, goods: Good[] = [], drawn: Pane["drawn"] = { glass: new Map(), behind: new Map() }; k.apart(drawn.glass, o.shine);
  k.apart(drawn.behind, () => o.behind((at, { r, high, ink, surf, glass = false, slumped = false, spare = false }, draw) => {
    const from = batch(k, surf).pos.length / 3; draw(); goods.push({ at: at.put([0, high / 2, 0]), up: at.way([0, 1, 0]), r, high, glass, ink, slumped, spare, surf, from, to: batch(k, surf).pos.length / 3 });
  }));
  k.panes.push({ at: s.put([(x0 + x1) / 2, (y0 + y1) / 2, z]), right: s.way([1, 0, 0]), up: s.way([0, 1, 0]), out: s.way([0, 0, 1]), half: [(x1 - x0) / 2, (y1 - y0) / 2], deep: o.deep, lit: o.lit ?? false, goods, drawn });
}
