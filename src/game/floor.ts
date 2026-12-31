import { Collision } from "../engine/collision";
import type { MapDef } from "../world/kit";
import type { Ground } from "./floor.worker";
import { Nav } from "./nav";

/** What the other thread says: the walls as soon as it has them, and then the floor. */
export type Laid = { walls: ReturnType<Collision["pack"]> } | { floor: ReturnType<Nav["pack"]> };
/** Works out the walls and where feet can go on another thread, while the map downloads: it's seconds of rays on a big one. Without another thread to be had, the seconds are spent here. */
export function layFloor(soup: ConstructorParameters<typeof Collision>[0], { bounds, wide }: Pick<MapDef, "bounds" | "wide">): { walls: Promise<Collision>; nav: Promise<Nav> } {
  const walls = Promise.withResolvers<Collision>(), nav = Promise.withResolvers<Nav>();
  const here = () => { const c = new Collision(soup); walls.resolve(c); void walls.promise.then((c) => nav.resolve(new Nav(c, { bounds, wide }))); };
  let w: Worker; try { w = new Worker(new URL("./floor.worker.ts", import.meta.url), { type: "module" }); } catch { here(); return { walls: walls.promise, nav: nav.promise }; }
  // only what's solid matters, and that's less than a fifth of some maps
  const solid: number[] = []; for (let i = 0; i < soup.solid.length; i++) if (soup.solid[i]) solid.push(i); const pos = new Float32Array(solid.length * 9), ground: Ground = { soup: { pos, surface: Uint8Array.from(solid, (t) => soup.surface[t]!), solid: Uint8Array.from(solid, (t) => soup.solid[t]!) }, bounds, wide };
  solid.forEach((t, k) => { for (let i = 0; i < 9; i++) pos[k * 9 + i] = soup.pos[t * 9 + i]!; });
  w.onmessage = (e: MessageEvent<Laid>) => { const m = e.data; if ("walls" in m) walls.resolve(Collision.unpack(m.walls)); else { w.terminate(); void walls.promise.then((c) => nav.resolve(Nav.unpack(m.floor, c))); } }; w.onerror = () => { w.terminate(); here(); }; w.postMessage(ground, [pos.buffer, ground.soup.surface.buffer, ground.soup.solid.buffer]);
  return { walls: walls.promise, nav: nav.promise };
}
