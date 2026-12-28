import type { Kit } from "../../kit";
import { sizes, squeeze } from "../../parts/hand";

/** Builds, then takes away every face that shows its back to the whole of a box, `lo` to `hi`: the far sides of houses nobody can get behind. Whatever a ray from in there would have hit first is still there, so shadows are the same. The bake keeps all of it. */
export function facing(k: Kit, lo: readonly [number, number, number], hi: readonly [number, number, number], make: () => void) {
  const was = sizes(k); make();
  for (const [s, b] of k.batches) {
    const [v0, i0] = was.get(s) ?? [0, 0], { idx, nor, pos } = b; if (b.fade || idx.length === i0) continue; let w = i0;
    for (let i = i0; i < idx.length; i += 3) {
      const q = idx[i]! * 3; let shows = false;
      // corners of a face can lean apart, so all three have to look away
      for (let c = 0; c < 3 && !shows; c++) { const p = idx[i + c]! * 3, x = nor[p]!, y = nor[p + 1]!, z = nor[p + 2]!; shows = x * ((x > 0 ? hi[0] : lo[0]) - pos[q]!) + y * ((y > 0 ? hi[1] : lo[1]) - pos[q + 1]!) + z * ((z > 0 ? hi[2] : lo[2]) - pos[q + 2]!) > 0; }
      if (shows) { idx[w] = idx[i]!; idx[w + 1] = idx[i + 1]!; idx[w + 2] = idx[i + 2]!; w += 3; }
    }
    if (w < idx.length) { idx.length = w; squeeze(b, v0, i0); }
  }
}
