/** The hollow the garden pond lies in: turf to the edge, then a bank of wet pebbles you can walk down and up again on every side. */
import type { Kit } from "../../kit";
import type { Rect } from "../../parts/forms";
import { mix, noise, rgb, skin, type V3 } from "../../parts/mesh";
import { collar } from "../../parts/pool";

/** How far down it is, going in from the edge: metres in, and the height there. */
const BANK = [[0, 0], [0.12, -0.06], [0.38, -0.24], [0.75, -0.46], [1.15, -0.62]] as const;
/** `hole` is the square that was left out of the ground, which the turf round the pond fills up to `y`. */
export function hollow(k: Kit, pond: { x: number; z: number; r: number }, hole: Rect, y: number, turf: number) {
  const { x, z, r } = pond, N = 32; collar(k, "meadow", hole, pond, y, turf, N);
  const bank = Array.from({ length: N }, (_, i) => { const a = (-i / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [...BANK.map(([d, h]): V3 => [x + c * (r - d), y + h + (d > 0.4 ? (noise(i * 0.8, d * 3) - 0.5) * 0.06 : 0), z + s * (r - d)]), [x, y - 0.64, z] as V3]; });
  skin(k, "gravel", bank, { closed: true, uv: (i, j) => { const p = bank[i % N]![j]!; return [p[0], p[2]]; }, tint: (i, j) => { const f = mix(1.35, 0.6, j / BANK.length) * (0.85 + 0.3 * noise(i * 1.3, j * 2)); const c = rgb(0xb8b4a0); return [c[0] * f, c[1] * f, c[2] * f]; } });
}
