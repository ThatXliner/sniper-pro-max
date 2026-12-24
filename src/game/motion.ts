import table from "./motion.json";

/** One moment of a body, as numbers: where the hips are, how they and the chest are turned, then each leg and each arm. `tools/motion.ts` writes them in this order. */
export const WIDE = 37, HIP = 0, PEL = 3, CHEST = 6, /** where the foot belongs on the ground, which way the knee points, how far the heel is up and how far the toes turn out */ LEG = [9, 17] as const, /** the wrist from the shoulder and which way the elbow points, both as the chest sees them */ ARM = [25, 31] as const;
/** What one row takes in the file, and a whole turn of the wheel. */
const FINE = 8192;
export interface Clip { /** moments in it */ n: number; /** seconds a stride took */ secs: number; /** metres a second its feet go back at while they're down */ speed: number; /** when each foot comes down and when it leaves again, as shares of the loop */ down: readonly (readonly [number, number])[]; rows: Float32Array }
export type Name = keyof typeof table;
export const CLIPS = Object.fromEntries(Object.entries(table).map(([name, c]) => { const raw = atob(c.rows), bytes = Uint8Array.from(raw, (x) => x.charCodeAt(0)); return [name, { ...c, rows: Float32Array.from(new Int16Array(bytes.buffer), (x) => x / FINE) }]; })) as unknown as Record<Name, Clip>;

/** Adds a clip's pose at `u`, 0 to 1 through its loop, on top of what's in `out`. It curves through the recorded moments, so slow motion shows no corners. */
export function blend(out: Float32Array, { rows, n }: Clip, u: number, w: number) {
  if (w < 1e-4) return; const x = (u - Math.floor(u)) * n, i = Math.min(n - 1, Math.floor(x)), k = x - i, at = (q: number) => ((q + n) % n) * WIDE, p = at(i - 1), a = at(i), b = at(i + 1), q = at(i + 2), k2 = k * k, k3 = k2 * k;
  const wp = w * (k2 - 0.5 * k3 - 0.5 * k), wa = w * (1.5 * k3 - 2.5 * k2 + 1), wb = w * (2 * k2 - 1.5 * k3 + 0.5 * k), wq = w * 0.5 * (k3 - k2);
  for (let c = 0; c < WIDE; c++) out[c]! += rows[p + c]! * wp + rows[a + c]! * wa + rows[b + c]! * wb + rows[q + c]! * wq;
}
