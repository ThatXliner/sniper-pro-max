import { buildKit, stamp } from "../world/build";
import type { Bell, Hollow, Hung, LooseThing, MapDef, MapPlan, Pane, PropPlacement, Work } from "../world/kit";
import { lightsOf, type Light } from "../world/lights";
import type { SurfaceId } from "../world/surfaces";
import { booksIn, type Shelved } from "../game/shelves";
import { survey, type Survey } from "./shore";
import { isRough } from "./water";

/** The parts of a plan that building it fills in. */
const FILLED = ["posts", "lanes", "spawns"] as const;
type Numbers = ArrayLike<number>;
/** What's drawn in one surface. */
export interface Drawn { pos: Numbers; nor: Numbers; uv: Numbers; col: Numbers; idx: Numbers; fade?: Numbers; free?: Numbers }
/** A map as the game shows it and walks on it. */
export interface Raised {
  batches: Map<SurfaceId, Drawn>; soup: { pos: Numbers; surface: Numbers; solid: Numbers }; props: PropPlacement[]; bells: Bell[]; hung: Hung[]; works: Work[]; lights: Light[]; panes: Pane[]; looseThings: LooseThing[]; hollows: Hollow[]; /** the books on its shelves, if it has any */ shelved: Shelved | null;
  /** what a plan only has right once it has been built */ filled: Pick<MapPlan, (typeof FILLED)[number]>; shore: Survey | null; /** what the shape of it comes to, as `stamp` says it */ stamp: number;
}

/** Builds a map and everything that's worked out from its walls right away. */
export function raised(def: MapPlan): Raised {
  const kit = buildKit(def), bound = kit.batches.get("books"), { batches, soup, props, bells, hung, works, panes, looseThings, hollows } = kit;
  return { batches, soup, props, bells, hung, works, lights: lightsOf(batches, hung.map((h) => h.drawn.body)), panes, looseThings, hollows, shelved: bound ? booksIn(bound) : null, filled: { posts: def.posts, lanes: def.lanes, spawns: def.spawns }, shore: isRough(def) ? null : survey(kit, def.bounds), stamp: stamp(kit) };
}
/** The same with every long list as a block of memory, which another thread can hand over without anybody copying it. The numbers are the ones the graphics card would have been given. */
export function packed(r: Raised): { made: Raised; owned: ArrayBuffer[] } {
  const owned: ArrayBuffer[] = [], own = <T extends { buffer: ArrayBuffer }>(a: T) => { owned.push(a.buffer); return a; }, F = (a: Numbers) => own(Float32Array.from(a));
  const batches = new Map([...r.batches].map(([id, b]) => [id, { pos: F(b.pos), nor: F(b.nor), uv: F(b.uv), col: F(b.col), idx: own(Uint32Array.from(b.idx)), ...(b.fade && { fade: F(b.fade) }), ...(b.free && { free: F(b.free) }) }] as const));
  const { pos, surface, solid } = r.soup; if (r.shore) owned.push(r.shore.picture.buffer, ...Object.values(r.shore.still).map((a) => a.buffer));
  if (r.shelved) owned.push(r.shelved.of.buffer, r.shelved.ends.buffer);
  return { made: { ...r, batches, soup: { pos: own(Float64Array.from(pos)), surface: own(Uint8Array.from(surface)), solid: own(Uint8Array.from(solid)) } }, owned };
}

/** Nothing when there's no other thread to be had, or it went wrong there. */
const elsewhere = (id: string) => new Promise<Raised | null>((done) => {
  let w: Worker; try { w = new Worker(new URL("./raise.worker.ts", import.meta.url), { type: "module" }); } catch { done(null); return; }
  w.onmessage = (e: MessageEvent<Raised | null>) => { w.terminate(); done(e.data); }; w.onerror = () => { w.terminate(); done(null); }; w.postMessage(id);
});
let early: { id: string; made: Promise<Raised | null> } | null = null;
/** Starts on a map that'll be wanted in a moment. */
export const begin = (id: string) => { early = { id, made: elsewhere(id) }; };
/** Builds a map on another thread, since a big one takes seconds and the page would stand still for them. If that can't be done it's built here. */
export async function raise(def: MapDef): Promise<Raised> {
  const begun = early; early = null; const made = await (begun?.id === def.id ? begun.made : elsewhere(def.id)) ?? raised(def);
  for (const k of FILLED) { const to: unknown[] = def[k], from: unknown[] = made.filled[k]; if (to !== from) to.splice(0, to.length, ...from); }
  return made;
}
