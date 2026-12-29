import { buildKit, loadMap } from "../src/world/build";

export interface StirBatch { surface: string; vertices: number; loose: number; torn: number }

self.onmessage = async ({ data: id }: MessageEvent<string>) => {
  try {
    const checked: StirBatch[] = [];
    for (const [surface, { pos, idx, free }] of buildKit(await loadMap(id)).batches) {
      if (!free) continue;
      let torn = 0;
      for (let i = 0; i < idx.length; i += 3) {
        const a = idx[i]!, b = idx[i + 1]!, c = idx[i + 2]!;
        const fa = free[a] ?? 0, fb = free[b] ?? 0, fc = free[c] ?? 0;
        if (fa === fb && fb === fc) continue;
        if (tears(a, b, fa, fb)) torn++;
        if (tears(b, c, fb, fc)) torn++;
        if (tears(c, a, fc, fa)) torn++;
      }
      checked.push({ surface, vertices: pos.length / 3, loose: free.length, torn });

      function tears(p: number, q: number, fp: number, fq: number) {
        const gap = Math.abs(fp - fq);
        return gap > 0.05 && gap > Math.hypot(pos[p * 3]! - pos[q * 3]!, pos[p * 3 + 1]! - pos[q * 3 + 1]!, pos[p * 3 + 2]! - pos[q * 3 + 2]!) * 1.1 + 0.05;
      }
    }
    postMessage(checked);
  } catch (error) {
    postMessage({ error: error instanceof Error ? error.stack ?? error.message : String(error) });
  }
};
