import type { Kit } from "../../kit";
import { horizon } from "../../parts/ground";

/** High ground all round, seen from inside. `horizon` winds its hills to be seen from behind, so this turns them to face the map. It leaves them alone once that's put right. */
export function ringOfHills(k: Kit, kind: "hills" | "mountains", o: NonNullable<Parameters<typeof horizon>[2]>) {
  const was = new Map([...k.batches].map(([s, b]) => [s, [b.idx.length, b.nor.length]] as const)), [cx, cz] = o.at ?? [0, 0]; horizon(k, kind, o);
  for (const [s, b] of k.batches) {
    const [i0, n0] = was.get(s) ?? [0, 0]; if (b.idx.length === i0) continue; let inward = 0;
    for (let n = n0; n < b.nor.length; n += 3) inward -= Math.sign(b.nor[n]! * (b.pos[n]! - cx) + b.nor[n + 2]! * (b.pos[n + 2]! - cz)); if (inward > 0) continue;
    for (let i = i0; i < b.idx.length; i += 3) [b.idx[i + 1], b.idx[i + 2]] = [b.idx[i + 2]!, b.idx[i + 1]!]; for (let n = n0; n < b.nor.length; n++) b.nor[n] = -b.nor[n]!;
  }
}
