import type { Batch, Hung, Kit } from "../kit";
import type { SurfaceId } from "../surfaces";
import type { V3 } from "./forms";

export interface Hang {
  /** what it sounds like when it's hit, over the knock itself. Nothing unless told otherwise */ toll?: Hung["toll"]; pitch?: number;
  /** 1 for a bell as big as a person. Less swings further */ weight?: number; /** as far as it leans, in radians */ most?: number;
  /** radians a second it rocks at. What hangs goes by how long it is, and what stands is springy, unless told otherwise */ beat?: number;
  /** which way the bar it hangs from runs, for a sign that only swings to and fro */ yoke?: Hung["yoke"];
  /** it's light enough to stir when somebody runs by */ light?: boolean; /** how fast it dies down: a bell is 0.32, and a thin rod that sings is 0.05 */ dies?: number; /** how loosely it turns about its pivot, from 1 up */ twist?: number;
  /** what it's made of, to a bullet that goes through it. Metal unless told otherwise */ hit?: Hung["hit"];
  /** bullets stop on it, or on something plain inside it */ solid?: boolean;
  /** something solid it hangs from, which stays where it is but passes a knock on: where the middle of its foot is, and its outline from there up as [radius, height] */ mount?: Hung["mount"];
}
/**
 * Something that hangs from `pivot` and swings when it's hit, or stands on it and sways, as an aerial does. `draw` draws it as it hangs still, where it hangs.
 * What of it is solid or baked stays as it is: only the picture swings. It's cheap, so a map can have hundreds.
 * Gives back its place among all that hangs, for `loose` things that swing along with it.
 */
export function hung(k: Kit, pivot: V3, draw: () => void, o: Hang = {}): number | undefined {
  if (k.still) { draw(); return; } const body = new Map<SurfaceId, Batch>(); k.apart(body, draw); let lo = Infinity, hi = -Infinity, out = 0.03;
  for (const { pos } of body.values()) for (let i = 0; i < pos.length; i += 3) { lo = Math.min(lo, pos[i + 1]!); hi = Math.max(hi, pos[i + 1]!); out = Math.max(out, Math.hypot(pos[i]! - pivot[0], pos[i + 2]! - pivot[2])); }
  if (hi < lo) return; const stands = (lo + hi) / 2 > pivot[1], foot = stands ? pivot[1] : lo, tall = Math.max(0.05, hi - foot);
  k.hung.push({ toll: o.toll ?? null, pitch: o.pitch ?? 1, at: [pivot[0], foot, pivot[2]], outline: [[out, 0], [out, tall]], solid: o.solid ?? false, hit: o.hit ?? "metal", pivot: [...pivot], yoke: o.yoke ?? null, weight: o.weight ?? 0.5, most: o.most ?? 0.7, beat: o.beat ?? (stands ? 6 / Math.sqrt(tall) : null), clapper: null, drawn: { body, clapper: new Map() }, sway: { light: o.light ?? false, dies: o.dies ?? 0.32, twist: o.twist ?? 1 }, mount: o.mount ?? null });
  return k.hung.length - 1;
}
