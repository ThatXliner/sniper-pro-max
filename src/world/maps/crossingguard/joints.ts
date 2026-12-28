import type { Kit } from "../../kit";
import { CREAM, IRON, STONE } from "../../parts/forms";
import { there } from "../../parts/hand";
import { shade } from "../../steelwork";
import type { SurfaceId } from "../../surfaces";

type BoxOptions = NonNullable<Parameters<Kit["box"]>[7]>;
type BoxDraw = BoxOptions["draw"];
type BoxEdit = (...args: Parameters<Kit["box"]>) => BoxDraw;

/** Adjusts the visible edges of boxes in a shared part at this call site. */
export function drawBoxes<T>(k: Kit, edit: BoxEdit, make: () => T): T {
  const box = k.box;
  k.box = (s, x, y, z, w, h, d, o) => {
    const draw = edit(s, x, y, z, w, h, d, o);
    box.call(k, s, x, y, z, w, h, d, draw ? { ...o, draw } : o);
  };
  try { return make(); } finally { k.box = box; }
}

const ARCH_DEPTH = [0.005, 0.010, 0.022] as const;

/** Trim from the shared buildings library, set back or lapped where adjacent pieces share a plane. */
export function trimDraw(s: SurfaceId, w: number, h: number, d: number, o: BoxOptions): BoxDraw {
  if (o.draw || o.solid !== false || o.bevel !== 0) return;
  if (s === "limewash" && ((h === 0.2 && o.tint === STONE) || (h === 0.3 && o.tint === shade(STONE, 0.94)))) {
    // Adjacent arch stones overlap. Stagger their depth across the face of the arch.
    const alongX = d === 0.1 && o.roll !== undefined;
    const angle = alongX ? o.roll : w === 0.1 ? o.pitch : undefined;
    if (angle !== undefined) {
      const inset = ARCH_DEPTH[(Math.round(angle / (Math.PI / 8)) + 4) % 3]!;
      return alongX ? { min: [0, 0, inset], max: [0, 0, -inset] } : { min: [inset, 0, 0], max: [-inset, 0, 0] };
    }
  }
  // The jamb and lintel lap into the partition's doorway.
  if (s === "wood" && o.tint === CREAM) {
    if (h === 2.26 && d === 0.13) return { min: [0, 0, -0.006], max: [0, 0, 0.006] };
    if (h === 0.13 && d === 1.6) return { min: [0, -0.006, 0] };
  }
  // Stair hut trim overlaps the reveals in its wall.
  if (s === "enamel" && o.tint === 0x3f5d60) {
    if (h === 2.16 && w === 0.1 && d === 0.1) return { min: [-0.006, 0, -0.006], max: [0.006, 0, 0.006] };
    if (h === 0.1) return { min: [0, -0.006, 0] };
  }
}

/** Two rail runs that turn a corner can ask for the same square post. */
export function repeatPost(posts: Set<string>, s: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, o: BoxOptions) {
  if (s !== "enamel" || o.tint !== IRON || w !== 0.04 || d !== w || (h !== 1 && h !== 1.05) || o.solid !== false || o.bevel !== 0 || o.pitch || o.roll) return false;
  const quarter = (o.yaw ?? 0) / (Math.PI / 2);
  if (Math.abs(quarter - Math.round(quarter)) > 0.00001) return false;
  const key = there([x, y, z]).map((v) => v.toFixed(6)).join(",") + "," + h;
  if (posts.has(key)) return true;
  posts.add(key);
  return false;
}
